import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import TournamentsTab from './AdminTournaments'
import AdminSections from './AdminSections'
import AdminContact from './AdminContact'
import AdminPages from './AdminPages'
import AdminSettings from './AdminSettings'
import AdminLocations from './AdminLocations'
import AdminTrialSignups from './AdminTrialSignups'
import AdminPackages from './AdminPackages'
import AdminPayments from './AdminPayments'
import AdminGivatZeev from './AdminGivatZeev'
import { GZ_NOTE, isExternalLocationName } from '../lib/givatZeev'
import { computeBillingPlan, getActivityDaysOfWeek, formatDateISO } from '../lib/billing'
import { formatTimeRange } from '../lib/timeRange'

const DAYS_HE = {
  sunday: 'ראשון', monday: 'שני', tuesday: 'שלישי',
  wednesday: 'רביעי', thursday: 'חמישי', friday: 'שישי', saturday: 'שבת',
}
const DAYS_ORDER = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

function formatDays(a) {
  const days = a.days_of_week?.length ? a.days_of_week : (a.day_of_week ? [a.day_of_week] : [])
  return days.map(d => DAYS_HE[d]).filter(Boolean).join(', ') || '—'
}

const STATUS_LABELS = {
  pending:   { label: 'ממתין לתשלום', color: '#d97706', bg: '#fef3c7' },
  active:    { label: 'שילם ✓',       color: '#16a34a', bg: '#dcfce7' },
  cancelled: { label: 'בוטל',         color: '#dc2626', bg: '#fee2e2' },
}

const SUBSCRIPTION_STATUS_LABELS = {
  pending_first_payment: { label: 'ממתין לתשלום ראשון', color: '#d97706', bg: '#fef3c7' },
  active:    { label: 'הוראת קבע פעילה', color: '#16a34a', bg: '#dcfce7' },
  paused:    { label: 'מושהה',           color: '#888',    bg: '#f3f4f6' },
  cancelled: { label: 'הוראת קבע בוטלה', color: '#888',    bg: '#f3f4f6' },
  failed:    { label: 'חיוב נכשל',       color: '#dc2626', bg: '#fee2e2' },
}

const EMPTY_FORM = {
  name: '', description: '', days_of_week: [], age_group: '', location_id: '',
  time: '', price: '', max_students: '', payment_link: '', image_url: '',
}

export default function Admin() {
  const { user, isAdmin, loading } = useAuth()
  const navigate = useNavigate()
  const [tab, setTab] = useState('calendar')
  // A person picked in the trainees tab to invite to a private lesson; the calendar tab opens its invite form with them.
  const [inviteSeed, setInviteSeed] = useState(null)

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) navigate('/')
  }, [user, isAdmin, loading, navigate])

  if (loading) {
    return (
      <main style={{ direction: 'rtl', flex: 1, background: '#f3f6f3' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '300px' }}>
          <div style={{ color: '#888', fontSize: '15px' }}>טוען...</div>
        </div>
      </main>
    )
  }

  const TABS = [
    { key: 'enrollments', label: 'הרשמות' },
    { key: 'trainees',    label: 'מתאמנים' },
    { key: 'payments',    label: 'תשלומים' },
    { key: 'activities',  label: 'חוגים' },
    { key: 'locations',   label: 'מיקומים' },
    { key: 'calendar',    label: 'יומן' },
    { key: 'givatzeev',   label: 'גבעת זאב' },
    { key: 'tournaments', label: 'תחרויות' },
    { key: 'trial',       label: 'שיעורי ניסיון' },
    { key: 'packages',    label: 'חבילות' },
    { key: 'sections',    label: 'תוכן' },
    { key: 'pages',       label: 'דפים' },
    { key: 'contact',     label: 'פניות' },
    { key: 'settings',    label: 'הגדרות' },
  ]

  return (
    <main style={{ direction: 'rtl', flex: 1, background: '#f3f6f3' }}>
      {/* ── Header ── */}
      <div style={{
        background: 'linear-gradient(135deg, #0f2d1a 0%, #1a472a 60%, #2d6a4f 100%)',
        padding: '0',
      }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '32px 28px 0' }}>
          <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', fontWeight: '700', letterSpacing: '3px', marginBottom: '8px' }}>
            TENNIS ACADEMY
          </div>
          <h1 style={{ color: '#fff', margin: '0 0 28px', fontSize: '26px', fontWeight: '800', letterSpacing: '-0.5px' }}>
            פאנל ניהול
          </h1>
          {/* Tabs */}
          <div style={{ display: 'flex', gap: '0' }}>
            {TABS.map(t => (
              <button key={t.key} onClick={() => setTab(t.key)} style={{
                background: 'transparent',
                color: tab === t.key ? '#fff' : 'rgba(255,255,255,0.5)',
                border: 'none',
                borderBottom: tab === t.key ? '3px solid #4ade80' : '3px solid transparent',
                padding: '12px 22px',
                fontSize: '14px', fontWeight: '600', cursor: 'pointer',
                letterSpacing: '0.2px', transition: 'color 0.15s',
              }}>{t.label}</button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Content ── */}
      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '28px 28px' }}>
        {tab === 'enrollments' && <EnrollmentsTab />}
        {tab === 'trainees'    && <TraineesTab onInvite={pr => { setInviteSeed(pr); setTab('calendar') }} />}
        {tab === 'payments'    && <AdminPayments />}
        {tab === 'activities'  && <ActivitiesTab />}
        {tab === 'locations'   && <AdminLocations />}
        {tab === 'calendar'    && <CalendarTab seed={inviteSeed} onSeedUsed={() => setInviteSeed(null)} />}
        {tab === 'givatzeev'   && <AdminGivatZeev onOpenActivities={() => setTab('activities')} />}
        {tab === 'tournaments' && <TournamentsTab />}
        {tab === 'trial'       && <AdminTrialSignups />}
        {tab === 'packages'    && <AdminPackages />}
        {tab === 'sections'    && <AdminSections />}
        {tab === 'pages'       && <AdminPages />}
        {tab === 'contact'     && <AdminContact />}
        {tab === 'settings'    && <AdminSettings />}
      </div>
    </main>
  )
}

/* ─── Enrollment Tab ─── */
/* ─── Age groups (by birth year) for the registrations view ─── */
// First grade = turns 6 in the calendar year the school year starts (Sept 1).
function gradeForBirthYear(birthYear, now = new Date()) {
  const schoolStart = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1
  return schoolStart - birthYear - 5
}

const AGE_GROUPS = [
  { key: 'young',    label: 'צעירים מכיתה א׳' },
  { key: 'ab',       label: 'כיתות א - ב' },
  { key: 'cd',       label: 'כיתות ג - ד' },
  { key: 'ef_girls', label: 'כיתות ה - ו · בנות' },
  { key: 'ef_boys',  label: 'כיתות ה - ו · בנים' },
  { key: 'ef',       label: 'כיתות ה - ו · בן/בת לא מוגדר' },
  { key: 'gh',       label: 'כיתות ז - ט' },
  { key: 'adults',   label: 'בוגרים' },
]

// Which age group a class belongs to, from its free-text age_group label.
function ageGroupKeyForActivity(activity) {
  const t = (activity?.age_group || '').replace(/\s+/g, '')
  if (t.includes('א-ב')) return 'ab'
  if (t.includes('ג-ד')) return 'cd'
  if (t.includes('ה-ו')) return t.includes('בנות') ? 'ef_girls' : t.includes('בנים') ? 'ef_boys' : 'ef'
  if (t.includes('ז-ט')) return 'gh'
  if (t.includes('בוגרים')) return 'adults'
  return null
}

// Where a player belongs by age. Grades 5-6 are split into girls/boys classes
// and the player record has no gender, so they stay in whichever of the two
// they are actually registered to.
function ageGroupKeyForPlayer(birthYear, registeredKey) {
  if (!birthYear) return registeredKey || 'ef'
  const grade = gradeForBirthYear(birthYear)
  if (grade <= 0) return 'young'
  if (grade <= 2) return 'ab'
  if (grade <= 4) return 'cd'
  if (grade <= 6) return registeredKey === 'ef_girls' || registeredKey === 'ef_boys' ? registeredKey : 'ef'
  if (grade <= 9) return 'gh'
  return 'adults'
}

function EnrollmentsTab() {
  const [enrollments, setEnrollments] = useState([])
  const [activities, setActivities] = useState({})
  const [locations, setLocations] = useState([])
  const [filter, setFilter] = useState('all')
  const [dataLoading, setDataLoading] = useState(true)
  const [updating, setUpdating] = useState(null)
  const [subscriptions, setSubscriptions] = useState({})
  const [initialCharges, setInitialCharges] = useState({})

  useEffect(() => { fetchData() }, [])

  async function fetchData() {
    setDataLoading(true)
    const [enrollRes, actRes, locRes, subRes] = await Promise.all([
      supabase.from('enrollments').select(`
        id, status, created_at, terms_accepted_at, activity_id, payment_redirect_at, player_id,
        player:players(name, birth_year),
        profile:profiles!enrollments_user_id_fkey(full_name, phone, email)
      `).order('created_at', { ascending: false }),
      supabase.from('activities').select('*'),
      supabase.from('locations').select('*').order('sort_order'),
      supabase.from('billing_subscriptions').select('*'),
    ])
    // children of externally-registered locations (Givat Zeev) aren't registrations of this site
    const externalLocIds = new Set((locRes.data || []).filter(l => isExternalLocationName(l.name)).map(l => l.id))
    const externalActIds = new Set((actRes.data || []).filter(a => externalLocIds.has(a.location_id)).map(a => a.id))
    if (enrollRes.data) setEnrollments(enrollRes.data.filter(e => !externalActIds.has(e.activity_id)))
    if (actRes.data) {
      const map = {}
      actRes.data.forEach(a => { map[a.id] = a })
      setActivities(map)
    }
    if (locRes.data) setLocations(locRes.data)
    if (subRes.data) {
      const map = {}
      subRes.data.forEach(s => { map[s.enrollment_id] = s })
      setSubscriptions(map)

      const subIds = subRes.data.map(s => s.id)
      if (subIds.length > 0) {
        const { data: chargesData } = await supabase
          .from('billing_charges')
          .select('subscription_id, amount, status, attempted_at')
          .in('subscription_id', subIds)
          .eq('charge_type', 'initial')
          .order('attempted_at', { ascending: false })
        if (chargesData) {
          const chargeMap = {}
          chargesData.forEach(c => { if (!chargeMap[c.subscription_id]) chargeMap[c.subscription_id] = c })
          setInitialCharges(chargeMap)
        }
      }
    }
    setDataLoading(false)
  }

  async function updateStatus(enrollment, activity, newStatus) {
    const id = enrollment.id
    setUpdating(id)
    await supabase.from('enrollments').update({ status: newStatus }).eq('id', id)
    setEnrollments(prev => prev.map(e => e.id === id ? { ...e, status: newStatus } : e))
    setUpdating(null)

    if (newStatus === 'active' && enrollment.profile?.email) {
      fetch('/api/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'payment_confirmed',
          registrantEmail: enrollment.profile.email,
          playerName: enrollment.player?.name || '',
          activityName: activity?.name || '',
        }),
      }).catch(err => console.error('notify email failed', err))
    }
  }

  async function deleteEnrollment(id, playerName) {
    if (!window.confirm(`למחוק לצמיתות את ההרשמה של ${playerName || 'התלמיד'}?`)) return
    setUpdating(id)
    await supabase.from('enrollments').delete().eq('id', id)
    setEnrollments(prev => prev.filter(e => e.id !== id))
    setUpdating(null)
  }

  async function retrySubscriptionCharge(subscriptionId) {
    setUpdating(subscriptionId)
    const { data: { session } } = await supabase.auth.getSession()
    try {
      const res = await fetch('/api/morning-retry-charge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
        body: JSON.stringify({ subscriptionId }),
      })
      if (!res.ok) throw new Error(await res.text())
    } catch (err) {
      console.error('retry charge failed', err)
      alert('הניסיון נכשל, בדוק את פרטי הכרטיס')
    }
    await fetchData()
    setUpdating(null)
  }

  async function cancelSubscription(subscriptionId) {
    if (!window.confirm('לבטל את הוראת הקבע? החיוב החודשי האוטומטי יופסק.')) return
    setUpdating(subscriptionId)
    await supabase.from('billing_subscriptions').update({ status: 'cancelled' }).eq('id', subscriptionId)
    setSubscriptions(prev => {
      const sub = Object.values(prev).find(s => s.id === subscriptionId)
      if (!sub) return prev
      return { ...prev, [sub.enrollment_id]: { ...sub, status: 'cancelled' } }
    })
    setUpdating(null)
  }

  const filtered = filter === 'all' ? enrollments : enrollments.filter(e => e.status === filter)
  const counts = {
    all: enrollments.length,
    pending: enrollments.filter(e => e.status === 'pending').length,
    active: enrollments.filter(e => e.status === 'active').length,
    cancelled: enrollments.filter(e => e.status === 'cancelled').length,
  }

  const locationOrder = {}
  locations.forEach((l, i) => { locationOrder[l.id] = i })

  // Placed by the player's birth year (not the class they happened to pick),
  // youngest group first; within a group, twice-a-week before once-a-week.
  const groupOrder = {}
  AGE_GROUPS.forEach((g, i) => { groupOrder[g.key] = i })
  const groupHours = key => [...new Set(
    Object.values(activities).filter(a => ageGroupKeyForActivity(a) === key && a.time).map(a => a.time.trim())
  )].join(' / ')
  const efKeyByPlayer = {}
  enrollments.forEach(e => {
    const k = ageGroupKeyForActivity(activities[e.activity_id])
    if (k === 'ef_girls' || k === 'ef_boys') efKeyByPlayer[e.player_id] = k
  })
  const locationSectionsMap = {}
  filtered.forEach(e => {
    const activity = activities[e.activity_id]
    const location = activity?.location_id ? locations.find(l => l.id === activity.location_id) : null
    const locKey = location?.id || 'none'
    if (!locationSectionsMap[locKey]) locationSectionsMap[locKey] = { location, groups: {} }
    const groupKey = ageGroupKeyForPlayer(e.player?.birth_year, efKeyByPlayer[e.player_id] || ageGroupKeyForActivity(activity))
    const groups = locationSectionsMap[locKey].groups
    if (!groups[groupKey]) groups[groupKey] = { key: groupKey, label: AGE_GROUPS.find(g => g.key === groupKey)?.label || '', twice: [], once: [] }
    const twice = activity && getActivityDaysOfWeek(activity).length >= 2
    groups[groupKey][twice ? 'twice' : 'once'].push(e)
  })
  const byYoungestThenName = (a, b) =>
    (b.player?.birth_year || 0) - (a.player?.birth_year || 0) || (a.player?.name || '').localeCompare(b.player?.name || '', 'he')
  const locationSections = Object.values(locationSectionsMap).map(section => ({
    location: section.location,
    groups: Object.values(section.groups)
      .sort((a, b) => (groupOrder[a.key] ?? 99) - (groupOrder[b.key] ?? 99))
      .map(g => {
        g.twice.sort(byYoungestThenName)
        g.once.sort(byYoungestThenName)
        return { ...g, total: g.twice.length + g.once.length }
      }),
  })).sort((a, b) => {
    const oa = a.location ? (locationOrder[a.location.id] ?? 999) : 1000
    const ob = b.location ? (locationOrder[b.location.id] ?? 999) : 1000
    return oa - ob
  })

  if (dataLoading) return <LoadingSpinner />

  return (
    <div>
      <SectionHeader title="הרשמות" action={{ label: 'רענן', onClick: fetchData }} />

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '24px' }}>
        {[
          { key: 'all',       label: 'סה"כ',    color: '#1a472a' },
          { key: 'pending',   label: 'ממתינים', color: '#d97706' },
          { key: 'active',    label: 'שילמו',   color: '#16a34a' },
          { key: 'cancelled', label: 'בוטלו',   color: '#dc2626' },
        ].map(({ key, label, color }) => (
          <button key={key} onClick={() => setFilter(key)} style={{
            background: filter === key ? color : '#fff',
            border: `1px solid ${filter === key ? color : '#e8ece8'}`,
            borderRadius: '16px', padding: '20px',
            cursor: 'pointer', textAlign: 'right',
            boxShadow: filter === key ? `0 6px 20px ${color}35` : '0 2px 8px rgba(0,0,0,0.05)',
          }}>
            <div style={{ fontSize: '34px', fontWeight: '800', color: filter === key ? '#fff' : color, lineHeight: 1 }}>{counts[key]}</div>
            <div style={{ fontSize: '12px', fontWeight: '600', color: filter === key ? 'rgba(255,255,255,0.75)' : '#999', marginTop: '6px' }}>{label}</div>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState text="אין הרשמות" />
      ) : (
        <div>
          {locationSections.map(section => (
            <div key={section.location?.id || 'none'} style={{ marginBottom: '28px' }}>
              <div style={{
                fontSize: '13px', fontWeight: '800', color: '#1a472a',
                marginBottom: '12px', paddingBottom: '8px', borderBottom: '2px solid #e8ece8',
              }}>
                📍 {section.location?.name || 'ללא מיקום'}
              </div>
              {section.groups.map(g => (
                <div key={g.key} style={{ marginBottom: '26px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', flexWrap: 'wrap', gap: '6px' }}>
                    <span style={{ fontWeight: '800', fontSize: '16px', color: '#111' }}>
                      {g.label}
                      {groupHours(g.key) && <span style={{ fontWeight: '600', fontSize: '13px', color: '#777', marginRight: '10px' }}>🕐 {groupHours(g.key)}</span>}
                    </span>
                    <span style={{
                      fontSize: '12px', fontWeight: '700', color: '#1a472a', background: '#eef5ee',
                      borderRadius: '20px', padding: '3px 12px', whiteSpace: 'nowrap',
                    }}>{g.total === 1 ? 'נרשם אחד' : `${g.total} נרשמים`}</span>
                  </div>
                  {[['twice', 'פעמיים בשבוע', g.twice], ['once', 'פעם בשבוע', g.once]].filter(([, , items]) => items.length > 0).map(([bucketKey, bucketTitle, items]) => (
                  <div key={bucketKey} style={{ marginBottom: '14px' }}>
                  <div style={{ fontSize: '12px', fontWeight: '700', color: '#999', margin: '0 4px 6px' }}>{bucketTitle} · {items.length}</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {items.map(e => {
                      const activity = activities[e.activity_id]
                      const registeredKey = ageGroupKeyForActivity(activity)
                      const st = STATUS_LABELS[e.status] || STATUS_LABELS.pending
                      const date = new Date(e.created_at).toLocaleDateString('he-IL')
                      const sub = subscriptions[e.id]
                      const subSt = sub ? (SUBSCRIPTION_STATUS_LABELS[sub.status] || null) : null
                      const days = activity ? getActivityDaysOfWeek(activity) : []
                      const plan = (activity && days.length && activity.price)
                        ? computeBillingPlan(new Date(e.terms_accepted_at || e.created_at), days, Number(activity.price))
                        : null
                      const actualCharge = sub ? initialCharges[sub.id] : null
                      return (
                        <div key={e.id} style={{
                          background: '#fff', borderRadius: '16px', padding: '16px 20px',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.05)', display: 'flex',
                          alignItems: 'center', gap: '16px', border: '1px solid #f0f0f0',
                          borderRight: `4px solid ${st.color}`,
                        }}>
                          <div style={{ flex: '1.5' }}>
                            <div style={{ fontWeight: '700', fontSize: '15px', color: '#111' }}>{e.player?.name || '—'}</div>
                            <div style={{ fontSize: '12px', color: '#aaa', marginTop: '2px' }}>יליד {e.player?.birth_year}</div>
                            {activity && (() => {
                              const twice = getActivityDaysOfWeek(activity).length >= 2
                              return (
                                <>
                                  <div style={{
                                    display: 'inline-block', marginTop: '4px', fontSize: '12px', fontWeight: '800',
                                    color: twice ? '#1a472a' : '#0e7490', background: twice ? '#eef5ee' : '#ecfeff',
                                    border: `1px solid ${twice ? '#c5ddc5' : '#a5f3fc'}`, borderRadius: '20px', padding: '2px 10px',
                                  }}>
                                    📅 {twice ? `פעמיים בשבוע · ${formatDays(activity)}` : `פעם בשבוע · יום ${formatDays(activity)}`}
                                  </div>
                                  <div style={{ fontSize: '12px', color: '#777', marginTop: '3px' }}>🕐 {activity.time} · ₪{activity.price}</div>
                                </>
                              )
                            })()}
                            {registeredKey && registeredKey !== g.key && (
                              <div title="הוא רשום לקבוצה שלא תואמת לשנתון שלו" style={{
                                display: 'inline-block', marginTop: '4px', fontSize: '11px', fontWeight: '700', color: '#b45309',
                                background: '#fef3c7', border: '1px solid #fde68a', borderRadius: '20px', padding: '2px 9px',
                              }}>נרשם ל: {activity.age_group}</div>
                            )}
                          </div>
                          <div style={{ flex: '1.5' }}>
                            <div style={{ fontSize: '14px', color: '#333', fontWeight: '500' }}>{e.profile?.full_name || '—'}</div>
                            <div style={{ fontSize: '12px', color: '#aaa' }}>{e.profile?.phone || ''}</div>
                            <div style={{ fontSize: '12px', color: '#aaa' }}>{e.profile?.email || ''}</div>
                          </div>
                          <div style={{ fontSize: '12px', color: '#bbb', minWidth: '70px', textAlign: 'center' }}>{date}</div>
                          {plan && !actualCharge && (
                            <span title={`${plan.remainingLessons} מתוך ${plan.lessonsInMonth} אימונים שנותרו ב${plan.currentMonthLabel}${plan.extraMonthCharged ? ` + חודש ${plan.extraMonthLabel} מלא (מועד ה-20 הקרוב כבר עבר)` : ''} · הוראת קבע: ₪${plan.monthlyPrice}/חודש, חיוב ראשון ב-${plan.standingOrderFirstDateLabel} עבור ${plan.standingOrderCoversLabel}`} style={{
                              fontSize: '11px', fontWeight: '700', color: '#1a472a', background: '#eef5ee',
                              border: '1px solid #c5ddc5', borderRadius: '20px', padding: '4px 10px', whiteSpace: 'nowrap',
                            }}>💳 צפי ₪{plan.immediateCharge}</span>
                          )}
                          {plan && actualCharge && (() => {
                            const mismatch = actualCharge.amount < plan.immediateCharge * 0.5
                            return (
                              <span title={mismatch
                                ? `שולם רק ₪${actualCharge.amount} מתוך ₪${plan.immediateCharge} צפויים — בדוק לפני שמאשרים!`
                                : `נגבה בפועל ₪${actualCharge.amount} (צפי היה ₪${plan.immediateCharge})`} style={{
                                fontSize: '11px', fontWeight: '700', whiteSpace: 'nowrap', borderRadius: '20px', padding: '4px 10px',
                                color: mismatch ? '#dc2626' : '#16a34a',
                                background: mismatch ? '#fee2e2' : '#dcfce7',
                                border: `1px solid ${mismatch ? '#fecaca' : '#bbf7d0'}`,
                              }}>{mismatch ? '⚠️' : '✓'} שולם ₪{actualCharge.amount}{mismatch ? ` (צפי ₪${plan.immediateCharge})` : ''}</span>
                            )
                          })()}
                          {e.status === 'pending' && e.payment_redirect_at && (
                            <span title={`חזר מהתשלום ב-${new Date(e.payment_redirect_at).toLocaleString('he-IL')}`} style={{
                              fontSize: '11px', fontWeight: '700', color: '#b45309', background: '#fffbeb',
                              border: '1px solid #fde68a', borderRadius: '20px', padding: '4px 10px', whiteSpace: 'nowrap',
                            }}>חזר מתשלום ✓</span>
                          )}
                          {subSt && (
                            <span title={sub.status === 'failed' ? `${sub.failure_count} חיובים נכשלו ברציפות` : `חיוב הבא: ₪${sub.monthly_amount} ב-${new Date(sub.next_charge_date).toLocaleDateString('he-IL')}`} style={{
                              fontSize: '11px', fontWeight: '700', color: subSt.color, background: subSt.bg,
                              borderRadius: '20px', padding: '4px 10px', whiteSpace: 'nowrap',
                            }}>{subSt.label}</span>
                          )}
                          <StatusPill label={st.label} color={st.color} bg={st.bg} />
                          <div style={{ display: 'flex', gap: '6px' }}>
                            {e.status !== 'active' && (
                              <ActionBtn label="אשר תשלום" color="#16a34a" onClick={() => updateStatus(e, activity, 'active')} disabled={updating === e.id} />
                            )}
                            {e.status !== 'cancelled' && (
                              <ActionBtn label="ביטול" color="#dc2626" outline onClick={() => updateStatus(e, activity, 'cancelled')} disabled={updating === e.id} />
                            )}
                            {e.status === 'cancelled' && (
                              <ActionBtn label="שחזר" color="#888" outline onClick={() => updateStatus(e, activity, 'pending')} disabled={updating === e.id} />
                            )}
                            {sub?.status === 'failed' && (
                              <ActionBtn label="נסה שוב" color="#16a34a" outline onClick={() => retrySubscriptionCharge(sub.id)} disabled={updating === sub.id} />
                            )}
                            {sub && sub.status !== 'cancelled' && (
                              <ActionBtn label="בטל הוראת קבע" color="#dc2626" outline onClick={() => cancelSubscription(sub.id)} disabled={updating === sub.id} />
                            )}
                            <ActionBtn label="מחק" color="#dc2626" outline onClick={() => deleteEnrollment(e.id, e.player?.name)} disabled={updating === e.id} />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  </div>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ─── Trainees Tab ─── */
const STATUS_TRAINEE = {
  active:    { label: 'פעיל',          color: '#16a34a', bg: '#dcfce7' },
  pending:   { label: 'ממתין לתשלום', color: '#d97706', bg: '#fef3c7' },
  cancelled: { label: 'בוטל',          color: '#dc2626', bg: '#fee2e2' },
  none:      { label: 'לא רשום',       color: '#9ca3af', bg: '#f3f4f6' },
}

function overallStatus(enrollments) {
  if (!enrollments || enrollments.length === 0) return 'none'
  if (enrollments.some(e => e.status === 'active')) return 'active'
  if (enrollments.some(e => e.status === 'pending')) return 'pending'
  return 'cancelled'
}

function TraineesTab({ onInvite }) {
  const { user } = useAuth()
  const [players, setPlayers] = useState([])
  const [locations, setLocations] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [showAddForm, setShowAddForm] = useState(false)
  const [addForm, setAddForm] = useState({ name: '', birth_year: '', notes: '' })
  const [addError, setAddError] = useState('')
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({ name: '', birth_year: '', notes: '' })
  const [profileOpenId, setProfileOpenId] = useState(null)
  const [attendanceHistory, setAttendanceHistory] = useState([])
  const [loadingAttendance, setLoadingAttendance] = useState(false)
  const [privatePrices, setPrivatePrices] = useState({})
  const [priceDraft, setPriceDraft] = useState('')
  const [profiles, setProfiles] = useState([])
  const [showAccountsOnly, setShowAccountsOnly] = useState(false)

  useEffect(() => { fetchPlayers() }, [])

  async function fetchPlayers() {
    setLoading(true)
    const [playerRes, profileRes, locRes, priceRes] = await Promise.all([
      supabase.from('players').select(`
        id, name, birth_year, notes, user_id,
        enrollments(status, activity:activities(id, name, location_id, days_of_week, day_of_week, time, price))
      `).order('name'),
      supabase.from('profiles').select('id, full_name, phone, email, role, created_at'),
      supabase.from('locations').select('*').order('sort_order'),
      supabase.from('player_private_prices').select('player_id, price_per_lesson'),
    ])
    if (profileRes.data) setProfiles(profileRes.data)
    const priceMap = {}
    priceRes.data?.forEach(r => { priceMap[r.player_id] = Number(r.price_per_lesson) })
    setPrivatePrices(priceMap)
    if (playerRes.data && profileRes.data) {
      const profileMap = {}
      profileRes.data.forEach(p => { profileMap[p.id] = p })
      // Givat Zeev children exist only for attendance tracking (they register through the מתנ"ס) — not customers of this site
      setPlayers(playerRes.data.filter(p => p.notes !== GZ_NOTE).map(p => ({ ...p, profile: profileMap[p.user_id] || null })))
    }
    if (locRes.data) setLocations(locRes.data)
    setLoading(false)
  }

  async function handleAdd(e) {
    e.preventDefault()
    setAddError('')
    if (!addForm.name.trim()) { setAddError('יש להזין שם'); return }
    const year = parseInt(addForm.birth_year)
    if (!year || year < 1940 || year > new Date().getFullYear()) { setAddError('שנת לידה לא תקינה'); return }
    setAdding(true)
    const { data, error } = await supabase.from('players')
      .insert({ name: addForm.name.trim(), birth_year: year, notes: addForm.notes.trim() || null, user_id: user.id })
      .select().single()
    if (error) { setAddError('שגיאה בהוספה'); setAdding(false); return }
    setPlayers(prev => [...prev, { ...data, enrollments: [], profile: null }].sort((a, b) => a.name.localeCompare('he', b.name)))
    setAddForm({ name: '', birth_year: '', notes: '' })
    setShowAddForm(false)
    setAdding(false)
  }

  function startEdit(p) {
    setEditingId(p.id)
    setEditForm({ name: p.name, birth_year: String(p.birth_year), notes: p.notes || '' })
    setShowAddForm(false)
  }

  async function saveEdit(playerId) {
    const year = parseInt(editForm.birth_year)
    if (!editForm.name.trim() || !year) return
    await supabase.from('players').update({
      name: editForm.name.trim(), birth_year: year, notes: editForm.notes.trim() || null,
    }).eq('id', playerId)
    setPlayers(prev => prev.map(p => p.id === playerId
      ? { ...p, name: editForm.name.trim(), birth_year: year, notes: editForm.notes.trim() || null } : p))
    setEditingId(null)
  }

  async function savePrivatePrice(playerId) {
    const price = Number(priceDraft)
    if (!price || price <= 0) { alert('יש להזין מחיר גדול מאפס'); return }
    const { error } = await supabase.from('player_private_prices')
      .upsert({ player_id: playerId, price_per_lesson: price, updated_at: new Date().toISOString() })
    if (error) { alert('שמירת המחיר נכשלה'); return }
    setPrivatePrices(prev => ({ ...prev, [playerId]: price }))
  }

  async function clearPrivatePrice(playerId) {
    const { error } = await supabase.from('player_private_prices').delete().eq('player_id', playerId)
    if (error) { alert('איפוס המחיר נכשל'); return }
    setPrivatePrices(prev => { const next = { ...prev }; delete next[playerId]; return next })
    setPriceDraft('')
  }

  async function toggleProfile(p) {
    if (profileOpenId === p.id) { setProfileOpenId(null); return }
    setProfileOpenId(p.id)
    setPriceDraft(privatePrices[p.id] != null ? String(privatePrices[p.id]) : '')
    setEditingId(null)
    setLoadingAttendance(true)
    const { data } = await supabase.from('attendance')
      .select('date, present, activity:activities(name)')
      .eq('player_id', p.id)
      .order('date', { ascending: false })
      .limit(50)
    setAttendanceHistory(data || [])
    setLoadingAttendance(false)
  }

  async function deletePlayer(p) {
    if (!window.confirm(`למחוק לצמיתות את ${p.name}? זה ימחק גם את כל ההרשמות שלו לחוגים.`)) return
    await supabase.from('players').delete().eq('id', p.id)
    setPlayers(prev => prev.filter(x => x.id !== p.id))
  }

  function matchesSearch(p) {
    return !search || p.name.includes(search) || p.profile?.full_name?.includes(search) || p.profile?.phone?.includes(search) || p.profile?.email?.includes(search)
  }

  // People who made an account but never added a player, so they appear in no list above.
  const playerOwners = new Set(players.map(p => p.user_id))
  const accountsOnly = profiles
    .filter(pr => pr.role !== 'admin' && !playerOwners.has(pr.id))
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))

  const counts = {
    all: players.length,
    active: players.filter(p => overallStatus(p.enrollments) === 'active').length,
    pending: players.filter(p => overallStatus(p.enrollments) === 'pending').length,
    cancelled: players.filter(p => overallStatus(p.enrollments) === 'cancelled').length,
    none: players.filter(p => overallStatus(p.enrollments) === 'none').length,
  }

  const entries = []
  players.filter(matchesSearch).forEach(p => {
    const relevant = (p.enrollments || []).filter(e => filterStatus === 'all' || e.status === filterStatus)
    if (relevant.length > 0) {
      relevant.forEach(e => entries.push({ player: p, enrollment: e }))
    } else if ((filterStatus === 'all' || filterStatus === 'none') && (!p.enrollments || p.enrollments.length === 0)) {
      entries.push({ player: p, enrollment: null })
    }
  })

  const locationOrder = {}
  locations.forEach((l, i) => { locationOrder[l.id] = i })

  const activityGroupsMap = {}
  entries.forEach(entry => {
    const key = entry.enrollment?.activity?.id || 'none'
    if (!activityGroupsMap[key]) activityGroupsMap[key] = []
    activityGroupsMap[key].push(entry)
  })
  const activityGroups = Object.entries(activityGroupsMap).map(([activityId, items]) => {
    const activity = items[0].enrollment?.activity || null
    const location = activity?.location_id ? locations.find(l => l.id === activity.location_id) : null
    return { activityId, activity, location, items }
  })

  const locationSectionsMap = {}
  activityGroups.forEach(g => {
    const locKey = g.location?.id || 'none'
    if (!locationSectionsMap[locKey]) locationSectionsMap[locKey] = { location: g.location, groups: [] }
    locationSectionsMap[locKey].groups.push(g)
  })
  const locationSections = Object.values(locationSectionsMap).sort((a, b) => {
    const oa = a.location ? (locationOrder[a.location.id] ?? 999) : 1000
    const ob = b.location ? (locationOrder[b.location.id] ?? 999) : 1000
    return oa - ob
  })
  locationSections.forEach(section => {
    section.groups.sort((a, b) => (a.activity?.name || '').localeCompare(b.activity?.name || '', 'he'))
  })

  if (loading) return <LoadingSpinner />

  return (
    <div>
      <SectionHeader
        title={`מתאמנים · ${players.length}`}
        action={{ label: showAddForm ? 'סגור' : '+ הוסף מתאמן', onClick: () => { setShowAddForm(f => !f); setAddError('') } }}
      />

      {/* Add Form */}
      {showAddForm && (
        <div style={{ background: '#fff', border: '1px solid #e8ece8', borderRadius: '16px', padding: '24px', marginBottom: '20px', boxShadow: '0 4px 16px rgba(26,71,42,0.08)' }}>
          <div style={{ fontWeight: '700', fontSize: '16px', color: '#1a472a', marginBottom: '16px' }}>הוספת מתאמן חדש</div>
          <form onSubmit={handleAdd} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={labelStyle}>שם מלא *</label>
              <input value={addForm.name} onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))} placeholder="שם פרטי ושם משפחה" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>שנת לידה *</label>
              <input type="number" value={addForm.birth_year} onChange={e => setAddForm(f => ({ ...f, birth_year: e.target.value }))} placeholder="2015" min="1940" max={new Date().getFullYear()} style={inputStyle} />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>הערות (אופציונלי)</label>
              <input value={addForm.notes} onChange={e => setAddForm(f => ({ ...f, notes: e.target.value }))} placeholder="רמה, בעיות בריאות וכו'" style={inputStyle} />
            </div>
            {addError && <div style={{ gridColumn: '1 / -1', color: '#dc2626', fontSize: '13px' }}>{addError}</div>}
            <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setShowAddForm(false)} style={outlineBtn}>ביטול</button>
              <button type="submit" disabled={adding} style={{ ...primaryBtn, opacity: adding ? 0.6 : 1 }}>{adding ? 'מוסיף...' : 'הוסף'}</button>
            </div>
          </form>
        </div>
      )}

      {/* Accounts that signed up but never registered anyone */}
      {accountsOnly.length > 0 && (
        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '16px', padding: '14px 16px', marginBottom: '16px' }}>
          <button onClick={() => setShowAccountsOnly(v => !v)} style={{
            width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            background: 'none', border: 'none', cursor: 'pointer', padding: 0, textAlign: 'right',
          }}>
            <span style={{ fontWeight: '700', fontSize: '14px', color: '#92400e' }}>
              נרשמו לאתר ועדיין לא רשמו אף אחד · {accountsOnly.length}
            </span>
            <span style={{ color: '#92400e', fontSize: '12px' }}>{showAccountsOnly ? 'סגור ▲' : 'הצג ▼'}</span>
          </button>
          {showAccountsOnly && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' }}>
              {accountsOnly.map(pr => (
                <div key={pr.id} style={{ background: '#fff', borderRadius: '12px', padding: '10px 14px', border: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontWeight: '700', fontSize: '14px', color: '#111' }}>{pr.full_name || 'ללא שם'}</div>
                    <div style={{ fontSize: '12px', color: '#888', marginTop: '2px' }}>
                      {pr.phone || 'ללא טלפון'}{pr.email ? ` · ${pr.email}` : ''}
                    </div>
                    <div style={{ fontSize: '11px', color: '#aaa', marginTop: '2px' }}>
                      נרשם/ה ב-{new Date(pr.created_at).toLocaleString('he-IL', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                  {pr.phone && (
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <a href={`https://wa.me/${toIntlPhone(pr.phone)}`} target="_blank" rel="noreferrer" style={{ ...outlineBtn, textDecoration: 'none', color: '#15803d', borderColor: '#bbf7d0' }}>וואטסאפ</a>
                      <a href={`tel:${pr.phone}`} style={{ ...outlineBtn, textDecoration: 'none' }}>התקשר</a>
                    </div>
                  )}
                  <button onClick={() => onInvite(pr)} style={{ ...primaryBtn, padding: '7px 14px', fontSize: '13px', background: '#16a34a' }}>✉️ הזמן לאימון פרטי</button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Filter chips */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '14px', flexWrap: 'wrap' }}>
        {[
          { key: 'all', label: 'הכל', color: '#1a472a' },
          { key: 'active', label: 'פעילים', color: '#16a34a' },
          { key: 'pending', label: 'ממתינים', color: '#d97706' },
          { key: 'cancelled', label: 'בוטלו', color: '#dc2626' },
          { key: 'none', label: 'לא רשומים', color: '#9ca3af' },
        ].map(({ key, label, color }) => (
          <button key={key} onClick={() => setFilterStatus(key)} style={{
            background: filterStatus === key ? color : '#fff',
            color: filterStatus === key ? '#fff' : color,
            border: `1px solid ${filterStatus === key ? color : '#ddd'}`,
            borderRadius: '20px', padding: '5px 14px', cursor: 'pointer', fontSize: '13px', fontWeight: '600',
          }}>{label} ({counts[key]})</button>
        ))}
      </div>

      {/* Search */}
      <div style={{ position: 'relative', marginBottom: '16px' }}>
        <span style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', color: '#bbb', fontSize: '15px' }}>🔍</span>
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="חיפוש לפי שם, הורה או טלפון..."
          style={{ ...inputStyle, paddingRight: '38px' }} />
      </div>

      {entries.length === 0 ? <EmptyState text="לא נמצאו מתאמנים" /> : (
        <div>
          {locationSections.map(section => (
            <div key={section.location?.id || 'none'} style={{ marginBottom: '28px' }}>
              <div style={{
                fontSize: '13px', fontWeight: '800', color: '#1a472a',
                marginBottom: '12px', paddingBottom: '8px', borderBottom: '2px solid #e8ece8',
              }}>
                📍 {section.location?.name || 'ללא מיקום'}
              </div>
              {section.groups.map(g => (
                <div key={g.activityId} style={{ marginBottom: '18px' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
                    <div>
                      <span style={{ fontWeight: '700', fontSize: '15px', color: '#111' }}>{g.activity?.name || 'ללא חוג'}</span>
                      {g.activity && (
                        <span style={{ fontSize: '12px', color: '#aaa', marginRight: '8px' }}>
                          יום {formatDays(g.activity)} · {g.activity.time} · ₪{g.activity.price}
                        </span>
                      )}
                    </div>
                    <span style={{
                      fontSize: '12px', fontWeight: '700', color: '#1a472a', background: '#eef5ee',
                      borderRadius: '20px', padding: '3px 12px', whiteSpace: 'nowrap',
                    }}>{g.items.length} מתאמנים</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {g.items.map(({ player: p, enrollment }) => {
                      const stInfo = STATUS_TRAINEE[enrollment?.status || 'none']
                      return (
                        <div key={`${p.id}-${enrollment?.activity?.id || 'none'}`} style={{ background: '#fff', borderRadius: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', border: '1px solid #f0f0f0', borderRight: `4px solid ${stInfo.color}`, overflow: 'hidden' }}>
                          {editingId !== p.id ? (
                            <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1.5fr auto auto auto auto', alignItems: 'center', gap: '12px', padding: '16px 20px' }}>
                              <div>
                                <div style={{ fontWeight: '700', fontSize: '15px', color: '#111' }}>{p.name}</div>
                                <div style={{ fontSize: '12px', color: '#aaa', marginTop: '2px' }}>יליד {p.birth_year}</div>
                                {p.notes && <div style={{ fontSize: '11px', color: '#bbb', marginTop: '3px' }}>📝 {p.notes}</div>}
                                {privatePrices[p.id] != null && (
                                  <div style={{ display: 'inline-block', fontSize: '11px', fontWeight: '700', color: '#0e7490', background: '#ecfeff', borderRadius: '20px', padding: '2px 9px', marginTop: '5px' }}>
                                    💰 פרטי: ₪{privatePrices[p.id]} לאימון
                                  </div>
                                )}
                              </div>
                              <div>
                                <div style={{ fontSize: '14px', color: '#444', fontWeight: '500' }}>{p.profile?.full_name || '—'}</div>
                                <div style={{ fontSize: '12px', color: '#aaa' }}>{p.profile?.phone || ''}</div>
                                <div style={{ fontSize: '12px', color: '#aaa' }}>{p.profile?.email || ''}</div>
                              </div>
                              <StatusPill label={stInfo.label} color={stInfo.color} bg={stInfo.bg} />
                              <button onClick={() => toggleProfile(p)} style={{ ...outlineBtn, color: profileOpenId === p.id ? '#fff' : '#1a472a', background: profileOpenId === p.id ? '#1a472a' : '#fff', borderColor: '#1a472a' }}>פרופיל</button>
                              <button onClick={() => startEdit(p)} style={outlineBtn}>עריכה</button>
                              <ActionBtn label="מחק" color="#dc2626" outline onClick={() => deletePlayer(p)} />
                            </div>
                          ) : (
                            <div style={{ padding: '16px 20px', background: '#f9fdf9' }}>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                                <div><label style={labelStyle}>שם מלא</label><input value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} style={inputStyle} /></div>
                                <div><label style={labelStyle}>שנת לידה</label><input type="number" value={editForm.birth_year} onChange={e => setEditForm(f => ({ ...f, birth_year: e.target.value }))} style={inputStyle} /></div>
                                <div><label style={labelStyle}>הערות</label><input value={editForm.notes} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} style={inputStyle} /></div>
                              </div>
                              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                <button onClick={() => setEditingId(null)} style={outlineBtn}>ביטול</button>
                                <button onClick={() => saveEdit(p.id)} style={primaryBtn}>שמור</button>
                              </div>
                            </div>
                          )}
                          {profileOpenId === p.id && (
                            <div style={{ padding: '4px 20px 20px', borderTop: '1px solid #f0f0f0' }}>
                              <div style={{ fontSize: '13px', fontWeight: '700', color: '#0e7490', margin: '14px 0 6px' }}>מחיר אישי לאימון פרטי</div>
                              <div style={{ fontSize: '12px', color: '#888', marginBottom: '8px' }}>
                                מחיר קבוע לאימון עבור {p.name}. חבילה של N אימונים תעלה N כפול המחיר. בלי מחיר אישי — המחיר הרגיל של המשבצת והחבילות.
                              </div>
                              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                                <span style={{ fontWeight: '700', color: '#0e7490' }}>₪</span>
                                <input type="number" min="1" value={priceDraft} onChange={e => setPriceDraft(e.target.value)} placeholder="לדוגמה 150"
                                  style={{ ...inputStyle, width: '130px' }} />
                                <button onClick={() => savePrivatePrice(p.id)} style={primaryBtn}>שמור מחיר</button>
                                {privatePrices[p.id] != null && (
                                  <button onClick={() => clearPrivatePrice(p.id)} style={outlineBtn}>חזרה למחיר הרגיל</button>
                                )}
                              </div>
                              <div style={{ fontSize: '13px', fontWeight: '700', color: '#1a472a', margin: '18px 0 10px' }}>היסטוריית נוכחות</div>
                              {loadingAttendance ? (
                                <p style={{ color: '#bbb', fontSize: '13px', margin: 0 }}>טוען...</p>
                              ) : attendanceHistory.length === 0 ? (
                                <p style={{ color: '#bbb', fontSize: '13px', margin: 0 }}>אין עדיין נתוני נוכחות</p>
                              ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '260px', overflowY: 'auto' }}>
                                  {attendanceHistory.map((a, i) => (
                                    <div key={i} style={{
                                      display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px',
                                      background: a.present ? '#f0fdf4' : '#fef2f2', border: `1px solid ${a.present ? '#bbf7d0' : '#fecaca'}`,
                                      borderRadius: '8px', padding: '8px 12px',
                                    }}>
                                      <span>{a.present ? '✅' : '❌'}</span>
                                      <span style={{ color: '#333', minWidth: '90px' }}>{new Date(a.date).toLocaleDateString('he-IL')}</span>
                                      <span style={{ color: '#888' }}>{a.activity?.name || '—'}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ─── Activities Tab ─── */
function ActivitiesTab() {
  const [activities, setActivities] = useState([])
  const [locations, setLocations] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(null)
  const [error, setError] = useState('')
  const [rosterOpenId, setRosterOpenId] = useState(null)
  const [enrollmentsByActivity, setEnrollmentsByActivity] = useState({})
  const [allPlayers, setAllPlayers] = useState([])
  const [rosterSearch, setRosterSearch] = useState('')
  const [rosterBusy, setRosterBusy] = useState(null)

  useEffect(() => { fetchActivities() }, [])

  async function fetchActivities() {
    setLoading(true)
    const [actRes, locRes, enrollRes, playerRes] = await Promise.all([
      supabase.from('activities').select('*').order('sort_order').order('time'),
      supabase.from('locations').select('*').order('sort_order'),
      supabase.from('enrollments').select('id, activity_id, player:players(id, name, birth_year)').eq('status', 'active'),
      supabase.from('players').select('id, name, birth_year, user_id').order('name'),
    ])
    if (actRes.data) setActivities(actRes.data)
    if (locRes.data) setLocations(locRes.data)
    if (enrollRes.data) {
      const map = {}
      enrollRes.data.forEach(e => {
        if (!map[e.activity_id]) map[e.activity_id] = []
        map[e.activity_id].push(e)
      })
      setEnrollmentsByActivity(map)
    }
    if (playerRes.data) setAllPlayers(playerRes.data)
    setLoading(false)
  }

  function toggleRoster(activityId) {
    setRosterOpenId(prev => prev === activityId ? null : activityId)
    setRosterSearch('')
  }

  async function addPlayerToRoster(activityId, playerId) {
    setRosterBusy(playerId)
    const player = allPlayers.find(p => p.id === playerId)
    const { data: existing } = await supabase.from('enrollments').select('id, status').eq('activity_id', activityId).eq('player_id', playerId).maybeSingle()
    if (existing) {
      if (existing.status !== 'active') await supabase.from('enrollments').update({ status: 'active' }).eq('id', existing.id)
    } else {
      await supabase.from('enrollments').insert({ activity_id: activityId, player_id: playerId, user_id: player?.user_id || null, status: 'active' })
    }
    const { data } = await supabase.from('enrollments').select('id, activity_id, player:players(id, name, birth_year)').eq('activity_id', activityId).eq('status', 'active')
    if (data) setEnrollmentsByActivity(prev => ({ ...prev, [activityId]: data }))
    setRosterBusy(null)
  }

  async function removeFromRoster(activityId, enrollment) {
    if (!window.confirm(`להוציא את ${enrollment.player?.name} מהחוג?`)) return
    setRosterBusy(enrollment.id)
    await supabase.from('enrollments').delete().eq('id', enrollment.id)
    setEnrollmentsByActivity(prev => ({ ...prev, [activityId]: (prev[activityId] || []).filter(e => e.id !== enrollment.id) }))
    setRosterBusy(null)
  }

  function toggleDay(day) {
    setForm(f => ({ ...f, days_of_week: f.days_of_week.includes(day) ? f.days_of_week.filter(d => d !== day) : [...f.days_of_week, day] }))
  }

  async function moveActivity(id, dir) {
    const idx = activities.findIndex(a => a.id === id)
    const swapIdx = idx + dir
    if (swapIdx < 0 || swapIdx >= activities.length) return
    const a = activities[idx], b = activities[swapIdx]
    await Promise.all([
      supabase.from('activities').update({ sort_order: b.sort_order }).eq('id', a.id),
      supabase.from('activities').update({ sort_order: a.sort_order }).eq('id', b.id),
    ])
    await fetchActivities()
  }

  function openNew() { setForm(EMPTY_FORM); setEditing('new'); setError('') }
  function openEdit(a) {
    setForm({
      name: a.name || '', description: a.description || '',
      days_of_week: a.days_of_week?.length ? a.days_of_week : (a.day_of_week ? [a.day_of_week] : []),
      age_group: a.age_group || '', location_id: a.location_id || '',
      time: a.time || '', price: a.price != null ? String(a.price) : '', max_students: a.max_students != null ? String(a.max_students) : '', payment_link: a.payment_link || '', image_url: a.image_url || '',
    })
    setEditing(a); setError('')
  }
  function closeForm() { setEditing(null); setError('') }
  function handleChange(e) { setForm(f => ({ ...f, [e.target.name]: e.target.value })) }

  async function handleSave(e) {
    e.preventDefault()
    setError('')
    if (!form.name.trim()) { setError('יש להזין שם חוג'); return }
    if (form.days_of_week.length === 0) { setError('יש לבחור לפחות יום אחד'); return }
    if (!form.time.trim()) { setError('יש להזין שעה'); return }
    if (!form.price || isNaN(Number(form.price))) { setError('יש להזין מחיר תקין'); return }
    setSaving(true)
    const payload = {
      name: form.name.trim(), description: form.description.trim() || null,
      days_of_week: form.days_of_week, day_of_week: form.days_of_week[0] || null,
      age_group: form.age_group.trim() || null, location_id: form.location_id || null,
      time: form.time.trim(), price: Number(form.price), max_students: form.max_students ? Number(form.max_students) : null, payment_link: form.payment_link.trim() || null, image_url: form.image_url.trim() || null,
    }
    const maxOrder = activities.length ? Math.max(...activities.map(a => a.sort_order || 0)) : 0
    const res = editing === 'new' ? await supabase.from('activities').insert({ ...payload, sort_order: maxOrder + 1 }) : await supabase.from('activities').update(payload).eq('id', editing.id)
    if (res.error) { setError('שגיאה בשמירה') } else { await fetchActivities(); closeForm() }
    setSaving(false)
  }

  async function handleDelete(a) {
    if (!window.confirm(`למחוק את "${a.name}"?`)) return
    setDeleting(a.id)
    await supabase.from('activities').delete().eq('id', a.id)
    setActivities(prev => prev.filter(x => x.id !== a.id))
    setDeleting(null)
  }

  if (loading) return <LoadingSpinner />

  return (
    <div>
      <SectionHeader title="ניהול חוגים" action={{ label: '+ חוג חדש', onClick: openNew }} />

      {editing && (
        <div style={{ background: '#fff', border: '1px solid #e8ece8', borderRadius: '16px', padding: '24px', marginBottom: '24px', boxShadow: '0 4px 16px rgba(26,71,42,0.08)' }}>
          <div style={{ fontWeight: '700', fontSize: '16px', color: '#1a472a', marginBottom: '20px' }}>
            {editing === 'new' ? 'חוג חדש' : `עריכה: ${editing.name}`}
          </div>
          <form onSubmit={handleSave} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div style={{ gridColumn: '1 / -1' }}><label style={labelStyle}>שם החוג *</label><input name="name" value={form.name} onChange={handleChange} placeholder="טניס למתחילים" style={inputStyle} /></div>
            <div style={{ gridColumn: '1 / -1' }}><label style={labelStyle}>תיאור</label><input name="description" value={form.description} onChange={handleChange} placeholder="תיאור קצר" style={inputStyle} /></div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>ימים בשבוע * (אפשר לבחור כמה)</label>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {DAYS_ORDER.map(d => {
                  const active = form.days_of_week.includes(d)
                  return (
                    <button key={d} type="button" onClick={() => toggleDay(d)} style={{
                      background: active ? '#1a472a' : '#fff', color: active ? '#fff' : '#555',
                      border: `1px solid ${active ? '#1a472a' : '#ddd'}`, borderRadius: '20px',
                      padding: '7px 16px', cursor: 'pointer', fontSize: '13px', fontWeight: active ? '700' : '400',
                    }}>{DAYS_HE[d]}</button>
                  )
                })}
              </div>
            </div>
            <div>
              <label style={labelStyle}>מיקום</label>
              <select name="location_id" value={form.location_id} onChange={handleChange} style={inputStyle}>
                <option value="">— ללא מיקום —</option>
                {locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
            <div><label style={labelStyle}>שעה *</label><input name="time" value={form.time} onChange={handleChange} placeholder="17:00" style={inputStyle} /></div>
            <div><label style={labelStyle}>קבוצת גיל</label><input name="age_group" value={form.age_group} onChange={handleChange} placeholder="8-12 / מבוגרים" style={inputStyle} /></div>
            <div><label style={labelStyle}>מחיר לחודש (₪) *</label><input name="price" value={form.price} onChange={handleChange} type="number" min="0" placeholder="300" style={inputStyle} /></div>
            <div><label style={labelStyle}>מקסימום תלמידים</label><input name="max_students" value={form.max_students} onChange={handleChange} type="number" min="1" placeholder="10" style={inputStyle} /></div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>קישור לתשלום</label>
              <input name="payment_link" value={form.payment_link} onChange={handleChange} placeholder="https://..." style={inputStyle} />
              <div style={{ fontSize: '12px', color: '#aaa', marginTop: '4px' }}>ריק = קישור כללי של האקדמיה</div>
            </div>
            {error && <div style={{ gridColumn: '1 / -1', background: '#fee2e2', color: '#dc2626', padding: '10px 14px', borderRadius: '10px', fontSize: '13px' }}>{error}</div>}
            <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button type="button" onClick={closeForm} style={outlineBtn}>ביטול</button>
              <button type="submit" disabled={saving} style={{ ...primaryBtn, opacity: saving ? 0.6 : 1 }}>{saving ? 'שומר...' : 'שמור'}</button>
            </div>
          </form>
        </div>
      )}

      {activities.length === 0 ? (
        <EmptyState text='אין חוגים עדיין — לחץ "+ חוג חדש" להתחיל' />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {activities.map(a => {
            const roster = enrollmentsByActivity[a.id] || []
            const rosterOpen = rosterOpenId === a.id
            const enrolledIds = new Set(roster.map(e => e.player?.id))
            const addable = allPlayers.filter(p => !enrolledIds.has(p.id) && (!rosterSearch || p.name.includes(rosterSearch)))
            return (
              <div key={a.id} style={{ background: '#fff', borderRadius: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', border: '1px solid #f0f0f0', borderRight: '4px solid #1a472a', overflow: 'hidden' }}>
                <div style={{ padding: '18px 22px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: '700', fontSize: '16px', color: '#111' }}>{a.name}</div>
                    {a.description && <div style={{ fontSize: '13px', color: '#888', marginTop: '2px' }}>{a.description}</div>}
                  </div>
                  <div style={{ fontSize: '13px', color: '#555', minWidth: '180px' }}>
                    <div style={{ fontWeight: '500' }}>📅 {formatDays(a)} · 🕐 {a.time}{a.age_group ? ` · 🎯 ${a.age_group}` : ''}</div>
                    <div style={{ marginTop: '3px', color: '#888' }}>
                      💰 ₪{a.price} לחודש{a.max_students ? ` · 👥 עד ${a.max_students}` : ''}
                      {a.location_id && locations.find(l => l.id === a.location_id) ? ` · 📍 ${locations.find(l => l.id === a.location_id).name}` : ''}
                    </div>
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: '600', color: a.payment_link ? '#16a34a' : '#ccc' }}>
                    {a.payment_link ? '🔗 קישור תשלום' : '🔗 ללא קישור'}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    <button onClick={() => moveActivity(a.id, -1)} disabled={activities.indexOf(a) === 0} style={{ background: '#f5f5f5', border: 'none', borderRadius: '5px', padding: '3px 8px', cursor: 'pointer', fontSize: '11px', opacity: activities.indexOf(a) === 0 ? 0.3 : 1 }}>▲</button>
                    <button onClick={() => moveActivity(a.id, 1)} disabled={activities.indexOf(a) === activities.length - 1} style={{ background: '#f5f5f5', border: 'none', borderRadius: '5px', padding: '3px 8px', cursor: 'pointer', fontSize: '11px', opacity: activities.indexOf(a) === activities.length - 1 ? 0.3 : 1 }}>▼</button>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={() => toggleRoster(a.id)} style={{
                      ...outlineBtn, color: rosterOpen ? '#fff' : '#1a472a', borderColor: '#1a472a',
                      background: rosterOpen ? '#1a472a' : '#fff', fontWeight: '700',
                    }}>👥 מי רשום ({roster.length})</button>
                    <button onClick={() => openEdit(a)} style={outlineBtn}>עריכה</button>
                    <button onClick={() => handleDelete(a)} disabled={deleting === a.id} style={{ ...outlineBtn, color: '#dc2626', borderColor: '#dc2626', opacity: deleting === a.id ? 0.5 : 1 }}>מחיקה</button>
                  </div>
                </div>

                {rosterOpen && (
                  <div style={{ borderTop: '1px solid #f0f0f0', background: '#f9fdf9', padding: '18px 22px' }}>
                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#1a472a', marginBottom: '10px' }}>רשומים לחוג</div>
                    {roster.length === 0 ? (
                      <p style={{ color: '#bbb', fontSize: '13px', margin: '0 0 14px' }}>אין תלמידים רשומים</p>
                    ) : (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
                        {roster.map(e => (
                          <div key={e.id} style={{
                            display: 'flex', alignItems: 'center', gap: '8px', background: '#fff',
                            border: '1px solid #ddd', borderRadius: '20px', padding: '6px 8px 6px 14px', fontSize: '13px',
                          }}>
                            <span style={{ fontWeight: '600', color: '#333' }}>{e.player?.name}</span>
                            <button onClick={() => removeFromRoster(a.id, e)} disabled={rosterBusy === e.id} style={{
                              background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: '50%',
                              width: '22px', height: '22px', cursor: 'pointer', fontSize: '12px', fontWeight: '700',
                              opacity: rosterBusy === e.id ? 0.5 : 1,
                            }}>✕</button>
                          </div>
                        ))}
                      </div>
                    )}
                    <div style={{ fontSize: '12px', fontWeight: '700', color: '#555', marginBottom: '8px' }}>+ הוסף מתאמן</div>
                    <input value={rosterSearch} onChange={e => setRosterSearch(e.target.value)} placeholder="חיפוש שם..." style={{ ...inputStyle, fontSize: '14px', marginBottom: '8px' }} />
                    <div style={{ maxHeight: '160px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {addable.map(p => (
                        <button key={p.id} onClick={() => addPlayerToRoster(a.id, p.id)} disabled={rosterBusy === p.id} style={{
                          display: 'flex', alignItems: 'center', gap: '8px', background: '#f0f7f0', border: '1px solid #c5ddc5',
                          borderRadius: '10px', padding: '10px 12px', cursor: 'pointer', textAlign: 'right', width: '100%',
                          color: '#1a472a', fontWeight: '600', fontSize: '14px', opacity: rosterBusy === p.id ? 0.6 : 1,
                        }}>
                          <span>+</span>
                          <span>{p.name}</span>
                        </button>
                      ))}
                      {addable.length === 0 && (
                        <p style={{ color: '#bbb', fontSize: '13px', textAlign: 'center', margin: '8px 0' }}>כל המתאמנים כבר רשומים</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

/* ─── Shared styles ─── */
const labelStyle = { display: 'block', marginBottom: '6px', fontSize: '13px', color: '#555', fontWeight: '600' }
const inputStyle = { width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #e0e7e0', fontSize: '14px', boxSizing: 'border-box', background: '#fff', outline: 'none' }
const primaryBtn = { background: '#1a472a', color: '#fff', border: 'none', borderRadius: '10px', padding: '9px 20px', cursor: 'pointer', fontSize: '14px', fontWeight: '600' }
const outlineBtn = { background: '#fff', color: '#444', border: '1px solid #ddd', borderRadius: '10px', padding: '8px 16px', cursor: 'pointer', fontSize: '13px', fontWeight: '500' }

/* ─── Calendar Tab ─── */
// Programs that can cover a private lesson so the trainee doesn't pay for it himself.
const PRIVATE_PROGRAMS = ['מהשטח למגרש', 'שיקומי', 'Move']

const EMPTY_INVITE_FORM = { name: '', phone: '', slot_date: '', time: '', duration_minutes: '45', price: '200', location_id: '', notes: '' }

function toIntlPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '')
  if (digits.startsWith('972')) return digits
  if (digits.startsWith('0')) return `972${digits.slice(1)}`
  return digits
}

// How many calendar weeks (Sunday-based) a date is from the current week.
function weeksFromToday(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number)
  const sundayOf = date => new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay())
  return Math.round((sundayOf(new Date(y, m - 1, d)) - sundayOf(new Date())) / (7 * 24 * 60 * 60 * 1000))
}

function payLinkFor(bookingId) {
  return `${window.location.origin}/pay/${bookingId}`
}

function inviteMessage({ name, slotDate, time, duration, location, price, link }) {
  const when = new Date(slotDate).toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'numeric' })
  const details = `${when} בשעה ${formatTimeRange(time, duration)}${location ? `\n📍 ${location}` : ''}\nמחיר: ₪${price}`
  return slotDate <= formatDateISO(new Date())
    ? `היי, מצרף קישור לתשלום על האימון הפרטי של ${name} 🎾\n${details}\nלתשלום: ${link}`
    : `היי ${name}, הוזמנת לאימון טניס פרטי עם בועז 🎾\n${details}\nלתשלום ואישור האימון: ${link}`
}

// A trainee's weekly private lesson: a recurring event titled this way.
// "אימון פרטי — שם" asks the one trainee in its list for payment; a title that
// goes on with a program, e.g. "אימון פרטי — שם · שיקומי · ₪200", records the
// lesson for that program instead (the trainee needs no site account). Program
// and price are not shown in the calendar.
const isFixedLesson = ev => ev.is_recurring && ev.title.startsWith('אימון פרטי')

const eventTitle = ev => isFixedLesson(ev) ? `אימון פרטי — ${fixedLessonDetails(ev.title).name}` : ev.title

function fixedLessonDetails(title) {
  const [name, ...tags] = title.replace(/^אימון פרטי\s*—\s*/, '').split('·').map(t => t.trim())
  return {
    name,
    program: PRIVATE_PROGRAMS.find(p => tags.includes(p)) || null,
    price: Number(tags.find(t => t.startsWith('₪'))?.slice(1)) || null,
  }
}

// Sends the payment message from the admin's own phone: WhatsApp / SMS open
// with the text already filled in, so there's no SMS provider to pay for.
function ShareLinkButtons({ phone, message }) {
  const [copied, setCopied] = useState(false)
  const intl = toIntlPhone(phone)
  const btn = { flex: 1, textAlign: 'center', textDecoration: 'none', border: 'none', borderRadius: '10px', padding: '9px 6px', cursor: 'pointer', fontSize: '13px', fontWeight: '700' }
  async function copy() {
    try { await navigator.clipboard.writeText(message); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { window.prompt('העתק את ההודעה:', message) }
  }
  return (
    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
      {intl && <a href={`https://wa.me/${intl}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer" style={{ ...btn, background: '#16a34a', color: '#fff' }}>וואטסאפ</a>}
      {intl && <a href={`sms:+${intl}?&body=${encodeURIComponent(message)}`} style={{ ...btn, background: '#0e7490', color: '#fff' }}>SMS</a>}
      <button type="button" onClick={copy} style={{ ...btn, background: '#fff', color: '#444', border: '1px solid #ddd' }}>{copied ? 'הועתק ✓' : 'העתק הודעה'}</button>
    </div>
  )
}

const EMPTY_EVENT_FORM = { title: '', description: '', is_recurring: false, day_of_week: 'sunday', event_date: '', time: '' }
const EMPTY_SLOT_FORM = { slot_date: '', time: '', duration_minutes: '45', price: '200', location_id: '', payment_link: '', notes: '' }
const STATUS_EVENT = {
  scheduled: { label: 'מתוכנן',    color: '#d97706', bg: '#fef3c7' },
  completed: { label: 'בוצע ✓',    color: '#16a34a', bg: '#dcfce7' },
  cancelled: { label: 'לא התקיים', color: '#dc2626', bg: '#fee2e2' },
}

function eventFormFromData(ev) {
  return { title: ev.title || '', description: ev.description || '', is_recurring: ev.is_recurring || false, day_of_week: ev.day_of_week || 'sunday', event_date: ev.event_date || '', time: ev.time || '' }
}

function CalendarTab({ seed, onSeedUsed }) {
  const [viewMode, setViewMode] = useState('week')
  const [weekOffset, setWeekOffset] = useState(0)
  const [monthOffset, setMonthOffset] = useState(0)
  const [activities, setActivities] = useState([])
  const [adminEvents, setAdminEvents] = useState([])
  const [allPlayers, setAllPlayers] = useState([])
  const [trialSignups, setTrialSignups] = useState([])
  const [enrollCounts, setEnrollCounts] = useState({})
  const [privateSlots, setPrivateSlots] = useState([])
  const [slotNames, setSlotNames] = useState({})
  const [billingLesson, setBillingLesson] = useState(false)
  const [locations, setLocations] = useState([])
  const [showSlotForm, setShowSlotForm] = useState(false)
  const [slotForm, setSlotForm] = useState(EMPTY_SLOT_FORM)
  const [savingSlot, setSavingSlot] = useState(false)
  const [showInviteForm, setShowInviteForm] = useState(false)
  const [inviteForm, setInviteForm] = useState(EMPTY_INVITE_FORM)
  const [inviteProgram, setInviteProgram] = useState('')
  const [inviteMode, setInviteMode] = useState('send') // 'send' = invite + payment link, 'manual' = record only
  const [invitePlayer, setInvitePlayer] = useState(null)
  const [inviteAccount, setInviteAccount] = useState(null) // a site account with no player yet
  const [allProfiles, setAllProfiles] = useState([])
  const [invitePlayerSearch, setInvitePlayerSearch] = useState('')
  const [savingInvite, setSavingInvite] = useState(false)
  const [inviteResult, setInviteResult] = useState(null)
  const [deletingSlot, setDeletingSlot] = useState(false)
  const [slotBooking, setSlotBooking] = useState(null)
  const [loadingSlotBooking, setLoadingSlotBooking] = useState(false)
  const [confirmingBooking, setConfirmingBooking] = useState(false)
  const [newBookingPaymentMethod, setNewBookingPaymentMethod] = useState('immediate')
  const [newBookingProgram, setNewBookingProgram] = useState('')
  const [addingSlotPlayer, setAddingSlotPlayer] = useState(false)
  const [savingTrialAttendance, setSavingTrialAttendance] = useState(false)
  const [showAddPerson, setShowAddPerson] = useState(false)
  const [walkInName, setWalkInName] = useState('')
  const [walkInNotes, setWalkInNotes] = useState('')
  const [addingWalkIn, setAddingWalkIn] = useState(false)
  const [selected, setSelected] = useState(null)
  const [enrollments, setEnrollments] = useState([])
  const [attendance, setAttendance] = useState({})
  const [otherDayEnrollments, setOtherDayEnrollments] = useState([])
  const [extraDayPastCounts, setExtraDayPastCounts] = useState({})
  const [saving, setSaving] = useState(false)
  const [loadingSession, setLoadingSession] = useState(false)
  const [activitySession, setActivitySession] = useState({ status: 'scheduled', notes: '' })
  const [savingSession, setSavingSession] = useState(false)
const [addPlayerSearch, setAddPlayerSearch] = useState('')
  const [addingPlayer, setAddingPlayer] = useState(false)
  const [eventNotes, setEventNotes] = useState('')
  const [eventStatus, setEventStatus] = useState('scheduled')
  const [savingEvent, setSavingEvent] = useState(false)
  const [showDeleteOptions, setShowDeleteOptions] = useState(false)
  const [deletingEvent, setDeletingEvent] = useState(false)
  const [eventPlayerMap, setEventPlayerMap] = useState({})
  const [loadingEventPlayers, setLoadingEventPlayers] = useState(false)
  const [savingEventPlayers, setSavingEventPlayers] = useState(false)
  const [playerSearch, setPlayerSearch] = useState('')
  const [eventRoster, setEventRoster] = useState(new Set())
  const [rosterForm, setRosterForm] = useState({})
  const [rosterSearch, setRosterSearch] = useState('')
  const [showEventForm, setShowEventForm] = useState(false)
  const [editingEvent, setEditingEvent] = useState(null)
  const [eventForm, setEventForm] = useState(EMPTY_EVENT_FORM)
  const [closedDays, setClosedDays] = useState({})
  const [closingDay, setClosingDay] = useState(false)
  const [closingDayFor, setClosingDayFor] = useState(null)
  const [closeDayReason, setCloseDayReason] = useState('')

  useEffect(() => { fetchAll() }, [])

  // Coming from "invite to a private lesson" on someone in the trainees tab.
  useEffect(() => {
    if (!seed) return
    openInviteForm()
    pickInviteAccount(seed)
    onSeedUsed?.()
  }, [])

  async function fetchAll() {
    const [actRes, evRes, playerRes, trialRes, enrollRes, slotRes, locRes, closedRes, profileRes, bookedRes] = await Promise.all([
      supabase.from('activities').select('*'),
      supabase.from('admin_events').select('*').order('created_at'),
      supabase.from('players').select('id, name, birth_year, user_id').order('name'),
      supabase.from('trial_signups').select('*').order('time_slot'),
      supabase.from('enrollments').select('activity_id, status').in('status', ['active', 'pending']),
      supabase.from('private_slots').select('*').neq('status', 'cancelled'),
      supabase.from('locations').select('*').order('sort_order'),
      supabase.from('closed_days').select('*'),
      supabase.from('profiles').select('id, full_name, phone, email, role, created_at'),
      supabase.from('private_slot_bookings').select('slot_id, guest_name, player:players(name)').neq('status', 'cancelled'),
    ])
    if (bookedRes.data) setSlotNames(Object.fromEntries(bookedRes.data.map(b => [b.slot_id, b.player?.name || b.guest_name])))
    if (profileRes.data) setAllProfiles(profileRes.data)
    if (actRes.data) setActivities(actRes.data)
    if (evRes.data) setAdminEvents(evRes.data)
    if (playerRes.data) setAllPlayers(playerRes.data)
    if (trialRes.data) setTrialSignups(trialRes.data)
    if (slotRes.data) setPrivateSlots(slotRes.data)
    if (locRes.data) setLocations(locRes.data)
    if (closedRes.data) {
      const map = {}
      closedRes.data.forEach(c => { map[c.date] = c.reason || '' })
      setClosedDays(map)
    }
    if (enrollRes.data) {
      const counts = {}
      enrollRes.data.forEach(e => {
        if (!counts[e.activity_id]) counts[e.activity_id] = { active: 0, pending: 0 }
        counts[e.activity_id][e.status]++
      })
      setEnrollCounts(counts)
    }
  }

  async function closeDay(date, reason) {
    const dateStr = formatDate(date)
    const dayKey = DAYS_ORDER[date.getDay()]
    reason = reason.trim() || 'חופשה'
    setClosingDay(true)
    await supabase.from('closed_days').upsert({ date: dateStr, reason })
    const dayActivities = activities.filter(a => !a.parent_activity_id && (a.days_of_week?.length ? a.days_of_week : [a.day_of_week]).includes(dayKey))
    if (dayActivities.length) {
      await supabase.from('activity_sessions').upsert(
        dayActivities.map(a => ({ activity_id: a.id, session_date: dateStr, status: 'cancelled', notes: reason })),
        { onConflict: 'activity_id,session_date' }
      )
    }
    await supabase.from('private_slots').update({ status: 'cancelled' }).eq('slot_date', dateStr).eq('status', 'open')
    setClosedDays(prev => ({ ...prev, [dateStr]: reason }))
    setPrivateSlots(prev => prev.filter(s => s.slot_date !== dateStr))
    setClosingDayFor(null); setCloseDayReason('')
    setClosingDay(false)
  }

  async function reopenDay(date) {
    const dateStr = formatDate(date)
    if (!window.confirm('לפתוח מחדש את היום? זה רק יאפשר יצירת משבצות אימון פרטי חדשות בתאריך זה — שיעורים ומשבצות שכבר בוטלו לא ישוחזרו אוטומטית.')) return
    setClosingDay(true)
    await supabase.from('closed_days').delete().eq('date', dateStr)
    setClosedDays(prev => { const next = { ...prev }; delete next[dateStr]; return next })
    setClosingDay(false)
  }

  function formatDate(date) { return formatDateISO(date) }

  // Some places get their own color in the calendar (Givat Zeev is taught by another coach).
  const PLACE_COLORS = {
    'גבעת זאב': { main: '#be185d', soft: '#fdf2f8', border: '#fbcfe8' },
    'עמינדב': { main: '#1d4ed8', soft: '#eff6ff', border: '#bfdbfe' },
  }
  const placeColors = item => PLACE_COLORS[locations.find(l => l.id === item.location_id)?.name]
  const activityColors = a => placeColors(a) || { main: '#1a472a', soft: '#f0f7f0', border: '#c5ddc5' }
  const slotColors = slot => placeColors(slot) || { main: '#0e7490', soft: '#ecfeff', border: '#a5f3fc' }
  // A weekly private lesson is colored like a private lesson, not like a personal
  // event; so is any event at a place that has its own color.
  const eventColors = ev => isFixedLesson(ev) || PLACE_COLORS[ev.description]
    ? slotColors({ location_id: locations.find(l => l.name === ev.description)?.id })
    : { main: '#7c3aed', soft: '#f5f3ff', border: '#ddd9fe' }

  function startMinutes(timeStr) {
    const m = timeStr?.match(/(\d{1,2}):(\d{2})/)
    return m ? Number(m[1]) * 60 + Number(m[2]) : Infinity
  }
  function isToday(date) { return formatDate(date) === formatDate(new Date()) }

  function getWeekDays() {
    const today = new Date()
    const sunday = new Date(today)
    sunday.setDate(today.getDate() - today.getDay() + weekOffset * 7)
    return DAYS_ORDER.map((key, i) => {
      const d = new Date(sunday)
      d.setDate(sunday.getDate() + i)
      return { key, date: d }
    })
  }

  function getMonthBase() {
    const today = new Date()
    return new Date(today.getFullYear(), today.getMonth() + monthOffset, 1)
  }

  function getMonthDays() {
    const base = getMonthBase()
    const year = base.getFullYear(), month = base.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const startDow = firstDay.getDay()
    const days = []
    for (let i = startDow - 1; i >= 0; i--) {
      const d = new Date(firstDay); d.setDate(d.getDate() - (i + 1)); days.push({ date: d, inMonth: false })
    }
    for (let i = 1; i <= lastDay.getDate(); i++) days.push({ date: new Date(year, month, i), inMonth: true })
    const remaining = (7 - days.length % 7) % 7
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(lastDay); d.setDate(lastDay.getDate() + i); days.push({ date: d, inMonth: false })
    }
    const weeks = []
    for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7))
    return weeks
  }

  const weekDays = getWeekDays()
  const weekLabel = (() => {
    const s = weekDays[0].date, e = weekDays[6].date
    return `${s.toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' })} – ${e.toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric', year: 'numeric' })}`
  })()

  function getEventsForDay(dayKey, date) {
    const dateStr = formatDate(date)
    return adminEvents.filter(ev => {
      if (ev.end_date && dateStr > ev.end_date) return false
      // A weekly lesson shows from the start of the month it was set up, so
      // arrivals can be filled in after the fact, and gives way to the real
      // lesson once that date's is recorded.
      if (isFixedLesson(ev) && (dateStr < `${ev.created_at.slice(0, 7)}-01`
        || privateSlots.some(sl => sl.slot_date === dateStr && startMinutes(sl.time) === startMinutes(ev.time)))) return false
      return (ev.is_recurring && ev.day_of_week === dayKey) || (!ev.is_recurring && ev.event_date === dateStr)
    })
  }

  // A 2x/week activity and its same-day single-day variant (see the track
  // picker in Register.jsx) are the same physical session — merge their
  // rosters/attendance for this specific weekday so admin sees one combined
  // slot instead of two separate calendar cards to check.
  function getCombinedActivityIdsForDay(activity, date) {
    const dayKey = DAYS_ORDER[date.getDay()]
    const variantIds = activities
      .filter(a => a.parent_activity_id === activity.id && (a.days_of_week || []).includes(dayKey))
      .map(a => a.id)
    return [activity.id, ...variantIds]
  }

  // Everyone who attends this slot on this specific weekday: the twice-a-week
  // registrants (registered on the main class) plus the once-a-week ones
  // registered to this weekday's single-day variant.
  function getSlotCounts(activity, date) {
    const ids = getCombinedActivityIdsForDay(activity, date)
    const count = id => { const c = enrollCounts[id]; return c ? c.active + c.pending : 0 }
    const runsTwice = (activity.days_of_week?.length || 0) >= 2
    const main = count(ids[0])
    const variants = ids.slice(1).reduce((n, id) => n + count(id), 0)
    const twice = runsTwice ? main : 0
    const once = runsTwice ? variants : main + variants
    const pending = ids.reduce((n, id) => n + (enrollCounts[id]?.pending || 0), 0)
    return { total: twice + once, twice, once, pending }
  }

  async function openActivity(activity, date) {
    const combinedIds = getCombinedActivityIdsForDay(activity, date)
    setSelected({ type: 'activity', data: activity, date, combinedIds })
    setShowEventForm(false); setAddPlayerSearch(''); setShowAddPerson(false)
    setLoadingSession(true); setEnrollments([]); setAttendance({})
    setOtherDayEnrollments([]); setExtraDayPastCounts({})
    setActivitySession({ status: 'scheduled', notes: '' })
    const dateStr = formatDate(date)
    const dayKey = DAYS_ORDER[date.getDay()]
    // People registered only for this class's *other* weekday (single-day
    // variants) — listed separately so admin can track who shows up on a day
    // they didn't sign up for.
    const otherDayVariantIds = activities
      .filter(a => a.parent_activity_id === activity.id && !(a.days_of_week?.length ? a.days_of_week : [a.day_of_week]).includes(dayKey))
      .map(a => a.id)
    const [enrollRes, attendRes, sessionRes, otherRes] = await Promise.all([
      supabase.from('enrollments').select('activity_id, player_id, status, player:players(id, name, birth_year)').in('activity_id', combinedIds).in('status', ['active', 'pending']),
      supabase.from('attendance').select('player_id, present').in('activity_id', combinedIds).eq('date', dateStr),
      supabase.from('activity_sessions').select('status, notes').eq('activity_id', activity.id).eq('session_date', dateStr).maybeSingle(),
      otherDayVariantIds.length
        ? supabase.from('enrollments').select('activity_id, player_id, status, player:players(id, name, birth_year)').in('activity_id', otherDayVariantIds).in('status', ['active', 'pending'])
        : Promise.resolve({ data: [] }),
    ])
    if (enrollRes.data) setEnrollments(enrollRes.data)
    if (attendRes.data) { const map = {}; attendRes.data.forEach(r => { map[r.player_id] = r.present }); setAttendance(map) }
    if (sessionRes.data) setActivitySession({ status: sessionRes.data.status || 'scheduled', notes: sessionRes.data.notes || '' })

    const enrolledHere = new Set((enrollRes.data || []).map(e => e.player_id))
    const seen = new Set()
    const otherOnly = (otherRes.data || []).filter(e => {
      if (enrolledHere.has(e.player_id) || seen.has(e.player_id)) return false
      seen.add(e.player_id)
      return true
    })
    setOtherDayEnrollments(otherOnly)
    if (otherOnly.length) {
      const { data: pastRows } = await supabase.from('attendance').select('player_id')
        .in('activity_id', combinedIds).in('player_id', otherOnly.map(e => e.player_id)).eq('present', true).neq('date', dateStr)
      const counts = {}
      pastRows?.forEach(r => { counts[r.player_id] = (counts[r.player_id] || 0) + 1 })
      setExtraDayPastCounts(counts)
    }
    setLoadingSession(false)
  }

  function getTrialSlotsForDay(date) {
    const dateStr = formatDate(date)
    const bySlot = {}
    trialSignups.filter(t => t.lesson_date === dateStr).forEach(t => {
      if (!bySlot[t.time_slot]) bySlot[t.time_slot] = { time_slot: t.time_slot, age_group: t.age_group, signups: [] }
      bySlot[t.time_slot].signups.push(t)
    })
    return Object.values(bySlot).sort((a, b) => a.time_slot.localeCompare(b.time_slot))
  }

  function openTrialSlot(slot, date) {
    setSelected({ type: 'trial', data: slot, date })
    setShowEventForm(false); setShowDeleteOptions(false); setShowAddPerson(false)
    setWalkInName(''); setWalkInNotes('')
  }

  function updateTrialSignupLocal(signupId, patch) {
    setSelected(prev => ({
      ...prev,
      data: { ...prev.data, signups: prev.data.signups.map(s => s.id === signupId ? { ...s, ...patch } : s) },
    }))
    setTrialSignups(prev => prev.map(s => s.id === signupId ? { ...s, ...patch } : s))
  }

  async function toggleTrialAttendance(signupId) {
    const signup = selected.data.signups.find(s => s.id === signupId)
    const newVal = signup.attended === true ? false : true
    updateTrialSignupLocal(signupId, { attended: newVal })
    setSavingTrialAttendance(true)
    await supabase.from('trial_signups').update({ attended: newVal }).eq('id', signupId)
    setSavingTrialAttendance(false)
  }

  async function saveTrialAttendanceNote(signupId, note) {
    updateTrialSignupLocal(signupId, { attendance_note: note })
    await supabase.from('trial_signups').update({ attendance_note: note || null }).eq('id', signupId)
  }

  async function deleteTrialSignup(signupId, name) {
    if (!window.confirm(`להסיר את ${name || 'הנרשם/ת'} משיעור הניסיון?`)) return
    setTrialSignups(prev => prev.filter(s => s.id !== signupId))
    setSelected(prev => ({ ...prev, data: { ...prev.data, signups: prev.data.signups.filter(s => s.id !== signupId) } }))
    await supabase.from('trial_signups').delete().eq('id', signupId)
  }

  async function addWalkInTrial() {
    if (!walkInName.trim()) return
    setAddingWalkIn(true)
    const { data, error } = await supabase.from('trial_signups').insert({
      full_name: walkInName.trim(),
      phone: 'לעדכן',
      lesson_date: formatDate(selected.date),
      time_slot: selected.data.time_slot,
      age_group: selected.data.age_group,
      child_notes: walkInNotes.trim() || null,
    }).select().single()
    if (!error && data) {
      setTrialSignups(prev => [...prev, data])
      setSelected(prev => ({ ...prev, data: { ...prev.data, signups: [...prev.data.signups, data] } }))
      setWalkInName(''); setWalkInNotes('')
    }
    setAddingWalkIn(false)
  }

  async function openAdminEvent(ev, date) {
    setSelected({ type: 'event', data: ev, date })
    setShowEventForm(false); setShowDeleteOptions(false); setShowAddPerson(false)
    setEventNotes(ev.notes || ''); setEventStatus(ev.status || 'scheduled')
    setLoadingEventPlayers(true)
    const [rosterRes, attendRes] = await Promise.all([
      supabase.from('admin_event_roster').select('player_id').eq('event_id', ev.id),
      supabase.from('admin_event_players').select('player_id, present').eq('event_id', ev.id).eq('event_date', formatDate(date)),
    ])
    setEventRoster(new Set((rosterRes.data || []).map(r => r.player_id)))
    const map = {}; if (attendRes.data) attendRes.data.forEach(r => { map[r.player_id] = r.present }); setEventPlayerMap(map)
    setLoadingEventPlayers(false)
  }

  async function toggleAttendance(playerId) {
    const dateStr = formatDate(selected.date)
    const newVal = attendance[playerId] === undefined ? true : !attendance[playerId]
    setAttendance(prev => ({ ...prev, [playerId]: newVal }))
    const activityId = enrollments.find(e => e.player_id === playerId)?.activity_id || selected.data.id
    await supabase.from('attendance').upsert({ player_id: playerId, activity_id: activityId, date: dateStr, present: newVal }, { onConflict: 'player_id,activity_id,date' })
  }

  async function saveAttendance() {
    setSaving(true)
    const rows = enrollments.map(e => ({ player_id: e.player_id, activity_id: e.activity_id, date: formatDate(selected.date), present: attendance[e.player_id] ?? false }))
    await supabase.from('attendance').upsert(rows, { onConflict: 'player_id,activity_id,date' })
    setSaving(false)
  }

  async function saveActivitySession() {
    setSavingSession(true)
    await supabase.from('activity_sessions').upsert({ activity_id: selected.data.id, session_date: formatDate(selected.date), status: activitySession.status, notes: activitySession.notes || null }, { onConflict: 'activity_id,session_date' })
    setSavingSession(false)
  }

  async function addPlayerToActivity(playerId) {
    setAddingPlayer(true)
    const player = allPlayers.find(p => p.id === playerId)
    const combinedIds = selected.combinedIds || [selected.data.id]
    const { data: existing } = await supabase.from('enrollments').select('id, status').in('activity_id', combinedIds).eq('player_id', playerId).maybeSingle()
    if (existing) { if (existing.status !== 'active') await supabase.from('enrollments').update({ status: 'active' }).eq('id', existing.id) }
    else await supabase.from('enrollments').insert({ activity_id: selected.data.id, player_id: playerId, user_id: player?.user_id || null, status: 'active' })
    const { data } = await supabase.from('enrollments').select('activity_id, player_id, status, player:players(id, name, birth_year)').in('activity_id', combinedIds).in('status', ['active', 'pending'])
    if (data) setEnrollments(data)
    setEnrollCounts(prev => {
      const next = { ...prev }
      combinedIds.forEach(id => { next[id] = { active: 0, pending: 0 } })
      data?.forEach(e => { if (!next[e.activity_id]) next[e.activity_id] = { active: 0, pending: 0 }; next[e.activity_id][e.status]++ })
      return next
    })
    setAddPlayerSearch(''); setAddingPlayer(false)
  }

  async function saveEventDetails() {
    setSavingEvent(true)
    await supabase.from('admin_events').update({ notes: eventNotes, status: eventStatus }).eq('id', selected.data.id)
    setAdminEvents(prev => prev.map(ev => ev.id === selected.data.id ? { ...ev, notes: eventNotes, status: eventStatus } : ev))
    setSelected(prev => ({ ...prev, data: { ...prev.data, notes: eventNotes, status: eventStatus } }))
    setSavingEvent(false)
  }

  // Records the arrival and opens that date's lesson: with the WhatsApp payment
  // message ready to send, or as a program lesson that asks for nothing.
  async function recordFixedLesson(playerId) {
    const ev = selected.data
    const date = selected.date
    const dateStr = formatDate(date)
    const { name, program, price: titlePrice } = fixedLessonDetails(ev.title)
    const player = allPlayers.find(p => p.id === playerId)
    const [start, end] = ev.time.split('-').map(t => t.trim())
    setBillingLesson(true)
    let price = titlePrice
    if (!price && player) {
      const { data: custom } = await supabase.from('player_private_prices')
        .select('price_per_lesson').eq('player_id', player.id).maybeSingle()
      price = custom && Number(custom.price_per_lesson)
    }
    price ||= Number(EMPTY_SLOT_FORM.price)
    const { data: slot, error: slotError } = await supabase.from('private_slots').insert({
      slot_date: dateStr, time: start, duration_minutes: startMinutes(end) - startMinutes(start), price,
      location_id: locations.find(l => l.name === ev.description)?.id || null, status: 'booked',
    }).select().single()
    if (slotError) { alert('האימון לא נשמר, נסו שוב'); setBillingLesson(false); return }
    const { error: bookingError } = await supabase.from('private_slot_bookings').insert({
      slot_id: slot.id, price,
      ...(player ? { player_id: player.id, user_id: player.user_id } : { guest_name: name }),
      ...(program ? { payment_method: 'program', program, status: 'active' } : { payment_method: 'immediate', status: 'pending' }),
    })
    if (bookingError) {
      await supabase.from('private_slots').delete().eq('id', slot.id)
      alert('האימון לא נשמר, נסו שוב'); setBillingLesson(false); return
    }
    if (player) await supabase.from('admin_event_players').upsert({ event_id: ev.id, player_id: player.id, event_date: dateStr, present: true }, { onConflict: 'event_id,player_id,event_date' })
    setSlotNames(prev => ({ ...prev, [slot.id]: player?.name || name }))
    setPrivateSlots(prev => [...prev, slot])
    setBillingLesson(false)
    openPrivateSlot(slot, date)
  }

  async function toggleEventPlayer(playerId) {
    const newVal = eventPlayerMap[playerId] === undefined ? true : !eventPlayerMap[playerId]
    setEventPlayerMap(prev => ({ ...prev, [playerId]: newVal }))
    await supabase.from('admin_event_players').upsert({ event_id: selected.data.id, player_id: playerId, event_date: formatDate(selected.date), present: newVal }, { onConflict: 'event_id,player_id,event_date' })
  }

  async function saveEventPlayers() {
    setSavingEventPlayers(true)
    const rows = Object.entries(eventPlayerMap).map(([player_id, present]) => ({ event_id: selected.data.id, player_id, event_date: formatDate(selected.date), present }))
    if (rows.length) await supabase.from('admin_event_players').upsert(rows, { onConflict: 'event_id,player_id,event_date' })
    setSavingEventPlayers(false)
  }

  async function deleteEventAll() {
    setDeletingEvent(true)
    await supabase.from('admin_events').delete().eq('id', selected.data.id)
    setAdminEvents(prev => prev.filter(ev => ev.id !== selected.data.id))
    setSelected(null); setDeletingEvent(false)
  }

  async function deleteEventFromNow() {
    setDeletingEvent(true)
    const yesterday = new Date(selected.date); yesterday.setDate(yesterday.getDate() - 1)
    const endDate = formatDate(yesterday)
    await supabase.from('admin_events').update({ end_date: endDate }).eq('id', selected.data.id)
    setAdminEvents(prev => prev.map(ev => ev.id === selected.data.id ? { ...ev, end_date: endDate } : ev))
    setSelected(null); setDeletingEvent(false)
  }

  async function openEditForm(ev) {
    setEditingEvent(ev); setEventForm(eventFormFromData(ev)); setShowEventForm(true)
    const { data } = await supabase.from('admin_event_roster').select('player_id').eq('event_id', ev.id)
    const map = {}; if (data) data.forEach(r => { map[r.player_id] = true }); setRosterForm(map)
  }

  function openAddForm() {
    setEditingEvent(null); setEventForm(EMPTY_EVENT_FORM); setRosterForm({})
    setShowEventForm(true); setSelected(null)
  }

  async function submitEventForm(e) {
    e.preventDefault()
    if (!eventForm.title.trim()) return
    const payload = { title: eventForm.title.trim(), description: eventForm.description.trim() || null, is_recurring: eventForm.is_recurring, day_of_week: eventForm.is_recurring ? eventForm.day_of_week : null, event_date: !eventForm.is_recurring ? eventForm.event_date || null : null, time: eventForm.time.trim() || null }
    const selectedPlayerIds = Object.entries(rosterForm).filter(([, v]) => v).map(([id]) => id)
    let eventId
    if (editingEvent) {
      await supabase.from('admin_events').update(payload).eq('id', editingEvent.id)
      setAdminEvents(prev => prev.map(ev => ev.id === editingEvent.id ? { ...ev, ...payload } : ev))
      if (selected?.data?.id === editingEvent.id) setSelected(prev => ({ ...prev, data: { ...prev.data, ...payload } }))
      eventId = editingEvent.id
    } else {
      const { data } = await supabase.from('admin_events').insert({ ...payload, status: 'scheduled' }).select().single()
      if (data) { setAdminEvents(prev => [...prev, data]); eventId = data.id }
    }
    if (eventId) {
      await supabase.from('admin_event_roster').delete().eq('event_id', eventId)
      if (selectedPlayerIds.length > 0) await supabase.from('admin_event_roster').insert(selectedPlayerIds.map(pid => ({ event_id: eventId, player_id: pid })))
    }
    setShowEventForm(false); setEditingEvent(null); setEventForm(EMPTY_EVENT_FORM); setRosterForm({})
  }

  function openInviteForm() {
    setInviteForm(EMPTY_INVITE_FORM); setInvitePlayer(null); setInviteAccount(null); setInvitePlayerSearch(''); setInviteResult(null); setInviteMode('send'); setInviteProgram('')
    setShowInviteForm(true); setShowSlotForm(false); setShowEventForm(false); setSelected(null)
  }

  // Someone who made a site account but has no player yet. The lesson is tied
  // to their account, so the payment (and the receipt, by email) goes through
  // their profile like any registered customer's.
  function pickInviteAccount(pr) {
    setInviteAccount(pr)
    setInvitePlayer(null)
    setInvitePlayerSearch('')
    setInviteForm(f => ({ ...f, name: pr.full_name || '', phone: pr.phone || '' }))
  }

  // Link the invite to a trainee already in the system: fills in their name,
  // phone and personal price, and the lesson shows up in their account.
  async function pickInvitePlayer(p) {
    setInvitePlayer(p)
    setInviteAccount(null)
    setInvitePlayerSearch('')
    setInviteForm(f => ({ ...f, name: p.name }))
    const [profileRes, priceRes] = await Promise.all([
      supabase.from('profiles').select('phone').eq('id', p.user_id).maybeSingle(),
      supabase.from('player_private_prices').select('price_per_lesson').eq('player_id', p.id).maybeSingle(),
    ])
    setInviteForm(f => ({
      ...f,
      phone: profileRes.data?.phone || f.phone,
      price: priceRes.data ? String(priceRes.data.price_per_lesson) : f.price,
    }))
  }

  async function submitInvite(e) {
    e.preventDefault()
    const f = inviteForm
    // manual: just a record of a lesson (often one that already happened) —
    // no payment link, no message, so no phone or price needed
    const manual = inviteMode === 'manual'
    const price = Number(f.price) || 0
    if (!f.name.trim() || !f.slot_date || !f.time.trim()) return
    if (!manual && price <= 0) return
    if (!manual && toIntlPhone(f.phone).length < 11) { alert('יש להזין מספר טלפון תקין'); return }
    if (f.slot_date in closedDays && (!manual || f.slot_date >= formatDate(new Date()))) {
      alert('התאריך הזה מסומן כחופשה — יש לפתוח אותו מחדש לפני יצירת אימון')
      return
    }
    const time = f.time.trim().replace(/^(\d):/, '0$1:')
    const sameTime = privateSlots.filter(s => s.slot_date === f.slot_date && s.time === time)
    if (sameTime.some(s => s.status === 'booked') && !window.confirm('כבר יש אימון פרטי תפוס באותו תאריך ושעה. ליצור הזמנה נוספת בכל זאת?')) return
    setSavingInvite(true)
    // An open slot at the same date and time (e.g. a recurring one) is taken
    // over by the invite — otherwise it would stay bookable on the site.
    const existingOpen = sameTime.find(s => s.status === 'open')
    const slotFields = {
      duration_minutes: Number(f.duration_minutes) || 45, price,
      location_id: f.location_id || null, notes: f.notes.trim() || null, status: 'booked',
    }
    const { data: slot, error: slotError } = existingOpen
      ? await supabase.from('private_slots').update(slotFields).eq('id', existingOpen.id).eq('status', 'open').select().single()
      : await supabase.from('private_slots').insert({ slot_date: f.slot_date, time, ...slotFields }).select().single()
    if (slotError || !slot) { alert('יצירת האימון נכשלה — ייתכן שהמשבצת כבר נתפסה. רענן ונסה שוב.'); setSavingInvite(false); return }

    const who = invitePlayer
      ? { player_id: invitePlayer.id, user_id: invitePlayer.user_id, guest_phone: f.phone.trim() || null }
      : inviteAccount
        ? { user_id: inviteAccount.id, guest_name: f.name.trim(), guest_phone: f.phone.trim() || null }
        : { guest_name: f.name.trim(), guest_phone: f.phone.trim() || null }
    const { data: booking, error: bookError } = await supabase.from('private_slot_bookings')
      .insert(manual
        ? { slot_id: slot.id, payment_method: inviteProgram ? 'program' : 'manual', program: inviteProgram || null, status: 'active', price: price || null, ...who }
        : { slot_id: slot.id, payment_method: 'immediate', status: 'pending', price, ...who })
      .select('id').single()
    if (bookError || !booking) {
      if (existingOpen) {
        await supabase.from('private_slots').update({
          status: 'open', price: existingOpen.price, duration_minutes: existingOpen.duration_minutes,
          location_id: existingOpen.location_id, notes: existingOpen.notes,
        }).eq('id', existingOpen.id)
      } else {
        await supabase.from('private_slots').delete().eq('id', slot.id)
      }
      alert('יצירת ההזמנה נכשלה')
      setSavingInvite(false)
      return
    }

    setPrivateSlots(prev => existingOpen ? prev.map(s => s.id === slot.id ? slot : s) : [...prev, slot])
    setViewMode('week'); setWeekOffset(weeksFromToday(f.slot_date))
    setInviteResult(manual ? { name: f.name.trim(), message: null, program: inviteProgram } : {
      name: f.name.trim(),
      phone: f.phone.trim(),
      message: inviteMessage({
        name: f.name.trim(), slotDate: f.slot_date, time, duration: slot.duration_minutes, price,
        location: locations.find(l => l.id === slot.location_id)?.name, link: payLinkFor(booking.id),
      }),
    })
    setShowInviteForm(false); setInviteForm(EMPTY_INVITE_FORM); setInvitePlayer(null); setInviteAccount(null); setInviteProgram('')
    setSavingInvite(false)
  }

  function openSlotForm(date) {
    setSlotForm({ ...EMPTY_SLOT_FORM, slot_date: date ? formatDate(date) : '' })
    setShowSlotForm(true); setSelected(null); setShowEventForm(false)
  }

  async function submitSlotForm(e) {
    e.preventDefault()
    if (!slotForm.slot_date || !slotForm.time.trim() || !slotForm.price) return
    if (slotForm.slot_date in closedDays) {
      alert('התאריך הזה מסומן כחופשה — יש לפתוח אותו מחדש לפני יצירת משבצת אימון פרטי')
      return
    }
    setSavingSlot(true)
    const payload = {
      slot_date: slotForm.slot_date,
      time: slotForm.time.trim(),
      duration_minutes: Number(slotForm.duration_minutes) || 45,
      price: Number(slotForm.price),
      location_id: slotForm.location_id || null,
      payment_link: slotForm.payment_link.trim() || null,
      notes: slotForm.notes.trim() || null,
    }
    const { data } = await supabase.from('private_slots').insert(payload).select().single()
    if (data) setPrivateSlots(prev => [...prev, data])
    setShowSlotForm(false); setSlotForm(EMPTY_SLOT_FORM); setSavingSlot(false)
  }

  async function openPrivateSlot(slot, date) {
    setSelected({ type: 'privateSlot', data: slot, date })
    setShowEventForm(false); setShowSlotForm(false); setAddPlayerSearch(''); setShowAddPerson(false)
    setNewBookingPaymentMethod('immediate'); setNewBookingProgram('')
    setSlotBooking(null); setLoadingSlotBooking(true)
    const { data } = await supabase.from('private_slot_bookings')
      .select('id, payment_method, status, price, program, guest_name, guest_phone, player:players(id, name, birth_year), profile:profiles!private_slot_bookings_user_id_fkey(full_name, phone)')
      .eq('slot_id', slot.id).neq('status', 'cancelled').maybeSingle()
    setSlotBooking(data || null)
    setLoadingSlotBooking(false)
  }

  async function confirmSlotBookingPayment() {
    if (!slotBooking) return
    setConfirmingBooking(true)
    await supabase.from('private_slot_bookings').update({ status: 'active' }).eq('id', slotBooking.id)
    setSlotBooking(prev => ({ ...prev, status: 'active' }))
    setConfirmingBooking(false)
  }

  async function addPlayerToPrivateSlot(playerId, paymentMethod) {
    setAddingSlotPlayer(true)
    const player = allPlayers.find(p => p.id === playerId)
    let packageId = null
    let status = 'pending'
    if (paymentMethod === 'balance') {
      const { data: pkg } = await supabase.from('lesson_packages')
        .select('id, remaining_sessions').eq('player_id', playerId).eq('status', 'active').gt('remaining_sessions', 0)
        .order('created_at').limit(1).maybeSingle()
      if (!pkg) { alert('לשחקן/ית זה אין יתרת אימונים פעילה'); setAddingSlotPlayer(false); return }
      await supabase.from('lesson_packages').update({
        remaining_sessions: pkg.remaining_sessions - 1,
        status: pkg.remaining_sessions - 1 <= 0 ? 'depleted' : 'active',
      }).eq('id', pkg.id)
      packageId = pkg.id
      status = 'active'
    }
    if (paymentMethod === 'manual' || paymentMethod === 'program') status = 'active'
    let price = null
    if (paymentMethod === 'immediate') {
      const { data: custom } = await supabase.from('player_private_prices')
        .select('price_per_lesson').eq('player_id', playerId).maybeSingle()
      price = custom ? Number(custom.price_per_lesson) : Number(selected.data.price)
    }
    const { data: booking } = await supabase.from('private_slot_bookings')
      .insert({ slot_id: selected.data.id, player_id: playerId, user_id: player?.user_id, package_id: packageId, payment_method: paymentMethod, status, price, program: paymentMethod === 'program' ? newBookingProgram : null })
      .select('id, payment_method, status, price, program, guest_name, guest_phone, player:players(id, name, birth_year), profile:profiles!private_slot_bookings_user_id_fkey(full_name, phone)')
      .single()
    await supabase.from('private_slots').update({ status: 'booked' }).eq('id', selected.data.id)
    setPrivateSlots(prev => prev.map(s => s.id === selected.data.id ? { ...s, status: 'booked' } : s))
    if (booking) setSlotBooking(booking)
    setAddPlayerSearch(''); setShowAddPerson(false); setAddingSlotPlayer(false)
  }

  async function deletePrivateSlot(slot) {
    const recurringNote = slot.template_id ? ' זו משבצת קבועה — אם לא תבטלו את התבנית, היא תיווצר שוב באופן אוטומטי.' : ''
    const warning = slotBooking
      ? `למשבצת הזו יש הרשמה של ${slotBooking.player?.name || slotBooking.guest_name}. למחוק בכל זאת? ${slotBooking.payment_method === 'balance' ? 'השיעור יוחזר ליתרה שלו.' : ''}${recurringNote}`
      : `למחוק את המשבצת הזו?${recurringNote}`
    if (!window.confirm(warning)) return
    setDeletingSlot(true)
    if (slotBooking?.payment_method === 'balance') {
      const { data: pkg } = await supabase.from('private_slot_bookings').select('package_id').eq('id', slotBooking.id).single()
      if (pkg?.package_id) {
        const { data: current } = await supabase.from('lesson_packages').select('remaining_sessions').eq('id', pkg.package_id).single()
        if (current) await supabase.from('lesson_packages').update({ remaining_sessions: current.remaining_sessions + 1, status: 'active' }).eq('id', pkg.package_id)
      }
    }
    await supabase.from('private_slots').delete().eq('id', slot.id)
    setPrivateSlots(prev => prev.filter(s => s.id !== slot.id))
    setSelected(null); setSlotBooking(null); setDeletingSlot(false)
  }

  const presentCount = enrollments.filter(e => attendance[e.player_id] === true).length
  const otherDayPresentCount = otherDayEnrollments.filter(e => attendance[e.player_id] === true).length
  const eventPresentCount = Object.values(eventPlayerMap).filter(v => v === true).length

  return (
    <div>
    <style>{`
      .cal-layout { display: flex; gap: 24px; }
      .side-panel-wrap {
        width: 320px; flex-shrink: 0;
      }
      .side-panel-inner {
        background: #fff; border-radius: 16px;
        padding: 22px; align-self: flex-start;
        position: sticky; top: 20px;
        max-height: 85vh; overflow-y: auto;
      }
      .panel-backdrop { display: none; }
      @media (max-width: 768px) {
        .cal-layout { flex-direction: column; }
        .side-panel-wrap {
          width: 100% !important;
          position: fixed !important;
          bottom: 0; left: 0; right: 0;
          z-index: 200;
          max-height: 75vh;
          overflow-y: auto;
          border-radius: 20px 20px 0 0;
          background: #fff;
          box-shadow: 0 -8px 40px rgba(0,0,0,0.18);
          padding: 0 0 env(safe-area-inset-bottom) 0;
        }
        .side-panel-inner {
          position: static !important;
          max-height: none !important;
          border-radius: 0 !important;
          border: none !important;
          box-shadow: none !important;
          padding-top: 8px !important;
        }
        .panel-backdrop {
          display: block;
          position: fixed; inset: 0;
          background: rgba(0,0,0,0.35);
          z-index: 199;
        }
        .panel-handle {
          width: 40px; height: 4px;
          background: #ddd; border-radius: 2px;
          margin: 10px auto 6px;
        }
      }
    `}</style>
    <div className="cal-layout">
      {/* ── Calendar column ── */}
      <div style={{ flex: 1, minWidth: 0 }}>

        {/* Toolbar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          {/* View toggle */}
          <div style={{ display: 'flex', gap: '2px', background: '#e8ece8', borderRadius: '10px', padding: '3px' }}>
            {[['week', 'שבועי'], ['month', 'חודשי']].map(([mode, label]) => (
              <button key={mode} onClick={() => { setViewMode(mode); setSelected(null) }} style={{
                background: viewMode === mode ? '#1a472a' : 'transparent',
                color: viewMode === mode ? '#fff' : '#666',
                border: 'none', borderRadius: '7px', padding: '6px 16px',
                cursor: 'pointer', fontSize: '13px', fontWeight: '600',
              }}>{label}</button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={() => openSlotForm(null)} style={{
              background: 'linear-gradient(135deg, #0891b2, #0e7490)',
              color: '#fff', border: 'none', borderRadius: '10px',
              padding: '10px 20px', cursor: 'pointer', fontSize: '13px', fontWeight: '600',
              boxShadow: '0 4px 12px rgba(8,145,178,0.3)',
            }}>+ אימון פרטי</button>
            <button onClick={openInviteForm} style={{
              background: 'linear-gradient(135deg, #16a34a, #15803d)',
              color: '#fff', border: 'none', borderRadius: '10px',
              padding: '10px 20px', cursor: 'pointer', fontSize: '13px', fontWeight: '600',
              boxShadow: '0 4px 12px rgba(22,163,74,0.3)',
            }}>✉️ הזמן לאימון</button>
            <button onClick={openAddForm} style={{
              background: 'linear-gradient(135deg, #7c3aed, #6d28d9)',
              color: '#fff', border: 'none', borderRadius: '10px',
              padding: '10px 20px', cursor: 'pointer', fontSize: '13px', fontWeight: '600',
              boxShadow: '0 4px 12px rgba(124,58,237,0.3)',
            }}>+ אירוע אישי</button>
          </div>
        </div>

        {/* Invite result: message ready to send */}
        {inviteResult && (
          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '16px', padding: '22px', marginBottom: '20px' }}>
            {inviteResult.message ? (
              <>
                <div style={{ fontWeight: '700', fontSize: '16px', color: '#15803d', marginBottom: '4px' }}>✓ ההזמנה נוצרה — עכשיו שלח ל{inviteResult.name}</div>
                <div style={{ fontSize: '12px', color: '#666', marginBottom: '12px' }}>ההודעה נפתחת באפליקציה בטלפון שלך עם הטקסט והקישור מוכנים — רק ללחוץ שליחה.</div>
                <pre style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: '10px', padding: '12px', margin: '0 0 12px', whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '13px', color: '#333', direction: 'rtl' }}>{inviteResult.message}</pre>
                <ShareLinkButtons phone={inviteResult.phone} message={inviteResult.message} />
              </>
            ) : (
              <div style={{ fontWeight: '700', fontSize: '16px', color: '#15803d' }}>✓ האימון של {inviteResult.name} נוסף ליומן ({inviteResult.program ? `תוכנית ${inviteResult.program}` : 'רישום ידני'} — בלי תשלום ובלי שליחה)</div>
            )}
            <button onClick={() => setInviteResult(null)} style={{ ...outlineBtn, marginTop: '12px' }}>סגור</button>
          </div>
        )}

        {/* Invite form */}
        {showInviteForm && (
          <div style={{ background: '#fff', border: '1px solid #bbf7d0', borderRadius: '16px', padding: '24px', marginBottom: '20px', boxShadow: '0 4px 20px rgba(22,163,74,0.1)' }}>
            <div style={{ fontWeight: '700', fontSize: '16px', color: '#15803d', marginBottom: '10px' }}>אימון פרטי לאדם מסוים</div>
            <div style={{ display: 'flex', gap: '6px', marginBottom: '10px' }}>
              {[['send', 'הזמנה עם קישור תשלום'], ['manual', 'רישום ידני — בלי תשלום ובלי שליחה']].map(([mode, label]) => (
                <button key={mode} type="button" onClick={() => {
                  setInviteMode(mode)
                  if (mode === 'send') setInviteProgram('')
                  // the 200 default is a payment price, so don't let it be recorded by accident
                  setInviteForm(f => ({ ...f, price: mode === 'manual' ? (f.price === '200' ? '' : f.price) : (f.price === '' ? '200' : f.price) }))
                }} style={{
                  flex: 1, background: inviteMode === mode ? '#16a34a' : '#fff', color: inviteMode === mode ? '#fff' : '#15803d',
                  border: '1px solid #16a34a', borderRadius: '8px', padding: '7px 8px', cursor: 'pointer', fontSize: '12px', fontWeight: '700',
                }}>{label}</button>
              ))}
            </div>
            <div style={{ fontSize: '12px', color: '#888', marginBottom: '16px' }}>
              {inviteMode === 'manual'
                ? 'האימון נרשם ביומן ככזה שהסתיים/שולם מחוץ למערכת — לא נשלח כלום ולא נוצר תשלום. אפשר גם לתאריך שעבר.'
                : 'הזן פרטים ומחיר — נוצר אימון וקישור תשלום שאפשר לשלוח לנייד של המוזמן.'}
            </div>
            <form onSubmit={submitInvite} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div style={{ gridColumn: '1 / -1' }}>
                {invitePlayer || inviteAccount ? (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: '#ecfeff', border: '1px solid #a5f3fc', borderRadius: '20px', padding: '4px 12px', fontSize: '13px', color: '#0e7490', fontWeight: '700' }}>
                    {invitePlayer ? `מקושר למתאמן: ${invitePlayer.name}` : `מקושר לחשבון באתר: ${inviteAccount.full_name || inviteAccount.email}`}
                    <button type="button" onClick={() => { setInvitePlayer(null); setInviteAccount(null) }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#0e7490', fontSize: '14px', padding: 0 }}>✕</button>
                  </div>
                ) : (
                  <>
                    <input value={invitePlayerSearch} onChange={e => setInvitePlayerSearch(e.target.value)} placeholder="נרשם לאתר? חפש כאן לפי שם, טלפון או מייל (אפשר גם להזין שם וטלפון ידנית)" style={{ ...inputStyle, fontSize: '13px' }} />
                    {invitePlayerSearch && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '6px', maxHeight: '160px', overflowY: 'auto' }}>
                        {allPlayers.filter(p => p.name.includes(invitePlayerSearch)).slice(0, 8).map(p => (
                          <button key={p.id} type="button" onClick={() => pickInvitePlayer(p)} style={{ textAlign: 'right', background: '#ecfeff', border: '1px solid #a5f3fc', borderRadius: '8px', padding: '8px 12px', cursor: 'pointer', color: '#0e7490', fontWeight: '600', fontSize: '13px' }}>{p.name} · יליד {p.birth_year}</button>
                        ))}
                        {allProfiles
                          .filter(pr => pr.role !== 'admin' && !allPlayers.some(p => p.user_id === pr.id)
                            && [pr.full_name, pr.phone, pr.email].some(v => v?.includes(invitePlayerSearch)))
                          .slice(0, 8).map(pr => (
                            <button key={pr.id} type="button" onClick={() => pickInviteAccount(pr)} style={{ textAlign: 'right', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', padding: '8px 12px', cursor: 'pointer', color: '#92400e', fontWeight: '600', fontSize: '13px' }}>
                              {pr.full_name || pr.email} · {pr.phone || 'ללא טלפון'} · נרשם/ה לאתר, עוד לא רשם/ה מתאמן
                            </button>
                          ))}
                      </div>
                    )}
                  </>
                )}
              </div>
              <div>
                <label style={labelStyle}>שם *</label>
                <input value={inviteForm.name} onChange={e => setInviteForm(f => ({ ...f, name: e.target.value }))} style={inputStyle} required />
              </div>
              <div>
                <label style={labelStyle}>{inviteMode === 'manual' ? 'טלפון (לא חובה)' : 'טלפון * (לשליחת הקישור ולחשבונית)'}</label>
                <input type="tel" value={inviteForm.phone} onChange={e => setInviteForm(f => ({ ...f, phone: e.target.value }))} placeholder="050-1234567" style={inputStyle} required={inviteMode !== 'manual'} />
              </div>
              <div>
                <label style={labelStyle}>תאריך *</label>
                <input type="date" value={inviteForm.slot_date} onChange={e => setInviteForm(f => ({ ...f, slot_date: e.target.value }))} style={inputStyle} required />
              </div>
              <div>
                <label style={labelStyle}>שעה *</label>
                <input value={inviteForm.time} onChange={e => setInviteForm(f => ({ ...f, time: e.target.value }))} placeholder="17:00" style={inputStyle} required />
              </div>
              <div>
                <label style={labelStyle}>{inviteMode === 'manual' ? 'מחיר (₪, לרישום בלבד)' : 'מחיר (₪) *'}</label>
                <input type="number" min={inviteMode === 'manual' ? '0' : '1'} value={inviteForm.price} onChange={e => setInviteForm(f => ({ ...f, price: e.target.value }))} style={inputStyle} required={inviteMode !== 'manual'} />
              </div>
              <div>
                <label style={labelStyle}>משך (דקות)</label>
                <input type="number" value={inviteForm.duration_minutes} onChange={e => setInviteForm(f => ({ ...f, duration_minutes: e.target.value }))} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>מיקום</label>
                <select value={inviteForm.location_id} onChange={e => setInviteForm(f => ({ ...f, location_id: e.target.value }))} style={inputStyle}>
                  <option value="">— ללא —</option>
                  {locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>הערות</label>
                <input value={inviteForm.notes} onChange={e => setInviteForm(f => ({ ...f, notes: e.target.value }))} style={inputStyle} />
              </div>
              {inviteMode === 'manual' && (
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={labelStyle}>מי משלם?</label>
                  <select value={inviteProgram} onChange={e => setInviteProgram(e.target.value)} style={inputStyle}>
                    <option value="">ללא תשלום במערכת (שולם בנפרד / כבר התקיים)</option>
                    {PRIVATE_PROGRAMS.map(name => <option key={name} value={name}>לא הוא משלם — תוכנית {name}</option>)}
                  </select>
                </div>
              )}
              <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setShowInviteForm(false)} style={outlineBtn}>ביטול</button>
                <button type="submit" disabled={savingInvite} style={{ background: '#16a34a', color: '#fff', border: 'none', borderRadius: '10px', padding: '9px 20px', cursor: 'pointer', fontSize: '14px', fontWeight: '600', opacity: savingInvite ? 0.6 : 1 }}>
                  {savingInvite ? 'שומר...' : inviteMode === 'manual' ? 'הוסף ליומן' : 'צור הזמנה'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Private slot form */}
        {showSlotForm && (
          <div style={{ background: '#fff', border: '1px solid #cffafe', borderRadius: '16px', padding: '24px', marginBottom: '20px', boxShadow: '0 4px 20px rgba(8,145,178,0.1)' }}>
            <div style={{ fontWeight: '700', fontSize: '16px', color: '#0e7490', marginBottom: '16px' }}>אימון פרטי חדש</div>
            <form onSubmit={submitSlotForm} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={labelStyle}>תאריך *</label>
                <input type="date" value={slotForm.slot_date} onChange={e => setSlotForm(f => ({ ...f, slot_date: e.target.value }))} style={inputStyle} required />
              </div>
              <div>
                <label style={labelStyle}>שעה *</label>
                <input value={slotForm.time} onChange={e => setSlotForm(f => ({ ...f, time: e.target.value }))} placeholder="17:00" style={inputStyle} required />
              </div>
              <div>
                <label style={labelStyle}>משך (דקות)</label>
                <input type="number" value={slotForm.duration_minutes} onChange={e => setSlotForm(f => ({ ...f, duration_minutes: e.target.value }))} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>מחיר (₪) *</label>
                <input type="number" value={slotForm.price} onChange={e => setSlotForm(f => ({ ...f, price: e.target.value }))} style={inputStyle} required />
              </div>
              <div>
                <label style={labelStyle}>מיקום</label>
                <select value={slotForm.location_id} onChange={e => setSlotForm(f => ({ ...f, location_id: e.target.value }))} style={inputStyle}>
                  <option value="">— ללא —</option>
                  {locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>קישור לתשלום (אופציונלי)</label>
                <input value={slotForm.payment_link} onChange={e => setSlotForm(f => ({ ...f, payment_link: e.target.value }))} placeholder="https://..." style={inputStyle} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>הערות</label>
                <input value={slotForm.notes} onChange={e => setSlotForm(f => ({ ...f, notes: e.target.value }))} style={inputStyle} />
              </div>
              <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setShowSlotForm(false)} style={outlineBtn}>ביטול</button>
                <button type="submit" disabled={savingSlot} style={{ background: '#0e7490', color: '#fff', border: 'none', borderRadius: '10px', padding: '9px 20px', cursor: 'pointer', fontSize: '14px', fontWeight: '600', opacity: savingSlot ? 0.6 : 1 }}>
                  {savingSlot ? 'שומר...' : 'הוסף משבצת'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Event form */}
        {showEventForm && (
          <div style={{ background: '#fff', border: '1px solid #ede9fe', borderRadius: '16px', padding: '24px', marginBottom: '20px', boxShadow: '0 4px 20px rgba(124,58,237,0.1)' }}>
            <div style={{ fontWeight: '700', fontSize: '16px', color: '#7c3aed', marginBottom: '16px' }}>
              {editingEvent ? `עריכה: ${editingEvent.title}` : 'אירוע אישי חדש'}
            </div>
            <form onSubmit={submitEventForm} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>שם האירוע *</label>
                <input value={eventForm.title} onChange={e => setEventForm(f => ({ ...f, title: e.target.value }))} placeholder="אימון עצמי, פגישת מאמנים..." style={inputStyle} required />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>תיאור</label>
                <input value={eventForm.description} onChange={e => setEventForm(f => ({ ...f, description: e.target.value }))} placeholder="פרטים נוספים" style={inputStyle} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ ...labelStyle, display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <input type="checkbox" checked={eventForm.is_recurring} onChange={e => setEventForm(f => ({ ...f, is_recurring: e.target.checked }))} />
                  פעילות שבועית חוזרת
                </label>
              </div>
              {eventForm.is_recurring ? (
                <div>
                  <label style={labelStyle}>יום בשבוע</label>
                  <select value={eventForm.day_of_week} onChange={e => setEventForm(f => ({ ...f, day_of_week: e.target.value }))} style={inputStyle}>
                    {DAYS_ORDER.map(d => <option key={d} value={d}>יום {DAYS_HE[d]}</option>)}
                  </select>
                </div>
              ) : (
                <div>
                  <label style={labelStyle}>תאריך</label>
                  <input type="date" value={eventForm.event_date} onChange={e => setEventForm(f => ({ ...f, event_date: e.target.value }))} style={inputStyle} />
                </div>
              )}
              <div>
                <label style={labelStyle}>שעה</label>
                <input value={eventForm.time} onChange={e => setEventForm(f => ({ ...f, time: e.target.value }))} placeholder="09:00" style={inputStyle} />
              </div>
              <div style={{ gridColumn: '1 / -1', borderTop: '1px solid #ede9fe', paddingTop: '14px' }}>
                <label style={{ ...labelStyle, color: '#7c3aed' }}>מתאמנים באירוע ({Object.values(rosterForm).filter(Boolean).length} נבחרו)</label>
                <input value={rosterSearch} onChange={e => setRosterSearch(e.target.value)} placeholder="חיפוש שם..." style={{ ...inputStyle, marginBottom: '8px' }} />
                <div style={{ maxHeight: '160px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {allPlayers.filter(p => !rosterSearch || p.name.includes(rosterSearch)).map(p => (
                    <label key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: rosterForm[p.id] ? '#f5f3ff' : '#fafafa', border: `1px solid ${rosterForm[p.id] ? '#c4b5fd' : '#eee'}`, borderRadius: '8px', padding: '7px 10px', cursor: 'pointer' }}>
                      <input type="checkbox" checked={!!rosterForm[p.id]} onChange={e => setRosterForm(f => ({ ...f, [p.id]: e.target.checked }))} />
                      <span style={{ fontSize: '13px', fontWeight: '500' }}>{p.name}</span>
                      <span style={{ fontSize: '11px', color: '#bbb' }}>יליד {p.birth_year}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => { setShowEventForm(false); setEditingEvent(null) }} style={outlineBtn}>ביטול</button>
                <button type="submit" style={{ background: '#7c3aed', color: '#fff', border: 'none', borderRadius: '10px', padding: '9px 20px', cursor: 'pointer', fontWeight: '600', fontSize: '14px' }}>
                  {editingEvent ? 'שמור שינויים' : 'הוסף'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ── Week View ── */}
        {viewMode === 'week' && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <button onClick={() => { setWeekOffset(w => w - 1); setSelected(null) }} style={navBtn}>קודם ▶</button>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontWeight: '700', color: '#1a472a', fontSize: '15px' }}>{weekLabel}</div>
                {weekOffset !== 0 && <button onClick={() => { setWeekOffset(0); setSelected(null) }} style={{ background: 'none', border: 'none', color: '#999', fontSize: '12px', cursor: 'pointer', textDecoration: 'underline', marginTop: '2px' }}>היום</button>}
              </div>
              <button onClick={() => { setWeekOffset(w => w + 1); setSelected(null) }} style={navBtn}>◀ הבא</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {weekDays.map(({ key, date }) => {
                const dayActivities = activities.filter(a => !a.parent_activity_id && (a.days_of_week?.length ? a.days_of_week : [a.day_of_week]).includes(key))
                const dayEvents = getEventsForDay(key, date)
                const dayTrials = getTrialSlotsForDay(date)
                const daySlots = privateSlots.filter(s => s.slot_date === formatDate(date))
                const dayItems = [
                  ...dayActivities.map(item => ({ type: 'activity', item, sortKey: startMinutes(item.time) })),
                  ...dayEvents.map(item => ({ type: 'event', item, sortKey: startMinutes(item.time) })),
                  ...dayTrials.map(item => ({ type: 'trial', item, sortKey: startMinutes(item.time_slot) })),
                  ...daySlots.map(item => ({ type: 'privateSlot', item, sortKey: startMinutes(item.time) })),
                ].sort((a, b) => a.sortKey - b.sortKey)
                const today = isToday(date)
                const hasItems = dayItems.length > 0
                const dateStr = formatDate(date)
                const isClosed = dateStr in closedDays
                return (
                  <div key={key} style={{
                    background: today ? '#f0fdf4' : '#fff',
                    border: today ? '2px solid #1a472a' : '1px solid #eee',
                    borderRadius: '14px', padding: '14px 18px',
                    boxShadow: today ? '0 4px 14px rgba(26,71,42,0.1)' : '0 2px 6px rgba(0,0,0,0.04)',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '14px', marginBottom: (hasItems || isClosed) ? '10px' : 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <div style={{ minWidth: '80px' }}>
                          <div style={{ fontWeight: '700', color: today ? '#1a472a' : '#222', fontSize: '14px' }}>יום {DAYS_HE[key]}</div>
                          <div style={{ fontSize: '12px', color: '#bbb' }}>
                            {date.toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' })}
                            {today && <span style={{ color: '#16a34a', fontWeight: '700' }}> · היום</span>}
                          </div>
                        </div>
                        {!hasItems && !isClosed && <span style={{ color: '#ddd', fontSize: '13px' }}>אין פעילויות</span>}
                      </div>
                      {isClosed ? (
                        <button onClick={() => reopenDay(date)} disabled={closingDay} style={{
                          background: 'none', border: '1px solid #fed7aa', color: '#9a3412', borderRadius: '8px',
                          padding: '5px 10px', cursor: 'pointer', fontSize: '12px', fontWeight: '700', opacity: closingDay ? 0.6 : 1,
                        }}>פתח מחדש</button>
                      ) : closingDayFor !== dateStr ? (
                        <button onClick={() => { setClosingDayFor(dateStr); setCloseDayReason('חופשה') }} style={{
                          background: 'none', border: '1px solid #ddd', color: '#888', borderRadius: '8px',
                          padding: '5px 10px', cursor: 'pointer', fontSize: '12px',
                        }}>🚫 סמן כחופשה</button>
                      ) : null}
                    </div>
                    {isClosed && (
                      <div style={{
                        background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '10px',
                        padding: '8px 12px', marginBottom: hasItems ? '10px' : 0, fontSize: '13px', color: '#9a3412',
                      }}>
                        🌴 יום חופש{closedDays[dateStr] ? ` — ${closedDays[dateStr]}` : ''}
                      </div>
                    )}
                    {closingDayFor === dateStr && (
                      <div style={{
                        background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '10px',
                        padding: '10px 12px', marginBottom: hasItems ? '10px' : 0, display: 'flex', gap: '8px', alignItems: 'center',
                      }}>
                        <input value={closeDayReason} onChange={e => setCloseDayReason(e.target.value)} placeholder="סיבת החופשה"
                          style={{ ...inputStyle, flex: 1, padding: '7px 10px', fontSize: '13px' }} autoFocus
                          onKeyDown={e => { if (e.key === 'Enter') closeDay(date, closeDayReason) }} />
                        <button onClick={() => closeDay(date, closeDayReason)} disabled={closingDay} style={{
                          background: '#9a3412', color: '#fff', border: 'none', borderRadius: '8px',
                          padding: '7px 12px', cursor: 'pointer', fontSize: '12px', fontWeight: '700', opacity: closingDay ? 0.6 : 1, whiteSpace: 'nowrap',
                        }}>{closingDay ? 'מבטל...' : 'אישור'}</button>
                        <button onClick={() => setClosingDayFor(null)} style={{
                          background: 'none', border: 'none', color: '#9a3412', cursor: 'pointer', fontSize: '12px',
                        }}>ביטול</button>
                      </div>
                    )}
                    {hasItems && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {dayItems.map(({ type, item }) => {
                          if (type === 'activity') {
                            const isSel = selected?.type === 'activity' && selected.data.id === item.id && formatDate(selected.date) === formatDate(date)
                            const cnt = getSlotCounts(item, date)
                            const c = activityColors(item)
                            return (
                              <button key={`a-${item.id}`} onClick={() => openActivity(item, date)} style={{
                                background: isSel ? c.main : c.soft, color: isSel ? '#fff' : c.main,
                                border: isSel ? 'none' : `1px solid ${c.border}`,
                                borderRadius: '10px', padding: '8px 14px', cursor: 'pointer', textAlign: 'right',
                                boxShadow: isSel ? `0 4px 12px ${c.main}40` : 'none',
                              }}>
                                <div style={{ fontSize: '13px', fontWeight: '700' }}>{item.name}</div>
                                {item.time && <div style={{ fontSize: '11px', opacity: 0.75, marginTop: '1px' }}>🕐 {item.time}</div>}
                                {cnt.total > 0 && (
                                  <div style={{ fontSize: '11px', opacity: 0.85, marginTop: '1px' }}>
                                    👥 {cnt.total}{cnt.pending > 0 ? ` (${cnt.pending} לא שילמו)` : ''}
                                  </div>
                                )}
                                {cnt.twice > 0 && cnt.once > 0 && (
                                  <div style={{ fontSize: '10px', opacity: 0.7, marginTop: '1px' }}>
                                    {cnt.twice} פעמיים · {cnt.once} פעם
                                  </div>
                                )}
                              </button>
                            )
                          }
                          if (type === 'event') {
                            const isSel = selected?.type === 'event' && selected.data.id === item.id && formatDate(selected.date) === formatDate(date)
                            const st = STATUS_EVENT[item.status] || STATUS_EVENT.scheduled
                            const c = eventColors(item)
                            return (
                              <button key={`e-${item.id}`} onClick={() => openAdminEvent(item, date)} style={{
                                background: isSel ? c.main : c.soft, color: isSel ? '#fff' : c.main,
                                border: isSel ? 'none' : `1px solid ${c.border}`,
                                borderRadius: '10px', padding: '8px 14px', cursor: 'pointer', textAlign: 'right',
                                boxShadow: isSel ? `0 4px 12px ${c.main}4d` : 'none',
                              }}>
                                <div style={{ fontSize: '13px', fontWeight: '700' }}>{eventTitle(item)}</div>
                                <div style={{ fontSize: '11px', opacity: 0.8, marginTop: '1px' }}>
                                  {item.time && `🕐 ${item.time}  `}
                                  <span style={{ color: isSel ? 'rgba(255,255,255,0.85)' : st.color }}>{st.label}</span>
                                </div>
                              </button>
                            )
                          }
                          if (type === 'trial') {
                            const isSel = selected?.type === 'trial' && selected.data.time_slot === item.time_slot && formatDate(selected.date) === formatDate(date)
                            const attendedCount = item.signups.filter(s => s.attended === true).length
                            return (
                              <button key={`t-${item.time_slot}`} onClick={() => openTrialSlot(item, date)} style={{
                                background: isSel ? '#b45309' : '#fffbeb', color: isSel ? '#fff' : '#b45309',
                                border: isSel ? 'none' : '1px solid #fde68a',
                                borderRadius: '10px', padding: '8px 14px', cursor: 'pointer', textAlign: 'right',
                                boxShadow: isSel ? '0 4px 12px rgba(180,83,9,0.3)' : 'none',
                              }}>
                                <div style={{ fontSize: '13px', fontWeight: '700' }}>🎾 שיעור ניסיון · {item.time_slot}</div>
                                <div style={{ fontSize: '11px', opacity: 0.8, marginTop: '1px' }}>{attendedCount}/{item.signups.length} הגיעו</div>
                              </button>
                            )
                          }
                          const isSel = selected?.type === 'privateSlot' && selected.data.id === item.id && formatDate(selected.date) === formatDate(date)
                          const statusLabel = item.status === 'booked' ? '✓ תפוס' : 'פנוי'
                          const c = slotColors(item)
                          return (
                            <button key={`p-${item.id}`} onClick={() => openPrivateSlot(item, date)} style={{
                              background: isSel ? c.main : c.soft, color: isSel ? '#fff' : c.main,
                              border: isSel ? 'none' : `1px solid ${c.border}`,
                              borderRadius: '10px', padding: '8px 14px', cursor: 'pointer', textAlign: 'right',
                              boxShadow: isSel ? `0 4px 12px ${c.main}4d` : 'none',
                            }}>
                              <div style={{ fontSize: '13px', fontWeight: '700' }}>🎾 {slotNames[item.id] || 'אימון פרטי'}{item.template_id ? ' 🔁' : ''}</div>
                              <div style={{ fontSize: '11px', opacity: 0.8, marginTop: '1px' }}>🕐 {formatTimeRange(item.time, item.duration_minutes)}</div>
                              {item.location_id && locations.find(l => l.id === item.location_id) && (
                                <div style={{ fontSize: '11px', opacity: 0.8, marginTop: '1px' }}>📍 {locations.find(l => l.id === item.location_id).name}</div>
                              )}
                              <div style={{ fontSize: '11px', opacity: 0.8, marginTop: '1px' }}>{statusLabel}</div>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </>
        )}

        {/* ── Month View ── */}
        {viewMode === 'month' && (() => {
          const base = getMonthBase()
          const mLabel = base.toLocaleDateString('he-IL', { month: 'long', year: 'numeric' })
          const weeks = getMonthDays()
          return (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                <button onClick={() => { setMonthOffset(m => m - 1); setSelected(null) }} style={navBtn}>קודם ▶</button>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontWeight: '700', color: '#1a472a', fontSize: '15px' }}>{mLabel}</div>
                  {monthOffset !== 0 && <button onClick={() => { setMonthOffset(0); setSelected(null) }} style={{ background: 'none', border: 'none', color: '#999', fontSize: '12px', cursor: 'pointer', textDecoration: 'underline' }}>החודש</button>}
                </div>
                <button onClick={() => { setMonthOffset(m => m + 1); setSelected(null) }} style={navBtn}>◀ הבא</button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '3px', marginBottom: '4px' }}>
                {DAYS_ORDER.map(d => <div key={d} style={{ textAlign: 'center', fontSize: '11px', color: '#aaa', fontWeight: '700', padding: '4px' }}>{DAYS_HE[d]}</div>)}
              </div>
              {weeks.map((week, wi) => (
                <div key={wi} style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '3px', marginBottom: '3px' }}>
                  {week.map(({ date, inMonth }, di) => {
                    const dayKey = DAYS_ORDER[date.getDay()]
                    const dayActivities = inMonth ? activities.filter(a => !a.parent_activity_id && (a.days_of_week?.length ? a.days_of_week : [a.day_of_week]).includes(dayKey)) : []
                    const dayEvents = inMonth ? getEventsForDay(dayKey, date) : []
                    const dayTrials = inMonth ? getTrialSlotsForDay(date) : []
                    const daySlots = inMonth ? privateSlots.filter(s => s.slot_date === formatDate(date)) : []
                    const allItems = [
                      ...dayActivities.map(a => ({ type: 'activity', item: a, id: a.id, label: a.name, sortKey: startMinutes(a.time) })),
                      ...dayEvents.map(ev => ({ type: 'event', item: ev, id: ev.id, label: eventTitle(ev), sortKey: startMinutes(ev.time) })),
                      ...dayTrials.map(slot => ({ type: 'trial', item: slot, id: slot.time_slot, label: `🎾 ${slot.time_slot}`, sortKey: startMinutes(slot.time_slot) })),
                      ...daySlots.map(slot => ({ type: 'privateSlot', item: slot, id: slot.id, label: `🎾 ${slot.time}`, sortKey: startMinutes(slot.time) })),
                    ].sort((a, b) => a.sortKey - b.sortKey)
                    const today = isToday(date)
                    const isClosed = inMonth && (formatDate(date) in closedDays)
                    return (
                      <div key={di} title={isClosed ? closedDays[formatDate(date)] : undefined} style={{
                        minHeight: '74px', background: isClosed ? '#fff7ed' : today ? '#f0fdf4' : inMonth ? '#fff' : '#fafafa',
                        border: isClosed ? '1px solid #fed7aa' : today ? '2px solid #1a472a' : '1px solid #eee',
                        borderRadius: '8px', padding: '5px', overflow: 'hidden',
                        boxShadow: today ? '0 2px 8px rgba(26,71,42,0.1)' : 'none',
                      }}>
                        <div style={{ fontSize: '12px', fontWeight: '700', color: today ? '#1a472a' : inMonth ? '#333' : '#ccc', marginBottom: '3px' }}>{date.getDate()}{isClosed && ' 🌴'}</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          {allItems.slice(0, 3).map(({ type, item, id, label }) => {
                            const isSel = selected?.type === type
                              && (type === 'trial' ? selected.data.time_slot === id : selected.data.id === id)
                              && formatDate(selected.date) === formatDate(date)
                            const colors = type === 'activity' ? [activityColors(item).main, activityColors(item).soft] : type === 'event' ? [eventColors(item).main, eventColors(item).soft] : type === 'privateSlot' ? [slotColors(item).main, slotColors(item).soft] : ['#b45309', '#fffbeb']
                            const onClick = type === 'activity' ? () => openActivity(item, date) : type === 'event' ? () => openAdminEvent(item, date) : type === 'privateSlot' ? () => openPrivateSlot(item, date) : () => openTrialSlot(item, date)
                            return (
                              <button key={id} onClick={onClick} style={{
                                background: isSel ? colors[0] : colors[1],
                                color: isSel ? '#fff' : colors[0],
                                border: 'none', borderRadius: '4px', padding: '2px 5px',
                                fontSize: '10px', cursor: 'pointer', textAlign: 'right',
                                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%',
                              }}>{label}</button>
                            )
                          })}
                          {allItems.length > 3 && <div style={{ fontSize: '9px', color: '#bbb', textAlign: 'center' }}>+{allItems.length - 3}</div>}
                        </div>
                      </div>
                    )
                  })}
                </div>
              ))}
            </>
          )
        })()}
      </div>

      {/* ── Side Panel ── */}
      {selected && <div className="panel-backdrop" onClick={() => setSelected(null)} />}
      {selected && (
        <div className="side-panel-wrap">
        <div className="side-panel-inner" style={{
          border: `1px solid ${selected.type === 'event' ? '#ede9fe' : selected.type === 'trial' ? '#fde68a' : selected.type === 'privateSlot' ? '#a5f3fc' : '#e8ece8'}`,
          boxShadow: `0 8px 30px ${selected.type === 'event' ? 'rgba(124,58,237,0.12)' : selected.type === 'trial' ? 'rgba(180,83,9,0.12)' : selected.type === 'privateSlot' ? 'rgba(8,145,178,0.12)' : 'rgba(26,71,42,0.1)'}`,
        }}>
        <div className="panel-handle" />
          {/* Panel header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '18px' }}>
            <div>
              <div style={{ fontWeight: '800', color: selected.type === 'event' ? eventColors(selected.data).main : selected.type === 'trial' ? '#b45309' : selected.type === 'privateSlot' ? slotColors(selected.data).main : activityColors(selected.data).main, fontSize: '17px' }}>
                {selected.type === 'event' ? eventTitle(selected.data) : selected.type === 'trial' ? `🎾 שיעור ניסיון · ${selected.data.time_slot}` : selected.type === 'privateSlot' ? `🎾 אימון פרטי · ${formatTimeRange(selected.data.time, selected.data.duration_minutes)}${selected.data.template_id ? ' 🔁' : ''}` : selected.data.name}
              </div>
              {selected.type === 'trial' && (
                <div style={{ fontSize: '12px', color: '#b45309', marginTop: '2px' }}>{selected.data.age_group}</div>
              )}
              <div style={{ fontSize: '13px', color: '#888', marginTop: '3px' }}>
                {selected.date.toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' })}
              </div>
              {selected.type === 'event' && selected.data.is_recurring && (
                <div style={{ fontSize: '11px', color: '#9333ea', marginTop: '3px', fontWeight: '600' }}>🔁 חוזר שבועי</div>
              )}
            </div>
            <button onClick={() => setSelected(null)} style={{ background: '#f3f4f6', border: 'none', borderRadius: '8px', width: '28px', height: '28px', cursor: 'pointer', color: '#888', fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
          </div>

          {/* ── Activity panel ── */}
          {selected.type === 'activity' && (
            loadingSession ? <LoadingSpinner /> : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

                {/* 1. Attendance — FIRST */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <div style={{ fontSize: '13px', fontWeight: '800', color: '#1a472a' }}>נוכחות</div>
                    <div style={{ background: '#dcfce7', color: '#16a34a', borderRadius: '8px', padding: '3px 10px', fontSize: '14px', fontWeight: '700' }}>{presentCount}/{enrollments.length}</div>
                  </div>
                  {enrollments.length === 0 ? (
                    <p style={{ color: '#ccc', textAlign: 'center', fontSize: '13px' }}>אין תלמידים רשומים</p>
                  ) : (
                    <>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '10px' }}>
                        {enrollments.map(e => {
                          const present = attendance[e.player_id]
                          return (
                            <button key={e.player_id} onClick={() => toggleAttendance(e.player_id)} style={{
                              display: 'flex', alignItems: 'center', gap: '12px',
                              background: present === true ? '#f0fdf4' : present === false ? '#fef2f2' : '#fafafa',
                              border: `2px solid ${present === true ? '#bbf7d0' : present === false ? '#fecaca' : '#eee'}`,
                              borderRadius: '12px', padding: '12px 14px', cursor: 'pointer', textAlign: 'right', width: '100%',
                            }}>
                              <span style={{ fontSize: '22px', minWidth: '26px' }}>{present === true ? '✅' : present === false ? '❌' : '⬜'}</span>
                              <div style={{ fontWeight: '600', fontSize: '15px', color: '#111', flex: 1 }}>{e.player?.name}</div>
                              {e.status === 'pending' && (
                                <span style={{
                                  fontSize: '11px', fontWeight: '700', color: '#b45309', background: '#fef3c7',
                                  border: '1px solid #fde68a', borderRadius: '20px', padding: '3px 9px', whiteSpace: 'nowrap',
                                }}>לא שילם</span>
                              )}
                            </button>
                          )
                        })}
                      </div>
                      <button onClick={saveAttendance} disabled={saving} style={{ width: '100%', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '12px', padding: '13px', fontSize: '15px', fontWeight: '700', cursor: 'pointer', opacity: saving ? 0.6 : 1 }}>
                        {saving ? 'שומר...' : '💾 שמור נוכחות'}
                      </button>
                    </>
                  )}
                </div>

                {/* 1b. Registered for this class's other weekday only — tracked separately */}
                {otherDayEnrollments.length > 0 && (
                  <div style={{ borderTop: '2px dashed #fde68a', paddingTop: '14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                      <div style={{ fontSize: '13px', fontWeight: '800', color: '#b45309' }}>רשומים ליום אחר בלבד</div>
                      <div style={{ background: '#fef3c7', color: '#b45309', borderRadius: '8px', padding: '3px 10px', fontSize: '14px', fontWeight: '700' }}>{otherDayPresentCount}/{otherDayEnrollments.length}</div>
                    </div>
                    <p style={{ fontSize: '12px', color: '#aaa', margin: '0 0 10px' }}>רשומים לפעם בשבוע ביום אחר של החוג. סמנו מי הגיע היום, למעקב.</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {otherDayEnrollments.map(e => {
                        const came = attendance[e.player_id] === true
                        const extraTimes = (extraDayPastCounts[e.player_id] || 0) + (came ? 1 : 0)
                        const regActivity = activities.find(a => a.id === e.activity_id)
                        const regDays = (regActivity?.days_of_week?.length ? regActivity.days_of_week : [regActivity?.day_of_week]).map(d => DAYS_HE[d]).filter(Boolean).join(', ')
                        return (
                          <button key={e.player_id} onClick={() => toggleAttendance(e.player_id)} style={{
                            display: 'flex', alignItems: 'center', gap: '12px',
                            background: came ? '#fffbeb' : '#fafafa',
                            border: `2px solid ${came ? '#fde68a' : '#eee'}`,
                            borderRadius: '12px', padding: '10px 14px', cursor: 'pointer', textAlign: 'right', width: '100%',
                          }}>
                            <span style={{ fontSize: '20px', minWidth: '26px' }}>{came ? '✅' : '⬜'}</span>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: '600', fontSize: '15px', color: '#111' }}>{e.player?.name}</div>
                              <div style={{ fontSize: '11px', color: '#999' }}>רשום ליום {regDays}</div>
                            </div>
                            {extraTimes > 0 && (
                              <span style={{
                                fontSize: '11px', fontWeight: '700', color: '#b45309', background: '#fef3c7',
                                border: '1px solid #fde68a', borderRadius: '20px', padding: '3px 9px', whiteSpace: 'nowrap',
                              }}>הגיע/ה {extraTimes} {extraTimes === 1 ? 'פעם נוספת' : 'פעמים נוספות'}</span>
                            )}
                            {e.status === 'pending' && (
                              <span style={{
                                fontSize: '11px', fontWeight: '700', color: '#b45309', background: '#fef3c7',
                                border: '1px solid #fde68a', borderRadius: '20px', padding: '3px 9px', whiteSpace: 'nowrap',
                              }}>לא שילם</span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* 2. Add player from full list — collapsed behind a toggle */}
                <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: '14px' }}>
                  <button onClick={() => setShowAddPerson(v => !v)} style={{
                    display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', cursor: 'pointer',
                    fontSize: '13px', fontWeight: '700', color: '#555', padding: 0, marginBottom: showAddPerson ? '8px' : 0,
                  }}>
                    <span>{showAddPerson ? '−' : '+'}</span> הוסף מתאמן לחוג
                  </button>
                  {showAddPerson && (
                    <>
                      <input value={addPlayerSearch} onChange={e => setAddPlayerSearch(e.target.value)} placeholder="חיפוש שם..." style={{ ...inputStyle, fontSize: '14px', marginBottom: '8px' }} autoFocus />
                      <div style={{ maxHeight: '180px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {allPlayers.filter(p => !enrollments.some(en => en.player_id === p.id) && (!addPlayerSearch || p.name.includes(addPlayerSearch))).map(p => (
                          <button key={p.id} onClick={() => addPlayerToActivity(p.id)} disabled={addingPlayer} style={{
                            display: 'flex', alignItems: 'center', gap: '8px', background: '#f0f7f0', border: '1px solid #c5ddc5',
                            borderRadius: '10px', padding: '10px 12px', cursor: 'pointer', textAlign: 'right', width: '100%', opacity: addingPlayer ? 0.6 : 1,
                            color: '#1a472a', fontWeight: '600', fontSize: '14px',
                          }}>
                            <span>+</span>
                            <span>{p.name}</span>
                          </button>
                        ))}
                        {allPlayers.filter(p => !enrollments.some(en => en.player_id === p.id) && (!addPlayerSearch || p.name.includes(addPlayerSearch))).length === 0 && (
                          <p style={{ color: '#bbb', fontSize: '13px', textAlign: 'center', margin: '8px 0' }}>כל המתאמנים כבר רשומים</p>
                        )}
                      </div>
                    </>
                  )}
                </div>

                {/* 3. Session details — last */}
                <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: '14px' }}>
                  <div style={{ fontSize: '12px', fontWeight: '700', color: '#aaa', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>סטטוס מפגש</div>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '12px' }}>
                    {Object.entries(STATUS_EVENT).map(([key, val]) => (
                      <button key={key} onClick={() => setActivitySession(s => ({ ...s, status: key }))} style={{
                        background: activitySession.status === key ? val.color : '#fff',
                        color: activitySession.status === key ? '#fff' : val.color,
                        border: `1px solid ${activitySession.status === key ? val.color : '#ddd'}`,
                        borderRadius: '8px', padding: '6px 12px', cursor: 'pointer', fontSize: '12px', fontWeight: '600',
                      }}>{val.label}</button>
                    ))}
                  </div>
                  <textarea value={activitySession.notes} onChange={e => setActivitySession(s => ({ ...s, notes: e.target.value }))}
                    placeholder="הערות מפגש..." rows={2}
                    style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit', fontSize: '13px', marginBottom: '8px' }} />
                  <button onClick={saveActivitySession} disabled={savingSession} style={{ ...primaryBtn, width: '100%', opacity: savingSession ? 0.6 : 1, fontSize: '13px' }}>
                    {savingSession ? 'שומר...' : 'שמור פרטי מפגש'}
                  </button>
                </div>

              </div>
            )
          )}

          {/* ── Trial lesson panel ── */}
          {selected.type === 'trial' && (() => {
            const signups = selected.data.signups
            const attendedCount = signups.filter(s => s.attended === true).length
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <div style={{ fontSize: '13px', fontWeight: '800', color: '#b45309' }}>נוכחות</div>
                    <div style={{ background: '#dcfce7', color: '#16a34a', borderRadius: '8px', padding: '3px 10px', fontSize: '14px', fontWeight: '700' }}>{attendedCount}/{signups.length}</div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {signups.map(s => {
                      const present = s.attended
                      return (
                        <div key={s.id} style={{
                          background: present === true ? '#f0fdf4' : present === false ? '#fef2f2' : '#fafafa',
                          border: `2px solid ${present === true ? '#bbf7d0' : present === false ? '#fecaca' : '#eee'}`,
                          borderRadius: '12px', padding: '10px 14px',
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <button onClick={() => toggleTrialAttendance(s.id)} disabled={savingTrialAttendance} style={{
                              display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0,
                              background: 'none', border: 'none', cursor: 'pointer', textAlign: 'right', padding: 0,
                            }}>
                              <span style={{ fontSize: '22px', minWidth: '26px' }}>{present === true ? '✅' : present === false ? '❌' : '⬜'}</span>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontWeight: '600', fontSize: '15px', color: '#111' }}>{s.full_name}</div>
                                <div style={{ fontSize: '12px', color: '#888', marginTop: '1px' }}>{s.phone}{s.child_notes ? ` · ${s.child_notes}` : ''}</div>
                              </div>
                            </button>
                            <button onClick={() => deleteTrialSignup(s.id, s.full_name)} title="הסר מהשיעור" style={{
                              background: 'none', border: 'none', cursor: 'pointer', color: '#bbb', fontSize: '16px',
                              padding: '4px 6px', flexShrink: 0,
                            }}>✕</button>
                          </div>
                          <input
                            defaultValue={s.attendance_note || ''}
                            onBlur={e => { if (e.target.value !== (s.attendance_note || '')) saveTrialAttendanceNote(s.id, e.target.value) }}
                            placeholder="הערה (לדוגמה: הגיע באיחור, מעוניין להירשם...)"
                            style={{ ...inputStyle, fontSize: '12px', padding: '7px 10px', marginTop: '8px' }}
                          />
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Add spontaneous walk-in */}
                <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: '14px' }}>
                  <button onClick={() => setShowAddPerson(v => !v)} style={{
                    display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', cursor: 'pointer',
                    fontSize: '13px', fontWeight: '700', color: '#555', padding: 0, marginBottom: showAddPerson ? '8px' : 0,
                  }}>
                    <span>{showAddPerson ? '−' : '+'}</span> הוסף מגיע ספונטני
                  </button>
                  {showAddPerson && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <input
                      value={walkInName}
                      onChange={e => setWalkInName(e.target.value)}
                      placeholder="שם"
                      style={{ ...inputStyle, fontSize: '14px' }}
                      autoFocus
                    />
                    <input
                      value={walkInNotes}
                      onChange={e => setWalkInNotes(e.target.value)}
                      placeholder="הערה (למשל כיתה) — אופציונלי"
                      style={{ ...inputStyle, fontSize: '14px' }}
                    />
                    <button onClick={addWalkInTrial} disabled={addingWalkIn || !walkInName.trim()} style={{
                      background: '#fffbeb', color: '#b45309', border: '1px solid #fde68a',
                      borderRadius: '10px', padding: '10px 12px', cursor: 'pointer', fontWeight: '700', fontSize: '14px',
                      opacity: (addingWalkIn || !walkInName.trim()) ? 0.6 : 1,
                    }}>
                      {addingWalkIn ? 'מוסיף...' : '+ הוסף לרשימה'}
                    </button>
                  </div>
                  )}
                </div>
              </div>
            )
          })()}

          {/* ── Private slot panel ── */}
          {selected.type === 'privateSlot' && (
            loadingSlotBooking ? <LoadingSpinner /> : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ fontSize: '13px', color: '#555', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div>{selected.data.price > 0 && `💰 ₪${selected.data.price} · `}⏱ {selected.data.duration_minutes} דקות</div>
                  {selected.data.location_id && locations.find(l => l.id === selected.data.location_id) && (
                    <div>📍 {locations.find(l => l.id === selected.data.location_id).name}</div>
                  )}
                  {selected.data.notes && <div>📝 {selected.data.notes}</div>}
                  {selected.data.template_id && <div style={{ color: '#0e7490' }}>🔁 משבצת קבועה — נוצרת אוטומטית כל שבוע</div>}
                </div>

                <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: '14px' }}>
                  <div style={{ fontSize: '13px', fontWeight: '800', color: '#0e7490', marginBottom: '10px' }}>הרשמה</div>
                  {!slotBooking ? (
                    <div>
                      <p style={{ color: '#ccc', textAlign: 'center', fontSize: '13px', marginBottom: '10px' }}>עדיין אין הרשמה למשבצת זו</p>
                      <button onClick={() => setShowAddPerson(v => !v)} style={{
                        display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', cursor: 'pointer',
                        fontSize: '13px', fontWeight: '700', color: '#555', padding: 0, marginBottom: showAddPerson ? '8px' : 0,
                      }}>
                        <span>{showAddPerson ? '−' : '+'}</span> הוסף הרשמה ידנית
                      </button>
                      {showAddPerson && (
                        <>
                          <div style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}>
                            <button onClick={() => { setNewBookingPaymentMethod('immediate'); setNewBookingProgram('') }} style={{
                              flex: 1, background: newBookingPaymentMethod === 'immediate' ? '#0e7490' : '#fff',
                              color: newBookingPaymentMethod === 'immediate' ? '#fff' : '#0e7490',
                              border: '1px solid #0e7490', borderRadius: '8px', padding: '7px', cursor: 'pointer', fontSize: '12px', fontWeight: '700',
                            }}>תשלום מיידי</button>
                            <button onClick={() => { setNewBookingPaymentMethod('balance'); setNewBookingProgram('') }} style={{
                              flex: 1, background: newBookingPaymentMethod === 'balance' ? '#0e7490' : '#fff',
                              color: newBookingPaymentMethod === 'balance' ? '#fff' : '#0e7490',
                              border: '1px solid #0e7490', borderRadius: '8px', padding: '7px', cursor: 'pointer', fontSize: '12px', fontWeight: '700',
                            }}>מיתרת חבילה</button>
                            <button onClick={() => { setNewBookingPaymentMethod('manual'); setNewBookingProgram('') }} style={{
                              flex: 1, background: newBookingPaymentMethod === 'manual' ? '#0e7490' : '#fff',
                              color: newBookingPaymentMethod === 'manual' ? '#fff' : '#0e7490',
                              border: '1px solid #0e7490', borderRadius: '8px', padding: '7px', cursor: 'pointer', fontSize: '12px', fontWeight: '700',
                            }}>ללא תשלום</button>
                          </div>
                          <div style={{ fontSize: '11px', color: '#888', marginBottom: '4px' }}>לא הוא משלם — תוכנית:</div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
                            {PRIVATE_PROGRAMS.map(name => (
                              <button key={name} onClick={() => { setNewBookingPaymentMethod('program'); setNewBookingProgram(name) }} style={{
                                flex: 1, background: newBookingProgram === name ? '#7c3aed' : '#fff',
                                color: newBookingProgram === name ? '#fff' : '#7c3aed',
                                border: '1px solid #7c3aed', borderRadius: '8px', padding: '7px', cursor: 'pointer', fontSize: '12px', fontWeight: '700',
                              }}>{name}</button>
                            ))}
                          </div>
                          <input value={addPlayerSearch} onChange={e => setAddPlayerSearch(e.target.value)} placeholder="חיפוש שם..." style={{ ...inputStyle, fontSize: '14px', marginBottom: '8px' }} autoFocus />
                          <div style={{ maxHeight: '180px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            {allPlayers.filter(p => !addPlayerSearch || p.name.includes(addPlayerSearch)).map(p => (
                              <button key={p.id} onClick={() => addPlayerToPrivateSlot(p.id, newBookingPaymentMethod)} disabled={addingSlotPlayer} style={{
                                display: 'flex', alignItems: 'center', gap: '8px', background: '#ecfeff', border: '1px solid #a5f3fc',
                                borderRadius: '10px', padding: '10px 12px', cursor: 'pointer', textAlign: 'right', width: '100%', opacity: addingSlotPlayer ? 0.6 : 1,
                                color: '#0e7490', fontWeight: '600', fontSize: '14px',
                              }}>
                                <span>+</span>
                                <span>{p.name}</span>
                              </button>
                            ))}
                            {allPlayers.filter(p => !addPlayerSearch || p.name.includes(addPlayerSearch)).length === 0 && (
                              <p style={{ color: '#bbb', fontSize: '13px', textAlign: 'center', margin: '8px 0' }}>לא נמצאו מתאמנים</p>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <div style={{
                      display: 'flex', flexDirection: 'column', gap: '6px',
                      background: '#ecfeff', border: '1px solid #a5f3fc', borderRadius: '12px', padding: '12px 14px',
                    }}>
                      <div style={{ fontWeight: '700', fontSize: '15px', color: '#111' }}>{slotBooking.player?.name || slotBooking.guest_name}</div>
                      <div style={{ fontSize: '12px', color: '#888' }}>{slotBooking.profile?.full_name || (slotBooking.guest_name ? 'הוזמן ידנית' : '')} {slotBooking.profile?.phone || slotBooking.guest_phone || ''}</div>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '4px' }}>
                        <span style={{
                          fontSize: '11px', fontWeight: '700', borderRadius: '20px', padding: '3px 9px',
                          color: slotBooking.status === 'active' ? '#16a34a' : '#b45309',
                          background: slotBooking.status === 'active' ? '#dcfce7' : '#fef3c7',
                        }}>{slotBooking.payment_method === 'program' ? `תוכנית: ${slotBooking.program} ✓` : slotBooking.payment_method === 'manual' ? 'נרשם ידנית ✓' : slotBooking.status === 'active' ? 'שולם ✓' : 'ממתין לתשלום'}</span>
                        <span style={{ fontSize: '11px', color: '#888' }}>{slotBooking.payment_method === 'balance' ? 'מיתרת חבילה' : slotBooking.payment_method === 'program' ? 'לא משלם בעצמו' : slotBooking.payment_method === 'manual' ? `ללא תשלום במערכת${slotBooking.price ? ` · ₪${slotBooking.price}` : ''}` : `תשלום מיידי · ₪${slotBooking.price ?? selected.data.price}`}</span>
                      </div>
                      {slotBooking.status === 'pending' && (
                        <button onClick={confirmSlotBookingPayment} disabled={confirmingBooking} style={{
                          marginTop: '8px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '10px',
                          padding: '9px', cursor: 'pointer', fontWeight: '700', fontSize: '13px', opacity: confirmingBooking ? 0.6 : 1,
                        }}>{confirmingBooking ? 'מאשר...' : 'אשר תשלום'}</button>
                      )}
                      {slotBooking.status === 'pending' && slotBooking.payment_method === 'immediate' && (
                        <div style={{ marginTop: '8px' }}>
                          <div style={{ fontSize: '11px', color: '#888', marginBottom: '5px' }}>שלח קישור תשלום:</div>
                          <ShareLinkButtons
                            phone={slotBooking.profile?.phone || slotBooking.guest_phone}
                            message={inviteMessage({
                              name: slotBooking.player?.name || slotBooking.guest_name, slotDate: selected.data.slot_date, time: selected.data.time,
                              duration: selected.data.duration_minutes, price: slotBooking.price ?? selected.data.price, location: locations.find(l => l.id === selected.data.location_id)?.name,
                              link: payLinkFor(slotBooking.id),
                            })}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <button onClick={() => deletePrivateSlot(selected.data)} disabled={deletingSlot} style={{
                  background: '#fff', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '10px',
                  padding: '10px', cursor: 'pointer', fontWeight: '700', fontSize: '13px', opacity: deletingSlot ? 0.6 : 1,
                }}>{deletingSlot ? 'מוחק...' : 'מחק משבצת'}</button>
              </div>
            )
          )}

          {/* ── Event panel ── */}
          {selected.type === 'event' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

              {isFixedLesson(selected.data) && !loadingEventPlayers && (eventRoster.size === 1 || (eventRoster.size === 0 && fixedLessonDetails(selected.data.title).program)) && (
                <button onClick={() => recordFixedLesson([...eventRoster][0])} disabled={billingLesson} style={{
                  background: '#16a34a', color: '#fff', border: 'none', borderRadius: '12px', padding: '14px',
                  cursor: 'pointer', fontWeight: '700', fontSize: '15px', opacity: billingLesson ? 0.6 : 1,
                }}>{billingLesson ? 'שומר...' : fixedLessonDetails(selected.data.title).program
                  ? `✓ הגיע/ה — רישום (${fixedLessonDetails(selected.data.title).program})`
                  : '✓ הגיע/ה — לשליחת דרישת תשלום'}</button>
              )}

              {/* 1. Attendance — FIRST */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <div style={{ fontSize: '13px', fontWeight: '800', color: '#7c3aed' }}>נוכחות</div>
                  {eventPresentCount > 0 && <div style={{ background: '#dcfce7', color: '#16a34a', borderRadius: '8px', padding: '3px 10px', fontSize: '14px', fontWeight: '700' }}>{eventPresentCount}/{eventRoster.size}</div>}
                </div>
                {loadingEventPlayers ? <p style={{ color: '#bbb', fontSize: '13px' }}>טוען...</p> : (() => {
                  const rosterPlayers = allPlayers.filter(p => eventRoster.has(p.id) && (!playerSearch || p.name.includes(playerSearch)))
                  return rosterPlayers.length === 0
                    ? <p style={{ color: '#ccc', fontSize: '13px', textAlign: 'center' }}>אין מתאמנים ברשימה עדיין</p>
                    : (
                      <>
                        <input value={playerSearch} onChange={e => setPlayerSearch(e.target.value)} placeholder="חיפוש..." style={{ ...inputStyle, fontSize: '14px', marginBottom: '8px' }} />
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '10px' }}>
                          {rosterPlayers.map(p => {
                            const present = eventPlayerMap[p.id]
                            return (
                              <button key={p.id} onClick={() => toggleEventPlayer(p.id)} style={{
                                display: 'flex', alignItems: 'center', gap: '12px',
                                background: present === true ? '#f0fdf4' : present === false ? '#fef2f2' : '#fafafa',
                                border: `2px solid ${present === true ? '#bbf7d0' : present === false ? '#fecaca' : '#eee'}`,
                                borderRadius: '12px', padding: '12px 14px', cursor: 'pointer', textAlign: 'right', width: '100%',
                              }}>
                                <span style={{ fontSize: '22px', minWidth: '26px' }}>{present === true ? '✅' : present === false ? '❌' : '⬜'}</span>
                                <div style={{ fontWeight: '600', fontSize: '15px', color: '#111' }}>{p.name}</div>
                              </button>
                            )
                          })}
                        </div>
                        <button onClick={saveEventPlayers} disabled={savingEventPlayers} style={{ width: '100%', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '12px', padding: '13px', fontSize: '15px', fontWeight: '700', cursor: 'pointer', opacity: savingEventPlayers ? 0.6 : 1 }}>
                          {savingEventPlayers ? 'שומר...' : '💾 שמור נוכחות'}
                        </button>
                      </>
                    )
                })()}
              </div>

              {/* 2. Add to roster from full list — collapsed behind a toggle */}
              <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: '14px' }}>
                <button onClick={() => setShowAddPerson(v => !v)} style={{
                  display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', cursor: 'pointer',
                  fontSize: '13px', fontWeight: '700', color: '#555', padding: 0, marginBottom: showAddPerson ? '8px' : 0,
                }}>
                  <span>{showAddPerson ? '−' : '+'}</span> הוסף לרשימת האירוע
                </button>
                {showAddPerson && (
                  <>
                    <input value={addPlayerSearch} onChange={e => setAddPlayerSearch(e.target.value)} placeholder="חיפוש שם..." style={{ ...inputStyle, fontSize: '14px', marginBottom: '8px' }} autoFocus />
                    <div style={{ maxHeight: '160px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {allPlayers.filter(p => !eventRoster.has(p.id) && (!addPlayerSearch || p.name.includes(addPlayerSearch))).map(p => (
                        <button key={p.id} onClick={async () => {
                          await supabase.from('admin_event_roster').insert({ event_id: selected.data.id, player_id: p.id })
                          setEventRoster(prev => new Set([...prev, p.id]))
                        }} style={{
                          display: 'flex', alignItems: 'center', gap: '8px', background: '#f5f3ff', border: '1px solid #ddd9fe',
                          borderRadius: '10px', padding: '10px 12px', cursor: 'pointer', textAlign: 'right', width: '100%',
                          color: '#7c3aed', fontWeight: '600', fontSize: '14px',
                        }}>
                          <span>+</span><span>{p.name}</span>
                        </button>
                      ))}
                      {allPlayers.filter(p => !eventRoster.has(p.id) && (!addPlayerSearch || p.name.includes(addPlayerSearch))).length === 0 && (
                        <p style={{ color: '#bbb', fontSize: '13px', textAlign: 'center', margin: '8px 0' }}>כולם כבר ברשימה</p>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* 3. Event details — last */}
              <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: '14px' }}>
                {selected.data.description && <p style={{ margin: '0 0 10px', fontSize: '13px', color: '#666', lineHeight: 1.5 }}>{selected.data.description}</p>}
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
                  {Object.entries(STATUS_EVENT).map(([key, val]) => (
                    <button key={key} onClick={() => setEventStatus(key)} style={{
                      background: eventStatus === key ? val.color : '#fff',
                      color: eventStatus === key ? '#fff' : val.color,
                      border: `1px solid ${eventStatus === key ? val.color : '#ddd'}`,
                      borderRadius: '8px', padding: '6px 12px', cursor: 'pointer', fontSize: '12px', fontWeight: '600',
                    }}>{val.label}</button>
                  ))}
                </div>
                <textarea value={eventNotes} onChange={e => setEventNotes(e.target.value)} placeholder="הערות..." rows={2}
                  style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit', fontSize: '13px', marginBottom: '8px' }} />
                <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                  <button onClick={saveEventDetails} disabled={savingEvent} style={{ flex: 1, background: '#7c3aed', color: '#fff', border: 'none', borderRadius: '10px', padding: '10px', fontSize: '13px', fontWeight: '600', cursor: 'pointer', opacity: savingEvent ? 0.6 : 1 }}>
                    {savingEvent ? 'שומר...' : 'שמור'}
                  </button>
                  <button onClick={() => openEditForm(selected.data)} style={{ background: '#f5f3ff', color: '#7c3aed', border: '1px solid #ddd9fe', borderRadius: '10px', padding: '10px 14px', fontSize: '13px', cursor: 'pointer', fontWeight: '600' }}>
                    ✏️
                  </button>
                </div>
              </div>

              {/* Delete */}
              <div style={{ borderTop: '1px solid #fee2e2', paddingTop: '14px' }}>
                {!showDeleteOptions ? (
                  <button onClick={() => setShowDeleteOptions(true)} style={{ width: '100%', background: '#fff', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '10px', padding: '8px', fontSize: '13px', cursor: 'pointer' }}>
                    מחק אירוע...
                  </button>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                    <div style={{ fontSize: '12px', color: '#dc2626', fontWeight: '700', marginBottom: '2px' }}>אשר מחיקה:</div>
                    {selected.data.is_recurring && (
                      <button onClick={deleteEventFromNow} disabled={deletingEvent} style={{ background: '#fff7ed', color: '#c2410c', border: '1px solid #fed7aa', borderRadius: '10px', padding: '9px', fontSize: '13px', cursor: 'pointer' }}>
                        מהיום והלאה (שומר היסטוריה)
                      </button>
                    )}
                    <button onClick={deleteEventAll} disabled={deletingEvent} style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '10px', padding: '9px', fontSize: '13px', cursor: 'pointer' }}>
                      מחק הכל לחלוטין
                    </button>
                    <button onClick={() => setShowDeleteOptions(false)} style={{ background: '#fafafa', color: '#888', border: '1px solid #eee', borderRadius: '10px', padding: '7px', fontSize: '12px', cursor: 'pointer' }}>
                      ביטול
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        </div>
      )}
    </div>
    </div>
  )
}

/* ─── Shared UI components ─── */
function SectionHeader({ title, action }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
      <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '800', color: '#111' }}>{title}</h2>
      {action && (
        <button onClick={action.onClick} style={primaryBtn}>{action.label}</button>
      )}
    </div>
  )
}

function StatusPill({ label, color, bg }) {
  return (
    <div style={{ background: bg, color, borderRadius: '20px', padding: '4px 12px', fontSize: '12px', fontWeight: '700', whiteSpace: 'nowrap' }}>{label}</div>
  )
}

function ActionBtn({ label, color, outline, onClick, disabled }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{
      background: outline ? '#fff' : color, color: outline ? color : '#fff',
      border: `1px solid ${color}`, borderRadius: '8px', padding: '6px 14px',
      cursor: 'pointer', fontSize: '13px', fontWeight: '500', opacity: disabled ? 0.5 : 1,
    }}>{label}</button>
  )
}

function LoadingSpinner() {
  return <div style={{ textAlign: 'center', padding: '40px', color: '#bbb', fontSize: '14px' }}>טוען...</div>
}

function EmptyState({ text }) {
  return <div style={{ textAlign: 'center', padding: '60px 20px', color: '#ccc', fontSize: '14px' }}>{text}</div>
}

const navBtn = {
  background: '#fff', border: '1px solid #e8ece8', borderRadius: '10px',
  padding: '8px 16px', cursor: 'pointer', fontSize: '13px', color: '#555', fontWeight: '500',
  boxShadow: '0 2px 6px rgba(0,0,0,0.05)',
}
