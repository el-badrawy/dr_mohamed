import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL?.trim() || ''
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
  process.env.SUPABASE_ANON_KEY?.trim() ||
  ''

const isSupabase = Boolean(supabaseUrl && supabaseKey)
const supabase = isSupabase
  ? createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false },
    })
  : null

let sqliteDb = null
let getSqliteSettingsMap = null

if (!isSupabase) {
  const localDb = await import('./db.js')
  sqliteDb = localDb.db
  getSqliteSettingsMap = localDb.getSettingsMap
}

export function getDbMode() {
  return isSupabase ? 'supabase' : 'sqlite'
}

function getLocalTodayString(offsetDays = 0) {
  const target = new Date(Date.now() + offsetDays * 86400000)
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Riyadh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(target)

  const map = {}
  for (const p of parts) map[p.type] = p.value
  return `${map.year}-${map.month}-${map.day}`
}

function formatApptRow(row, serviceMap) {
  const srv = row.services || serviceMap?.get(Number(row.service_id)) || {}
  return {
    id: Number(row.id),
    ticket_code: row.ticket_code,
    patient_name: row.patient_name,
    patient_phone: row.patient_phone,
    patient_email: row.patient_email || '',
    service_id: Number(row.service_id),
    appointment_date: row.appointment_date,
    appointment_time: row.appointment_time,
    status: row.status,
    notes: row.notes || '',
    created_at: row.created_at,
    service_name_ar: row.service_name_ar || srv.name_ar || '',
    service_name_en: row.service_name_en || srv.name_en || '',
    price_egp: Number(row.price_egp ?? srv.price_egp ?? 0),
    duration_min: Number(row.duration_min ?? srv.duration_min ?? 30),
  }
}

export async function getSettings() {
  if (!isSupabase) {
    return getSqliteSettingsMap()
  }
  const { data, error } = await supabase.from('clinic_settings').select('key, value')
  if (error) throw error
  const map = {}
  for (const row of data || []) {
    map[row.key] = row.value
  }
  return map
}

export async function upsertSettings(entries) {
  if (!isSupabase) {
    const upsert = sqliteDb.prepare(
      'INSERT INTO clinic_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
    )
    for (const [key, value] of entries) {
      upsert.run(key, value)
    }
    return getSettings()
  }

  const rows = entries.map(([key, value]) => ({ key, value }))
  if (rows.length > 0) {
    const { error } = await supabase
      .from('clinic_settings')
      .upsert(rows, { onConflict: 'key' })
    if (error) throw error
  }
  return getSettings()
}

export async function listServices(includeInactive = false) {
  if (!isSupabase) {
    return includeInactive
      ? sqliteDb.prepare('SELECT * FROM services ORDER BY id ASC').all()
      : sqliteDb.prepare('SELECT * FROM services WHERE active = 1 ORDER BY id ASC').all()
  }

  let q = supabase.from('services').select('*').order('id', { ascending: true })
  if (!includeInactive) q = q.eq('active', 1)
  const { data, error } = await q
  if (error) throw error
  return data || []
}

export async function getActiveServiceById(id) {
  if (!isSupabase) {
    return sqliteDb.prepare('SELECT * FROM services WHERE id = ? AND active = 1').get(Number(id))
  }
  const { data, error } = await supabase
    .from('services')
    .select('*')
    .eq('id', Number(id))
    .eq('active', 1)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function createService(payload) {
  if (!isSupabase) {
    const info = sqliteDb
      .prepare(
        `INSERT INTO services (name_ar, name_en, description_ar, description_en, duration_min, price_egp, active)
         VALUES (?, ?, ?, ?, ?, ?, 1)`
      )
      .run(
        payload.name_ar,
        payload.name_en,
        payload.description_ar,
        payload.description_en,
        payload.duration_min,
        payload.price_egp
      )
    return sqliteDb.prepare('SELECT * FROM services WHERE id = ?').get(info.lastInsertRowid)
  }

  const { data, error } = await supabase
    .from('services')
    .insert({ ...payload, active: 1 })
    .select('*')
    .single()
  if (error) throw error
  return data
}

export async function updateService(id, patch) {
  if (!isSupabase) {
    const existing = sqliteDb.prepare('SELECT * FROM services WHERE id = ?').get(Number(id))
    if (!existing) return null
    const updated = {
      name_ar: patch.name_ar ?? existing.name_ar,
      name_en: patch.name_en ?? existing.name_en,
      description_ar: patch.description_ar ?? existing.description_ar,
      description_en: patch.description_en ?? existing.description_en,
      duration_min: patch.duration_min ?? existing.duration_min,
      price_egp: patch.price_egp ?? existing.price_egp,
      active: patch.active !== undefined ? (patch.active ? 1 : 0) : existing.active,
    }
    sqliteDb
      .prepare(
        `UPDATE services
         SET name_ar = ?, name_en = ?, description_ar = ?, description_en = ?, duration_min = ?, price_egp = ?, active = ?
         WHERE id = ?`
      )
      .run(
        updated.name_ar,
        updated.name_en,
        updated.description_ar,
        updated.description_en,
        updated.duration_min,
        updated.price_egp,
        updated.active,
        Number(id)
      )
    return sqliteDb.prepare('SELECT * FROM services WHERE id = ?').get(Number(id))
  }

  const { data: existing, error: fetchErr } = await supabase
    .from('services')
    .select('*')
    .eq('id', Number(id))
    .maybeSingle()
  if (fetchErr) throw fetchErr
  if (!existing) return null

  const updateFields = { ...patch }
  if (updateFields.active !== undefined) {
    updateFields.active = updateFields.active ? 1 : 0
  }

  const { data, error } = await supabase
    .from('services')
    .update(updateFields)
    .eq('id', Number(id))
    .select('*')
    .single()
  if (error) throw error
  return data
}

export async function deleteService(id) {
  const numId = Number(id)
  if (!isSupabase) {
    const used = sqliteDb
      .prepare('SELECT COUNT(*) AS count FROM appointments WHERE service_id = ?')
      .get(numId).count
    if (used > 0) {
      const err = new Error('SERVICE_IN_USE')
      err.code = 'SERVICE_IN_USE'
      throw err
    }
    const info = sqliteDb.prepare('DELETE FROM services WHERE id = ?').run(numId)
    return info.changes > 0
  }

  const { count, error: countErr } = await supabase
    .from('appointments')
    .select('id', { count: 'exact', head: true })
    .eq('service_id', numId)
  if (countErr) throw countErr
  if ((count || 0) > 0) {
    const err = new Error('SERVICE_IN_USE')
    err.code = 'SERVICE_IN_USE'
    throw err
  }

  const { data, error } = await supabase
    .from('services')
    .delete()
    .eq('id', numId)
    .select('id')
  if (error) throw error
  return (data || []).length > 0
}

export async function getBookedTimesForDate(dateStr) {
  if (!isSupabase) {
    const rows = sqliteDb
      .prepare(
        `SELECT appointment_time FROM appointments
         WHERE appointment_date = ? AND status IN ('pending', 'confirmed')`
      )
      .all(dateStr)
    return rows.map((r) => r.appointment_time)
  }

  const { data, error } = await supabase
    .from('appointments')
    .select('appointment_time')
    .eq('appointment_date', dateStr)
    .in('status', ['pending', 'confirmed'])
  if (error) throw error
  return (data || []).map((r) => r.appointment_time)
}

async function getActiveDayAppointments(dateStr) {
  if (!isSupabase) {
    return sqliteDb
      .prepare(
        `SELECT a.id, a.appointment_time, s.duration_min
         FROM appointments a
         JOIN services s ON s.id = a.service_id
         WHERE a.appointment_date = ? AND a.status IN ('pending', 'confirmed')
         ORDER BY a.appointment_time ASC, a.id ASC`
      )
      .all(dateStr)
  }

  const { data, error } = await supabase
    .from('appointments')
    .select('id, appointment_time, services(duration_min)')
    .eq('appointment_date', dateStr)
    .in('status', ['pending', 'confirmed'])
    .order('appointment_time', { ascending: true })
    .order('id', { ascending: true })
  if (error) throw error
  return (data || []).map((row) => ({
    id: Number(row.id),
    appointment_time: row.appointment_time,
    duration_min: Number(row.services?.duration_min ?? 30),
  }))
}

export async function attachQueueInfo(appt) {
  if (!appt) return null
  const activeList = await getActiveDayAppointments(appt.appointment_date)
  const totalDayQueue = activeList.length

  if (appt.status !== 'pending' && appt.status !== 'confirmed') {
    return {
      ...appt,
      turns_ahead: 0,
      queue_position: null,
      total_day_queue: totalDayQueue,
      estimated_wait_min: 0,
    }
  }

  const idx = activeList.findIndex((item) => Number(item.id) === Number(appt.id))
  const turnsAhead = idx >= 0 ? idx : 0
  const estimatedWait = activeList
    .slice(0, turnsAhead)
    .reduce((sum, item) => sum + (Number(item.duration_min) || 30), 0)

  return {
    ...appt,
    turns_ahead: turnsAhead,
    queue_position: turnsAhead + 1,
    total_day_queue: totalDayQueue,
    estimated_wait_min: estimatedWait,
  }
}

export async function ticketExists(ticketCode) {
  if (!isSupabase) {
    return Boolean(
      sqliteDb.prepare('SELECT id FROM appointments WHERE ticket_code = ?').get(ticketCode)
    )
  }
  const { data, error } = await supabase
    .from('appointments')
    .select('id')
    .eq('ticket_code', ticketCode)
    .maybeSingle()
  if (error) throw error
  return Boolean(data)
}

export async function createAppointment(payload) {
  if (!isSupabase) {
    try {
      const info = sqliteDb
        .prepare(
          `INSERT INTO appointments (ticket_code, patient_name, patient_phone, patient_email, service_id, appointment_date, appointment_time, status, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          payload.ticket_code,
          payload.patient_name,
          payload.patient_phone,
          payload.patient_email,
          payload.service_id,
          payload.appointment_date,
          payload.appointment_time,
          payload.status,
          payload.notes
        )

      const created = sqliteDb
        .prepare(
          `SELECT a.*, s.name_ar AS service_name_ar, s.name_en AS service_name_en, s.price_egp, s.duration_min
           FROM appointments a
           JOIN services s ON s.id = a.service_id
           WHERE a.id = ?`
        )
        .get(info.lastInsertRowid)
      return attachQueueInfo(formatApptRow(created))
    } catch (err) {
      if (String(err.message).includes('UNIQUE')) {
        const conflict = new Error('SLOT_ALREADY_BOOKED')
        conflict.code = 'SLOT_ALREADY_BOOKED'
        throw conflict
      }
      throw err
    }
  }

  const { data, error } = await supabase
    .from('appointments')
    .insert(payload)
    .select('*, services(name_ar, name_en, price_egp, duration_min)')
    .single()
  if (error) {
    if (error.code === '23505') {
      const conflict = new Error('SLOT_ALREADY_BOOKED')
      conflict.code = 'SLOT_ALREADY_BOOKED'
      throw conflict
    }
    throw error
  }
  return attachQueueInfo(formatApptRow(data))
}

export async function trackAppointments({ query = '', ticket = '', phone = '' }) {
  const rawQuery = String(query || ticket || phone || '').trim()
  if (!rawQuery) return []

  const cleanUpper = rawQuery.toUpperCase()
  const digits = rawQuery.replace(/\D/g, '')
  const looksLikeTicket = cleanUpper.startsWith('DRM-') || /[A-Z]/.test(cleanUpper)

  let rows = []
  if (!isSupabase) {
    if (looksLikeTicket) {
      rows = sqliteDb
        .prepare(
          `SELECT a.*, s.name_ar AS service_name_ar, s.name_en AS service_name_en, s.price_egp, s.duration_min
           FROM appointments a
           JOIN services s ON s.id = a.service_id
           WHERE UPPER(a.ticket_code) = ?
           ORDER BY a.appointment_date DESC, a.id DESC`
        )
        .all(cleanUpper)
    } else {
      const phoneNeedle = digits || rawQuery
      const last9 = phoneNeedle.length >= 9 ? phoneNeedle.slice(-9) : phoneNeedle
      rows = sqliteDb
        .prepare(
          `SELECT a.*, s.name_ar AS service_name_ar, s.name_en AS service_name_en, s.price_egp, s.duration_min
           FROM appointments a
           JOIN services s ON s.id = a.service_id
           WHERE a.patient_phone = ? OR a.patient_phone LIKE ? OR UPPER(a.ticket_code) = ?
           ORDER BY
             CASE WHEN a.status IN ('pending', 'confirmed') THEN 0 ELSE 1 END,
             a.appointment_date ASC,
             a.appointment_time ASC,
             a.id DESC`
        )
        .all(phoneNeedle, `%${last9}%`, cleanUpper)
    }
  } else {
    let q = supabase
      .from('appointments')
      .select('*, services(name_ar, name_en, price_egp, duration_min)')
    if (looksLikeTicket) {
      q = q.ilike('ticket_code', cleanUpper)
    } else {
      const phoneNeedle = digits || rawQuery
      const last9 = phoneNeedle.length >= 9 ? phoneNeedle.slice(-9) : phoneNeedle
      q = q.or(`patient_phone.ilike.%${last9}%,ticket_code.ilike.${cleanUpper}`)
    }
    const { data, error } = await q.order('appointment_date', { ascending: true }).order('appointment_time', { ascending: true })
    if (error) throw error
    rows = (data || []).map((r) => formatApptRow(r))
    rows.sort((a, b) => {
      const aActive = a.status === 'pending' || a.status === 'confirmed' ? 0 : 1
      const bActive = b.status === 'pending' || b.status === 'confirmed' ? 0 : 1
      if (aActive !== bActive) return aActive - bActive
      return `${a.appointment_date} ${a.appointment_time}`.localeCompare(
        `${b.appointment_date} ${b.appointment_time}`
      )
    })
  }

  return Promise.all(rows.map((r) => attachQueueInfo(formatApptRow(r))))
}

export async function listAppointments({ date, status, search } = {}) {
  if (!isSupabase) {
    let query = `
      SELECT a.*, s.name_ar AS service_name_ar, s.name_en AS service_name_en, s.price_egp, s.duration_min
      FROM appointments a
      JOIN services s ON s.id = a.service_id
      WHERE 1 = 1
    `
    const params = []
    if (date) {
      query += ' AND a.appointment_date = ?'
      params.push(String(date))
    }
    if (status && status !== 'all') {
      query += ' AND a.status = ?'
      params.push(String(status))
    }
    if (search) {
      const q = `%${String(search).trim()}%`
      query += ' AND (a.patient_name LIKE ? OR a.patient_phone LIKE ? OR a.ticket_code LIKE ?)'
      params.push(q, q, q)
    }
    query += ' ORDER BY a.appointment_date DESC, a.appointment_time ASC, a.id DESC'
    return sqliteDb.prepare(query).all(...params).map((r) => formatApptRow(r))
  }

  let q = supabase
    .from('appointments')
    .select('*, services(name_ar, name_en, price_egp, duration_min)')
  if (date) q = q.eq('appointment_date', String(date))
  if (status && status !== 'all') q = q.eq('status', String(status))
  if (search) {
    const s = String(search).trim()
    q = q.or(`patient_name.ilike.%${s}%,patient_phone.ilike.%${s}%,ticket_code.ilike.%${s}%`)
  }
  const { data, error } = await q
    .order('appointment_date', { ascending: false })
    .order('appointment_time', { ascending: true })
    .order('id', { ascending: false })
  if (error) throw error
  return (data || []).map((r) => formatApptRow(r))
}

export async function updateAppointment(id, patch) {
  const numId = Number(id)
  if (!isSupabase) {
    const existing = sqliteDb.prepare('SELECT * FROM appointments WHERE id = ?').get(numId)
    if (!existing) return null
    try {
      sqliteDb
        .prepare(
          `UPDATE appointments
           SET status = ?, appointment_date = ?, appointment_time = ?, notes = ?
           WHERE id = ?`
        )
        .run(
          patch.status ?? existing.status,
          patch.appointment_date ?? existing.appointment_date,
          patch.appointment_time ?? existing.appointment_time,
          patch.notes ?? existing.notes,
          numId
        )
      const updated = sqliteDb
        .prepare(
          `SELECT a.*, s.name_ar AS service_name_ar, s.name_en AS service_name_en, s.price_egp, s.duration_min
           FROM appointments a
           JOIN services s ON s.id = a.service_id
           WHERE a.id = ?`
        )
        .get(numId)
      return formatApptRow(updated)
    } catch (err) {
      if (String(err.message).includes('UNIQUE')) {
        const conflict = new Error('SLOT_ALREADY_BOOKED')
        conflict.code = 'SLOT_ALREADY_BOOKED'
        throw conflict
      }
      throw err
    }
  }

  const { data: existing, error: fetchErr } = await supabase
    .from('appointments')
    .select('*')
    .eq('id', numId)
    .maybeSingle()
  if (fetchErr) throw fetchErr
  if (!existing) return null

  const { data, error } = await supabase
    .from('appointments')
    .update({
      status: patch.status ?? existing.status,
      appointment_date: patch.appointment_date ?? existing.appointment_date,
      appointment_time: patch.appointment_time ?? existing.appointment_time,
      notes: patch.notes ?? existing.notes,
    })
    .eq('id', numId)
    .select('*, services(name_ar, name_en, price_egp, duration_min)')
    .single()
  if (error) {
    if (error.code === '23505') {
      const conflict = new Error('SLOT_ALREADY_BOOKED')
      conflict.code = 'SLOT_ALREADY_BOOKED'
      throw conflict
    }
    throw error
  }
  return formatApptRow(data)
}

export async function deleteAppointment(id) {
  const numId = Number(id)
  if (!isSupabase) {
    const info = sqliteDb.prepare('DELETE FROM appointments WHERE id = ?').run(numId)
    return info.changes > 0
  }
  const { data, error } = await supabase
    .from('appointments')
    .delete()
    .eq('id', numId)
    .select('id')
  if (error) throw error
  return (data || []).length > 0
}

export async function getStats() {
  const today = getLocalTodayString()
  const [services, appointments] = await Promise.all([
    listServices(true),
    listAppointments(),
  ])

  const totalCount = appointments.length
  const todayCount = appointments.filter(
    (a) => a.appointment_date === today && a.status !== 'cancelled'
  ).length
  const pendingCount = appointments.filter((a) => a.status === 'pending').length
  const confirmedCount = appointments.filter((a) => a.status === 'confirmed').length
  const completedCount = appointments.filter((a) => a.status === 'completed').length
  const cancelledCount = appointments.filter((a) => a.status === 'cancelled').length
  const expectedRevenue = appointments
    .filter((a) => a.status === 'confirmed' || a.status === 'completed')
    .reduce((sum, a) => sum + (Number(a.price_egp) || 0), 0)

  const byService = services
    .map((s) => ({
      id: s.id,
      name_ar: s.name_ar,
      name_en: s.name_en,
      count: appointments.filter(
        (a) => Number(a.service_id) === Number(s.id) && a.status !== 'cancelled'
      ).length,
    }))
    .sort((a, b) => b.count - a.count || a.id - b.id)

  const dailyTrend = []
  for (let i = 0; i < 7; i++) {
    const d = new Date()
    d.setDate(d.getDate() + i)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const dateStr = `${y}-${m}-${day}`
    dailyTrend.push({
      date: dateStr,
      count: appointments.filter(
        (a) => a.appointment_date === dateStr && a.status !== 'cancelled'
      ).length,
    })
  }

  return {
    today,
    totalCount,
    todayCount,
    pendingCount,
    confirmedCount,
    completedCount,
    cancelledCount,
    expectedRevenue,
    byService,
    dailyTrend,
  }
}

export async function listPortfolioCases() {
  if (!isSupabase) {
    return sqliteDb.prepare('SELECT * FROM portfolio_cases ORDER BY id DESC').all()
  }
  const { data, error } = await supabase
    .from('portfolio_cases')
    .select('*')
    .order('id', { ascending: false })
  if (error) throw error
  return data || []
}

export async function createPortfolioCase(payload) {
  if (!isSupabase) {
    const info = sqliteDb
      .prepare(
        `INSERT INTO portfolio_cases (title_ar, title_en, category, description_ar, description_en, before_image_url, after_image_url, duration_text_ar, duration_text_en)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        payload.title_ar,
        payload.title_en,
        payload.category,
        payload.description_ar,
        payload.description_en,
        payload.before_image_url,
        payload.after_image_url,
        payload.duration_text_ar,
        payload.duration_text_en
      )
    return sqliteDb
      .prepare('SELECT * FROM portfolio_cases WHERE id = ?')
      .get(info.lastInsertRowid)
  }

  const { data, error } = await supabase
    .from('portfolio_cases')
    .insert(payload)
    .select('*')
    .single()
  if (error) throw error
  return data
}

export async function updatePortfolioCase(id, patch) {
  const numId = Number(id)
  if (!isSupabase) {
    const existing = sqliteDb
      .prepare('SELECT * FROM portfolio_cases WHERE id = ?')
      .get(numId)
    if (!existing) return null
    sqliteDb
      .prepare(
        `UPDATE portfolio_cases
         SET title_ar = ?, title_en = ?, category = ?, description_ar = ?, description_en = ?, before_image_url = ?, after_image_url = ?, duration_text_ar = ?, duration_text_en = ?
         WHERE id = ?`
      )
      .run(
        patch.title_ar ?? existing.title_ar,
        patch.title_en ?? existing.title_en,
        patch.category ?? existing.category,
        patch.description_ar ?? existing.description_ar,
        patch.description_en ?? existing.description_en,
        patch.before_image_url ?? existing.before_image_url,
        patch.after_image_url ?? existing.after_image_url,
        patch.duration_text_ar ?? existing.duration_text_ar,
        patch.duration_text_en ?? existing.duration_text_en,
        numId
      )
    return sqliteDb.prepare('SELECT * FROM portfolio_cases WHERE id = ?').get(numId)
  }

  const { data, error } = await supabase
    .from('portfolio_cases')
    .update(patch)
    .eq('id', numId)
    .select('*')
    .maybeSingle()
  if (error) throw error
  return data
}

export async function deletePortfolioCase(id) {
  const numId = Number(id)
  if (!isSupabase) {
    const info = sqliteDb.prepare('DELETE FROM portfolio_cases WHERE id = ?').run(numId)
    return info.changes > 0
  }
  const { data, error } = await supabase
    .from('portfolio_cases')
    .delete()
    .eq('id', numId)
    .select('id')
  if (error) throw error
  return (data || []).length > 0
}

function normalizeSaudiPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('05') && digits.length === 10) return `966${digits.slice(1)}`
  if (digits.startsWith('5') && digits.length === 9) return `966${digits}`
  if (digits.startsWith('00')) return digits.slice(2)
  return digits
}

async function sendAutoWhatsApp(phone, message) {
  const apiUrl = process.env.WHATSAPP_API_URL?.trim()
  const apiToken = process.env.WHATSAPP_API_TOKEN?.trim()
  if (!apiUrl || !apiToken) return false

  const to = normalizeSaudiPhone(phone)
  if (!to) return false

  try {
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: apiToken, to, body: message }),
    })
    return res.ok
  } catch (err) {
    console.error('WhatsApp API send error:', err)
    return false
  }
}

export async function checkAndNotifyQueueTurns(dateStr) {
  let activeAppts = []
  if (!isSupabase) {
    activeAppts = sqliteDb
      .prepare(
        `SELECT id, ticket_code, patient_name, patient_phone, appointment_time
         FROM appointments
         WHERE appointment_date = ? AND status IN ('pending', 'confirmed')
         ORDER BY appointment_time ASC, id ASC`
      )
      .all(dateStr)
  } else {
    const { data, error } = await supabase
      .from('appointments')
      .select('id, ticket_code, patient_name, patient_phone, appointment_time')
      .eq('appointment_date', dateStr)
      .in('status', ['pending', 'confirmed'])
      .order('appointment_time', { ascending: true })
      .order('id', { ascending: true })
    if (error) throw error
    activeAppts = data || []
  }

  const alerts = []

  // تجهيز رسائل الواتساب الجاهزة لأول 3 مرضى في الانتظار (0 = التالي الآن، 1 = أمامه واحد، 2 = أمامه اتنين)
  for (let i = 0; i < Math.min(3, activeAppts.length); i++) {
    const turnsAhead = i
    const appt = activeAppts[i]

    let message = ''
    if (turnsAhead === 0) {
      message = `مرحباً ${appt.patient_name}، تنبيه من عيادة د. محمد البدراوي للأسنان: دورك الآن! يرجى التفضل بالدخول للعيادة. رقم التذكرة: ${appt.ticket_code}`
    } else if (turnsAhead === 1) {
      message = `مرحباً ${appt.patient_name}، تنبيه من عيادة د. محمد البدراوي للأسنان: متبقي أمامك مريض واحد (1) فقط وأنت التالي! يرجى التواجد في الاستقبال الآن. رقم التذكرة: ${appt.ticket_code}`
    } else {
      message = `مرحباً ${appt.patient_name}، تذكير من عيادة د. محمد البدراوي للأسنان: متبقي أمامك مريضان (2) فقط. نرجو التوجه للعيادة والاستعداد. رقم التذكرة: ${appt.ticket_code}`
    }

    const autoSent = await sendAutoWhatsApp(appt.patient_phone, message)

    alerts.push({
      id: Number(appt.id),
      ticket_code: appt.ticket_code,
      patient_name: appt.patient_name,
      patient_phone: appt.patient_phone,
      turns_ahead: turnsAhead,
      message,
      autoSent,
    })
  }

  return alerts
}