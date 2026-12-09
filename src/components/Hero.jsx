import {
  CalendarCheck2,
  Clock,
  MapPin,
  ShieldCheck,
  Sparkles,
  Search,
  Images,
  PhoneCall,
} from 'lucide-react'
import { formatTime12 } from '../utils/format.js'

export default function Hero({ t, lang, settings, onOpenPortfolio }) {
  const doctorName =
    lang === 'ar'
      ? settings?.doctor_name_ar || t.doctorFallback
      : settings?.doctor_name_en || t.doctorFallback
  const address = lang === 'ar' ? settings?.address_ar : settings?.address_en
  const clinicPhone = settings?.clinic_phone || ''
  const closedDayIndices = settings?.closed_days || [5]
  const closedText = closedDayIndices.map((idx) => t.weekdays[idx]).join(' / ')

  return (
    <section className="relative overflow-hidden border-b border-sky-100 bg-gradient-to-b from-sky-50/90 via-white to-white py-14 sm:py-20">
      <div className="pointer-events-none absolute -top-24 start-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-sky-200/30 blur-3xl" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-bold text-teal-800">
            <Sparkles className="h-3.5 w-3.5 text-teal-600" />
            <span>{t.heroBadge}</span>
          </div>

          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">
            {t.heroTitle}
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            {t.heroSubtitle}
          </p>

<div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
            <a
              href="#booking"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-sky-600/20 transition hover:bg-sky-700 sm:w-auto"
            >
              <CalendarCheck2 className="h-4 w-4" />
              <span>{t.heroCtaBook}</span>
            </a>

            <button
              type="button"
              onClick={onOpenPortfolio}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-5 py-3.5 text-sm font-bold text-teal-800 transition hover:bg-teal-100 sm:w-auto"
            >
              <Images className="h-4 w-4 text-teal-700" />
              <span>{t.heroCtaPortfolio}</span>
            </button>

            <a
              href="#track"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-bold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800 sm:w-auto"
            >
              <Search className="h-4 w-4 text-sky-600" />
              <span>{t.heroCtaTrack}</span>
            </a>
          </div>

          <div className="grid grid-cols-1 gap-3 pt-4 sm:grid-cols-3">
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-100 bg-white p-3 shadow-xs">
              <ShieldCheck className="h-5 w-5 shrink-0 text-teal-600" />
              <span className="text-xs font-semibold text-slate-700">{t.statSterilization}</span>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-100 bg-white p-3 shadow-xs">
              <CalendarCheck2 className="h-5 w-5 shrink-0 text-sky-600" />
              <span className="text-xs font-semibold text-slate-700">{t.statInstant}</span>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-100 bg-white p-3 shadow-xs">
              <Sparkles className="h-5 w-5 shrink-0 text-sky-600" />
              <span className="text-xs font-semibold text-slate-700">{t.statExperience}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-sky-100 bg-white p-6 shadow-xl shadow-sky-900/5 sm:p-7">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                  {lang === 'ar' ? 'استشاري طب وجراحة الفم والأسنان' : 'Dental & Oral Surgery'}
                </p>
                <h2 className="mt-1 text-xl font-extrabold text-slate-900">{doctorName}</h2>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-100 bg-sky-50 text-lg font-extrabold text-sky-700">
                DR
              </div>
            </div>

            <div className="mt-5 space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" />
                <div>
                  <p className="font-bold text-slate-800">{t.workingHoursLabel}</p>
                  <p className="text-slate-600">
                    {formatTime12(settings?.work_start || '10:00', lang)} —{' '}
                    {formatTime12(settings?.work_end || '21:00', lang)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CalendarCheck2 className="mt-0.5 h-5 w-5 shrink-0 text-teal-600" />
                <div>
                  <p className="font-bold text-slate-800">{t.closedOnLabel}</p>
                  <p className="text-slate-600">{closedText || '—'}</p>
                </div>
              </div>

              {clinicPhone && (
                <div className="flex items-start gap-3">
                  <PhoneCall className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <div>
                    <p className="font-bold text-slate-800">{t.followUpPhoneLabel}</p>
                    <a
                      href={`tel:${clinicPhone}`}
                      dir="ltr"
                      className="inline-block font-mono font-bold text-sky-700 hover:underline"
                    >
                      {clinicPhone}
                    </a>
                  </div>
                </div>
              )}

              {address && (
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" />
                  <div>
                    <p className="font-bold text-slate-800">
                      {lang === 'ar' ? 'العنوان' : 'Location'}
                    </p>
                    <p className="text-slate-600">{address}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
