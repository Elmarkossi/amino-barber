// server.js
const express = require("express");
const bodyParser = require("body-parser");
const sqlite3 = require("sqlite3").verbose();
const path = require("path");
const fs = require("fs");
const nodemailer = require("nodemailer");
const twilio = require("twilio");
const cron = require("node-cron");
const bcrypt = require("bcrypt");
const { v4: uuidv4 } = require("uuid");
const morgan = require("morgan");
const cors = require("cors");
require("dotenv").config();

const app = express();
app.use(morgan("tiny"));
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, "public")));

const PORT = process.env.PORT || 3000;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

const BARBER_PHONE = process.env.BARBER_PHONE;
const BARBER_EMAIL = process.env.BARBER_EMAIL;
const ADMIN_PHONE = process.env.ADMIN_PHONE;
const ADMIN_PASS = process.env.ADMIN_PASS;

// Twilio client if configured
let twClient = null;
if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
  twClient = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
  );
}

// Nodemailer transporter if configured
let mailer = null;
if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
  mailer = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: false,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

// Ensure db folder
const dbDir = path.join(__dirname, "db");
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir);
const dbFile = path.join(dbDir, "reservations.db");
const db = new sqlite3.Database(dbFile);

// Init tables
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS reservations (
    id TEXT PRIMARY KEY,
    fullname TEXT,
    phone TEXT,
    pass_hash TEXT,
    service TEXT,
    date TEXT,
    time_slot TEXT,
    status TEXT,
    token TEXT,
    created_at TEXT
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    name TEXT,
    rating INTEGER,
    comment TEXT,
    created_at TEXT
  )`);
  db.run(
    `CREATE TABLE IF NOT EXISTS admin (
    phone TEXT PRIMARY KEY,
    pass_hash TEXT
  )`,
    [],
    (err) => {
      if (err) console.error(err);
      if (ADMIN_PHONE && ADMIN_PASS) {
        const hash = bcrypt.hashSync(ADMIN_PASS, 10);
        db.get(
          "SELECT phone FROM admin WHERE phone = ?",
          [ADMIN_PHONE],
          (e, row) => {
            if (!row)
              db.run("INSERT INTO admin(phone, pass_hash) VALUES(?,?)", [
                ADMIN_PHONE,
                hash,
              ]);
          }
        );
      }
    }
  );
});

// Helpers
function sendSMS(to, body) {
  if (!twClient || !process.env.TWILIO_FROM) return Promise.resolve(false);
  return twClient.messages.create({ body, from: process.env.TWILIO_FROM, to });
}
function sendMail(to, subject, html) {
  if (!mailer) return Promise.resolve(false);
  return mailer.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject,
    html,
  });
}

// Utility: generate 30-min slots 09:00-19:30
function generateSlots() {
  const slots = [];
  for (let h = 9; h <= 19; h++) {
    slots.push(`${String(h).padStart(2, "0")}:00`);
    slots.push(`${String(h).padStart(2, "0")}:30`);
  }
  return slots;
}

// ---------------------- ROUTES ----------------------
// ... tes routes API ici ...

// Route pour la page admin
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Route catch-all pour le frontend (index.html)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));

// Charger le script SQL au démarrage
const initScript = fs.readFileSync("./init.sql", "utf-8");
db.exec(initScript, (err) => {
  if (err) console.error("Erreur initialisation DB:", err.message);
  else console.log("Base SQLite initialisée avec succès");
});
