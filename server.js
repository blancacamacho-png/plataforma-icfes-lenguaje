'use strict';

/**
 * Servidor de la Plataforma ICFES de Lenguaje.
 * Cero dependencias: usa solo los módulos nativos de Node.js.
 * - API REST para docentes y estudiantes.
 * - Tiempo real mediante Server-Sent Events (SSE).
 * - Persistencia en archivo JSON (ver lib/store.js).
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const store = require('./lib/store');
const { seedExampleContent, COMPETENCIAS, EJES } = require('./lib/seed');

const { db, save, generateId, generateStudentCode, generateToken, hashPassword, verifyPassword, isSetupComplete } = store;

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

// ---------- Clientes SSE (tiempo real) ----------
const sseClients = new Set();

function broadcast(type, data) {
  const payload = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch (_err) {
      sseClients.delete(res);
    }
  }
}

// ---------- Utilidades HTTP ----------
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

function sendJSON(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 20_000_000) {
        // Protección ante cuerpos excesivamente grandes.
        req.destroy();
        resolve(null);
      }
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch (_err) {
        resolve(null);
      }
    });
    req.on('error', () => resolve(null));
  });
}

function getToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  const cookie = req.headers.cookie || '';
  const m = cookie.match(/(?:^|;\s*)dsh_token=([^;]+)/);
  return m ? m[1] : null;
}

function isAuthed(req) {
  const token = getToken(req);
  return Boolean(token && db.sessions.some((s) => s.token === token));
}

function studentByCode(code) {
  const c = String(code || '').trim().toUpperCase();
  return db.students.find((s) => s.codigo === c && s.activo) || null;
}

function shuffleArray(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function sanitizeExam(exam) {
  return {
    id: exam.id,
    titulo: exam.titulo,
    grado: exam.grado,
    grupo: exam.grupo || '',
    periodo: exam.periodo,
    competencia: exam.competencia,
    timePerQuestionSeconds: exam.timePerQuestionSeconds,
    estado: exam.estado,
    intentosPermitidos: exam.intentosPermitidos,
    mostrarRespuestas: exam.mostrarRespuestas,
    totalPreguntas: exam.preguntas.length,
    preguntas: exam.preguntas.map((p) => ({
      id: p.id,
      texto: p.texto,
      enunciado: p.enunciado,
      opciones: p.opciones,
      video: p.video || '',
      documento: p.documento || null,
    })),
  };
}

function ensureExamQuestionIds(exam) {
  for (const q of exam.preguntas) {
    if (!q.id) q.id = generateId();
  }
  return exam;
}

// ---------- Enrutador ----------
const routes = [];
function addRoute(method, pattern, handler) {
  routes.push({ method, parts: pattern.split('/').filter(Boolean), handler });
}

function matchRoute(method, pathname) {
  const segs = pathname.split('/').filter(Boolean);
  for (const r of routes) {
    if (r.method !== method) continue;
    if (r.parts.length !== segs.length) continue;
    const params = {};
    let ok = true;
    for (let i = 0; i < segs.length; i++) {
      if (r.parts[i].startsWith(':')) {
        params[r.parts[i].slice(1)] = decodeURIComponent(segs[i]);
      } else if (r.parts[i] !== segs[i]) {
        ok = false;
        break;
      }
    }
    if (ok) return { handler: r.handler, params };
  }
  return null;
}

// ================== RUTAS PÚBLICAS / CONFIGURACIÓN ==================

addRoute('GET', '/api/status', async (_req, res) => {
  sendJSON(res, 200, {
    setupRequired: !isSetupComplete(),
    schoolName: db.settings.schoolName,
  });
});

addRoute('POST', '/api/setup', async (req, res, _p, body) => {
  if (isSetupComplete()) return sendJSON(res, 409, { error: 'La plataforma ya está configurada.' });
  if (!body || typeof body.password !== 'string' || body.password.length < 6) {
    return sendJSON(res, 400, { error: 'La contraseña debe tener al menos 6 caracteres.' });
  }
  db.settings.passwordHash = hashPassword(body.password);
  if (body.schoolName) db.settings.schoolName = String(body.schoolName).slice(0, 120);
  if (body.teacherName) db.settings.teacherName = String(body.teacherName).slice(0, 120);
  if (Array.isArray(body.periods) && body.periods.length >= 2) {
    db.settings.periods = body.periods.map((p) => String(p).slice(0, 60));
  }
  if (Number.isFinite(body.timePerQuestionSeconds) && body.timePerQuestionSeconds > 0) {
    db.settings.timePerQuestionSeconds = Math.round(body.timePerQuestionSeconds);
  }
  db.settings.createdAt = new Date().toISOString();
  save();
  // Primera configuración: si no hay contenido, cargar el de ejemplo.
  seedExampleContent(store);
  sendJSON(res, 200, { ok: true });
});

addRoute('POST', '/api/login', async (req, res, _p, body) => {
  if (!isSetupComplete()) return sendJSON(res, 400, { error: 'Debes completar la configuración inicial.' });
  if (!body || typeof body.password !== 'string' || !verifyPassword(body.password, db.settings.passwordHash)) {
    return sendJSON(res, 401, { error: 'Contraseña incorrecta.' });
  }
  const token = generateToken();
  db.sessions.push({ token, createdAt: new Date().toISOString() });
  if (db.sessions.length > 100) db.sessions.splice(0, db.sessions.length - 100);
  save();
  sendJSON(res, 200, { token, teacherName: db.settings.teacherName, schoolName: db.settings.schoolName });
});

addRoute('POST', '/api/logout', async (req, res) => {
  const token = getToken(req);
  if (token) {
    db.sessions = db.sessions.filter((s) => s.token !== token);
    save();
  }
  sendJSON(res, 200, { ok: true });
});

// ================== RUTAS DE ESTUDIANTE (acceso por código) ==================

addRoute('POST', '/api/student/login', async (_req, res, _p, body) => {
  const student = studentByCode(body && body.codigo);
  if (!student) return sendJSON(res, 404, { error: 'Código no válido. Verifica e intenta de nuevo.' });
  const exams = db.exams
    .filter((e) => e.grado === student.grado && e.estado === 'publicada' && (!e.grupo || e.grupo === (student.grupo || '')))
    .map((e) => ({
      id: e.id,
      titulo: e.titulo,
      periodo: e.periodo,
      competencia: e.competencia,
      totalPreguntas: e.preguntas.length,
      timePerQuestionSeconds: e.timePerQuestionSeconds,
      intentosPermitidos: e.intentosPermitidos,
    }));
  // Añade a cada prueba el número de intentos ya realizados por el estudiante.
  const withAttempts = exams.map((e) => {
    const hechos = db.attempts.filter((a) => a.examId === e.id && a.studentId === student.id).length;
    return { ...e, intentosRealizados: hechos };
  });
  sendJSON(res, 200, {
    student: { id: student.id, nombre: student.nombre, apellido: student.apellido, grado: student.grado, grupo: student.grupo || '', codigo: student.codigo },
    exams: withAttempts,
  });
});

addRoute('GET', '/api/student/exam/:examId', async (req, res, params) => {
  const codigo = new URL(req.url, 'http://x').searchParams.get('codigo') || '';
  const student = studentByCode(codigo);
  if (!student) return sendJSON(res, 404, { error: 'Código no válido.' });
  const exam = db.exams.find((e) => e.id === params.examId);
  if (!exam) return sendJSON(res, 404, { error: 'Prueba no encontrada.' });
  if (exam.grado !== student.grado) return sendJSON(res, 403, { error: 'Esta prueba no corresponde a tu grado.' });
  if (exam.grupo && exam.grupo !== (student.grupo || '')) return sendJSON(res, 403, { error: 'Esta prueba no corresponde a tu grupo.' });
  if (exam.estado !== 'publicada') return sendJSON(res, 403, { error: 'Esta prueba no está disponible.' });
  const hechos = db.attempts.filter((a) => a.examId === exam.id && a.studentId === student.id).length;
  if (hechos >= exam.intentosPermitidos) {
    return sendJSON(res, 403, { error: 'Ya agotaste los intentos permitidos para esta prueba.' });
  }
  broadcast('start', { examId: exam.id, studentId: student.id, nombre: `${student.nombre} ${student.apellido}`, grado: student.grado, titulo: exam.titulo });
  // Preguntas en orden aleatorio para cada estudiante.
  const shuffled = { ...exam, preguntas: shuffleArray(exam.preguntas) };
  sendJSON(res, 200, { exam: sanitizeExam(shuffled) });
});

addRoute('POST', '/api/student/exam/:examId/submit', async (req, res, params, body) => {
  const codigo = body && body.codigo;
  const student = studentByCode(codigo);
  if (!student) return sendJSON(res, 404, { error: 'Código no válido.' });
  const exam = db.exams.find((e) => e.id === params.examId);
  if (!exam) return sendJSON(res, 404, { error: 'Prueba no encontrada.' });
  if (exam.grado !== student.grado || (exam.grupo && exam.grupo !== (student.grupo || ''))) {
    return sendJSON(res, 403, { error: 'Esta prueba no corresponde a tu grado o grupo.' });
  }
  if (exam.estado !== 'publicada') return sendJSON(res, 403, { error: 'Esta prueba no acepta respuestas en este momento.' });
  const hechos = db.attempts.filter((a) => a.examId === exam.id && a.studentId === student.id).length;
  if (hechos >= exam.intentosPermitidos) {
    return sendJSON(res, 403, { error: 'Ya agotaste los intentos permitidos para esta prueba.' });
  }

  const answers = Array.isArray(body.answers) ? body.answers : [];
  let score = 0;
  const detalle = exam.preguntas.map((p, i) => {
    const resp = answers.find((a) => a.questionId === p.id);
    const selected = resp ? Number(resp.selected) : -1;
    const correct = selected === p.respuestaCorrecta;
    if (correct) score++;
    return {
      questionId: p.id,
      selected,
      correctIndex: p.respuestaCorrecta,
      correct,
      enunciado: p.enunciado,
      explicacion: p.explicacion,
      opciones: p.opciones,
    };
  });

  const total = exam.preguntas.length;
  const percentage = total ? Math.round((score / total) * 100) : 0;
  const attempt = {
    id: generateId(),
    examId: exam.id,
    examTitulo: exam.titulo,
    studentId: student.id,
    nombre: student.nombre,
    apellido: student.apellido,
    grado: student.grado,
    grupo: student.grupo || '',
    startedAt: body.startedAt || new Date().toISOString(),
    submittedAt: new Date().toISOString(),
    tiempoTotalSegundos: Number(body.tiempoTotalSegundos) || 0,
    answers: detalle,
    score,
    total,
    percentage,
  };
  db.attempts.push(attempt);
  save();

  broadcast('submit', {
    examId: exam.id,
    examTitulo: exam.titulo,
    studentId: student.id,
    nombre: `${student.nombre} ${student.apellido}`,
    grado: student.grado,
    score,
    total,
    percentage,
    submittedAt: attempt.submittedAt,
  });

  const respuesta = { score, total, percentage };
  if (exam.mostrarRespuestas) {
    respuesta.detalle = detalle.map((d) => ({
      enunciado: d.enunciado,
      opciones: d.opciones,
      selected: d.selected,
      correctIndex: d.correctIndex,
      correct: d.correct,
      explicacion: d.explicacion,
    }));
  }
  sendJSON(res, 200, respuesta);
});

// ================== RUTAS DE DOCENTE (requieren autenticación) ==================

function authGate(req, res) {
  if (!isAuthed(req)) {
    sendJSON(res, 401, { error: 'No autorizado. Inicia sesión.' });
    return false;
  }
  return true;
}

addRoute('GET', '/api/me', async (req, res) => {
  if (!authGate(req, res)) return;
  sendJSON(res, 200, { teacherName: db.settings.teacherName, schoolName: db.settings.schoolName });
});

// --- Estudiantes ---

addRoute('GET', '/api/students', async (req, res) => {
  if (!authGate(req, res)) return;
  const url = new URL(req.url, 'http://x');
  const grado = Number(url.searchParams.get('grado'));
  let list = db.students.slice();
  if (Number.isInteger(grado) && grado > 0) list = list.filter((s) => s.grado === grado);
  list.sort((a, b) => a.grado - b.grado || (a.grupo || '').localeCompare(b.grupo || '', 'es', { numeric: true }) || a.apellido.localeCompare(b.apellido, 'es'));
  sendJSON(res, 200, { students: list, total: list.length });
});

addRoute('POST', '/api/students', async (req, res, _p, body) => {
  if (!authGate(req, res)) return;
  const nombre = String(body && body.nombre || '').trim();
  const apellido = String(body && body.apellido || '').trim();
  const grado = Number(body && body.grado);
  if (!nombre || !apellido) return sendJSON(res, 400, { error: 'El nombre y el apellido son obligatorios.' });
  if (!Number.isInteger(grado) || grado < 6 || grado > 11) {
    return sendJSON(res, 400, { error: 'El grado debe estar entre 6 y 11.' });
  }
  const student = {
    id: generateId(),
    nombre,
    apellido,
    grado,
    grupo: String((body && body.grupo) || '').trim().slice(0, 10),
    codigo: generateStudentCode(),
    activo: true,
    creadoEl: new Date().toISOString(),
  };
  db.students.push(student);
  save();
  sendJSON(res, 201, { student });
});

addRoute('POST', '/api/students/import', async (req, res, _p, body) => {
  if (!authGate(req, res)) return;
  const rows = Array.isArray(body && body.students) ? body.students : [];
  const creados = [];
  const errores = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i] || {};
    const nombre = String(r.nombre || '').trim();
    const apellido = String(r.apellido || '').trim();
    const grado = Number(r.grado);
    if (!nombre || !apellido || !Number.isInteger(grado) || grado < 6 || grado > 11) {
      errores.push({ fila: i + 1, nombre, apellido, grado, motivo: 'Datos incompletos o grado fuera de rango (6-11).' });
      continue;
    }
    const grupo = String(r.grupo || '').trim().slice(0, 10);
    const student = { id: generateId(), nombre, apellido, grado, grupo, codigo: generateStudentCode(), activo: true, creadoEl: new Date().toISOString() };
    db.students.push(student);
    creados.push(student);
  }
  if (creados.length) save();
  sendJSON(res, 200, { creados, errores, totalCreados: creados.length, totalErrores: errores.length });
});

addRoute('PATCH', '/api/students/:id', async (req, res, params, body) => {
  if (!authGate(req, res)) return;
  const student = db.students.find((s) => s.id === params.id);
  if (!student) return sendJSON(res, 404, { error: 'Estudiante no encontrado.' });
  if (body.nombre !== undefined) student.nombre = String(body.nombre).trim();
  if (body.apellido !== undefined) student.apellido = String(body.apellido).trim();
  if (body.grado !== undefined) {
    const g = Number(body.grado);
    if (!Number.isInteger(g) || g < 6 || g > 11) return sendJSON(res, 400, { error: 'El grado debe estar entre 6 y 11.' });
    student.grado = g;
  }
  if (body.grupo !== undefined) student.grupo = String(body.grupo).trim().slice(0, 10);
  if (typeof body.activo === 'boolean') student.activo = body.activo;
  if (!student.nombre || !student.apellido) return sendJSON(res, 400, { error: 'El nombre y el apellido no pueden quedar vacíos.' });
  save();
  sendJSON(res, 200, { student });
});

addRoute('DELETE', '/api/students/:id', async (req, res, params) => {
  if (!authGate(req, res)) return;
  const idx = db.students.findIndex((s) => s.id === params.id);
  if (idx === -1) return sendJSON(res, 404, { error: 'Estudiante no encontrado.' });
  db.students.splice(idx, 1);
  save();
  sendJSON(res, 200, { ok: true });
});

addRoute('POST', '/api/students/:id/regenerate-code', async (req, res, params) => {
  if (!authGate(req, res)) return;
  const student = db.students.find((s) => s.id === params.id);
  if (!student) return sendJSON(res, 404, { error: 'Estudiante no encontrado.' });
  student.codigo = generateStudentCode();
  save();
  sendJSON(res, 200, { student });
});

// --- Pruebas (exámenes) ---

function validateExamBody(body) {
  const errores = [];
  const titulo = String(body.titulo || '').trim();
  const grado = Number(body.grado);
  const periodo = String(body.periodo || '').trim();
  const preguntas = Array.isArray(body.preguntas) ? body.preguntas : [];
  if (!titulo) errores.push('El título es obligatorio.');
  if (!Number.isInteger(grado) || grado < 6 || grado > 11) errores.push('El grado debe estar entre 6 y 11.');
  if (!periodo) errores.push('El período es obligatorio.');
  if (preguntas.length === 0) errores.push('La prueba debe tener al menos una pregunta.');
  for (let i = 0; i < preguntas.length; i++) {
    const q = preguntas[i] || {};
    if (!String(q.enunciado || '').trim()) errores.push(`La pregunta ${i + 1} no tiene enunciado.`);
    if (!Array.isArray(q.opciones) || q.opciones.length !== 4) errores.push(`La pregunta ${i + 1} debe tener exactamente 4 opciones.`);
    if (q.opciones && q.opciones.some((o) => !String(o).trim())) errores.push(`La pregunta ${i + 1} tiene una opción vacía.`);
    if (q.respuestaCorrecta === undefined || q.respuestaCorrecta < 0 || q.respuestaCorrecta > 3) {
      errores.push(`La pregunta ${i + 1} no tiene marcada la respuesta correcta.`);
    }
  }
  return errores;
}

addRoute('GET', '/api/exams', async (req, res) => {
  if (!authGate(req, res)) return;
  const url = new URL(req.url, 'http://x');
  const grado = Number(url.searchParams.get('grado'));
  let list = db.exams.slice();
  if (Number.isInteger(grado) && grado > 0) list = list.filter((e) => e.grado === grado);
  list.sort((a, b) => a.grado - b.grado || (a.creadoEl || '').localeCompare(b.creadoEl || ''));
  sendJSON(res, 200, {
    exams: list.map((e) => ({
      id: e.id,
      titulo: e.titulo,
      grado: e.grado,
      grupo: e.grupo || '',
      periodo: e.periodo,
      competencia: e.competencia,
      estado: e.estado,
      totalPreguntas: e.preguntas.length,
      timePerQuestionSeconds: e.timePerQuestionSeconds,
      intentosPermitidos: e.intentosPermitidos,
      mostrarRespuestas: e.mostrarRespuestas,
    })),
  });
});

addRoute('GET', '/api/exams/:id', async (req, res, params) => {
  if (!authGate(req, res)) return;
  const exam = db.exams.find((e) => e.id === params.id);
  if (!exam) return sendJSON(res, 404, { error: 'Prueba no encontrada.' });
  sendJSON(res, 200, { exam });
});

addRoute('POST', '/api/exams', async (req, res, _p, body) => {
  if (!authGate(req, res)) return;
  const errores = validateExamBody(body || {});
  if (errores.length) return sendJSON(res, 400, { error: errores.join(' ') });
  const timePerQuestion = Number(body.timePerQuestionSeconds) > 0
    ? Math.round(Number(body.timePerQuestionSeconds))
    : db.settings.timePerQuestionSeconds;
  const exam = {
    id: generateId(),
    titulo: String(body.titulo).trim(),
    grado: Number(body.grado),
    grupo: String((body.grupo || '')).trim().slice(0, 10),
    periodo: String(body.periodo).trim(),
    competencia: String(body.competencia || '').trim(),
    timePerQuestionSeconds: timePerQuestion,
    estado: body.estado === 'publicada' ? 'publicada' : 'borrador',
    intentosPermitidos: Number(body.intentosPermitidos) >= 1 ? Math.round(Number(body.intentosPermitidos)) : db.settings.defaultAttemptsAllowed,
    mostrarRespuestas: typeof body.mostrarRespuestas === 'boolean' ? body.mostrarRespuestas : db.settings.showAnswersAfterSubmit,
    creadoEl: new Date().toISOString(),
    preguntas: (body.preguntas || []).map((q) => ({
      id: generateId(),
      texto: String(q.texto || '').trim(),
      enunciado: String(q.enunciado).trim(),
      opciones: (q.opciones || []).map((o) => String(o).trim()),
      respuestaCorrecta: Number(q.respuestaCorrecta),
      explicacion: String(q.explicacion || '').trim(),
      competencia: q.competencia || 'literal',
      eje: q.eje || 'comprension',
      video: String(q.video || '').trim(),
      documento: q.documento && q.documento.data
        ? { nombre: String(q.documento.nombre || 'documento').slice(0, 120), tipo: String(q.documento.tipo || '').slice(0, 60), data: String(q.documento.data) }
        : null,
    })),
  };
  db.exams.push(exam);
  save();
  sendJSON(res, 201, { exam });
});

addRoute('PUT', '/api/exams/:id', async (req, res, params, body) => {
  if (!authGate(req, res)) return;
  const exam = db.exams.find((e) => e.id === params.id);
  if (!exam) return sendJSON(res, 404, { error: 'Prueba no encontrada.' });
  const errores = validateExamBody(body || {});
  if (errores.length) return sendJSON(res, 400, { error: errores.join(' ') });
  exam.titulo = String(body.titulo).trim();
  exam.grado = Number(body.grado);
  exam.grupo = String((body.grupo || '')).trim().slice(0, 10);
  exam.periodo = String(body.periodo).trim();
  exam.competencia = String(body.competencia || '').trim();
  exam.timePerQuestionSeconds = Number(body.timePerQuestionSeconds) > 0 ? Math.round(Number(body.timePerQuestionSeconds)) : exam.timePerQuestionSeconds;
  exam.intentosPermitidos = Number(body.intentosPermitidos) >= 1 ? Math.round(Number(body.intentosPermitidos)) : exam.intentosPermitidos;
  exam.mostrarRespuestas = typeof body.mostrarRespuestas === 'boolean' ? body.mostrarRespuestas : exam.mostrarRespuestas;
  if (body.estado) exam.estado = body.estado;
  exam.preguntas = (body.preguntas || []).map((q) => ({
    id: q.id || generateId(),
    texto: String(q.texto || '').trim(),
    enunciado: String(q.enunciado).trim(),
    opciones: (q.opciones || []).map((o) => String(o).trim()),
    respuestaCorrecta: Number(q.respuestaCorrecta),
    explicacion: String(q.explicacion || '').trim(),
    competencia: q.competencia || 'literal',
    eje: q.eje || 'comprension',
    video: String(q.video || '').trim(),
    documento: q.documento && q.documento.data
      ? { nombre: String(q.documento.nombre || 'documento').slice(0, 120), tipo: String(q.documento.tipo || '').slice(0, 60), data: String(q.documento.data) }
      : null,
  }));
  save();
  sendJSON(res, 200, { exam });
});

addRoute('PATCH', '/api/exams/:id/state', async (req, res, params, body) => {
  if (!authGate(req, res)) return;
  const exam = db.exams.find((e) => e.id === params.id);
  if (!exam) return sendJSON(res, 404, { error: 'Prueba no encontrada.' });
  const estado = body && body.estado;
  if (!['borrador', 'publicada', 'cerrada'].includes(estado)) {
    return sendJSON(res, 400, { error: 'Estado no válido.' });
  }
  exam.estado = estado;
  save();
  sendJSON(res, 200, { exam });
});

addRoute('DELETE', '/api/exams/:id', async (req, res, params) => {
  if (!authGate(req, res)) return;
  const idx = db.exams.findIndex((e) => e.id === params.id);
  if (idx === -1) return sendJSON(res, 404, { error: 'Prueba no encontrada.' });
  db.exams.splice(idx, 1);
  save();
  sendJSON(res, 200, { ok: true });
});

// --- Resultados ---

addRoute('GET', '/api/results', async (req, res) => {
  if (!authGate(req, res)) return;
  const url = new URL(req.url, 'http://x');
  const examId = url.searchParams.get('examId') || '';
  const grado = Number(url.searchParams.get('grado'));
  let list = db.attempts.slice();
  if (examId) list = list.filter((a) => a.examId === examId);
  if (Number.isInteger(grado) && grado > 0) list = list.filter((a) => a.grado === grado);
  list.sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''));
  sendJSON(res, 200, { results: list });
});

addRoute('GET', '/api/stats', async (req, res) => {
  if (!authGate(req, res)) return;
  const grados = [6, 7, 8, 9, 10, 11];
  const porGrado = grados.map((g) => {
    const estudiantes = db.students.filter((s) => s.grado === g && s.activo).length;
    const intentos = db.attempts.filter((a) => a.grado === g);
    const promedio = intentos.length
      ? Math.round(intentos.reduce((acc, a) => acc + a.percentage, 0) / intentos.length)
      : null;
    return { grado: g, estudiantes, intentos: intentos.length, promedio };
  });

  const periodos = db.settings.periods.map((p) => {
    const examenes = db.exams.filter((e) => e.periodo === p);
    const examIds = examenes.map((e) => e.id);
    const intentos = db.attempts.filter((a) => examIds.includes(a.examId));
    const promedio = intentos.length
      ? Math.round(intentos.reduce((acc, a) => acc + a.percentage, 0) / intentos.length)
      : null;
    return { periodo: p, examenes: examenes.length, intentos: intentos.length, promedio };
  });

  const cursoMap = new Map();
  for (const a of db.attempts) {
    const grupo = a.grupo || '';
    const key = `${a.grado}${grupo}`;
    if (!cursoMap.has(key)) cursoMap.set(key, { curso: key, grado: a.grado, grupo, intentos: 0, suma: 0 });
    const c = cursoMap.get(key);
    c.intentos += 1;
    c.suma += a.percentage;
  }
  const porCurso = [...cursoMap.values()]
    .map((c) => ({ ...c, promedio: c.intentos ? Math.round(c.suma / c.intentos) : null }))
    .sort((a, b) => a.curso.localeCompare(b.curso, undefined, { numeric: true }));

  const todos = db.attempts;
  const general = {
    totalEstudiantes: db.students.filter((s) => s.activo).length,
    totalIntentos: todos.length,
    promedio: todos.length ? Math.round(todos.reduce((acc, a) => acc + a.percentage, 0) / todos.length) : null,
  };

  sendJSON(res, 200, { general, porGrado, porCurso, porPeriodo: periodos });
});

// --- Configuración ---

addRoute('GET', '/api/settings', async (req, res) => {
  if (!authGate(req, res)) return;
  sendJSON(res, 200, { settings: db.settings });
});

addRoute('PUT', '/api/settings', async (req, res, _p, body) => {
  if (!authGate(req, res)) return;
  if (!body) return sendJSON(res, 400, { error: 'Datos no válidos.' });
  if (body.schoolName) db.settings.schoolName = String(body.schoolName).slice(0, 120);
  if (body.teacherName) db.settings.teacherName = String(body.teacherName).slice(0, 120);
  if (Array.isArray(body.periods) && body.periods.length >= 2 && body.periods.length <= 6) {
    db.settings.periods = body.periods.map((p) => String(p).slice(0, 60));
  }
  if (Number.isFinite(body.timePerQuestionSeconds) && body.timePerQuestionSeconds > 0) {
    db.settings.timePerQuestionSeconds = Math.round(body.timePerQuestionSeconds);
  }
  if (typeof body.showAnswersAfterSubmit === 'boolean') db.settings.showAnswersAfterSubmit = body.showAnswersAfterSubmit;
  if (Number.isFinite(body.defaultAttemptsAllowed) && body.defaultAttemptsAllowed >= 1) {
    db.settings.defaultAttemptsAllowed = Math.round(body.defaultAttemptsAllowed);
  }
  save();
  sendJSON(res, 200, { settings: db.settings });
});

addRoute('POST', '/api/change-password', async (req, res, _p, body) => {
  if (!authGate(req, res)) return;
  if (!body || typeof body.newPassword !== 'string' || body.newPassword.length < 6) {
    return sendJSON(res, 400, { error: 'La nueva contraseña debe tener al menos 6 caracteres.' });
  }
  if (!verifyPassword(body.currentPassword || '', db.settings.passwordHash)) {
    return sendJSON(res, 401, { error: 'La contraseña actual es incorrecta.' });
  }
  db.settings.passwordHash = hashPassword(body.newPassword);
  db.sessions = db.sessions.filter((s) => s.token !== getToken(req));
  save();
  sendJSON(res, 200, { ok: true });
});

addRoute('POST', '/api/seed-examples', async (req, res) => {
  if (!authGate(req, res)) return;
  const r = seedExampleContent(store);
  sendJSON(res, 200, r);
});

// ================== SSE (tiempo real) ==================

addRoute('GET', '/api/events', async (req, res) => {
  if (!authGate(req, res)) {
    res.writeHead(401, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('No autorizado');
  }
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  res.write('retry: 3000\n\n');
  sseClients.add(res);
  const ping = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch (_err) {
      clearInterval(ping);
      sseClients.delete(res);
    }
  }, 20000);
  req.on('close', () => {
    clearInterval(ping);
    sseClients.delete(res);
  });
});

// ================== Archivos estáticos ==================

function serveStatic(res, pathname) {
  let rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const filePath = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Prohibido');
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      // Si no existe y no es una ruta de la SPA, 404.
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('No encontrado');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
}

// ================== Servidor ==================

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  if (pathname.startsWith('/api/')) {
    const match = matchRoute(req.method, pathname);
    if (!match) return sendJSON(res, 404, { error: 'Ruta no encontrada.' });
    try {
      const body = req.method === 'GET' ? {} : await readBody(req);
      if (body === null) return sendJSON(res, 400, { error: 'Cuerpo JSON no válido.' });
      await match.handler(req, res, match.params, body);
    } catch (err) {
      console.error(err);
      sendJSON(res, 500, { error: 'Error interno del servidor.' });
    }
    return;
  }

  serveStatic(res, pathname);
});

server.listen(PORT, () => {
  // Configuración inicial automática del contenido de ejemplo.
  if (!db.settings.passwordHash && db.exams.length === 0) {
    seedExampleContent(store);
  }
  // Si se define TEACHER_PASSWORD, se usa como contraseña de la docente (útil en hosting).
  if (process.env.TEACHER_PASSWORD && isSetupComplete() && !verifyPassword(process.env.TEACHER_PASSWORD, db.settings.passwordHash)) {
    db.settings.passwordHash = hashPassword(process.env.TEACHER_PASSWORD);
    save();
  }
  console.log('');
  console.log('  ██████╗  ██╗   ██╗███████╗██████╗  ██████╗ ██████╗  █████╗ ███████╗');
  console.log('  ██╔══██╗██║   ██║██╔════╝██╔══██╗██╔═══██╗██╔══██╗██╔══██╗██╔════╝');
  console.log('  ██████╔╝██║   ██║█████╗  ██████╔╝██║   ██║██████╔╝███████║███████╗');
  console.log('  ██╔═══╝ ██║   ██║██╔══╝  ██╔══██╗██║   ██║██╔══██╗██╔══██║╚════██║');
  console.log('  ██║     ╚██████╔╝███████╗██║  ██║╚██████╔╝██║  ██║██║  ██║███████║');
  console.log('  ╚═╝      ╚═════╝ ╚══════╝╚═╝  ╚═╝ ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝╚══════╝');
  console.log('');
  console.log('  Plataforma ICFES de Lenguaje — grados 6° a 11°');
  console.log(`  Escuchando en: http://localhost:${PORT}`);
  console.log('');
});
