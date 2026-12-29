(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const viewCode = $('view-code');
  const viewExams = $('view-exams');
  const viewExam = $('view-exam');
  const viewResult = $('view-result');

  let currentStudent = null;
  let currentExam = null; // examen sanitizado
  let currentIndex = 0;
  let answers = [];
  let selectedOption = -1;
  let timerInterval = null;
  let timeLeft = 0;
  let timePerQuestion = 0;
  let startedAt = null;

  const LETTERS = ['A', 'B', 'C', 'D'];

  function show(view) {
    [viewCode, viewExams, viewExam, viewResult].forEach((v) => v.classList.add('hidden'));
    view.classList.remove('hidden');
    window.scrollTo(0, 0);
  }

  function setAlert(msg, kind) {
    $('loginAlert').innerHTML = msg
      ? `<div class="alert alert-${kind}">${esc(msg)}</div>`
      : '';
  }

  // ---------- Ingreso ----------
  async function login() {
    const codigo = $('codigo').value.trim().toUpperCase();
    if (!codigo) return setAlert('Escribe tu código.', 'error');
    try {
      const data = await API.post('/api/student/login', { codigo });
      currentStudent = data.student;
      renderExams(data.exams);
      show(viewExams);
    } catch (err) {
      setAlert(err.message, 'error');
    }
  }

  function renderExams(exams) {
    $('studentName').textContent = `${currentStudent.nombre} ${currentStudent.apellido}`;
    $('studentMeta').textContent =
      `Curso ${currentStudent.grado}${currentStudent.grupo || ''} · Código: ${currentStudent.codigo}`;

    const wrap = $('examsList');
    if (!exams.length) {
      wrap.innerHTML =
        '<div class="card text-center"><p class="text-muted">No hay pruebas disponibles para tu grado en este momento.</p></div>';
      return;
    }
    wrap.innerHTML = exams
      .map((e) => {
        const agotado = e.intentosRealizados >= e.intentosPermitidos;
        const estado = agotado
          ? '<span class="badge badge-gray">Ya presentada</span>'
          : '<span class="badge badge-green">Disponible</span>';
        return `
        <div class="card">
          <div class="row" style="justify-content:space-between;">
            <div style="min-width:0;">
              <h3 style="margin:0; font-size:17px;">${esc(e.titulo)}</h3>
              <div class="text-sm text-muted mt-8">
                ${esc(e.periodo)} · ${e.totalPreguntas} preguntas ·
                ${e.timePerQuestionSeconds}s por pregunta · Intentos: ${e.intentosRealizados}/${e.intentosPermitidos}
              </div>
            </div>
            <div style="display:flex; align-items:center; gap:10px;">
              ${estado}
              <button class="btn btn-primary btn-sm" data-exam="${esc(e.id)}"
                ${agotado ? 'disabled' : ''}>${agotado ? 'Completada' : 'Iniciar prueba'}</button>
            </div>
          </div>
        </div>`;
      })
      .join('');

    wrap.querySelectorAll('button[data-exam]').forEach((btn) => {
      btn.addEventListener('click', () => startExam(btn.getAttribute('data-exam')));
    });
  }

  // ---------- Prueba ----------
  async function startExam(examId) {
    try {
      const data = await API.get(`/api/student/exam/${examId}?codigo=${encodeURIComponent(currentStudent.codigo)}`);
      currentExam = data.exam;
      currentIndex = 0;
      answers = [];
      timePerQuestion = currentExam.timePerQuestionSeconds || 60;
      startedAt = new Date().toISOString();
      show(viewExam);
      renderQuestion();
    } catch (err) {
      setAlert(err.message, 'error');
      show(viewCode);
    }
  }

  function toEmbedUrl(url) {
    try {
      const u = new URL(String(url).trim());
      let id = '';
      if (u.hostname.includes('youtube.com') || u.hostname.includes('youtu.be')) {
        if (u.hostname.includes('youtu.be')) id = u.pathname.slice(1);
        else id = u.searchParams.get('v') || '';
        if (id) return 'https://www.youtube.com/embed/' + id;
      }
      if (u.pathname.includes('/embed/')) return String(url).trim();
    } catch (e) { /* no es una URL válida */ }
    return String(url).trim();
  }

  function renderMedia(q) {
    const el = $('media');
    el.innerHTML = '';
    if (q.video) {
      const src = toEmbedUrl(q.video);
      el.innerHTML += `<div class="media-box"><iframe src="${esc(src)}" title="Video" allowfullscreen loading="lazy"></iframe></div>`;
    }
    if (q.documento && q.documento.data) {
      const d = q.documento;
      if (d.tipo && d.tipo.startsWith('image/')) {
        el.innerHTML += `<div class="media-box"><img src="data:${esc(d.tipo)};base64,${d.data}" alt="${esc(d.nombre)}" /></div>`;
      } else {
        el.innerHTML += `<div class="media-box doc-link"><a href="data:${esc(d.tipo)};base64,${d.data}" download="${esc(d.nombre)}" target="_blank">📎 Abrir documento: ${esc(d.nombre)}</a></div>`;
      }
    }
  }

  function renderQuestion() {
    const total = currentExam.preguntas.length;
    const q = currentExam.preguntas[currentIndex];
    $('examTitle').textContent = currentExam.titulo;
    $('examProgress').textContent = `Pregunta ${currentIndex + 1} de ${total}`;
    $('examBarFill').style.width = Math.round(((currentIndex + 1) / total) * 100) + '%';

    // Video / documento adjunto
    renderMedia(q);

    // Pasaje / estímulo
    $('passage').classList.toggle('hidden', !q.texto);
    $('passage').textContent = q.texto || '';

    $('enunciado').textContent = q.enunciado;
    const op = $('opciones');
    op.innerHTML = q.opciones
      .map(
        (o, i) => `
        <button class="option" data-opt="${i}">
          <span class="letter">${LETTERS[i]}</span>
          <span>${esc(o)}</span>
        </button>`
      )
      .join('');

    selectedOption = -1;
    $('btnSiguiente').textContent = currentIndex === total - 1 ? 'Finalizar prueba ✓' : 'Siguiente →';
    $('btnSiguiente').disabled = true;

    op.querySelectorAll('.option').forEach((btn) => {
      btn.addEventListener('click', () => {
        op.querySelectorAll('.option').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        selectedOption = Number(btn.getAttribute('data-opt'));
        $('btnSiguiente').disabled = false;
      });
    });

    startTimer();
  }

  function startTimer() {
    clearInterval(timerInterval);
    timeLeft = timePerQuestion;
    updateTimer();
    timerInterval = setInterval(() => {
      timeLeft--;
      updateTimer();
      if (timeLeft <= 0) {
        clearInterval(timerInterval);
        advance(true);
      }
    }, 1000);
  }

  function updateTimer() {
    const el = $('timer');
    const m = String(Math.floor(Math.max(0, timeLeft) / 60)).padStart(2, '0');
    const s = String(Math.max(0, timeLeft) % 60).padStart(2, '0');
    el.textContent = `${m}:${s}`;
    el.classList.toggle('warn', timeLeft <= 10);
  }

  function advance(auto) {
    const q = currentExam.preguntas[currentIndex];
    const taken = Math.max(0, timePerQuestion - Math.max(0, timeLeft));
    answers.push({ questionId: q.id, selected: selectedOption, timeTakenSeconds: auto && selectedOption === -1 ? timePerQuestion : taken });
    clearInterval(timerInterval);

    if (currentIndex === currentExam.preguntas.length - 1) {
      submit();
    } else {
      currentIndex++;
      renderQuestion();
    }
  }

  async function submit() {
    const total = currentExam.preguntas.length;
    const tiempoTotalSegundos = Math.round((Date.now() - new Date(startedAt).getTime()) / 1000);
    $('btnSiguiente').disabled = true;
    try {
      const data = await API.post(`/api/student/exam/${currentExam.id}/submit`, {
        codigo: currentStudent.codigo,
        answers,
        startedAt,
        tiempoTotalSegundos,
      });
      renderResult(data, total);
    } catch (err) {
      setAlert(err.message, 'error');
      show(viewCode);
    }
  }

  function renderResult(data, total) {
    show(viewResult);
    const card = $('resultCard');
    const pct = data.percentage;
    const msg = pct >= 80 ? '¡Excelente trabajo! 🎉' : pct >= 60 ? '¡Muy bien! 👏' : pct >= 40 ? 'Sigue practicando 💪' : 'Necesitas reforzar 📚';
    card.innerHTML = `
      <div class="text-lg text-muted">Resultado de la prueba</div>
      <div style="font-size:64px; font-weight:900; color:var(--primary);">${data.score} / ${total}</div>
      <div class="text-lg font-bold">${pct}%</div>
      <div class="text-muted mt-8">${msg}</div>
      <div class="mt-16">
        <button class="btn btn-primary" id="btnVolverExams">Volver a mis pruebas</button>
      </div>`;

    $('btnVolverExams').addEventListener('click', async () => {
      const d = await API.post('/api/student/login', { codigo: currentStudent.codigo });
      renderExams(d.exams);
      show(viewExams);
    });

    // Revisión de respuestas (si la docente lo habilitó)
    const det = $('resultDetail');
    if (data.detalle && data.detalle.length) {
      det.innerHTML = '<h3 style="margin:0 0 12px;">Revisión de respuestas</h3>' + data.detalle
        .map(
          (d, i) => `
        <div class="card">
          <div class="font-bold">${i + 1}. ${esc(d.enunciado)}</div>
          <div class="mt-8">
            ${d.opciones
              .map((o, j) => {
                let cls = '';
                if (j === d.correctIndex) cls = 'correct';
                else if (j === d.selected && j !== d.correctIndex) cls = 'wrong';
                const marca = j === d.selected ? ' •' : '';
                return `<div class="option ${cls}" style="cursor:default;">
                  <span class="letter">${LETTERS[j]}</span>
                  <span>${esc(o)}${marca}</span>
                </div>`;
              })
              .join('')}
          </div>
          <div class="alert ${d.correct ? 'alert-success' : 'alert-error'}" style="margin:12px 0 0;">
            ${d.correct ? '✓ Correcta' : '✗ Incorrecta'} — ${esc(d.explicacion || '')}
          </div>
        </div>`
        )
        .join('');
    } else {
      det.innerHTML = '';
    }
  }

  // ---------- Eventos ----------
  $('btnEntrar').addEventListener('click', login);
  $('codigo').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') login();
  });
  $('btnSiguiente').addEventListener('click', () => {
    if (selectedOption !== -1) advance(false);
  });
  $('btnSalir').addEventListener('click', () => {
    currentStudent = null;
    $('codigo').value = '';
    setAlert('', '');
    show(viewCode);
  });

  show(viewCode);
})();
