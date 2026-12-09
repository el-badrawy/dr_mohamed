import { useCallback, useEffect, useState } from 'react'
import {
  Lock,
  LogOut,
  CalendarDays,
  BarChart3,
  Stethoscope,
  Settings,
  Search,
  Check,
  CheckCheck,
  XCircle,
  Trash2,
  MessageCircle,
  Plus,
  DollarSign,
  Clock3,
  Users,
  Pencil,
  Save,
  Images,
  Database,
  Upload,
} from 'lucide-react'
import { api } from '../api/client.js'
import StatusBadge from './StatusBadge.jsx'
import {
  buildPatientWhatsAppUrl,
  formatTime12,
  getLocalDateOffset,
  normalizeWhatsappNumber,
} from '../utils/format.js'

function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const maxWidth = 800
        const scale = Math.min(1, maxWidth / img.width)
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.78))
      }
      img.onerror = reject
      img.src = reader.result
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

export default function AdminDashboard({
  t,
  lang,
  settings,
  onSettingsUpdated,
  onServicesUpdated,
  onPortfolioUpdated,
  onNotify,
}) {
  const [pin, setPin] = useState(() => sessionStorage.getItem('clinic_admin_pin') || '')
  const [pinInput, setPinInput] = useState('')
  const [authenticated, setAuthenticated] = useState(false)
  const [authLoading, setAuthLoading] = useState(false)

  const [activeTab, setActiveTab] = useState('schedule')
  const [appointments, setAppointments] = useState([])
  const [stats, setStats] = useState(null)
  const [allServices, setAllServices] = useState([])
  const [portfolioCases, setPortfolioCases] = useState([])
  const [loadingData, setLoadingData] = useState(false)

  const [statusFilter, setStatusFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('')
  const [searchFilter, setSearchFilter] = useState('')
  const [queueAlerts, setQueueAlerts] = useState([])

  const [showAddModal, setShowAddModal] = useState(false)
  const [walkIn, setWalkIn] = useState({
    patient_name: '',
    patient_phone: '',
    service_id: '',
    appointment_date: getLocalDateOffset(0),
    appointment_time: '10:00',
    notes: '',
  })
  const [walkInSlots, setWalkInSlots] = useState([])

  const [newService, setNewService] = useState({
    name_ar: '',
    name_en: '',
    description_ar: '',
    description_en: '',
    duration_min: 30,
    price_egp: 500,
  })
  const [editingServiceId, setEditingServiceId] = useState(null)
  const [editServiceForm, setEditServiceForm] = useState(null)

  const [newCase, setNewCase] = useState({
    title_ar: '',
    title_en: '',
    category: '',
    description_ar: '',
    description_en: '',
    duration_text_ar: '',
    duration_text_en: '',
    before_image_url: '',
    after_image_url: '',
  })

  const [settingsForm, setSettingsForm] = useState(null)

  useEffect(() => {
    if (settings) {
      setSettingsForm({
        clinic_name_ar: settings.clinic_name_ar || '',
        clinic_name_en: settings.clinic_name_en || '',
        doctor_name_ar: settings.doctor_name_ar || '',
        doctor_name_en: settings.doctor_name_en || '',
        work_start: settings.work_start || '10:00',
        work_end: settings.work_end || '21:00',
        slot_minutes: settings.slot_minutes || 30,
        closed_days: settings.closed_days || [5],
        clinic_phone: settings.clinic_phone || '',
        whatsapp_number: settings.whatsapp_number || '',
        address_ar: settings.address_ar || '',
        address_en: settings.address_en || '',
        admin_pin: '',
      })
    }
  }, [settings])

const loadDashboardData = useCallback(
    async (activePin) => {
      if (!activePin) return
      setLoadingData(true)
      try {
        const [appts, st, srvs, cases] = await Promise.all([
          api.getAppointments(
            {
              status: statusFilter,
              date: dateFilter,
              search: searchFilter,
            },
            activePin
          ),
          api.getStats(activePin),
          api.getServices(true),
          api.getPortfolio(),
        ])
        setAppointments(appts)
        setStats(st)
        setAllServices(srvs)
        setPortfolioCases(cases)

        const activeSrvs = srvs.filter((s) => s.active)
        if (activeSrvs.length > 0) {
          setWalkIn((prev) =>
            prev.service_id ? prev : { ...prev, service_id: activeSrvs[0].id }
          )
          setNewCase((prev) =>
            prev.category ? prev : { ...prev, category: String(activeSrvs[0].id) }
          )
        }
      } catch (err) {
        if (err.status === 401) {
          sessionStorage.removeItem('clinic_admin_pin')
          setAuthenticated(false)
          setPin('')
        }
      } finally {
        setLoadingData(false)
      }
    },
    [statusFilter, dateFilter, searchFilter]
  )

  useEffect(() => {
    if (pin && !authenticated) {
      api
        .verifyAdmin(pin)
        .then(() => setAuthenticated(true))
        .catch(() => {
          sessionStorage.removeItem('clinic_admin_pin')
          setPin('')
        })
    }
  }, [pin, authenticated])

  useEffect(() => {
    if (authenticated && pin) {
      loadDashboardData(pin)
    }
  }, [authenticated, pin, loadDashboardData])

  useEffect(() => {
    if (!showAddModal) return
    api
      .getSlots(walkIn.appointment_date)
      .then((d) => {
        const open = (d.slots || []).filter((s) => !s.booked)
        setWalkInSlots(open)
        if (open.length > 0) {
          setWalkIn((prev) => ({ ...prev, appointment_time: open[0].time }))
        }
      })
      .catch(() => setWalkInSlots([]))
  }, [showAddModal, walkIn.appointment_date])

  async function handleLogin(e) {
    e.preventDefault()
    setAuthLoading(true)
    try {
      await api.verifyAdmin(pinInput.trim())
      const validPin = pinInput.trim()
      sessionStorage.setItem('clinic_admin_pin', validPin)
      setPin(validPin)
      setAuthenticated(true)
      setPinInput('')
    } catch {
      onNotify(t.adminWrongPin, 'error')
    } finally {
      setAuthLoading(false)
    }
  }

  function handleLogout() {
    sessionStorage.removeItem('clinic_admin_pin')
    setPin('')
    setAuthenticated(false)
  }

async function handleStatusChange(id, nextStatus) {
  try {
    const res = await api.updateAppointment(id, { status: nextStatus }, pin)
    onNotify(t.statusLabels[nextStatus], 'success')
    if (res?.queueAlerts?.length > 0) {
      setQueueAlerts(res.queueAlerts)
    }
    loadDashboardData(pin)
  } catch (err) {
    onNotify(t.errors[err.code] || t.errors.GENERIC, 'error')
  }
}

  async function handleDelete(id) {
    try {
      await api.deleteAppointment(id, pin)
      onNotify(t.actionDelete, 'success')
      loadDashboardData(pin)
    } catch {
      onNotify(t.errors.GENERIC, 'error')
    }
  }

  async function handleAddWalkIn(e) {
    e.preventDefault()
    try {
      await api.createAppointment(
        {
          ...walkIn,
          service_id: Number(walkIn.service_id),
          status: 'confirmed',
        },
        pin
      )
      setShowAddModal(false)
      setWalkIn((prev) => ({
        ...prev,
        patient_name: '',
        patient_phone: '',
        notes: '',
      }))
      onNotify(t.ticketSuccessTitle, 'success')
      loadDashboardData(pin)
    } catch (err) {
      onNotify(t.errors[err.code] || t.errors.GENERIC, 'error')
    }
  }

  async function handleAddService(e) {
    e.preventDefault()
    try {
      await api.createService(newService, pin)
      setNewService({
        name_ar: '',
        name_en: '',
        description_ar: '',
        description_en: '',
        duration_min: 30,
        price_egp: 500,
      })
      onNotify(t.serviceSaved, 'success')
      await loadDashboardData(pin)
      onServicesUpdated()
    } catch {
      onNotify(t.errors.GENERIC, 'error')
    }
  }

  function startEditService(srv) {
    setEditingServiceId(srv.id)
    setEditServiceForm({
      name_ar: srv.name_ar,
      name_en: srv.name_en,
      description_ar: srv.description_ar || '',
      description_en: srv.description_en || '',
      price_egp: srv.price_egp,
      duration_min: srv.duration_min,
    })
  }

  async function handleSaveServiceEdit(id) {
    if (!editServiceForm) return
    try {
      await api.updateService(id, editServiceForm, pin)
      setEditingServiceId(null)
      setEditServiceForm(null)
      onNotify(t.serviceSaved, 'success')
      await loadDashboardData(pin)
      onServicesUpdated()
    } catch {
      onNotify(t.errors.GENERIC, 'error')
    }
  }

  async function handleToggleService(srv) {
    try {
      await api.updateService(srv.id, { active: !srv.active }, pin)
      await loadDashboardData(pin)
      onServicesUpdated()
    } catch {
      onNotify(t.errors.GENERIC, 'error')
    }
  }

  async function handleDeleteService(id) {
    try {
      await api.deleteService(id, pin)
      onNotify(t.actionDelete, 'success')
      await loadDashboardData(pin)
      onServicesUpdated()
    } catch (err) {
      onNotify(t.errors[err.code] || t.errors.GENERIC, 'error')
    }
  }

  async function handleCaseImageUpload(field, file) {
    if (!file) return
    try {
      const dataUrl = await compressImageFile(file)
      setNewCase((prev) => ({ ...prev, [field]: dataUrl }))
    } catch {
      onNotify(t.errors.GENERIC, 'error')
    }
  }

async function handleAddCase(e) {
    e.preventDefault()
    try {
      await api.createPortfolioCase(newCase, pin)
      const firstActiveId = allServices.find((s) => s.active)?.id
      setNewCase({
        title_ar: '',
        title_en: '',
        category: firstActiveId ? String(firstActiveId) : '',
        description_ar: '',
        description_en: '',
        duration_text_ar: '',
        duration_text_en: '',
        before_image_url: '',
        after_image_url: '',
      })
      onNotify(t.caseSaved, 'success')
      await loadDashboardData(pin)
      onPortfolioUpdated?.()
    } catch {
      onNotify(t.errors.GENERIC, 'error')
    }
  }

  async function handleDeleteCase(id) {
    try {
      await api.deletePortfolioCase(id, pin)
      onNotify(t.actionDelete, 'success')
      await loadDashboardData(pin)
      onPortfolioUpdated?.()
    } catch {
      onNotify(t.errors.GENERIC, 'error')
    }
  }

  async function handleSaveSettings(e) {
    e.preventDefault()
    if (!settingsForm) return
    const payload = { ...settingsForm }
    if (!payload.admin_pin) {
      delete payload.admin_pin
    }
    try {
      const updated = await api.updateSettings(payload, pin)
      if (payload.admin_pin) {
        sessionStorage.setItem('clinic_admin_pin', payload.admin_pin)
        setPin(payload.admin_pin)
      }
      onSettingsUpdated(updated)
      onNotify(t.settingsSaved, 'success')
    } catch {
      onNotify(t.errors.GENERIC, 'error')
    }
  }

  function toggleClosedDay(dayIdx) {
    if (!settingsForm) return
    const exists = settingsForm.closed_days.includes(dayIdx)
    const nextDays = exists
      ? settingsForm.closed_days.filter((d) => d !== dayIdx)
      : [...settingsForm.closed_days, dayIdx]
    setSettingsForm({ ...settingsForm, closed_days: nextDays })
  }

  if (!authenticated) {
    return (
      <section className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
        <form
          onSubmit={handleLogin}
          className="w-full rounded-2xl border border-sky-100 bg-white p-7 shadow-xl shadow-sky-900/5"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-center text-xl font-extrabold text-slate-900">
            {t.adminLoginTitle}
          </h1>
          <p className="mt-1.5 text-center text-sm text-slate-600">{t.adminLoginSub}</p>

          <div className="mt-6">
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              {t.adminPinLabel}
            </label>
            <input
              type="password"
              required
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="••••"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center font-mono text-lg tracking-widest text-slate-900 outline-none focus:border-sky-500 focus:bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={authLoading}
            className="mt-6 w-full rounded-xl bg-sky-600 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-sky-700"
          >
            {t.adminLoginBtn}
          </button>
        </form>
      </section>
    )
  }

  const maxServiceCount = Math.max(
    1,
    ...(stats?.byService || []).map((item) => Number(item.count) || 0)
  )
  const maxDailyCount = Math.max(
    1,
    ...(stats?.dailyTrend || []).map((item) => Number(item.count) || 0)
  )
  // const isSupabaseConnected = settings?.database_mode === 'supabase'

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t.adminTitle}</h1>
          <p className="text-sm text-slate-500">
            {lang === 'ar' ? settings?.clinic_name_ar : settings?.clinic_name_en}
          </p>
        </div>

        {/* <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${
              isSupabaseConnected
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            <Database className="h-3.5 w-3.5" />
            <span>{isSupabaseConnected ? t.dbModeSupabase : t.dbModeSqlite}</span>
          </span>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
          >
            <LogOut className="h-4 w-4 text-rose-500" />
            <span>{t.adminLogout}</span>
          </button>
        </div> */}
      </div>

      {stats && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">{t.kpiToday}</span>
              <CalendarDays className="h-5 w-5 text-sky-600" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">{stats.todayCount}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">{t.kpiPending}</span>
              <Clock3 className="h-5 w-5 text-amber-500" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-amber-600">{stats.pendingCount}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">{t.kpiConfirmed}</span>
              <Users className="h-5 w-5 text-teal-600" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-teal-700">{stats.confirmedCount}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">{t.kpiRevenue}</span>
              <DollarSign className="h-5 w-5 text-sky-600" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              {stats.expectedRevenue.toLocaleString()}{' '}
              <span className="text-sm font-bold text-slate-500">{t.serviceCurrency}</span>
            </p>
          </div>
        </div>
      )}

      <div className="mt-6 flex gap-2 overflow-x-auto border-b border-slate-200 pb-3 sm:flex-wrap">
        {[
          { id: 'schedule', label: t.tabSchedule, Icon: CalendarDays },
          { id: 'analytics', label: t.tabAnalytics, Icon: BarChart3 },
          { id: 'services', label: t.tabServices, Icon: Stethoscope },
          { id: 'portfolio', label: t.tabPortfolio, Icon: Images },
          { id: 'settings', label: t.tabSettings, Icon: Settings },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
              activeTab === id
                ? 'bg-sky-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>
{queueAlerts.length > 0 && (
  <div className="mt-5 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 shadow-xs">
    <div className="flex items-center justify-between">
      <p className="text-sm font-extrabold text-emerald-900">
        {lang === 'ar'
          ? 'تنبيه الدور: رسائل واتساب جاهزة للمرضى القادمين'
          : 'Queue Alert: Ready WhatsApp messages for upcoming patients'}
      </p>
      <button
        type="button"
        onClick={() => setQueueAlerts([])}
        className="text-xs font-bold text-emerald-700 hover:underline"
      >
        {lang === 'ar' ? 'إغلاق' : 'Dismiss'}
      </button>
    </div>

    <div className="mt-3 space-y-2">
      {queueAlerts.map((alert) => (
        <div
          key={`${alert.id}-${alert.turns_ahead}`}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-white px-4 py-2.5"
        >
          <div className="text-xs sm:text-sm">
            <span className="font-extrabold text-slate-900">{alert.patient_name}</span>{' '}
            <span className="font-mono text-xs text-sky-700">({alert.ticket_code})</span> —{' '}
            <span className="font-bold text-emerald-700">
              {alert.turns_ahead === 0
                ? lang === 'ar'
                  ? 'دوره الآن (التالي للدخول)'
                  : 'Next in line (0 ahead)'
                : alert.turns_ahead === 1
                  ? lang === 'ar'
                    ? 'أمامه مريض واحد (1) فقط'
                    : '1 patient ahead'
                  : lang === 'ar'
                    ? 'أمامه مريضان (2) فقط'
                    : '2 patients ahead'}
            </span>
          </div>

          <a
            href={`https://api.whatsapp.com/send?phone=${normalizeWhatsappNumber(alert.patient_phone)}&text=${encodeURIComponent(alert.message)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>{lang === 'ar' ? 'إرسال واتساب الآن' : 'Send WhatsApp'}</span>
          </a>
        </div>
      ))}
    </div>
  </div>
)}
{activeTab === 'schedule' && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-2.5 sm:gap-3">
              <div className="relative w-full sm:min-w-[220px] sm:flex-1">
                <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 ps-9 pe-3 text-sm outline-none focus:border-sky-500 focus:bg-white"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="min-w-[130px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 outline-none focus:border-sky-500 sm:flex-initial"
              >
                <option value="all">{t.allStatuses}</option>
                <option value="pending">{t.statusLabels.pending}</option>
                <option value="confirmed">{t.statusLabels.confirmed}</option>
                <option value="completed">{t.statusLabels.completed}</option>
                <option value="cancelled">{t.statusLabels.cancelled}</option>
              </select>

              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="min-w-[140px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 outline-none focus:border-sky-500 sm:flex-initial"
              />

              <button
                type="button"
                onClick={() =>
                  setDateFilter(dateFilter === getLocalDateOffset(0) ? '' : getLocalDateOffset(0))
                }
                className={`w-full rounded-xl px-3 py-2 text-xs font-bold transition sm:w-auto ${
                  dateFilter === getLocalDateOffset(0)
                    ? 'bg-sky-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {dateFilter === getLocalDateOffset(0) ? t.allDates : t.filterToday}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowAddModal((v) => !v)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-teal-700 sm:w-auto sm:py-2 sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              <span>{t.addBookingAdmin}</span>
            </button>
          </div>

          {showAddModal && (
            <form
              onSubmit={handleAddWalkIn}
              className="grid gap-3 rounded-2xl border border-teal-200 bg-teal-50/40 p-5 sm:grid-cols-3"
            >
              <input
                type="text"
                required
                placeholder={t.patientNamePlaceholder}
                value={walkIn.patient_name}
                onChange={(e) => setWalkIn({ ...walkIn, patient_name: e.target.value })}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none"
              />
              <input
                type="tel"
                required
                placeholder={t.patientPhonePlaceholder}
                value={walkIn.patient_phone}
                onChange={(e) => setWalkIn({ ...walkIn, patient_phone: e.target.value })}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none"
              />
              <select
                value={walkIn.service_id}
                onChange={(e) => setWalkIn({ ...walkIn, service_id: e.target.value })}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none"
              >
                {allServices
                  .filter((s) => s.active)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {lang === 'ar' ? s.name_ar : s.name_en}
                    </option>
                  ))}
              </select>
              <input
                type="date"
                value={walkIn.appointment_date}
                onChange={(e) => setWalkIn({ ...walkIn, appointment_date: e.target.value })}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none"
              />
              <select
                value={walkIn.appointment_time}
                onChange={(e) => setWalkIn({ ...walkIn, appointment_time: e.target.value })}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none"
              >
                {walkInSlots.map((slot) => (
                  <option key={slot.time} value={slot.time}>
                    {formatTime12(slot.time, lang)}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-teal-700"
              >
                {t.submitBooking}
              </button>
            </form>
          )}

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                  <tr>
                    <th className="px-4 py-3 text-start">{t.colTicket}</th>
                    <th className="px-4 py-3 text-start">{t.colPatient}</th>
                    <th className="px-4 py-3 text-start">{t.colService}</th>
                    <th className="px-4 py-3 text-start">{t.colDateTime}</th>
                    <th className="px-4 py-3 text-start">{t.colStatus}</th>
                    <th className="px-4 py-3 text-end">{t.colActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingData ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        {t.slotsLoading}
                      </td>
                    </tr>
                  ) : appointments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-500">
                        {t.noAppointments}
                      </td>
                    </tr>
                  ) : (
                    appointments.map((appt) => (
                      <tr key={appt.id} className="transition hover:bg-sky-50/40">
                        <td className="px-4 py-3.5 font-mono text-xs font-bold text-sky-700">
                          {appt.ticket_code}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-bold text-slate-900">{appt.patient_name}</p>
                          <p className="text-xs text-slate-500">{appt.patient_phone}</p>
                        </td>
                        <td className="px-4 py-3.5 font-medium text-slate-700">
                          {lang === 'ar' ? appt.service_name_ar : appt.service_name_en}
                        </td>
                        <td className="px-4 py-3.5 text-xs font-bold text-slate-700">
                          <div>{appt.appointment_date}</div>
                          <div className="text-sky-700">
                            {formatTime12(appt.appointment_time, lang)}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={appt.status} labels={t.statusLabels} />
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            {appt.status === 'pending' && (
                              <button
                                type="button"
                                title={t.actionConfirm}
                                onClick={() => handleStatusChange(appt.id, 'confirmed')}
                                className="rounded-lg bg-sky-50 p-1.5 text-sky-700 transition hover:bg-sky-100"
                              >
                                <Check className="h-4 w-4" />
                              </button>
                            )}
                            {(appt.status === 'pending' || appt.status === 'confirmed') && (
                              <button
                                type="button"
                                title={t.actionComplete}
                                onClick={() => handleStatusChange(appt.id, 'completed')}
                                className="rounded-lg bg-teal-50 p-1.5 text-teal-700 transition hover:bg-teal-100"
                              >
                                <CheckCheck className="h-4 w-4" />
                              </button>
                            )}
                            {appt.status !== 'cancelled' && appt.status !== 'completed' && (
                              <button
                                type="button"
                                title={t.actionCancel}
                                onClick={() => handleStatusChange(appt.id, 'cancelled')}
                                className="rounded-lg bg-amber-50 p-1.5 text-amber-700 transition hover:bg-amber-100"
                              >
                                <XCircle className="h-4 w-4" />
                              </button>
                            )}
                            <a
                              href={buildPatientWhatsAppUrl({
                                phone: appt.patient_phone,
                                ticketCode: appt.ticket_code,
                                patientName: appt.patient_name,
                                date: appt.appointment_date,
                                time: appt.appointment_time,
                                status: t.statusLabels[appt.status],
                                lang,
                              })}
                              target="_blank"
                              rel="noreferrer"
                              title={t.actionWhatsapp}
                              className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700 transition hover:bg-emerald-100"
                            >
                              <MessageCircle className="h-4 w-4" />
                            </a>
                            <button
                              type="button"
                              title={t.actionDelete}
                              onClick={() => handleDelete(appt.id)}
                              className="rounded-lg bg-rose-50 p-1.5 text-rose-600 transition hover:bg-rose-100"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'analytics' && stats && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-extrabold text-slate-900">{t.analyticsByService}</h2>
            <div className="mt-5 space-y-4">
              {stats.byService.map((item) => {
                const pct = Math.round((item.count / maxServiceCount) * 100)
                return (
                  <div key={item.id}>
                    <div className="flex justify-between text-xs font-bold text-slate-700">
                      <span>{lang === 'ar' ? item.name_ar : item.name_en}</span>
                      <span>
                        {item.count} {t.appointmentsUnit}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-500 to-teal-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-extrabold text-slate-900">{t.analyticsNextDays}</h2>
            <div className="mt-6 flex h-56 items-end justify-between gap-3 border-b border-slate-100 pb-3">
              {stats.dailyTrend.map((day) => {
                const heightPct = Math.max(8, Math.round((day.count / maxDailyCount) * 100))
                return (
                  <div key={day.date} className="flex flex-1 flex-col items-center gap-2">
                    <span className="text-xs font-extrabold text-sky-700">{day.count}</span>
                    <div className="flex h-36 w-full items-end justify-center">
                      <div
                        className="w-full max-w-[36px] rounded-t-lg bg-sky-500 transition-all hover:bg-teal-500"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {day.date.slice(5)}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'services' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAddService}
            className="space-y-3 self-start rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4"
          >
            <h2 className="text-base font-extrabold text-slate-900">{t.addServiceTitle}</h2>
            <input
              type="text"
              required
              placeholder={t.serviceNameAr}
              value={newService.name_ar}
              onChange={(e) => setNewService({ ...newService, name_ar: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
            />
            <input
              type="text"
              required
              placeholder={t.serviceNameEn}
              value={newService.name_en}
              onChange={(e) => setNewService({ ...newService, name_en: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
            />
            <input
              type="text"
              placeholder={t.serviceDescAr}
              value={newService.description_ar}
              onChange={(e) => setNewService({ ...newService, description_ar: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
            />
            <input
              type="text"
              placeholder={t.serviceDescEn}
              value={newService.description_en}
              onChange={(e) => setNewService({ ...newService, description_en: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  {t.servicePrice}
                </label>
                <input
                  type="number"
                  min={0}
                  value={newService.price_egp}
                  onChange={(e) => setNewService({ ...newService, price_egp: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  {t.serviceMinutes}
                </label>
                <input
                  type="number"
                  min={15}
                  step={15}
                  value={newService.duration_min}
                  onChange={(e) => setNewService({ ...newService, duration_min: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-sky-600 py-2.5 text-sm font-bold text-white transition hover:bg-sky-700"
            >
              {t.addServiceBtn}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-8">
            {allServices.map((srv) => {
              const isEditing = editingServiceId === srv.id && editServiceForm
              return (
                <div
                  key={srv.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <p className="text-xs font-extrabold text-sky-700">{t.editServiceTitle}</p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <input
                          type="text"
                          value={editServiceForm.name_ar}
                          onChange={(e) =>
                            setEditServiceForm({ ...editServiceForm, name_ar: e.target.value })
                          }
                          placeholder={t.serviceNameAr}
                          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
                        />
                        <input
                          type="text"
                          value={editServiceForm.name_en}
                          onChange={(e) =>
                            setEditServiceForm({ ...editServiceForm, name_en: e.target.value })
                          }
                          placeholder={t.serviceNameEn}
                          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
                        />
                        <input
                          type="text"
                          value={editServiceForm.description_ar}
                          onChange={(e) =>
                            setEditServiceForm({
                              ...editServiceForm,
                              description_ar: e.target.value,
                            })
                          }
                          placeholder={t.serviceDescAr}
                          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
                        />
                        <input
                          type="text"
                          value={editServiceForm.description_en}
                          onChange={(e) =>
                            setEditServiceForm({
                              ...editServiceForm,
                              description_en: e.target.value,
                            })
                          }
                          placeholder={t.serviceDescEn}
                          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
                        />
                        <div>
                          <label className="mb-1 block text-xs font-bold text-slate-600">
                            {t.servicePrice}
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={editServiceForm.price_egp}
                            onChange={(e) =>
                              setEditServiceForm({ ...editServiceForm, price_egp: e.target.value })
                            }
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-bold text-slate-600">
                            {t.serviceMinutes}
                          </label>
                          <input
                            type="number"
                            min={15}
                            step={5}
                            value={editServiceForm.duration_min}
                            onChange={(e) =>
                              setEditServiceForm({
                                ...editServiceForm,
                                duration_min: e.target.value,
                              })
                            }
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingServiceId(null)
                            setEditServiceForm(null)
                          }}
                          className="rounded-lg border border-slate-200 px-4 py-1.5 text-xs font-bold text-slate-600"
                        >
                          {t.actionCancel}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveServiceEdit(srv.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-sky-700"
                        >
                          <Save className="h-3.5 w-3.5" />
                          <span>{t.actionSave}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="max-w-lg">
                        <h3 className="text-sm font-bold text-slate-900">
                          {srv.name_ar} / {srv.name_en}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {srv.price_egp} {t.serviceCurrency} • {srv.duration_min}{' '}
                          {t.serviceDuration}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEditService(srv)}
                          className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-800 hover:bg-sky-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>{t.actionEdit}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleService(srv)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                            srv.active
                              ? 'border border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100'
                              : 'border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {srv.active ? t.activeLabel : t.inactiveLabel}
                        </button>

                        <button
                          type="button"
                          title={t.actionDelete}
                          onClick={() => handleDeleteService(srv.id)}
                          className="rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {activeTab === 'portfolio' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAddCase}
            className="space-y-3 self-start rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5"
          >
            <h2 className="text-base font-extrabold text-slate-900">{t.addCaseTitle}</h2>
            <input
              type="text"
              required
              placeholder={t.caseTitleAr}
              value={newCase.title_ar}
              onChange={(e) => setNewCase({ ...newCase, title_ar: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
            />
            <input
              type="text"
              required
              placeholder={t.caseTitleEn}
              value={newCase.title_en}
              onChange={(e) => setNewCase({ ...newCase, title_en: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
            />

            <div>
  <label className="mb-1 block text-xs font-bold text-slate-600">
    {t.caseCategory}
  </label>
  <select
    required
    value={newCase.category}
    onChange={(e) => setNewCase({ ...newCase, category: e.target.value })}
    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold outline-none"
  >
    {allServices
      .filter((s) => s.active)
      .map((srv) => (
        <option key={srv.id} value={String(srv.id)}>
          {lang === 'ar' ? srv.name_ar : srv.name_en}
        </option>
      ))}
  </select>
</div>

            <textarea
              rows={2}
              placeholder={t.serviceDescAr}
              value={newCase.description_ar}
              onChange={(e) => setNewCase({ ...newCase, description_ar: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
            />
            <textarea
              rows={2}
              placeholder={t.serviceDescEn}
              value={newCase.description_en}
              onChange={(e) => setNewCase({ ...newCase, description_en: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
            />

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder={t.caseDurationAr}
                value={newCase.duration_text_ar}
                onChange={(e) => setNewCase({ ...newCase, duration_text_ar: e.target.value })}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none"
              />
              <input
                type="text"
                placeholder={t.caseDurationEn}
                value={newCase.duration_text_en}
                onChange={(e) => setNewCase({ ...newCase, duration_text_en: e.target.value })}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none"
              />
            </div>

            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <label className="block text-xs font-bold text-slate-700">{t.caseBeforeImg}</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="https://..."
                  value={newCase.before_image_url}
                  onChange={(e) => setNewCase({ ...newCase, before_image_url: e.target.value })}
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-slate-700">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{t.uploadImageBtn}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleCaseImageUpload('before_image_url', e.target.files?.[0])
                    }
                  />
                </label>
              </div>

              <label className="block text-xs font-bold text-slate-700">{t.caseAfterImg}</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="https://..."
                  value={newCase.after_image_url}
                  onChange={(e) => setNewCase({ ...newCase, after_image_url: e.target.value })}
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-teal-800">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{t.uploadImageBtn}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleCaseImageUpload('after_image_url', e.target.files?.[0])
                    }
                  />
                </label>
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-sky-600 py-2.5 text-sm font-bold text-white transition hover:bg-sky-700"
            >
              {t.addCaseBtn}
            </button>
          </form>

         <div className="space-y-3 lg:col-span-7">
            {portfolioCases.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="space-y-1">
                  <span className="inline-block rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-700">
                    {(() => {
                      const srv = allServices.find((s) => String(s.id) === String(item.category))
                      if (srv) return lang === 'ar' ? srv.name_ar : srv.name_en
                      return t.portfolioCategories[item.category] || item.category
                    })()}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900">
                    {lang === 'ar' ? item.title_ar : item.title_en}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {lang === 'ar' ? item.description_ar : item.description_en}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteCase(item.id)}
                  className="rounded-lg bg-rose-50 p-2 text-rose-600 hover:bg-rose-100"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'settings' && settingsForm && (
        <form
          onSubmit={handleSaveSettings}
          className="mt-6 max-w-3xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'اسم العيادة (عربي)' : 'Clinic Name (Arabic)'}
              </label>
              <input
                type="text"
                value={settingsForm.clinic_name_ar}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, clinic_name_ar: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'اسم العيادة (إنجليزي)' : 'Clinic Name (English)'}
              </label>
              <input
                type="text"
                value={settingsForm.clinic_name_en}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, clinic_name_en: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'رقم المتابعة الظاهر للمريض' : 'Public Follow-Up Phone'}
              </label>
              <input
                type="text"
                value={settingsForm.clinic_phone}
                onChange={(e) => setSettingsForm({ ...settingsForm, clinic_phone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'رقم واتساب العيادة (مع كود الدولة)' : 'WhatsApp Number'}
              </label>
              <input
                type="text"
                value={settingsForm.whatsapp_number}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, whatsapp_number: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'بداية العمل' : 'Work Start'}
              </label>
              <input
                type="time"
                value={settingsForm.work_start}
                onChange={(e) => setSettingsForm({ ...settingsForm, work_start: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'نهاية العمل' : 'Work End'}
              </label>
              <input
                type="time"
                value={settingsForm.work_end}
                onChange={(e) => setSettingsForm({ ...settingsForm, work_end: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'العنوان (عربي)' : 'Address (Arabic)'}
              </label>
              <input
                type="text"
                value={settingsForm.address_ar}
                onChange={(e) => setSettingsForm({ ...settingsForm, address_ar: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'تغيير رمز PIN (اختياري)' : 'New Admin PIN (Optional)'}
              </label>
              <input
                type="password"
                value={settingsForm.admin_pin}
                onChange={(e) => setSettingsForm({ ...settingsForm, admin_pin: e.target.value })}
                placeholder="••••"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold text-slate-700">{t.closedOnLabel}</label>
            <div className="flex flex-wrap gap-2">
              {t.weekdays.map((dayName, idx) => {
                const isClosed = settingsForm.closed_days.includes(idx)
                return (
                  <button
                    key={dayName}
                    type="button"
                    onClick={() => toggleClosedDay(idx)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      isClosed
                        ? 'bg-rose-600 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    {dayName}
                  </button>
                )
              })}
            </div>
          </div>

          <button
            type="submit"
            className="rounded-xl bg-sky-600 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-sky-700"
          >
            {t.saveSettingsBtn}
          </button>
        </form>
      )}
    </section>
  )
}
