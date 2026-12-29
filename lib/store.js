'use strict';

/**
 * Capa de datos: persistencia en un archivo JSON (cero dependencias).
 * Mantiene el estado en memoria y guarda de forma atómica tras cada cambio.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Permite usar un disco persistente en hosting (Render, Railway, etc.)
// mediante la variable de entorno DATA_DIR. Ej: DATA_DIR=/var/data
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');

// Alfabeto sin caracteres ambiguos (0/O, 1/I/L) para códigos de estudiante.
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;

function defaultData() {
  return {
    settings: {
      schoolName: 'Institución Educativa',
      teacherName: 'Docente de Lenguaje',
      passwordHash: null, // se define en la configuración inicial
      periods: ['Periodo 1', 'Periodo 2', 'Periodo 3', 'Periodo 4'],
      timePerQuestionSeconds: 90,
      showAnswersAfterSubmit: true,
      defaultAttemptsAllowed: 1,
      createdAt: new Date().toISOString(),
    },
    sessions: [], // [{ token, createdAt }]
    students: [], // [{ id, nombre, apellido, grado, codigo, activo, creadoEl }]
    exams: [], // [{ id, titulo, grado, periodo, competencia, timePerQuestionSeconds, estado, intentosPermitidos, mostrarRespuestas, preguntas }]
    attempts: [], // [{ id, examId, studentId, startedAt, submittedAt, answers, score, total, percentage, tiempoTotalSegundos }]
  };
}

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function load() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    const base = defaultData();
    // Combinación tolerante a cambios de esquema: conserva claves nuevas.
    return {
      settings: { ...base.settings, ...(parsed.settings || {}) },
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      students: Array.isArray(parsed.students) ? parsed.students : [],
      exams: Array.isArray(parsed.exams) ? parsed.exams : [],
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
    };
  } catch (_err) {
    return defaultData();
  }
}

const db = load();

function save() {
  ensureDir();
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, DATA_FILE);
}

// ---------- Utilidades ----------

function generateId() {
  return crypto.randomBytes(16).toString('hex');
}

function generateStudentCode() {
  for (let i = 0; i < 100; i++) {
    let code = '';
    const bytes = crypto.randomBytes(CODE_LENGTH);
    for (let j = 0; j < CODE_LENGTH; j++) {
      code += CODE_ALPHABET[bytes[j] % CODE_ALPHABET.length];
    }
    const exists = db.students.some((s) => s.codigo === code);
    if (!exists) return code;
  }
  // Recurso extremo improbable: alarga el código.
  return generateId().slice(0, 8).toUpperCase();
}

function generateToken() {
  return crypto.randomBytes(24).toString('hex');
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored) return false;
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 32);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

function isSetupComplete() {
  return Boolean(db.settings.passwordHash);
}

module.exports = {
  db,
  save,
  generateId,
  generateStudentCode,
  generateToken,
  hashPassword,
  verifyPassword,
  isSetupComplete,
  DATA_FILE,
  DATA_DIR,
};
