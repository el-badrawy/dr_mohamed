import { Clock, ArrowLeft, ArrowRight, Sparkles } from 'lucide-react'

export default function ServicesGrid({ t, lang, services, selectedServiceId, onSelectService }) {
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight

  return (
    <section id="services" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
      <div className="max-w-2xl space-y-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-700">
          <Sparkles className="h-3.5 w-3.5" />
          <span>{t.navServices}</span>
        </span>
        <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{t.servicesTitle}</h2>
        <p className="text-sm leading-relaxed text-slate-600 sm:text-base">{t.servicesSubtitle}</p>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {services.map((service) => {
          const isSelected = Number(selectedServiceId) === service.id
          const name = lang === 'ar' ? service.name_ar : service.name_en
          const desc = lang === 'ar' ? service.description_ar : service.description_en

          return (
            <div
              key={service.id}
              className={`group flex flex-col justify-between rounded-2xl border bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-lg ${
                isSelected
                  ? 'border-sky-500 ring-2 ring-sky-200 shadow-md'
                  : 'border-slate-200 shadow-xs hover:border-sky-200'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900">{name}</h3>
                  <span className="shrink-0 rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-extrabold text-sky-700">
                    {service.price_egp} {t.serviceCurrency}
                  </span>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm">{desc}</p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <Clock className="h-3.5 w-3.5 text-teal-600" />
                  <span>
                    {service.duration_min} {t.serviceDuration}
                  </span>
                </span>

                <a
                  href="#booking"
                  onClick={() => onSelectService(service.id)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-sky-600 transition hover:text-sky-800"
                >
                  <span>{t.serviceBookBtn}</span>
                  <ArrowIcon className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
