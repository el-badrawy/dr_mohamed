export function getLocalDateOffset(days = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatTime12(hhmm, lang = "ar") {
  if (!hhmm) return "";
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const suffix =
    h >= 12 ? (lang === "ar" ? "م" : "PM") : lang === "ar" ? "ص" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${suffix}`;
}

export function normalizeWhatsappNumber(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("05") && digits.length === 10) {
    return `966${digits.slice(1)}`;
  }
  if (digits.startsWith("5") && digits.length === 9) {
    return `966${digits}`;
  }
  if (digits.startsWith("01") && digits.length === 11) {
    return `2${digits}`;
  }
  if (digits.startsWith("00")) {
    return digits.slice(2);
  }
  return digits;
}

export function buildClinicWhatsAppUrl({
  whatsappNumber,
  ticketCode,
  patientName,
  serviceName,
  date,
  time,
  lang,
}) {
  const cleanNumber = normalizeWhatsappNumber(whatsappNumber);
  const text =
    lang === "ar"
      ? `مرحباً عيادة د. محمد البدراوي للأسنان، أود تأكيد حجزي:\nرقم التذكرة: ${ticketCode}\nالاسم: ${patientName}\nالخدمة: ${serviceName}\nالتاريخ: ${date}\nالوقت: ${formatTime12(time, "ar")}`
      : `Hello Dr. Mohamed El-Badrawy Dental Clinic, I would like to confirm my booking:\nTicket: ${ticketCode}\nName: ${patientName}\nService: ${serviceName}\nDate: ${date}\nTime: ${formatTime12(time, "en")}`;
  return `https://api.whatsapp.com/send?phone=${cleanNumber}&text=${encodeURIComponent(text)}`;
}

export function buildPatientWhatsAppUrl({
  phone,
  ticketCode,
  patientName,
  date,
  time,
  status,
  lang,
}) {
  const cleanNumber = normalizeWhatsappNumber(phone);
  const text =
    lang === "ar"
      ? `مرحباً ${patientName}، رسالة من عيادة د. محمد البدراوي للأسنان بخصوص حجزكم رقم (${ticketCode}) بتاريخ ${date} الساعة ${formatTime12(time, "ar")}. حالة الحجز: ${status}.`
      : `Hello ${patientName}, update from Dr. Mohamed El-Badrawy Dental Clinic regarding ticket (${ticketCode}) on ${date} at ${formatTime12(time, "en")}. Status: ${status}.`;
  return `https://api.whatsapp.com/send?phone=${cleanNumber}&text=${encodeURIComponent(text)}`;
}
