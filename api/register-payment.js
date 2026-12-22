import { getSupabaseAdmin } from './_lib/supabaseAdmin.js'
import { createPaymentForm, createClient } from './_lib/morning.js'
import { computeBillingPlan, getActivityDaysOfWeek, formatDateISO, firstPaymentDone } from '../src/lib/billing.js'

// Morning rejects phones with dashes/spaces or a +972 prefix (errorCode 2601).
function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '')
  return digits.startsWith('972') ? `0${digits.slice(3)}` : digits
}

// The server runs in UTC; the registration date that drives the proration
// (and the 20th-of-the-month cutoff) must be the date in Israel.
function israelDate(isoTimestamp) {
  return new Date(new Date(isoTimestamp).toLocaleString('en-US', { timeZone: 'Asia/Jerusalem' }))
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const { enrollmentId } = req.body || {}
  if (!enrollmentId) {
    res.status(400).json({ error: 'Missing enrollmentId' })
    return
  }

  try {
    const supabase = getSupabaseAdmin()

    const { data: enrollment, error: enrollError } = await supabase
      .from('enrollments')
      .select('id, user_id, player_id, created_at, terms_accepted_at, activity:activities(id, parent_activity_id, name, price, day_of_week, days_of_week, payment_link, sibling_discount_price, sibling_payment_link), player:players(name)')
      .eq('id', enrollmentId)
      .single()

    if (enrollError || !enrollment) {
      res.status(404).json({ error: 'Enrollment not found' })
      return
    }

    // Never open a second payment for a child who already paid for this group
    // (this track again, or the other one). The first payment stays "waiting for
    // approval" until the academy confirms it, which is when people tried again.
    {
      const rootId = enrollment.activity.parent_activity_id || enrollment.activity.id
      const { data: family } = await supabase.from('activities').select('id').or(`id.eq.${rootId},parent_activity_id.eq.${rootId}`)
      const { data: related } = await supabase.from('enrollments').select('id, status')
        .eq('player_id', enrollment.player_id)
        .in('activity_id', (family || []).map(a => a.id).concat(enrollment.activity.id))
        .in('status', ['pending', 'active'])
      const relatedIds = (related || []).map(r => r.id)
      const { data: subs } = relatedIds.length
        ? await supabase.from('billing_subscriptions').select('status').in('enrollment_id', relatedIds)
        : { data: [] }
      const alreadyPaid = (related || []).some(r => r.status === 'active') || (subs || []).some(s => firstPaymentDone(s.status))
      if (alreadyPaid) {
        res.status(409).json({ error: 'התשלום על ההרשמה הזו כבר התקבל והיא ממתינה לאישור שלנו — אין צורך לשלם שוב. לשינוי מסלול (פעם או פעמיים בשבוע) פנו אלינו.' })
        return
      }
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name, phone, email, morning_client_id')
      .eq('id', enrollment.user_id)
      .single()

    const activity = enrollment.activity

    // Sibling discount: the registering parent already has another child
    // with an active (paying) enrollment elsewhere in the system.
    const { count: activeSiblingCount } = await supabase
      .from('enrollments')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', enrollment.user_id)
      .eq('status', 'active')
    const isSibling = (activeSiblingCount || 0) > 0 && Number(activity.sibling_discount_price) > 0
    const effectivePrice = isSibling ? Number(activity.sibling_discount_price) : Number(activity.price)
    const standingOrderLink = (isSibling && activity.sibling_payment_link) || activity.payment_link || null

    const days = getActivityDaysOfWeek(activity)
    // Registering again reuses the old row, so created_at can be months old;
    // terms_accepted_at is stamped on every registration.
    const plan = computeBillingPlan(israelDate(enrollment.terms_accepted_at || enrollment.created_at), days, effectivePrice)

    const origin = req.headers.origin || `https://${req.headers.host}`

    // A payment tied only to an inline/ad-hoc client (no client.id) does not
    // reliably produce a token we can find afterward via /payments/tokens/search
    // — a real, persistent Morning client is required for that. Create one once
    // per user and cache its id.
    let morningClientId = profile?.morning_client_id || null
    if (!morningClientId) {
      const newClient = await createClient({
        name: profile?.full_name || 'תלמיד/ה',
        email: profile?.email,
        phone: normalizePhone(profile?.phone),
      })
      morningClientId = newClient.id
      await supabase.from('profiles').update({ morning_client_id: morningClientId }).eq('id', enrollment.user_id)
    }

    const form = await createPaymentForm({
      amount: plan.immediateCharge,
      description: `הרשמה לחוג ${activity.name} — ${enrollment.player?.name || ''}`,
      client: {
        id: morningClientId,
        name: profile?.full_name || 'תלמיד/ה',
        emails: profile?.email ? [profile.email] : [],
        phone: normalizePhone(profile?.phone),
      },
      custom: enrollmentId,
      successUrl: `${origin}/register/thank-you`,
      failureUrl: `${origin}/register?activity=${activity.id}`,
      notifyUrl: `${origin}/api/morning-webhook`,
    })

    const { error: subError } = await supabase.from('billing_subscriptions').upsert({
      enrollment_id: enrollmentId,
      user_id: enrollment.user_id,
      monthly_amount: effectivePrice,
      status: 'pending_first_payment',
      next_charge_date: formatDateISO(plan.standingOrderFirstDate),
      covers_month: formatDateISO(plan.standingOrderCoversDate),
    }, { onConflict: 'enrollment_id' })

    if (subError) throw subError

    res.status(200).json({
      url: form.url,
      standingOrderLink,
      isSibling,
      // what the standing order will do, so the step-2 page can say it plainly
      standingOrderPlan: {
        monthlyPrice: plan.monthlyPrice,
        firstDateLabel: plan.standingOrderFirstDateLabel,
        coversLabel: plan.standingOrderCoversLabel,
      },
    })
  } catch (err) {
    console.error('register-payment error', err)
    res.status(502).json({ error: 'Payment setup failed' })
  }
}
