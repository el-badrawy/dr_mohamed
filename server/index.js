import "dotenv/config";
import express from "express";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as store from "./store.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST_DIR = join(__dirname, "..", "dist");

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(express.json({ limit: "10mb" }));

function timeToMinutes(hhmm) {
  const [h, m] = String(hhmm).split(":").map(Number);
  return h * 60 + m;
}

function minutesToTime(totalMinutes) {
  const h = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
  const m = String(totalMinutes % 60).padStart(2, "0");
  return `${h}:${m}`;
}

const CLINIC_TIMEZONE = "Asia/Riyadh";

function getRiyadhNow() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: CLINIC_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date());

  const map = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }
  const hour = Number(map.hour) === 24 ? 0 : Number(map.hour);
  const minute = Number(map.minute);

  return {
    todayStr: `${map.year}-${map.month}-${map.day}`,
    currentMinutes: hour * 60 + minute,
  };
}

function isValidDateStr(dateStr) {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
}

function getDayOfWeek(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d).getDay();
}

function generateTicketCode() {
  const rand = Math.floor(1000 + Math.random() * 9000);
  const suffix = String(Date.now()).slice(-3);
  return `DRM-${rand}${suffix}`;
}

async function requireAdmin(req, res, next) {
  try {
    const pin = req.headers["x-admin-pin"];
    const settings = await store.getSettings();
    if (!pin || String(pin) !== String(settings.admin_pin || "1234")) {
      return res
        .status(401)
        .json({ error: "UNAUTHORIZED", message: "Invalid admin PIN" });
    }
    next();
  } catch (err) {
    next(err);
  }
}

async function computeSlotsForDate(dateStr) {
  const settings = await store.getSettings();
  let closedDays = [5];
  try {
    closedDays = JSON.parse(settings.closed_days || "[5]");
  } catch {
    closedDays = [5];
  }

  const dayOfWeek = getDayOfWeek(dateStr);
  const isClosed = closedDays.includes(dayOfWeek);
  const workStart = settings.work_start || "10:00";
  const workEnd = settings.work_end || "21:00";
  const slotMinutes = Math.max(15, Number(settings.slot_minutes) || 30);

  if (isClosed) {
    return {
      date: dateStr,
      closed: true,
      workStart,
      workEnd,
      slotMinutes,
      slots: [],
    };
  }

  const bookedTimes = await store.getBookedTimesForDate(dateStr);
  const bookedSet = new Set(bookedTimes);
const { todayStr, currentMinutes } = getRiyadhNow();
  const startMin = timeToMinutes(workStart);
  let endMin = timeToMinutes(workEnd);
  if (endMin <= startMin) {
    endMin += 24 * 60;
  }
  const slots = [];

  for (let m = startMin; m < endMin; m += slotMinutes) {
    const time = minutesToTime(m % (24 * 60));
    const booked = bookedSet.has(time);
    const past =
      dateStr < todayStr || (dateStr === todayStr && m <= currentMinutes + 15);
    slots.push({
      time,
      booked,
      past,
      available: !booked && !past,
    });
  }

  return {
    date: dateStr,
    closed: false,
    workStart,
    workEnd,
    slotMinutes,
    slots,
  };
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    database: store.getDbMode(),
    timestamp: new Date().toISOString(),
  });
});

app.post("/api/admin/verify", async (req, res, next) => {
  try {
    const { pin } = req.body || {};
    const settings = await store.getSettings();
    if (String(pin) === String(settings.admin_pin || "1234")) {
      return res.json({ ok: true, database: store.getDbMode() });
    }
    return res.status(401).json({ ok: false, error: "INVALID_PIN" });
  } catch (err) {
    next(err);
  }
});

app.get("/api/settings", async (_req, res, next) => {
  try {
    const settings = await store.getSettings();
    const { admin_pin: _hidden, ...publicSettings } = settings;
    let closedDays = [5];
    try {
      closedDays = JSON.parse(publicSettings.closed_days || "[5]");
    } catch {
      closedDays = [5];
    }
    res.json({
      ...publicSettings,
      slot_minutes: Number(publicSettings.slot_minutes) || 30,
      closed_days: closedDays,
      database_mode: store.getDbMode(),
    });
  } catch (err) {
    next(err);
  }
});

app.patch("/api/settings", requireAdmin, async (req, res, next) => {
  try {
    const allowedKeys = [
      "doctor_name_ar",
      "doctor_name_en",
      "clinic_name_ar",
      "clinic_name_en",
      "work_start",
      "work_end",
      "slot_minutes",
      "closed_days",
      "whatsapp_number",
      "clinic_phone",
      "address_ar",
      "address_en",
      "admin_pin",
    ];

    const entries = [];
    for (const key of allowedKeys) {
      if (req.body[key] !== undefined) {
        const val =
          key === "closed_days" && Array.isArray(req.body[key])
            ? JSON.stringify(req.body[key].map(Number))
            : String(req.body[key]).trim();
        if (key === "admin_pin" && val.length < 4) {
          return res.status(400).json({ error: "PIN_TOO_SHORT" });
        }
        entries.push([key, val]);
      }
    }

    const settings = await store.upsertSettings(entries);
    const { admin_pin: _hidden, ...publicSettings } = settings;
    res.json({
      ...publicSettings,
      slot_minutes: Number(publicSettings.slot_minutes) || 30,
      closed_days: JSON.parse(publicSettings.closed_days || "[5]"),
      database_mode: store.getDbMode(),
    });
  } catch (err) {
    next(err);
  }
});

app.get("/api/services", async (req, res, next) => {
  try {
    const includeInactive = req.query.all === "true";
    const rows = await store.listServices(includeInactive);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

app.post("/api/services", requireAdmin, async (req, res, next) => {
  try {
    const {
      name_ar,
      name_en,
      description_ar = "",
      description_en = "",
      duration_min = 30,
      price_egp = 0,
    } = req.body || {};

    if (!name_ar || !name_en) {
      return res.status(400).json({ error: "MISSING_FIELDS" });
    }

    const created = await store.createService({
      name_ar: String(name_ar).trim(),
      name_en: String(name_en).trim(),
      description_ar: String(description_ar).trim(),
      description_en: String(description_en).trim(),
      duration_min: Math.max(15, Number(duration_min) || 30),
      price_egp: Math.max(0, Number(price_egp) || 0),
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

app.patch("/api/services/:id", requireAdmin, async (req, res, next) => {
  try {
    const patch = {};
    if (req.body.name_ar !== undefined)
      patch.name_ar = String(req.body.name_ar).trim();
    if (req.body.name_en !== undefined)
      patch.name_en = String(req.body.name_en).trim();
    if (req.body.description_ar !== undefined)
      patch.description_ar = String(req.body.description_ar).trim();
    if (req.body.description_en !== undefined)
      patch.description_en = String(req.body.description_en).trim();
    if (req.body.duration_min !== undefined)
      patch.duration_min = Math.max(15, Number(req.body.duration_min) || 30);
    if (req.body.price_egp !== undefined)
      patch.price_egp = Math.max(0, Number(req.body.price_egp) || 0);
    if (req.body.active !== undefined) patch.active = Boolean(req.body.active);

    const updated = await store.updateService(req.params.id, patch);
    if (!updated) {
      return res.status(404).json({ error: "NOT_FOUND" });
    }
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

app.delete("/api/services/:id", requireAdmin, async (req, res, next) => {
  try {
    const deleted = await store.deleteService(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "NOT_FOUND" });
    }
    res.json({ ok: true });
  } catch (err) {
    if (err.code === "SERVICE_IN_USE") {
      return res.status(409).json({ error: "SERVICE_IN_USE" });
    }
    next(err);
  }
});

app.get("/api/portfolio", async (_req, res, next) => {
  try {
    const items = await store.listPortfolioCases();
    res.json(items);
  } catch (err) {
    next(err);
  }
});

app.post("/api/portfolio", requireAdmin, async (req, res, next) => {
  try {
    const {
      title_ar,
      title_en,
      category = "cosmetic",
      description_ar = "",
      description_en = "",
      before_image_url = "",
      after_image_url = "",
      duration_text_ar = "",
      duration_text_en = "",
    } = req.body || {};

    if (!title_ar || !title_en) {
      return res.status(400).json({ error: "MISSING_FIELDS" });
    }

    const created = await store.createPortfolioCase({
      title_ar: String(title_ar).trim(),
      title_en: String(title_en).trim(),
      category: String(category).trim() || "cosmetic",
      description_ar: String(description_ar).trim(),
      description_en: String(description_en).trim(),
      before_image_url: String(before_image_url).trim(),
      after_image_url: String(after_image_url).trim(),
      duration_text_ar: String(duration_text_ar).trim(),
      duration_text_en: String(duration_text_en).trim(),
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

app.patch("/api/appointments/:id", requireAdmin, async (req, res, next) => {
  try {
    const validStatuses = ["pending", "confirmed", "completed", "cancelled"];
    if (req.body.status && !validStatuses.includes(req.body.status)) {
      return res.status(400).json({ error: "INVALID_STATUS" });
    }

    const patch = {};
    if (req.body.status !== undefined) patch.status = req.body.status;
    if (req.body.appointment_date !== undefined)
      patch.appointment_date = req.body.appointment_date;
    if (req.body.appointment_time !== undefined)
      patch.appointment_time = req.body.appointment_time;
    if (req.body.notes !== undefined)
      patch.notes = String(req.body.notes).trim();

    const updated = await store.updateAppointment(req.params.id, patch);
    if (!updated) {
      return res.status(404).json({ error: "NOT_FOUND" });
    }

    const queueAlerts = await store.checkAndNotifyQueueTurns(
      updated.appointment_date,
    );
    res.json({ ...updated, queueAlerts });
  } catch (err) {
    if (err.code === "SLOT_ALREADY_BOOKED") {
      return res.status(409).json({ error: "SLOT_ALREADY_BOOKED" });
    }
    next(err);
  }
});

app.delete("/api/portfolio/:id", requireAdmin, async (req, res, next) => {
  try {
    const deleted = await store.deletePortfolioCase(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "NOT_FOUND" });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

app.get("/api/slots", async (req, res, next) => {
  try {
const dateStr = String(req.query.date || getRiyadhNow().todayStr);    if (!isValidDateStr(dateStr)) {
      return res.status(400).json({ error: "INVALID_DATE" });
    }
    res.json(await computeSlotsForDate(dateStr));
  } catch (err) {
    next(err);
  }
});

app.get("/api/appointments/track", async (req, res, next) => {
  try {
    const query = String(
      req.query.q || req.query.ticket || req.query.phone || "",
    ).trim();
    if (!query) {
      return res.status(400).json({ error: "MISSING_FIELDS" });
    }

    const matches = await store.trackAppointments({
      query,
      ticket: req.query.ticket,
      phone: req.query.phone,
    });

    if (matches.length === 0) {
      return res.status(404).json({ error: "NOT_FOUND" });
    }

    res.json({
      count: matches.length,
      appointments: matches,
    });
  } catch (err) {
    next(err);
  }
});

app.get("/api/appointments", requireAdmin, async (req, res, next) => {
  try {
    const { date, status, search } = req.query;
    const rows = await store.listAppointments({ date, status, search });
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

app.post("/api/appointments", async (req, res, next) => {
  try {
    const {
      patient_name,
      patient_phone,
      patient_email = "",
      service_id,
      appointment_date,
      appointment_time,
      notes = "",
    } = req.body || {};

    if (
      !patient_name ||
      !patient_phone ||
      !service_id ||
      !appointment_date ||
      !appointment_time
    ) {
      return res.status(400).json({ error: "MISSING_FIELDS" });
    }

    const cleanPhone = String(patient_phone).replace(/\s+/g, "");
    if (cleanPhone.length < 8) {
      return res.status(400).json({ error: "INVALID_PHONE" });
    }

    if (!isValidDateStr(appointment_date)) {
      return res.status(400).json({ error: "INVALID_DATE" });
    }

    const service = await store.getActiveServiceById(Number(service_id));
    if (!service) {
      return res.status(400).json({ error: "INVALID_SERVICE" });
    }

    const slotInfo = await computeSlotsForDate(appointment_date);
    if (slotInfo.closed) {
      return res.status(400).json({ error: "CLINIC_CLOSED" });
    }

    const settings = await store.getSettings();
    const isAdminRequest =
      req.headers["x-admin-pin"] &&
      String(req.headers["x-admin-pin"]) ===
        String(settings.admin_pin || "1234");

    const matchingSlot = slotInfo.slots.find(
      (s) => s.time === appointment_time,
    );
    if (!matchingSlot) {
      return res.status(400).json({ error: "INVALID_SLOT" });
    }
    if (matchingSlot.booked) {
      return res.status(409).json({ error: "SLOT_ALREADY_BOOKED" });
    }
    if (matchingSlot.past && !isAdminRequest) {
      return res.status(400).json({ error: "SLOT_IN_PAST" });
    }

    let ticketCode = generateTicketCode();
    while (await store.ticketExists(ticketCode)) {
      ticketCode = generateTicketCode();
    }

    const initialStatus =
      isAdminRequest && req.body.status === "confirmed"
        ? "confirmed"
        : "pending";

    const created = await store.createAppointment({
      ticket_code: ticketCode,
      patient_name: String(patient_name).trim(),
      patient_phone: cleanPhone,
      patient_email: String(patient_email).trim(),
      service_id: Number(service.id),
      appointment_date,
      appointment_time,
      status: initialStatus,
      notes: String(notes).trim(),
    });

    res.status(201).json(created);
  } catch (err) {
    if (err.code === "SLOT_ALREADY_BOOKED") {
      return res.status(409).json({ error: "SLOT_ALREADY_BOOKED" });
    }
    next(err);
  }
});
app.delete("/api/appointments/:id", requireAdmin, async (req, res, next) => {
  try {
    const deleted = await store.deleteAppointment(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "NOT_FOUND" });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

app.get("/api/stats", requireAdmin, async (_req, res, next) => {
  try {
    const stats = await store.getStats();
    res.json(stats);
  } catch (err) {
    next(err);
  }
});

if (!process.env.VERCEL) {
  if (existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get("/{*splat}", (req, res, next) => {
      if (req.path.startsWith("/api")) return next();
      res.sendFile(join(DIST_DIR, "index.html"));
    });
  }

  const server = app.listen(PORT, () => {
    console.log(
      `Dr. Mohamed El-Badrawy Clinic API (${store.getDbMode()}) running on http://localhost:${PORT}`,
    );
  });

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(
        `Port ${PORT} is already in use. Stop the existing process first.`,
      );
    } else {
      console.error("Server error:", err);
    }
    process.exit(1);
  });
}

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "INTERNAL_ERROR" });
});

export default app;