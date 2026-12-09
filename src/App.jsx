import { useCallback, useEffect, useState } from 'react'
import { translations } from './i18n/translations.js'
import { api } from './api/client.js'
import Navbar from './components/Navbar.jsx'
import Hero from './components/Hero.jsx'
import ServicesGrid from './components/ServicesGrid.jsx'
import PortfolioPage from './components/PortfolioPage.jsx'
import BookingSection from './components/BookingSection.jsx'
import TrackSection from './components/TrackSection.jsx'
import AdminDashboard from './components/AdminDashboard.jsx'
import Footer from './components/Footer.jsx'
import Toast from './components/Toast.jsx'

function isAdminRoute() {
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase()
  return path === '/admin' || window.location.hash.toLowerCase() === '#admin'
}

export default function App() {
  const [lang, setLang] = useState(() => localStorage.getItem('clinic_lang') || 'ar')
  const [view, setView] = useState(() => (isAdminRoute() ? 'admin' : 'patient'))
  const [settings, setSettings] = useState(null)
  const [services, setServices] = useState([])
  const [portfolioCases, setPortfolioCases] = useState([])
  const [selectedServiceId, setSelectedServiceId] = useState(null)
  const [lastTicket, setLastTicket] = useState(
    () => localStorage.getItem('clinic_last_ticket') || ''
  )
  const [trackPrefill, setTrackPrefill] = useState('')
  const [toasts, setToasts] = useState([])

  const t = translations[lang] || translations.ar

  const handleChangeView = useCallback((nextView) => {
    setView(nextView)
    const targetPath = nextView === 'admin' ? '/admin' : '/'
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.pushState({}, '', targetPath)
    }
  }, [])

  useEffect(() => {
    const onPopState = () => {
      setView(isAdminRoute() ? 'admin' : 'patient')
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    localStorage.setItem('clinic_lang', lang)
  }, [lang])

  const loadPublicData = useCallback(async () => {
    try {
      const [cfg, srvs, cases] = await Promise.all([
        api.getSettings(),
        api.getServices(false),
        api.getPortfolio(),
      ])
      setSettings(cfg)
      setServices(srvs)
      setPortfolioCases(cases)
    } catch {
      // Backend may be starting up
    }
  }, [])

  useEffect(() => {
    loadPublicData()
  }, [loadPublicData])

  const notify = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((prev) => [...prev, { id, message, type }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id))
    }, 4500)
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const handleBookingCreated = useCallback((ticketCode) => {
    if (!ticketCode) return
    localStorage.setItem('clinic_last_ticket', ticketCode)
    setLastTicket(ticketCode)
  }, [])

  const handleJumpToTrack = useCallback(
    (query) => {
      handleChangeView('patient')
      setTrackPrefill(query)
      setTimeout(() => {
        document.getElementById('track')?.scrollIntoView({ behavior: 'smooth' })
      }, 80)
    },
    [handleChangeView]
  )

  const clinicName =
    lang === 'ar'
      ? settings?.clinic_name_ar || t.brandFallback
      : settings?.clinic_name_en || t.brandFallback

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-slate-50 text-slate-900">
      <Navbar
        t={t}
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
        view={view}
        onChangeView={handleChangeView}
        clinicName={clinicName}
        clinicPhone={settings?.clinic_phone}
        lastTicket={lastTicket}
        onJumpToTrack={handleJumpToTrack}
      />

      <main className="flex-1">
        {view === 'patient' && (
          <>
            <Hero
              t={t}
              lang={lang}
              settings={settings}
              onOpenPortfolio={() => {
                handleChangeView('portfolio')
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            />
            <ServicesGrid
              t={t}
              lang={lang}
              services={services}
              selectedServiceId={selectedServiceId}
              onSelectService={setSelectedServiceId}
            />
            <BookingSection
              t={t}
              lang={lang}
              services={services}
              settings={settings}
              selectedServiceId={selectedServiceId}
              onSelectService={setSelectedServiceId}
              onBookingCreated={handleBookingCreated}
              onNotify={notify}
            />
            <TrackSection
              t={t}
              lang={lang}
              settings={settings}
              prefillQuery={trackPrefill}
            />
          </>
        )}

        {view === 'portfolio' && (
          <PortfolioPage
            t={t}
            lang={lang}
            cases={portfolioCases}
            services={services}
            onBookClick={(serviceId) => {
              if (serviceId) setSelectedServiceId(Number(serviceId))
              handleChangeView('patient')
              setTimeout(() => {
                document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' })
              }, 80)
            }}
          />
        )}

        {view === 'admin' && (
          <AdminDashboard
            t={t}
            lang={lang}
            settings={settings}
            onSettingsUpdated={setSettings}
            onServicesUpdated={loadPublicData}
            onPortfolioUpdated={loadPublicData}
            onNotify={notify}
          />
        )}
      </main>

      <Footer t={t} clinicName={clinicName} clinicPhone={settings?.clinic_phone} />
      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}