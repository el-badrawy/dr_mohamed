import { PhoneCall } from 'lucide-react'

export default function Footer({ t, clinicName, clinicPhone }) {
  return (
    <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs font-medium text-slate-500">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
        <span>
          © {new Date().getFullYear()} {clinicName || t.brandFallback} — {t.footerRights}
        </span>

        {clinicPhone && (
          <a
            href={`tel:${clinicPhone}`}
            className="inline-flex items-center gap-1.5 font-bold text-sky-700 hover:underline"
          >
            <PhoneCall className="h-3.5 w-3.5" />
            <span>{t.followUpPhoneLabel}:</span>
            <span className="font-mono" dir="ltr">
              {clinicPhone}
            </span>
          </a>
        )}
      </div>
    </footer>
  )
}
