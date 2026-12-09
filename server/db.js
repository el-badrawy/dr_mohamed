import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DATA_DIR = join(__dirname, 'data')
mkdirSync(DATA_DIR, { recursive: true })

const DB_PATH = join(DATA_DIR, 'clinic.db')
export const db = new DatabaseSync(DB_PATH)

db.exec(`
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name_ar TEXT NOT NULL,
    name_en TEXT NOT NULL,
    description_ar TEXT NOT NULL DEFAULT '',
    description_en TEXT NOT NULL DEFAULT '',
    duration_min INTEGER NOT NULL DEFAULT 30,
    price_egp INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS appointments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_code TEXT NOT NULL UNIQUE,
    patient_name TEXT NOT NULL,
    patient_phone TEXT NOT NULL,
    patient_email TEXT NOT NULL DEFAULT '',
    service_id INTEGER NOT NULL,
    appointment_date TEXT NOT NULL,
    appointment_time TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (service_id) REFERENCES services(id)
  );

  CREATE UNIQUE INDEX IF NOT EXISTS idx_active_slot
    ON appointments(appointment_date, appointment_time)
    WHERE status IN ('pending', 'confirmed');

  CREATE TABLE IF NOT EXISTS clinic_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS portfolio_cases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title_ar TEXT NOT NULL,
    title_en TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'cosmetic',
    description_ar TEXT NOT NULL DEFAULT '',
    description_en TEXT NOT NULL DEFAULT '',
    before_image_url TEXT NOT NULL DEFAULT '',
    after_image_url TEXT NOT NULL DEFAULT '',
    duration_text_ar TEXT NOT NULL DEFAULT '',
    duration_text_en TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`)
try {
  db.exec('ALTER TABLE appointments ADD COLUMN last_notified_turn INTEGER')
} catch {
  // العمود موجود بالفعل
}

function formatLocalDate(dateObj) {
  const y = dateObj.getFullYear()
  const m = String(dateObj.getMonth() + 1).padStart(2, '0')
  const d = String(dateObj.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function seedDatabase() {
  const defaultSettings = {
    doctor_name_ar: 'د. محمد البدراوي',
    doctor_name_en: 'Dr. Mohamed El-Badrawy',
    clinic_name_ar: 'عيادة د. محمد البدراوي للأسنان',
    clinic_name_en: 'Dr. Mohamed El-Badrawy Dental Clinic',
    work_start: '10:00',
    work_end: '21:00',
    slot_minutes: '30',
    closed_days: '[5]',
    whatsapp_number: '201000000000',
    clinic_phone: '01000000000',
    address_ar: 'شارع التحرير، برج الأطباء، الدور الثالث',
    address_en: 'Al-Tahrir St, Doctors Tower, 3rd Floor',
    admin_pin: '1234',
  }

  const insertSetting = db.prepare(
    'INSERT OR IGNORE INTO clinic_settings (key, value) VALUES (?, ?)'
  )
  for (const [key, value] of Object.entries(defaultSettings)) {
    insertSetting.run(key, value)
  }

  const serviceCount = db.prepare('SELECT COUNT(*) AS count FROM services').get().count
  if (serviceCount === 0) {
    const insertService = db.prepare(`
      INSERT INTO services (name_ar, name_en, description_ar, description_en, duration_min, price_egp, active)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `)

    const initialServices = [
      [
        'كشف واستشارة شاملة',
        'Checkup & Consultation',
        'فحص شامل للأسنان واللثة مع خطة علاجية واضحة والأشعة اللازمة.',
        'Comprehensive dental & gum examination with clear treatment plan.',
        30,
        300,
      ],
      [
        'تنظيف وتلميع الأسنان',
        'Scaling & Polishing',
        'إزالة الجير والتصبغات بالموجات فوق الصوتية وتلميع المينا.',
        'Ultrasonic tartar & stain removal with smooth enamel polishing.',
        30,
        500,
      ],
      [
        'حشو تجميلي بالليزر',
        'Composite Filling',
        'حشوات بلون السن الطبيعي لمعالجة التسوس بدقة عالية وبدون ألم.',
        'Tooth-colored aesthetic composite fillings with gentle precision.',
        45,
        750,
      ],
      [
        'علاج الجذور والأعصاب',
        'Root Canal Therapy',
        'علاج عصب الأسنان بأحدث أجهزة الروتاري في جلسة واحدة غالباً.',
        'Modern rotary endodontic treatment, often completed in one visit.',
        60,
        1500,
      ],
      [
        'تبييض الأسنان بالليزر',
        'Laser Teeth Whitening',
        'تفتيح آمن لدرجة لون الأسنان مع جل حماية اللثة وتقليل الحساسية.',
        'Safe clinical whitening session with gum protection and sensitivity care.',
        45,
        2500,
      ],
      [
        'استشارة زراعة الأسنان',
        'Dental Implant Plan',
        'تقييم العظم وتخطيط زراعة الأسنان ثلاثي الأبعاد لتعويض الأسنان المفقودة.',
        '3D bone evaluation and personalized implant restoration planning.',
        45,
        400,
      ],
      [
        'تقويم الأسنان',
        'Orthodontics Assessment',
        'تقويم معدني وشفاف للأطفال والبالغين لتحسين الإطباق والابتسامة.',
        'Metal & clear aligner solutions for balanced bite and alignment.',
        45,
        500,
      ],
      [
        'خلع جراحي بسيط',
        'Surgical Extraction',
        'خلع آمن لضروس العقل والأسنان المتضررة تحت تخدير موضعي مريح.',
        'Gentle extraction of wisdom or damaged teeth under local anesthesia.',
        45,
        900,
      ],
    ]

    for (const s of initialServices) {
      insertService.run(...s)
    }
  }

  const apptCount = db.prepare('SELECT COUNT(*) AS count FROM appointments').get().count
  if (apptCount === 0) {
    const today = new Date()
    const tomorrow = new Date(today)
    tomorrow.setDate(today.getDate() + 1)
    const afterTomorrow = new Date(today)
    afterTomorrow.setDate(today.getDate() + 2)

    const d0 = formatLocalDate(today)
    const d1 = formatLocalDate(tomorrow)
    const d2 = formatLocalDate(afterTomorrow)

    const insertAppt = db.prepare(`
      INSERT INTO appointments (ticket_code, patient_name, patient_phone, patient_email, service_id, appointment_date, appointment_time, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    const sampleAppts = [
      ['DRM-1001', 'أحمد محمود', '01012345678', '', 1, d0, '11:00', 'confirmed', 'فحص دوري'],
      ['DRM-1002', 'سارة علي', '01123456789', '', 2, d0, '12:30', 'pending', 'تنظيف جير'],
      ['DRM-1003', 'كريم حسن', '01234567890', '', 3, d0, '14:00', 'completed', 'حشو ضرس خلفي'],
      ['DRM-1004', 'منى إبراهيم', '01512345678', '', 5, d1, '16:00', 'confirmed', 'تبييض قبل مناسبة'],
      ['DRM-1005', 'يوسف طارق', '01098765432', '', 4, d2, '18:00', 'pending', 'ألم في الضرس العلوي'],
    ]

    for (const a of sampleAppts) {
      try {
        insertAppt.run(...a)
      } catch {
        // Ignore if sample dates collide
      }
    }
  }

  const caseCount = db.prepare('SELECT COUNT(*) AS count FROM portfolio_cases').get().count
  if (caseCount === 0) {
    const insertCase = db.prepare(`
      INSERT INTO portfolio_cases (title_ar, title_en, category, description_ar, description_en, duration_text_ar, duration_text_en)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)

    const sampleCases = [
      [
        'ابتسامة هوليود بالعدسات التجميلية (Veneers)',
        'Porcelain Veneers Smile Makeover',
        'cosmetic',
        'تصميم ابتسامة طبيعية متناسقة باستخدام 8 عدسات إيماكس فائقة الرقة دون برد مفرط.',
        'Natural smile design using 8 ultra-thin E-max veneers with minimal prep.',
        'جلستان',
        '2 Visits',
      ],
      [
        'تبييض احترافي بالليزر وإزالة التصبغات',
        'Clinical Laser Whitening & Stain Removal',
        'whitening',
        'جلسة تنظيف عميق وتبييض بالليزر رفعت درجة بياض الأسنان 5 درجات بدون حساسية.',
        'Deep scaling & laser whitening achieving 5 shades brighter with zero sensitivity.',
        '45 دقيقة',
        '45 Mins',
      ],
      [
        'زراعة سن أمامي مع تركيبة زيركون فورية',
        'Anterior Dental Implant & Zirconia Crown',
        'implant',
        'تعويض سن أمامي مفقود بزراعة سويسرية دقيقة وتركيبة زيركون مطابقة للون الأسنان.',
        'Missing front tooth restored with precision Swiss implant & matched zirconia crown.',
        'خطة متكاملة',
        'Full Restoration',
      ],
      [
        'ترميم الأسنان الأمامية بالحشوات التجميلية',
        'Aesthetic Anterior Composite Bonding',
        'filling',
        'إغلاق الفراغات وإصلاح الكسور في الأسنان الأمامية بحشو تجميلي متعدد الطبقات.',
        'Diastema closure & edge repair using multi-layered aesthetic composite.',
        'جلسة واحدة',
        '1 Visit',
      ],
    ]

    for (const c of sampleCases) {
      insertCase.run(...c)
    }
  }
}

seedDatabase()

export function getSettingsMap() {
  const rows = db.prepare('SELECT key, value FROM clinic_settings').all()
  const map = {}
  for (const row of rows) {
    map[row.key] = row.value
  }
  return map
}
