(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const GRADOS = [6, 7, 8, 9, 10, 11];
  const COMPETENCIAS_LABEL = {
    literal: 'Identificar y entender los contenidos locales del texto',
    inferencial: 'Comprender cómo se articulan las partes para darle sentido global',
    critico: 'Reflexionar a partir del texto y evaluar su contenido',
  };
  const EJES_LABEL = {
    comprension: 'Comprensión e interpretación textual',
    literatura: 'Literatura',
    medios: 'Medios de comunicación y otros sistemas simbólicos',
  };

  let editingStudents = [];
  let editingExams = [];
  let editingQuestions = [];
  let editingExamId = null;
  let currentSettings = null;
  let editingStudentId = null;
  let sse = null;

  // ---------- Utilidades ----------
  function setAlert(el, msg, kind) {
    el.innerHTML = msg ? `<div class="alert alert-${kind}">${esc(msg)}</div>` : '';
  }

  function fmtTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleString('es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  function estadoBadge(estado) {
    if (estado === 'publicada') return '<span class="badge badge-green">Publicada</span>';
    if (estado === 'cerrada') return '<span class="badge badge-red">Cerrada</span>';
    return '<span class="badge badge-amber">Borrador</span>';
  }

  function showPanel(name) {
    ['dashboard', 'estudiantes', 'pruebas', 'config'].forEach((p) => {
      $('panel-' + p).classList.toggle('hidden', p !== name);
    });
    document.querySelectorAll('.sidebar .nav-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-view') === name);
    });
    if (name === 'dashboard') loadDashboard();
    if (name === 'estudiantes') loadStudents();
    if (name === 'pruebas') loadExams();
    if (name === 'config') loadSettings();
  }

  function logout() {
    API.post('/api/logout').catch(() => {});
    sessionStorage.removeItem('dsh_token');
    document.cookie = 'dsh_token=; path=/; max-age=0';
    location.reload();
  }

  // ---------- Autenticación ----------
  async function boot() {
    let status;
    try {
      status = await API.get('/api/status');
    } catch (_e) {
      status = { setupRequired: false };
    }
    const token = sessionStorage.getItem('dsh_token');
    if (token) {
      // Verifica que el token siga siendo válido.
      try {
        await API.get('/api/me');
        enterApp();
        return;
      } catch (_e) {
        sessionStorage.removeItem('dsh_token');
      }
    }
    if (status.setupRequired) {
      $('setupCard').classList.remove('hidden');
    } else {
      $('loginCard').classList.remove('hidden');
    }
  }

  async function doSetup() {
    const password = $('suPass').value;
    if (password.length < 6) return setAlert($('setupAlert'), 'La contraseña debe tener al menos 6 caracteres.', 'error');
    if (password !== $('suPass2').value) return setAlert($('setupAlert'), 'Las contraseñas no coinciden.', 'error');
    const periods = $('suPeriods').value.split('\n').map((s) => s.trim()).filter(Boolean);
    if (periods.length < 2) return setAlert($('setupAlert'), 'Escribe al menos 2 períodos (uno por línea).', 'error');
    const time = Number($('suTime').value) || 90;
    try {
      await API.post('/api/setup', {
        password,
        schoolName: $('suSchool').value.trim(),
        teacherName: $('suTeacher').value.trim(),
        periods,
        timePerQuestionSeconds: time,
      });
      $('suPass').value = ''; $('suPass2').value = '';
      $('setupCard').classList.add('hidden');
      $('loginCard').classList.remove('hidden');
      setAlert($('loginAlert'), '¡Plataforma creada! Ahora inicia sesión con tu contraseña.', 'success');
    } catch (err) {
      setAlert($('setupAlert'), err.message, 'error');
    }
  }

  async function doLogin() {
    try {
      const data = await API.post('/api/login', { password: $('loginPass').value });
      sessionStorage.setItem('dsh_token', data.token);
      document.cookie = `dsh_token=${data.token}; path=/; SameSite=Lax`;
      $('loginPass').value = '';
      enterApp();
    } catch (err) {
      setAlert($('loginAlert'), err.message, 'error');
    }
  }

  async function enterApp() {
    $('view-auth').classList.add('hidden');
    $('view-app').classList.remove('hidden');
    $('btnLogout').classList.remove('hidden');
    connectSSE();
    await loadSettings();
    showPanel('dashboard');
  }

  // ---------- Tiempo real (SSE) ----------
  function connectSSE() {
    if (sse) sse.close();
    sse = new EventSource('/api/events');
    sse.onopen = () => {
      $('liveDot').style.background = '#16a34a';
      $('liveText').textContent = 'Tiempo real activo';
    };
    sse.onerror = () => {
      $('liveDot').style.background = '#b91c1c';
      $('liveText').textContent = 'Reconectando…';
    };
    sse.addEventListener('submit', () => {
      if (!$('panel-dashboard').classList.contains('hidden')) loadDashboard();
    });
  }

  // ---------- Panel: Resultados ----------
  async function loadDashboard() {
    const [stats, exams, results] = await Promise.all([
      API.get('/api/stats'),
      API.get('/api/exams'),
      API.get('/api/results'),
    ]);
    renderDashboard(stats, exams.exams, results.results);
  }

  function renderDashboard(stats, exams, results) {
    // Filtro de prueba (conserva selección)
    const filter = $('resExamFilter');
    const prev = filter.value;
    filter.innerHTML = '<option value="">Todas las pruebas</option>' +
      exams.map((e) => `<option value="${esc(e.id)}">${esc(e.titulo)} (${ORDINAL(e.grado)})</option>`).join('');
    filter.value = prev;

    // Tarjetas
    const g = stats.general;
    $('statsGrid').innerHTML = `
      <div class="stat"><div class="label">Estudiantes</div><div class="value">${g.totalEstudiantes}</div><div class="sub">activos en la plataforma</div></div>
      <div class="stat"><div class="label">Pruebas</div><div class="value">${exams.length}</div><div class="sub">${exams.filter((e) => e.estado === 'publicada').length} publicadas</div></div>
      <div class="stat"><div class="label">Entregas</div><div class="value">${g.totalIntentos}</div><div class="sub">pruebas presentadas</div></div>
      <div class="stat"><div class="label">Promedio general</div><div class="value" style="color:var(--primary);">${g.promedio == null ? '—' : g.promedio + '%'}</div><div class="sub">sobre 100 puntos</div></div>`;

    // Por grado
    $('gradeTable').innerHTML = `
      <table>
        <thead><tr><th>Grado</th><th>Estudiantes</th><th>Entregas</th><th>Promedio</th></tr></thead>
        <tbody>${stats.porGrado.map((r) => `
          <tr>
            <td class="font-bold">${ORDINAL(r.grado)}</td>
            <td>${r.estudiantes}</td>
            <td>${r.intentos}</td>
            <td style="min-width:160px;">
              ${r.promedio == null ? '<span class="text-muted">Sin datos</span>'
                : `<div class="row"><div class="progress" style="flex:1;"><span style="width:${r.promedio}%;"></span></div><span class="font-bold">${r.promedio}%</span></div>`}
            </td>
          </tr>`).join('')}</tbody>
      </table>`;

    // Por curso
    $('cursoTable').innerHTML = stats.porCurso.length
      ? `<table>
          <thead><tr><th>Curso</th><th>Entregas</th><th>Promedio</th></tr></thead>
          <tbody>${stats.porCurso.map((r) => `
            <tr>
              <td class="font-bold">${esc(r.curso)}</td>
              <td>${r.intentos}</td>
              <td style="min-width:160px;">
                ${r.promedio == null ? '<span class="text-muted">Sin datos</span>'
                  : `<div class="row"><div class="progress" style="flex:1;"><span style="width:${r.promedio}%;"></span></div><span class="font-bold">${r.promedio}%</span></div>`}
              </td>
            </tr>`).join('')}</tbody>
        </table>`
      : '<p class="text-muted">Aún no hay entregas por curso.</p>';

    // Por período
    $('periodTable').innerHTML = `
      <table>
        <thead><tr><th>Período</th><th>Pruebas</th><th>Entregas</th><th>Promedio</th></tr></thead>
        <tbody>${stats.porPeriodo.map((r) => `
          <tr>
            <td class="font-bold">${esc(r.periodo)}</td>
            <td>${r.examenes}</td>
            <td>${r.intentos}</td>
            <td>${r.promedio == null ? '<span class="text-muted">Sin datos</span>' : `<span class="font-bold">${r.promedio}%</span>`}</td>
          </tr>`).join('')}</tbody>
      </table>`;

    // Entregas recientes (respetando filtro)
    let recent = results;
    if (filter) recent = recent.filter((r) => r.examId === filter);
    recent = recent.slice(0, 30);
    $('recentTable').innerHTML = recent.length
      ? `<table>
          <thead><tr><th>Estudiante</th><th>Grado</th><th>Prueba</th><th>Puntaje</th><th>Fecha</th></tr></thead>
          <tbody>${recent.map((r) => `
            <tr>
              <td class="font-bold">${esc(r.nombre)} ${esc(r.apellido)}</td>
              <td>${ORDINAL(r.grado)}</td>
              <td>${esc(r.examTitulo)}</td>
              <td><span class="badge ${r.percentage >= 60 ? 'badge-green' : r.percentage >= 40 ? 'badge-amber' : 'badge-red'}">${r.percentage}%</span></td>
              <td class="text-muted">${fmtTime(r.submittedAt)}</td>
            </tr>`).join('')}</tbody>
        </table>`
      : '<p class="text-muted">Aún no hay entregas. Cuando un estudiante finalice una prueba, aparecerá aquí en tiempo real.</p>';
  }

  // ---------- Panel: Estudiantes ----------
  async function loadStudents() {
    const grado = $('stuGradoFilter').value;
    const data = await API.get('/api/students' + (grado ? `?grado=${grado}` : ''));
    editingStudents = data.students;
    renderStudents();
  }

  function renderStudents() {
    const wrap = $('studentsTable');
    if (!editingStudents.length) {
      wrap.innerHTML = '<p class="text-muted">No hay estudiantes registrados. Agrega uno o carga varios con el botón "Cargar varios (CSV)".</p>';
      return;
    }
    wrap.innerHTML = `
      <table>
        <thead><tr><th>Estudiante</th><th>Curso</th><th>Código de acceso</th><th class="text-center">Acciones</th></tr></thead>
        <tbody>${editingStudents.map((s) => `
          <tr>
            <td class="font-bold">${esc(s.nombre)} ${esc(s.apellido)}</td>
            <td class="font-bold">${esc(s.grado)}${esc(s.grupo || '')}</td>
            <td><span class="code-box" style="font-size:16px; padding:5px 12px;">${esc(s.codigo)}</span></td>
            <td class="text-center" style="white-space:nowrap;">
              <button class="btn btn-ghost btn-sm" data-copy="${esc(s.codigo)}" title="Copiar código">📋</button>
              <button class="btn btn-ghost btn-sm" data-edit="${esc(s.id)}" title="Editar">✏️</button>
              <button class="btn btn-ghost btn-sm" data-regen="${esc(s.id)}" title="Nuevo código">🔁</button>
              <button class="btn btn-ghost btn-sm" data-del="${esc(s.id)}" title="Eliminar">🗑️</button>
            </td>
          </tr>`).join('')}</tbody>
      </table>`;

    wrap.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', () => copyText(b.getAttribute('data-copy'))));
    wrap.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => openStudentModal(b.getAttribute('data-edit'))));
    wrap.querySelectorAll('[data-regen]').forEach((b) => b.addEventListener('click', () => regenCode(b.getAttribute('data-regen'))));
    wrap.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => deleteStudent(b.getAttribute('data-del'))));
  }

  function copyText(t) {
    if (navigator.clipboard) navigator.clipboard.writeText(t).catch(() => {});
    else {
      const ta = document.createElement('textarea');
      ta.value = t; document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); ta.remove();
    }
    alert('Código copiado: ' + t);
  }

  function openStudentModal(id) {
    editingStudentId = id || null;
    const s = id ? editingStudents.find((x) => x.id === id) : null;
    $('studentModalTitle').textContent = s ? 'Editar estudiante' : 'Agregar estudiante';
    $('stNombre').value = s ? s.nombre : '';
    $('stApellido').value = s ? s.apellido : '';
    $('stGrado').value = s ? s.grado : 6;
    $('stGrupo').value = s ? (s.grupo || '') : '';
    setAlert($('studentModalAlert'), '', '');
    $('studentModal').classList.remove('hidden');
  }

  async function saveStudent() {
    const nombre = $('stNombre').value.trim();
    const apellido = $('stApellido').value.trim();
    const grado = Number($('stGrado').value);
    const grupo = $('stGrupo').value.trim();
    if (!nombre || !apellido) return setAlert($('studentModalAlert'), 'Completa nombre y apellido.', 'error');
    try {
      let student;
      if (editingStudentId) {
        const d = await API.patch('/api/students/' + editingStudentId, { nombre, apellido, grado, grupo });
        student = d.student;
      } else {
        const d = await API.post('/api/students', { nombre, apellido, grado, grupo });
        student = d.student;
      }
      $('studentModal').classList.add('hidden');
      await loadStudents();
      if (!editingStudentId) {
        $('newStudentCode').textContent = student.codigo;
        $('codeModal').classList.remove('hidden');
      }
      editingStudentId = null;
    } catch (err) {
      setAlert($('studentModalAlert'), err.message, 'error');
    }
  }

  async function regenCode(id) {
    if (!confirm('¿Generar un nuevo código para este estudiante? El código anterior dejará de funcionar.')) return;
    const d = await API.post('/api/students/' + id + '/regenerate-code');
    await loadStudents();
    $('newStudentCode').textContent = d.student.codigo;
    $('codeModal').classList.remove('hidden');
  }

  async function deleteStudent(id) {
    if (!confirm('¿Eliminar a este estudiante? Esta acción no se puede deshacer.')) return;
    await API.del('/api/students/' + id);
    await loadStudents();
  }

  // Importar estudiantes
  function parseImport(text) {
    const rows = text.split('\n').map((l) => l.trim()).filter(Boolean);
    const out = [];
    for (const line of rows) {
      const parts = line.split(/[,\t;]+/).map((p) => p.trim()).filter(Boolean);
      if (parts.length < 3) continue;
      let nombre, apellido, grado, grupo = '';
      if (parts.length >= 4 && Number.isInteger(Number(parts[parts.length - 2]))) {
        grupo = parts[parts.length - 1];
        grado = Number(parts[parts.length - 2]);
        apellido = parts[parts.length - 3];
        nombre = parts.slice(0, parts.length - 3).join(' ');
      } else {
        grado = Number(parts[parts.length - 1]);
        apellido = parts[parts.length - 2];
        nombre = parts.slice(0, parts.length - 2).join(' ');
      }
      if (nombre && apellido && Number.isInteger(grado)) out.push({ nombre, apellido, grado, grupo });
    }
    return out;
  }

  async function doImport() {
    const students = parseImport($('importData').value);
    if (!students.length) return setAlert($('importAlert'), 'No se detectaron filas válidas. Usa: Nombres, Apellidos, Grado (una por línea).', 'error');
    try {
      const d = await API.post('/api/students/import', { students });
      let msg = `<div class="alert alert-success">Se cargaron ${d.totalCreados} estudiantes.</div>`;
      if (d.totalErrores) msg += `<div class="alert alert-error">${d.totalErrores} filas con errores.</div>`;
      $('importResult').innerHTML = msg;
      $('importData').value = '';
      await loadStudents();
    } catch (err) {
      setAlert($('importAlert'), err.message, 'error');
    }
  }

  // ---------- Panel: Pruebas ----------
  async function loadExams() {
    const grado = $('exGradoFilter').value;
    const data = await API.get('/api/exams' + (grado ? `?grado=${grado}` : ''));
    editingExams = data.exams;
    renderExams();
    // Actualiza también el filtro del panel de resultados
    const filter = $('resExamFilter');
    const prev = filter.value;
    filter.innerHTML = '<option value="">Todas las pruebas</option>' +
      data.exams.map((e) => `<option value="${esc(e.id)}">${esc(e.titulo)} (${ORDINAL(e.grado)})</option>`).join('');
    filter.value = prev;
  }

  function renderExams() {
    const wrap = $('examsList');
    if (!editingExams.length) {
      wrap.innerHTML = '<div class="card text-center"><p class="text-muted">No hay pruebas creadas todavía. Crea la primera con el botón "Nueva prueba".</p></div>';
      return;
    }
    wrap.innerHTML = editingExams.map((e) => `
      <div class="card">
        <div class="row" style="justify-content:space-between; align-items:flex-start;">
          <div style="min-width:0;">
            <div class="row">
              <h3 style="margin:0; font-size:17px;">${esc(e.titulo)}</h3>
              ${estadoBadge(e.estado)}
            </div>
            <div class="text-sm text-muted mt-8">
              ${e.grupo ? 'Curso ' + esc(e.grado) + esc(e.grupo) : 'Grado ' + ORDINAL(e.grado)} · ${esc(e.periodo)} · ${e.totalPreguntas} preguntas ·
              ${e.timePerQuestionSeconds}s/pregunta · Intentos: ${e.intentosPermitidos}
            </div>
          </div>
          <div class="row" style="white-space:nowrap;">
            <button class="btn btn-outline btn-sm" data-results="${esc(e.id)}">📊 Resultados</button>
            <button class="btn btn-outline btn-sm" data-editexam="${esc(e.id)}">✏️ Editar</button>
            ${e.estado !== 'publicada'
              ? `<button class="btn btn-primary btn-sm" data-publish="${esc(e.id)}">Publicar</button>`
              : `<button class="btn btn-ghost btn-sm" data-close="${esc(e.id)}">Cerrar</button>`}
            <button class="btn btn-ghost btn-sm" data-del="${esc(e.id)}">🗑️</button>
          </div>
        </div>
      </div>`).join('');

    wrap.querySelectorAll('[data-editexam]').forEach((b) => b.addEventListener('click', () => openExamModalWithFull(b.getAttribute('data-editexam'))));
    wrap.querySelectorAll('[data-results]').forEach((b) => b.addEventListener('click', () => {
      $('resExamFilter').value = b.getAttribute('data-results');
      showPanel('dashboard');
    }));
    wrap.querySelectorAll('[data-publish]').forEach((b) => b.addEventListener('click', () => setExamState(b.getAttribute('data-publish'), 'publicada')));
    wrap.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => setExamState(b.getAttribute('data-close'), 'cerrada')));
    wrap.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => deleteExam(b.getAttribute('data-del'))));
  }

  async function setExamState(id, estado) {
    await API.patch('/api/exams/' + id + '/state', { estado });
    await loadExams();
  }

  async function deleteExam(id) {
    if (!confirm('¿Eliminar esta prueba? Se perderán también sus preguntas.')) return;
    await API.del('/api/exams/' + id);
    await loadExams();
  }

  function openExamModal(id) {
    editingExamId = id || null;
    const e = id ? dbExamById(id) : null;
    $('examModalTitle').textContent = e ? 'Editar prueba' : 'Nueva prueba';
    setAlert($('examModalAlert'), '', '');
    $('exTitulo').value = e ? e.titulo : '';
    $('exGrado').value = e ? e.grado : 6;
    $('exPeriodo').value = e ? e.periodo : (currentSettings ? currentSettings.periods[0] : '');
    $('exGrupo').value = e ? (e.grupo || '') : '';
    $('exTime').value = e ? e.timePerQuestionSeconds : (currentSettings ? currentSettings.timePerQuestionSeconds : 90);
    $('exAttempts').value = e ? e.intentosPermitidos : (currentSettings ? currentSettings.defaultAttemptsAllowed : 1);
    $('exEstado').value = e ? e.estado : 'borrador';
    $('exShowAnswers').checked = e ? e.mostrarRespuestas : (currentSettings ? currentSettings.showAnswersAfterSubmit : true);
    editingQuestions = e ? JSON.parse(JSON.stringify(e.preguntas)) : [];
    renderQuestions();
    $('examModal').classList.remove('hidden');
  }

  // Necesita el objeto completo de la prueba (no solo el resumen).
  function dbExamById(id) {
    return window._examFullCache && window._examFullCache[id] ? window._examFullCache[id] : null;
  }

  async function openExamModalWithFull(id) {
    const d = await API.get('/api/exams/' + id);
    window._examFullCache = window._examFullCache || {};
    window._examFullCache[id] = d.exam;
    openExamModal(id);
  }

  function renderQuestions() {
    const wrap = $('questionsEditor');
    if (!editingQuestions.length) {
      wrap.innerHTML = '<p class="text-muted">Sin preguntas. Haz clic en "Agregar pregunta".</p>';
      return;
    }
    wrap.innerHTML = editingQuestions.map((q, idx) => `
      <div class="card" style="border:1px solid var(--border); background:#fbfcfe;">
        <div class="row" style="justify-content:space-between;">
          <span class="font-bold">Pregunta ${idx + 1}</span>
          <button class="btn btn-ghost btn-sm" data-delq="${idx}">🗑️ Quitar</button>
        </div>
        <div class="field mt-8">
          <label>Texto / estímulo (opcional: cuento, noticia, gráfica…)</label>
          <textarea class="input" data-idx="${idx}" data-field="texto" rows="4">${esc(q.texto || '')}</textarea>
        </div>
        <div class="input-row">
          <div class="field" style="flex:2;">
            <label>🎬 Video (YouTube, opcional)</label>
            <input class="input" data-idx="${idx}" data-field="video" value="${esc(q.video || '')}" placeholder="https://www.youtube.com/watch?v=…" />
          </div>
          <div class="field">
            <label>📎 Documento (PDF o imagen, opcional)</label>
            <input type="file" class="input" data-idx="${idx}" data-doc accept=".pdf,image/*" />
            <div class="hint">Máx. 5 MB</div>
          </div>
        </div>
        <div id="docPreview-${idx}" class="${q.documento ? '' : 'hidden'}" style="margin:6px 0 12px;"></div>
        <div class="field">
          <label>Enunciado (pregunta)</label>
          <textarea class="input" data-idx="${idx}" data-field="enunciado" rows="2">${esc(q.enunciado || '')}</textarea>
        </div>
        <div class="field">
          <label>Opciones de respuesta (marca la correcta)</label>
          ${['A', 'B', 'C', 'D'].map((L, oi) => `
            <div class="row mt-8">
              <label class="checkbox" style="min-width:34px;">
                <input type="radio" name="correct-${idx}" data-idx="${idx}" data-correct="${oi}" ${q.respuestaCorrecta === oi ? 'checked' : ''} />
                <span class="font-bold">${L}</span>
              </label>
              <input class="input" data-idx="${idx}" data-field="opcion" data-opt="${oi}" value="${esc((q.opciones && q.opciones[oi]) || '')}" placeholder="Opción ${L}" />
            </div>`).join('')}
        </div>
        <div class="field">
          <label>Explicación (se muestra al estudiante al final)</label>
          <textarea class="input" data-idx="${idx}" data-field="explicacion" rows="2">${esc(q.explicacion || '')}</textarea>
        </div>
        <div class="input-row">
          <div class="field">
            <label>Competencia (Lectura Crítica)</label>
            <select class="input" data-idx="${idx}" data-field="competencia">
              ${Object.keys(COMPETENCIAS_LABEL).map((k) => `<option value="${k}" ${q.competencia === k ? 'selected' : ''}>${esc(COMPETENCIAS_LABEL[k])}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label>Eje (Estándar)</label>
            <select class="input" data-idx="${idx}" data-field="eje">
              ${Object.keys(EJES_LABEL).map((k) => `<option value="${k}" ${q.eje === k ? 'selected' : ''}>${esc(EJES_LABEL[k])}</option>`).join('')}
            </select>
          </div>
        </div>
      </div>`).join('');

    // Enlaces de edición
    wrap.querySelectorAll('[data-field="texto"]').forEach((inp) => inp.addEventListener('input', (ev) => { editingQuestions[+inp.dataset.idx].texto = ev.target.value; }));
    wrap.querySelectorAll('[data-field="enunciado"]').forEach((inp) => inp.addEventListener('input', (ev) => { editingQuestions[+inp.dataset.idx].enunciado = ev.target.value; }));
    wrap.querySelectorAll('[data-field="opcion"]').forEach((inp) => inp.addEventListener('input', (ev) => {
      const q = editingQuestions[+inp.dataset.idx];
      q.opciones = q.opciones || ['', '', '', ''];
      q.opciones[+inp.dataset.opt] = ev.target.value;
    }));
    wrap.querySelectorAll('[data-field="explicacion"]').forEach((inp) => inp.addEventListener('input', (ev) => { editingQuestions[+inp.dataset.idx].explicacion = ev.target.value; }));
    wrap.querySelectorAll('[data-field="competencia"]').forEach((sel) => sel.addEventListener('change', (ev) => { editingQuestions[+sel.dataset.idx].competencia = ev.target.value; }));
    wrap.querySelectorAll('[data-field="eje"]').forEach((sel) => sel.addEventListener('change', (ev) => { editingQuestions[+sel.dataset.idx].eje = ev.target.value; }));
    wrap.querySelectorAll('[data-field="video"]').forEach((inp) => inp.addEventListener('input', (ev) => { editingQuestions[+inp.dataset.idx].video = ev.target.value; }));
    wrap.querySelectorAll('[data-doc]').forEach((inp) => inp.addEventListener('change', (ev) => {
      const idx = +inp.dataset.idx;
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      if (file.size > 5 * 1024 * 1024) { alert('El documento supera los 5 MB. Usa un archivo más pequeño.'); inp.value = ''; return; }
      const reader = new FileReader();
      reader.onload = () => {
        editingQuestions[idx].documento = { nombre: file.name, tipo: file.type, data: String(reader.result).split(',')[1] };
        renderDocPreview(idx);
      };
      reader.readAsDataURL(file);
    }));
    editingQuestions.forEach((q, idx) => renderDocPreview(idx));
    wrap.querySelectorAll('[data-correct]').forEach((r) => r.addEventListener('change', (ev) => { editingQuestions[+r.dataset.idx].respuestaCorrecta = +r.dataset.correct; }));
    wrap.querySelectorAll('[data-delq]').forEach((b) => b.addEventListener('click', () => {
      editingQuestions.splice(+b.getAttribute('data-delq'), 1);
      renderQuestions();
    }));
  }

  function renderDocPreview(idx) {
    const el = document.getElementById('docPreview-' + idx);
    if (!el) return;
    const q = editingQuestions[idx];
    if (!q.documento || !q.documento.data) { el.classList.add('hidden'); el.innerHTML = ''; return; }
    el.classList.remove('hidden');
    const d = q.documento;
    let inner = d.tipo && d.tipo.startsWith('image/')
      ? `<img class="doc-thumb" src="data:${esc(d.tipo)};base64,${d.data}" alt="${esc(d.nombre)}" />`
      : `<span class="badge badge-blue">📎 ${esc(d.nombre)}</span>`;
    inner += ` <button class="btn btn-ghost btn-sm" data-rmdoc="${idx}">🗑️ Quitar</button>`;
    el.innerHTML = inner;
    el.querySelector('[data-rmdoc]').addEventListener('click', () => {
      editingQuestions[idx].documento = null;
      renderDocPreview(idx);
    });
  }

  function addQuestion() {
    editingQuestions.push({
      texto: '',
      enunciado: '',
      opciones: ['', '', '', ''],
      respuestaCorrecta: 0,
      explicacion: '',
      competencia: 'literal',
      eje: 'comprension',
      video: '',
      documento: null,
    });
    renderQuestions();
  }

  async function saveExam() {
    const body = {
      titulo: $('exTitulo').value.trim(),
      grado: Number($('exGrado').value),
      grupo: $('exGrupo').value.trim(),
      periodo: $('exPeriodo').value,
      timePerQuestionSeconds: Number($('exTime').value),
      intentosPermitidos: Number($('exAttempts').value),
      estado: $('exEstado').value,
      mostrarRespuestas: $('exShowAnswers').checked,
      competencia: 'Comprensión e interpretación textual',
      preguntas: editingQuestions.map((q) => ({
        id: q.id || undefined,
        texto: q.texto,
        enunciado: q.enunciado,
        opciones: q.opciones,
        respuestaCorrecta: q.respuestaCorrecta,
        explicacion: q.explicacion,
        competencia: q.competencia,
        eje: q.eje,
        video: q.video || '',
        documento: q.documento || null,
      })),
    };
    try {
      if (editingExamId) await API.put('/api/exams/' + editingExamId, body);
      else await API.post('/api/exams', body);
      $('examModal').classList.add('hidden');
      editingExamId = null;
      await loadExams();
    } catch (err) {
      setAlert($('examModalAlert'), err.message, 'error');
    }
  }

  // ---------- Panel: Configuración ----------
  async function loadSettings() {
    const d = await API.get('/api/settings');
    currentSettings = d.settings;
    $('cfgSchool').value = currentSettings.schoolName;
    $('cfgTeacher').value = currentSettings.teacherName;
    $('cfgPeriods').value = currentSettings.periods.join('\n');
    $('cfgTime').value = currentSettings.timePerQuestionSeconds;
    $('cfgAttempts').value = currentSettings.defaultAttemptsAllowed;
    $('cfgShowAnswers').checked = currentSettings.showAnswersAfterSubmit;
    $('schoolLabel').textContent = currentSettings.schoolName;
    // Llena el selector de período del editor de pruebas.
    const sel = $('exPeriodo');
    sel.innerHTML = currentSettings.periods.map((p) => `<option value="${esc(p)}">${esc(p)}</option>`).join('');
  }

  async function saveSettings() {
    const periods = $('cfgPeriods').value.split('\n').map((s) => s.trim()).filter(Boolean);
    if (periods.length < 2) return setAlert($('configAlert'), 'Debe haber al menos 2 períodos.', 'error');
    try {
      const d = await API.put('/api/settings', {
        schoolName: $('cfgSchool').value.trim(),
        teacherName: $('cfgTeacher').value.trim(),
        periods,
        timePerQuestionSeconds: Number($('cfgTime').value),
        defaultAttemptsAllowed: Number($('cfgAttempts').value),
        showAnswersAfterSubmit: $('cfgShowAnswers').checked,
      });
      currentSettings = d.settings;
      $('schoolLabel').textContent = currentSettings.schoolName;
      setAlert($('configAlert'), 'Cambios guardados correctamente.', 'success');
    } catch (err) {
      setAlert($('configAlert'), err.message, 'error');
    }
  }

  async function changePassword() {
    try {
      await API.post('/api/change-password', {
        currentPassword: $('passCurrent').value,
        newPassword: $('passNew').value,
      });
      $('passCurrent').value = ''; $('passNew').value = '';
      setAlert($('configAlert'), 'Contraseña actualizada. Deberás iniciar sesión de nuevo.', 'success');
      setTimeout(logout, 1200);
    } catch (err) {
      setAlert($('configAlert'), err.message, 'error');
    }
  }

  async function seedExamples() {
    if (!confirm('¿Restaurar las 6 pruebas de ejemplo (una por grado)? No se duplicarán las que ya existen.')) return;
    const d = await API.post('/api/seed-examples');
    setAlert($('configAlert'), `Se restauraron ${d.addedExams} pruebas de ejemplo.`, 'success');
  }

  // ---------- Eventos ----------
  $('btnSetup').addEventListener('click', doSetup);
  $('btnLogin').addEventListener('click', doLogin);
  $('loginPass').addEventListener('keydown', (e) => { if (e.key === 'Enter') doLogin(); });
  $('btnLogout').addEventListener('click', logout);

  document.querySelectorAll('.sidebar .nav-btn').forEach((b) => {
    b.addEventListener('click', () => showPanel(b.getAttribute('data-view')));
  });
  $('btnRefresh').addEventListener('click', () => loadDashboard());
  $('resExamFilter').addEventListener('change', () => loadDashboard());

  // Estudiantes
  $('stuGradoFilter').addEventListener('change', () => loadStudents());
  $('btnAddStudent').addEventListener('click', () => openStudentModal(null));
  $('btnImport').addEventListener('click', () => { $('importData').value = ''; $('importResult').innerHTML = ''; setAlert($('importAlert'), '', ''); $('importModal').classList.remove('hidden'); });
  $('btnStudentSave').addEventListener('click', saveStudent);
  $('btnStudentCancel').addEventListener('click', () => $('studentModal').classList.add('hidden'));
  $('btnImportSave').addEventListener('click', doImport);
  $('btnImportCancel').addEventListener('click', () => $('importModal').classList.add('hidden'));
  $('btnCodeClose').addEventListener('click', () => $('codeModal').classList.add('hidden'));

  // Pruebas
  $('exGradoFilter').addEventListener('change', () => loadExams());
  $('btnNewExam').addEventListener('click', () => openExamModal(null));
  $('btnAddQuestion').addEventListener('click', addQuestion);
  $('btnExamSave').addEventListener('click', saveExam);
  $('btnExamCancel').addEventListener('click', () => $('examModal').classList.add('hidden'));

  // Configuración
  $('btnSaveSettings').addEventListener('click', saveSettings);
  $('btnChangePass').addEventListener('click', changePassword);
  $('btnSeed').addEventListener('click', seedExamples);

  boot();
})();
