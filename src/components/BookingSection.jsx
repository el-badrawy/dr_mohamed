import { useEffect, useMemo, useRef, useState } from "react";
import {
  Calendar,
  Clock,
  CheckCircle2,
  Copy,
  Check,
  MessageCircle,
  User,
  Phone,
  Mail,
  FileText,
  AlertTriangle,
  Users,
  PhoneCall,
} from "lucide-react";
import { api } from "../api/client.js";
import {
  buildClinicWhatsAppUrl,
  formatTime12,
  getLocalDateOffset,
} from "../utils/format.js";

export default function BookingSection({
  t,
  lang,
  services,
  settings,
  selectedServiceId,
  onSelectService,
  onBookingCreated,
  onNotify,
}) {
  const todayStr = getLocalDateOffset(0);
  const dateInputRef = useRef(null);
  const userPickedDate = useRef(false);

  const closedDays = useMemo(
    () =>
      Array.isArray(settings?.closed_days)
        ? settings.closed_days.map(Number)
        : [5],
    [settings?.closed_days],
  );

  const upcomingDays = useMemo(() => {
    const list = [];
    for (let i = 0; i < 14; i++) {
      const iso = getLocalDateOffset(i);
      const [y, m, d] = iso.split("-").map(Number);
      const dt = new Date(y, m - 1, d);
      const dayIdx = dt.getDay();
      const isClosed = closedDays.includes(dayIdx);
      const dayLabel =
        i === 0
          ? t.todayBtn
          : i === 1
            ? t.tomorrowBtn
            : t.weekdays?.[dayIdx] || "";
      const shortDate = `${d}/${m}`;
      list.push({ iso, dayIdx, isClosed, dayLabel, shortDate });
    }
    return list;
  }, [closedDays, t.todayBtn, t.tomorrowBtn, t.weekdays]);

  const [date, setDate] = useState(() => getLocalDateOffset(0));
  const [slotsData, setSlotsData] = useState({ closed: false, slots: [] });
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState("");
  const [selectedTime, setSelectedTime] = useState("");

  const [patientName, setPatientName] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [patientEmail, setPatientEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [confirmedTicket, setConfirmedTicket] = useState(null);
  const [copied, setCopied] = useState(false);

  // لو النهاردة إجازة والمريض لسه مخترش يوم بنفسه، يختار أقرب يوم متاح تلقائياً
  useEffect(() => {
    if (userPickedDate.current) return;
    const todayItem = upcomingDays[0];
    if (todayItem?.isClosed) {
      const firstOpen = upcomingDays.find((d) => !d.isClosed);
      if (firstOpen && firstOpen.iso !== date) {
        setDate(firstOpen.iso);
      }
    }
  }, [upcomingDays, date]);

  useEffect(() => {
    if (!selectedServiceId && services.length > 0) {
      onSelectService(services[0].id);
    }
  }, [services, selectedServiceId, onSelectService]);

  useEffect(() => {
    if (!date) return;
    let active = true;
    async function loadSlots() {
      setSlotsLoading(true);
      setSlotsError("");
      setSelectedTime("");
      try {
        const data = await api.getSlots(date);
        if (active) setSlotsData(data);
      } catch (err) {
        if (active) {
          setSlotsError(err.message || "API_ERROR");
          setSlotsData({ closed: false, slots: [] });
        }
      } finally {
        if (active) setSlotsLoading(false);
      }
    }
    loadSlots();
    return () => {
      active = false;
    };
  }, [date]);

  function handleSelectDate(newDate) {
    if (!newDate || !/^\d{4}-\d{2}-\d{2}$/.test(newDate)) return;
    userPickedDate.current = true;
    setDate(newDate);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (
      !selectedServiceId ||
      !date ||
      !selectedTime ||
      !patientName.trim() ||
      !patientPhone.trim()
    ) {
      onNotify(t.errors.MISSING_FIELDS, "error");
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createAppointment({
        patient_name: patientName.trim(),
        patient_phone: patientPhone.trim(),
        patient_email: patientEmail.trim(),
        service_id: Number(selectedServiceId),
        appointment_date: date,
        appointment_time: selectedTime,
        notes: notes.trim(),
      });

      setConfirmedTicket(created);
      onBookingCreated?.(created.ticket_code);
      onNotify(t.ticketSuccessTitle, "success");
      setPatientName("");
      setPatientPhone("");
      setPatientEmail("");
      setNotes("");
      setSelectedTime("");
      const refreshed = await api.getSlots(date);
      setSlotsData(refreshed);
    } catch (err) {
      const msg = t.errors[err.code] || t.errors.GENERIC;
      onNotify(msg, "error");
      if (err.code === "SLOT_ALREADY_BOOKED") {
        const refreshed = await api.getSlots(date);
        setSlotsData(refreshed);
        setSelectedTime("");
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleCopyTicket() {
    if (!confirmedTicket?.ticket_code) return;
    navigator.clipboard?.writeText(confirmedTicket.ticket_code);
    setCopied(true);
    onNotify(`${t.copied}: ${confirmedTicket.ticket_code}`, "success");
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <section
      id="booking"
      className="border-t border-slate-200/80 bg-sky-50/50 py-14 sm:py-16"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="text-center">
          <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {t.bookingTitle}
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600 sm:text-base">
            {t.bookingSubtitle}
          </p>
        </div>

        {confirmedTicket ? (
          <div className="mx-auto mt-8 max-w-xl rounded-2xl border border-teal-200 bg-white p-6 shadow-xl sm:p-8">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-teal-50 text-teal-600">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h3 className="mt-4 text-xl font-extrabold text-slate-900">
                {t.ticketSuccessTitle}
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                {t.ticketSuccessSub}
              </p>

<div className="mt-5 flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3">
                  <div className="text-start">
                  <span className="block text-xs font-semibold text-sky-700">
                    {t.ticketCodeLabel}
                  </span>
                  <span className="font-mono text-xl font-extrabold tracking-wider text-slate-900">
                    {confirmedTicket.ticket_code}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyTicket}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-white px-3 py-1.5 text-xs font-bold text-sky-700 transition hover:bg-sky-100"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copied ? t.copied : t.copyTicket}</span>
                </button>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-teal-100 bg-teal-50/60 p-4 text-center">
              <div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-teal-800">
                  <Users className="h-3.5 w-3.5" />
                  <span>{t.turnsAheadLabel}</span>
                </span>
                <p className="mt-1 text-2xl font-extrabold text-teal-900">
                  {confirmedTicket.turns_ahead ?? 0}
                </p>
              </div>
              <div>
                <span className="block text-xs font-bold text-sky-800">
                  {t.queuePositionLabel}
                </span>
                <p className="mt-1 text-2xl font-extrabold text-sky-900">
                  #{confirmedTicket.queue_position ?? 1}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5 rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">{t.colPatient}:</span>
                <span className="font-bold text-slate-900">
                  {confirmedTicket.patient_name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{t.colService}:</span>
                <span className="font-bold text-slate-900">
                  {lang === "ar"
                    ? confirmedTicket.service_name_ar
                    : confirmedTicket.service_name_en}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{t.colDateTime}:</span>
                <span className="font-bold text-slate-900">
                  {confirmedTicket.appointment_date} •{" "}
                  {formatTime12(confirmedTicket.appointment_time, lang)}
                </span>
              </div>
              {settings?.clinic_phone && (
                <div className="flex justify-between border-t border-slate-200 pt-2">
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <PhoneCall className="h-3.5 w-3.5 text-sky-600" />
                    <span>{t.followUpPhoneLabel}:</span>
                  </span>
                  <span className="font-mono font-bold text-sky-700" dir="ltr">
                    {settings.clinic_phone}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <a
                href={buildClinicWhatsAppUrl({
                  whatsappNumber: settings?.whatsapp_number || "966500000000",
                  ticketCode: confirmedTicket.ticket_code,
                  patientName: confirmedTicket.patient_name,
                  serviceName:
                    lang === "ar"
                      ? confirmedTicket.service_name_ar
                      : confirmedTicket.service_name_en,
                  date: confirmedTicket.appointment_date,
                  time: confirmedTicket.appointment_time,
                  lang,
                })}
                target="_blank"
                rel="noreferrer"
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                <span>{t.whatsappConfirmBtn}</span>
              </a>
              <button
                type="button"
                onClick={() => setConfirmedTicket(null)}
                className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
              >
                {t.newBookingBtn}
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="mt-8 space-y-6 rounded-2xl border border-sky-100 bg-white p-4 shadow-xl shadow-sky-900/5 sm:space-y-7 sm:p-8"
          >
            <div>
              <label className="mb-3 block text-sm font-extrabold text-slate-900">
                {t.stepService}
              </label>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {services.map((srv) => {
                  const active = Number(selectedServiceId) === srv.id;
                  return (
                    <button
                      type="button"
                      key={srv.id}
                      onClick={() => onSelectService(srv.id)}
                      className={`rounded-xl border p-3.5 text-start transition ${
                        active
                          ? "border-sky-600 bg-sky-50/80 ring-2 ring-sky-200"
                          : "border-slate-200 bg-white hover:border-sky-300"
                      }`}
                    >
                      <span className="block text-sm font-bold text-slate-900">
                        {lang === "ar" ? srv.name_ar : srv.name_en}
                      </span>
                      <span className="mt-1 block text-xs font-semibold text-sky-700">
                        {srv.price_egp} {t.serviceCurrency} • {srv.duration_min}{" "}
                        {t.serviceDuration}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="text-sm font-extrabold text-slate-900">
                  {t.stepDateTime}
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => dateInputRef.current?.showPicker?.()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-800 transition hover:bg-sky-100"
                  >
                    <Calendar className="h-3.5 w-3.5 text-sky-600" />
                    <span>
                      {lang === "ar" ? "فتح التقويم" : "Open Calendar"}
                    </span>
                  </button>
                  <input
                    ref={dateInputRef}
                    key={date}
                    type="date"
                    dir="ltr"
                    min={todayStr}
                    defaultValue={date}
                    onChange={(e) => handleSelectDate(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              {/* شريط اختيار اليوم السريع لمدة أسبوعين */}
              <div className="mt-3.5 flex gap-2 overflow-x-auto pb-2 sm:grid sm:grid-cols-4 sm:overflow-visible sm:pb-0 md:grid-cols-7">
                {upcomingDays.map((day) => {
                  const isSelected = date === day.iso;
                  return (
                    <button
                      key={day.iso}
                      type="button"
                      onClick={() => handleSelectDate(day.iso)}
                      className={`flex min-w-[78px] shrink-0 flex-col items-center justify-center rounded-xl border px-2.5 py-2 text-center transition sm:min-w-0 ${
                        isSelected
                          ? "border-sky-600 bg-sky-600 text-white shadow-sm"
                          : day.isClosed
                            ? "border-slate-200 bg-slate-100/80 text-slate-400 hover:border-slate-300"
                            : "border-slate-200 bg-white text-slate-800 hover:border-sky-400 hover:bg-sky-50"
                      }`}
                    >
                      <span className="text-xs font-extrabold">
                        {day.dayLabel}
                      </span>
                      <span
                        className={`mt-0.5 font-mono text-[11px] font-semibold ${
                          isSelected ? "text-sky-100" : "text-slate-500"
                        }`}
                      >
                        {day.shortDate}
                      </span>
                      {day.isClosed && (
                        <span
                          className={`mt-0.5 text-[10px] font-bold ${
                            isSelected ? "text-amber-200" : "text-rose-500"
                          }`}
                        >
                          {lang === "ar" ? "إجازة" : "Closed"}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4">
                {slotsLoading ? (
                  <p className="py-6 text-center text-sm text-slate-500">
                    {t.slotsLoading}
                  </p>
                ) : slotsError ? (
                  <div className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-900">
                    <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
                    <span>
                      {lang === "ar"
                        ? `تعذر تحميل المواعيد من السيرفر (${slotsError}). تأكد من تشغيل npm run dev.`
                        : `Failed to load slots (${slotsError}). Make sure npm run dev is running.`}
                    </span>
                  </div>
                ) : slotsData.closed ? (
                  <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-900">
                    <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
                    <span>{t.clinicClosedMsg}</span>
                  </div>
                ) : slotsData.slots.filter((s) => s.available).length === 0 ? (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-sm text-slate-600">
                    {t.noSlotsMsg}
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-6">
                    {slotsData.slots.map((slot) => {
                      const isPicked = selectedTime === slot.time;
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={!slot.available}
                          onClick={() => setSelectedTime(slot.time)}
                          className={`flex flex-col items-center justify-center rounded-xl border px-2 py-2.5 text-xs font-bold transition ${
                            !slot.available
                              ? "cursor-not-allowed border-slate-100 bg-slate-100 text-slate-400 line-through"
                              : isPicked
                                ? "border-sky-600 bg-sky-600 text-white shadow-sm"
                                : "border-slate-200 bg-white text-slate-800 hover:border-sky-400 hover:bg-sky-50"
                          }`}
                        >
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            <span>{formatTime12(slot.time, lang)}</span>
                          </span>
                          <span
                            className={`mt-0.5 text-[10px] ${
                              isPicked
                                ? "text-sky-100"
                                : slot.booked
                                  ? "text-rose-400"
                                  : "text-teal-600"
                            }`}
                          >
                            {slot.booked
                              ? t.slotBooked
                              : slot.available
                                ? t.slotAvailable
                                : "—"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-6">
              <label className="mb-3 block text-sm font-extrabold text-slate-900">
                {t.stepPatientInfo}
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    {t.patientNameLabel} *
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      placeholder={t.patientNamePlaceholder}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 ps-9 pe-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    {t.patientPhoneLabel} *
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="tel"
                      required
                      value={patientPhone}
                      onChange={(e) => setPatientPhone(e.target.value)}
                      placeholder={t.patientPhonePlaceholder}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 ps-9 pe-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    {t.patientEmailLabel}
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      value={patientEmail}
                      onChange={(e) => setPatientEmail(e.target.value)}
                      placeholder={t.patientEmailPlaceholder}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 ps-9 pe-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    {t.notesLabel}
                  </label>
                  <div className="relative">
                    <FileText className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={t.notesPlaceholder}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 ps-9 pe-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={submitting || !selectedTime}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-8 py-3.5 text-sm font-extrabold text-white shadow-md shadow-sky-600/20 transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none sm:w-auto"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{submitting ? t.submitting : t.submitBooking}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
