import {
  Stethoscope,
  LayoutDashboard,
  Globe,
  ArrowLeft,
  PhoneCall,
  Ticket,
  Images,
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
  return (
    <header className="sticky top-0 z-40 border-b border-sky-100 bg-white/95 backdrop-blur-md">
      {view !== 'admin' && (clinicPhone || lastTicket) && (
        <div className="border-b border-sky-100 bg-sky-950 px-4 py-1.5 text-xs text-sky-50">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            {clinicPhone && (
              <a
                href={`tel:${clinicPhone}`}
                className="inline-flex items-center gap-1.5 font-semibold hover:text-teal-300"
              >
                <PhoneCall className="h-3.5 w-3.5 text-teal-400" />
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
                className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-0.5 font-bold text-teal-200 transition hover:bg-teal-500/30"
              >
                <Ticket className="h-3.5 w-3.5" />
                <span>{t.activeTicketBanner}</span>
                <span className="font-mono text-white">{lastTicket}</span>
                <span className="underline">({t.checkQueueNow})</span>
              </button>
            )}
          </div>
        </div>
      )}

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={() => onChangeView('patient')}
          className="flex items-center gap-3 text-start transition hover:opacity-90"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-teal-500 text-white shadow-sm">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
              {clinicName || t.brandFallback}
            </span>
            <span className="block text-xs font-medium text-teal-700">
              {lang === 'ar' ? 'د. محمد البدراوي لطب الأسنان' : 'Dr. Mohamed El-Badrawy Dentistry'}
            </span>
          </div>
        </button>

        {view !== 'admin' && (
          <nav className="hidden items-center gap-5 text-sm font-semibold text-slate-600 md:flex">
            <button
              type="button"
              onClick={() => {
                onChangeView('patient')
                setTimeout(() => {
                  document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' })
                }, 50)
              }}
              className="transition hover:text-sky-600"
            >
              {t.navServices}
            </button>
            <button
              type="button"
              onClick={() => onChangeView('portfolio')}
              className={`inline-flex items-center gap-1.5 transition hover:text-sky-600 ${
                view === 'portfolio' ? 'font-extrabold text-sky-700' : ''
              }`}
            >
              <Images className="h-4 w-4 text-teal-600" />
              <span>{t.navPortfolio}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onChangeView('patient')
                setTimeout(() => {
                  document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' })
                }, 50)
              }}
              className="transition hover:text-sky-600"
            >
              {t.navBook}
            </button>
            <button
              type="button"
              onClick={() => {
                onChangeView('patient')
                setTimeout(() => {
                  document.getElementById('track')?.scrollIntoView({ behavior: 'smooth' })
                }, 50)
              }}
              className="transition hover:text-sky-600"
            >
              {t.navTrack}
            </button>
          </nav>
        )}

        <div className="flex items-center gap-2">
          {view === 'patient' && (
            <button
              type="button"
              onClick={() => onChangeView('portfolio')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-2 text-xs font-bold text-teal-800 transition hover:bg-teal-100 md:hidden"
            >
              <Images className="h-3.5 w-3.5" />
              <span>{t.navPortfolio}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700"
          >
            <Globe className="h-4 w-4 text-sky-600" />
            <span>{t.langSwitch}</span>
          </button>

          {view !== 'admin' ? (
            <button
              type="button"
              onClick={() => onChangeView('admin')}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800 sm:text-sm"
            >
              <LayoutDashboard className="h-4 w-4 text-teal-400" />
              <span>{t.navAdmin}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onChangeView('patient')}
              className="inline-flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-bold text-sky-800 transition hover:bg-sky-100 sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{t.navBackToSite}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
