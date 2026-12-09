import { useState } from 'react'
import {
  Stethoscope,
  LayoutDashboard,
  Globe,
  ArrowLeft,
  PhoneCall,
  Ticket,
  Images,
  Menu,
  X,
} from 'lucide-react'

export default function Navbar({
  t,
  lang,
  onToggleLang,
  view,
  onChangeView,
  clinicName,
  clinicPhone,
  lastTicket,
  onJumpToTrack,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  function handleNavigateSection(sectionId) {
    setMobileMenuOpen(false)
    onChangeView('patient')
    setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' })
    }, 60)
  }

  function handleSwitchView(nextView) {
    setMobileMenuOpen(false)
    onChangeView(nextView)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <header className="sticky top-0 z-40 border-b border-sky-100 bg-white/95 backdrop-blur-md">
      {view !== 'admin' && (clinicPhone || lastTicket) && (
        <div className="border-b border-sky-100 bg-sky-950 px-3 py-1.5 text-xs text-sky-50 sm:px-4">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-2 text-center sm:justify-between sm:text-start">
            {clinicPhone && (
              <a
                href={`tel:${clinicPhone}`}
                className="inline-flex items-center gap-1.5 font-semibold hover:text-teal-300"
              >
                <PhoneCall className="h-3.5 w-3.5 shrink-0 text-teal-400" />
                <span>{t.followUpPhoneLabel}:</span>
                <span className="font-mono font-bold tracking-wide" dir="ltr">
                  {clinicPhone}
                </span>
              </a>
            )}

            {lastTicket && (
              <button
                type="button"
                onClick={() => onJumpToTrack(lastTicket)}
                className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-0.5 font-bold text-teal-200 transition hover:bg-teal-500/30"
              >
                <Ticket className="h-3.5 w-3.5 shrink-0" />
                <span>{t.activeTicketBanner}</span>
                <span className="font-mono text-white">{lastTicket}</span>
                <span className="underline">({t.checkQueueNow})</span>
              </button>
            )}
          </div>
        </div>
      )}

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-6 sm:py-3.5">
        <button
          type="button"
          onClick={() => handleSwitchView('patient')}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-start transition hover:opacity-90 sm:flex-initial sm:gap-3"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-teal-500 text-white shadow-sm sm:h-10 sm:w-10">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="block truncate text-sm font-extrabold tracking-tight text-slate-900 sm:text-lg">
              {clinicName || t.brandFallback}
            </span>
            <span className="block truncate text-[11px] font-medium text-teal-700 sm:text-xs">
              {lang === 'ar' ? 'د. محمد البدراوي لطب الأسنان' : 'Dr. Mohamed El-Badrawy Dentistry'}
            </span>
          </div>
        </button>

        {view !== 'admin' && (
          <nav className="hidden items-center gap-5 text-sm font-semibold text-slate-600 md:flex">
            <button
              type="button"
              onClick={() => handleNavigateSection('services')}
              className="transition hover:text-sky-600"
            >
              {t.navServices}
            </button>
            <button
              type="button"
              onClick={() => handleSwitchView('portfolio')}
              className={`inline-flex items-center gap-1.5 transition hover:text-sky-600 ${
                view === 'portfolio' ? 'font-extrabold text-sky-700' : ''
              }`}
            >
              <Images className="h-4 w-4 text-teal-600" />
              <span>{t.navPortfolio}</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigateSection('booking')}
              className="transition hover:text-sky-600"
            >
              {t.navBook}
            </button>
            <button
              type="button"
              onClick={() => handleNavigateSection('track')}
              className="transition hover:text-sky-600"
            >
              {t.navTrack}
            </button>
          </nav>
        )}

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 sm:px-3"
          >
            <Globe className="h-4 w-4 text-sky-600" />
            <span>{t.langSwitch}</span>
          </button>

          {view !== 'admin' ? (
            <button
              type="button"
              onClick={() => handleSwitchView('admin')}
              className="hidden items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800 md:inline-flex md:text-sm"
            >
              <LayoutDashboard className="h-4 w-4 text-teal-400" />
              <span>{t.navAdmin}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSwitchView('patient')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-800 transition hover:bg-sky-100 sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{t.navBackToSite}</span>
            </button>
          )}

          {view !== 'admin' && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle Menu"
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 transition hover:bg-sky-50 hover:text-sky-700 md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          )}
        </div>
      </div>

      {mobileMenuOpen && view !== 'admin' && (
        <div className="border-t border-sky-100 bg-white px-4 py-3 shadow-lg md:hidden">
          <div className="flex flex-col gap-1.5 text-sm font-bold text-slate-700">
            <button
              type="button"
              onClick={() => handleNavigateSection('services')}
              className="rounded-xl px-3 py-2.5 text-start transition hover:bg-sky-50 hover:text-sky-700"
            >
              {t.navServices}
            </button>
            <button
              type="button"
              onClick={() => handleSwitchView('portfolio')}
              className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-start transition hover:bg-sky-50 hover:text-sky-700 ${
                view === 'portfolio' ? 'bg-sky-50 text-sky-700' : ''
              }`}
            >
              <Images className="h-4 w-4 text-teal-600" />
              <span>{t.navPortfolio}</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigateSection('booking')}
              className="rounded-xl px-3 py-2.5 text-start transition hover:bg-sky-50 hover:text-sky-700"
            >
              {t.navBook}
            </button>
            <button
              type="button"
              onClick={() => handleNavigateSection('track')}
              className="rounded-xl px-3 py-2.5 text-start transition hover:bg-sky-50 hover:text-sky-700"
            >
              {t.navTrack}
            </button>

            <div className="my-1 border-t border-slate-100" />

            <button
              type="button"
              onClick={() => handleSwitchView('admin')}
              className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800"
            >
              <LayoutDashboard className="h-4 w-4 text-teal-400" />
              <span>{t.navAdmin}</span>
            </button>
          </div>
        </div>
      )}
    </header>
  )
}