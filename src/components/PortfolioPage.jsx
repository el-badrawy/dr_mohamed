import { useState } from 'react'
import { Sparkles, Clock, CalendarCheck2, Layers } from 'lucide-react'

const LEGACY_KEYWORDS = {
  whitening: ['whitening', 'تبييض'],
  implant: ['implant', 'زراعة'],
  filling: ['filling', 'composite', 'حشو'],
  ortho: ['ortho', 'تقويم'],
  endo: ['root canal', 'endo', 'جذور', 'عصب'],
  cosmetic: ['veneer', 'cosmetic', 'تجميل', 'عدسات'],
}

function resolveServiceForCase(catValue, services) {
  const strVal = String(catValue || '')
  const byId = services.find((s) => String(s.id) === strVal)
  if (byId) return byId

  const keywords = LEGACY_KEYWORDS[strVal]
  if (keywords) {
    const byKeyword = services.find((s) => {
      const text = `${s.name_ar} ${s.name_en}`.toLowerCase()
      return keywords.some((kw) => text.includes(kw))
    })
    if (byKeyword) return byKeyword
  }
  return null
}

function BeforeAfterViewer({ item, t }) {
  const [mode, setMode] = useState('split')
  const hasBefore = Boolean(item.before_image_url)
  const hasAfter = Boolean(item.after_image_url)

  if (!hasBefore && !hasAfter) {
    return (
      <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-sky-200 bg-gradient-to-br from-sky-50 via-white to-teal-50 p-4 text-center">
        <Sparkles className="h-7 w-7 text-teal-600" />
        <p className="max-w-xs text-xs font-semibold leading-relaxed text-slate-500">
          {t.noCaseImages}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-2.5">
      {hasBefore && hasAfter && (
        <div className="flex justify-end gap-1.5">
          {['split', 'before', 'after'].map((viewMode) => (
            <button
              key={viewMode}
              type="button"
              onClick={() => setMode(viewMode)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                mode === viewMode
                  ? 'bg-sky-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {viewMode === 'split'
                ? `${t.beforeLabel} / ${t.afterLabel}`
                : viewMode === 'before'
                  ? t.beforeLabel
                  : t.afterLabel}
            </button>
          ))}
        </div>
      )}

      {mode === 'split' && hasBefore && hasAfter ? (
        <div className="grid grid-cols-2 gap-2">
          <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
            <img
              src={item.before_image_url}
              alt={t.beforeLabel}
              className="h-44 w-full object-cover"
            />
            <span className="absolute bottom-2 start-2 rounded-md bg-slate-900/75 px-2 py-0.5 text-[11px] font-bold text-white">
              {t.beforeLabel}
            </span>
          </div>
          <div className="relative overflow-hidden rounded-xl border border-teal-200 bg-slate-100">
            <img
              src={item.after_image_url}
              alt={t.afterLabel}
              className="h-44 w-full object-cover"
            />
            <span className="absolute bottom-2 start-2 rounded-md bg-teal-600/90 px-2 py-0.5 text-[11px] font-bold text-white">
              {t.afterLabel}
            </span>
          </div>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
          <img
            src={mode === 'before' || !hasAfter ? item.before_image_url : item.after_image_url}
            alt={mode === 'before' ? t.beforeLabel : t.afterLabel}
            className="h-48 w-full object-cover"
          />
          <span
            className={`absolute bottom-2 start-2 rounded-md px-2.5 py-0.5 text-xs font-bold text-white ${
              mode === 'before' || !hasAfter ? 'bg-slate-900/75' : 'bg-teal-600/90'
            }`}
          >
            {mode === 'before' || !hasAfter ? t.beforeLabel : t.afterLabel}
          </span>
        </div>
      )}
    </div>
  )
}

export default function PortfolioPage({ t, lang, cases, services = [], onBookClick }) {
  const [selectedService, setSelectedService] = useState('all')

  const filtered =
    selectedService === 'all'
      ? cases
      : cases.filter((c) => {
          const matched = resolveServiceForCase(c.category, services)
          const resolvedId = matched ? String(matched.id) : String(c.category)
          return resolvedId === String(selectedService)
        })

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl space-y-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-700">
            <Layers className="h-3.5 w-3.5" />
            <span>{t.navPortfolio}</span>
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-4xl">
            {t.portfolioTitle}
          </h1>
          <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
            {t.portfolioSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onBookClick(selectedService !== 'all' ? selectedService : null)}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-sky-700"
        >
          <CalendarCheck2 className="h-4 w-4" />
          <span>{t.heroCtaBook}</span>
        </button>
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedService('all')}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
            selectedService === 'all'
              ? 'bg-sky-600 text-white shadow-xs'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-sky-50'
          }`}
        >
          {t.portfolioAll}
        </button>

        {services.map((srv) => {
          const active = String(selectedService) === String(srv.id)
          return (
            <button
              key={srv.id}
              type="button"
              onClick={() => setSelectedService(String(srv.id))}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-sky-50'
              }`}
            >
              {lang === 'ar' ? srv.name_ar : srv.name_en}
            </button>
          )
        })}
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {filtered.map((item) => {
          const title = lang === 'ar' ? item.title_ar : item.title_en
          const desc = lang === 'ar' ? item.description_ar : item.description_en
          const dur = lang === 'ar' ? item.duration_text_ar : item.duration_text_en
          const matchedSrv = resolveServiceForCase(item.category, services)
          const catLabel = matchedSrv
            ? lang === 'ar'
              ? matchedSrv.name_ar
              : matchedSrv.name_en
            : t.portfolioCategories?.[item.category] || item.category

          return (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-sky-200 hover:shadow-md"
            >
              <div className="space-y-4">
                <BeforeAfterViewer item={item} t={t} />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
                    {catLabel}
                  </span>
                  {dur && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                      <Clock className="h-3.5 w-3.5 text-teal-600" />
                      <span>{dur}</span>
                    </span>
                  )}
                </div>

                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{desc}</p>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}