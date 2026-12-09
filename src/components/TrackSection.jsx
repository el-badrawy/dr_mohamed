import { useCallback, useEffect, useState } from 'react'
import {
  Search,
  Ticket,
  CalendarClock,
  Users,
  RefreshCw,
  Clock3,
  PhoneCall,
} from 'lucide-react'
import { api } from '../api/client.js'
import StatusBadge from './StatusBadge.jsx'
import { formatTime12 } from '../utils/format.js'

export default function TrackSection({ t, lang, settings, prefillQuery }) {
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState([])
  const [notFound, setNotFound] = useState(false)

  const performSearch = useCallback(async (searchValue) => {
    const clean = String(searchValue || '').trim()
    if (!clean) return
    setLoading(true)
    setNotFound(false)
    try {
      const data = await api.trackAppointment(clean)
      setResults(data.appointments || [])
    } catch {
      setResults([])
      setNotFound(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (prefillQuery) {
      setQuery(prefillQuery)
      performSearch(prefillQuery)
    }
  }, [prefillQuery, performSearch])

  function handleSubmit(e) {
    e.preventDefault()
    performSearch(query)
  }

  return (
    <section id="track" className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <Ticket className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">{t.trackTitle}</h2>
              <p className="text-xs text-slate-600 sm:text-sm">{t.trackSubtitle}</p>
            </div>
          </div>

          {settings?.clinic_phone && (
            <a
              href={`tel:${settings.clinic_phone}`}
              className="inline-flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-bold text-sky-800 transition hover:bg-sky-100"
            >
              <PhoneCall className="h-3.5 w-3.5 text-sky-600" />
              <span>{t.followUpPhoneLabel}:</span>
              <span className="font-mono" dir="ltr">
                {settings.clinic_phone}
              </span>
            </a>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            required
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.trackQueryPlaceholder}
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 outline-none focus:border-sky-500 focus:bg-white"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white transition hover:bg-slate-800"
          >
            <Search className="h-4 w-4" />
            <span>{t.trackBtn}</span>
          </button>
        </form>

        {notFound && (
          <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">
            {t.trackNotFound}
          </p>
        )}

        {results.length > 0 && (
          <div className="mt-6 space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => performSearch(query)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-sky-50 hover:text-sky-700"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>{t.refreshQueueBtn}</span>
              </button>
            </div>

            {results.map((item) => {
              const isActiveQueue = item.status === 'pending' || item.status === 'confirmed'
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-sky-100 bg-sky-50/60 p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="rounded-lg bg-white px-2.5 py-1 font-mono text-sm font-extrabold text-sky-800 shadow-2xs">
                          {item.ticket_code}
                        </span>
                        <StatusBadge status={item.status} labels={t.statusLabels} />
                      </div>
                      <p className="text-base font-extrabold text-slate-900">
                        {item.patient_name} —{' '}
                        {lang === 'ar' ? item.service_name_ar : item.service_name_en}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-sm font-bold text-slate-700 shadow-2xs">
                      <CalendarClock className="h-4 w-4 text-teal-600" />
                      <span>
                        {item.appointment_date} • {formatTime12(item.appointment_time, lang)}
                      </span>
                    </div>
                  </div>

                  {isActiveQueue && (
                    <div className="mt-4 grid gap-3 sm:grid-cols-3">
                      <div className="rounded-xl border border-teal-200 bg-white p-3.5 text-center">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-teal-700">
                          <Users className="h-3.5 w-3.5" />
                          <span>{t.turnsAheadLabel}</span>
                        </span>
                        <p className="mt-1 text-2xl font-extrabold text-teal-800">
                          {item.turns_ahead}
                        </p>
                        {item.turns_ahead === 0 && (
                          <span className="mt-0.5 block text-[11px] font-bold text-emerald-600">
                            {t.turnsZeroMsg}
                          </span>
                        )}
                      </div>

                      <div className="rounded-xl border border-sky-200 bg-white p-3.5 text-center">
                        <span className="block text-xs font-bold text-sky-700">
                          {t.queuePositionLabel}
                        </span>
                        <p className="mt-1 text-2xl font-extrabold text-sky-900">
                          #{item.queue_position}
                          <span className="text-sm font-semibold text-slate-400">
                            {' '}
                            / {item.total_day_queue}
                          </span>
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-center">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600">
                          <Clock3 className="h-3.5 w-3.5 text-sky-600" />
                          <span>{t.estWaitLabel}</span>
                        </span>
                        <p className="mt-1 text-2xl font-extrabold text-slate-900">
                          {item.estimated_wait_min}{' '}
                          <span className="text-xs font-bold text-slate-500">
                            {t.minutesUnit}
                          </span>
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
