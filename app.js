// ForoClase: prototipo sin servidor. Los datos son de ejemplo.
// Las publicaciones y sus fechas se guardan en este navegador (localStorage).
const $ = (id) => document.getElementById(id);

// Crea elementos sin usar innerHTML, para que lo que escriba el usuario sea solo texto
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(Boolean));
  return node;
}

const state = {
  role: 'profesor', view: 'canal', sent: false, color: '#4F46E5', answers: {}, drafts: {},
  posts: [
    { id: 1, teacher: true, author: 'Laura Martín', meta: 'Profesora · hoy, 9:10', date: '2026-12-18', event: 'Examen de integrales', text: 'Entra todo el tema 9. Traed calculadora no programable. Será en el aula 204.', allow: true,
      comments: [{ author: 'Marta Ruiz', text: '¿Entran las integrales por partes?' }, { author: 'Laura Martín', text: 'Sí, entran. El miércoles repasamos dos ejemplos.' }] },
    { id: 2, teacher: false, author: 'Diego Navarro', meta: 'Duda de un alumno · ayer, 18:42', text: 'No me sale el ejercicio 14 de la hoja de repaso. ¿Alguien sabe qué cambio de variable usar?', allow: true,
      comments: [{ author: 'Sara Gil', text: 'Prueba con t = raíz de x. Se simplifica bastante.' }] },
    { id: 3, teacher: true, author: 'Laura Martín', meta: 'Profesora · lunes, 14:05', date: '2026-12-22', event: 'Cambio de horario', text: 'La clase de las 12:00 pasa a las 9:00, en el aula de siempre.', allow: false, comments: [] }
  ],
  bank: [
    { text: 'Las explicaciones se entienden', on: true, score: 4.2 },
    { text: 'El ritmo de la clase es adecuado', on: true, score: 3.1 },
    { text: 'Puedo preguntar mis dudas con confianza', on: true, score: 4.5 },
    { text: 'Los materiales me ayudan a estudiar', on: true, score: 3.6 },
    { text: 'Las correcciones me dicen cómo mejorar', on: false }
  ]
};

// Publicaciones guardadas en visitas anteriores
try {
  const saved = JSON.parse(localStorage.getItem('foroclase-posts'));
  if (Array.isArray(saved) && saved.every((p) => p && Array.isArray(p.comments))) state.posts = saved;
} catch (e) { /* sin datos guardados */ }
function save() {
  try { localStorage.setItem('foroclase-posts', JSON.stringify(state.posts)); } catch (e) { /* sin almacenamiento */ }
}

// Fechas en formato AAAA-MM-DD, siempre en hora local
const toDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const toIso = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
const shortDate = (iso) => {
  const t = toDate(iso).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/[.,]/g, '');
  return t[0].toUpperCase() + t.slice(1);
};
let month = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

const PEOPLE = { profesor: 'Laura Martín', alumno: 'Marta Ruiz', direccion: 'Equipo de dirección' };
const TITLES = { canal: 'Canal del aula', calendario: 'Calendario', encuestas: 'Encuestas', personalizar: 'Personalizar el centro' };
const COLORS = [['#4F46E5', 'Añil ForoClase'], ['#1F5C4A', 'Verde pizarra'], ['#1E4FA3', 'Azul'], ['#7A1F3D', 'Granate'], ['#5B3A99', 'Morado']];
const viewsFor = (role) => role === 'direccion' ? ['encuestas', 'personalizar'] : ['canal', 'calendario', 'encuestas'];

function toast(message = '') {
  $('toast').textContent = message;
  $('toast').hidden = !message;
}

function renderPosts() {
  $('posts').replaceChildren(...state.posts.map((p) => {
    const note = el('article', { className: 'note' + (p.teacher ? '' : ' student') },
      el('div', { className: 'meta' }, el('strong', { textContent: p.author }), el('span', { textContent: p.meta })),
      p.date && el('div', { className: 'event' }, el('span', { className: 'date', textContent: shortDate(p.date) }), el('strong', { textContent: p.event })),
      el('div', { textContent: p.text }),
      ...p.comments.map((c) => el('div', { className: 'comment' }, el('strong', { textContent: c.author }), el('div', { textContent: c.text })))
    );
    if (!p.allow) {
      note.append(el('small', { textContent: 'Comentarios desactivados en esta publicación.' }));
      return note;
    }
    const input = el('input', { type: 'text', value: state.drafts[p.id] || '', placeholder: 'Escribe un comentario', ariaLabel: 'Escribe un comentario' });
    input.oninput = () => { state.drafts[p.id] = input.value; };
    const form = el('form', { className: 'reply' }, input, el('button', { className: 'btn-outline', textContent: 'Comentar' }));
    form.onsubmit = (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      p.comments.push({ author: PEOPLE[state.role], text });
      delete state.drafts[p.id];
      save();
      renderPosts();
    };
    note.append(form);
    return note;
  }));
}

function renderCalendar() {
  const events = state.posts.filter((p) => p.date).sort((a, b) => a.date.localeCompare(b.date));
  const today = toIso(new Date());
  const name = month.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  $('monthName').textContent = name[0].toUpperCase() + name.slice(1);

  const cells = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => el('b', { textContent: d }));
  const blanks = (month.getDay() + 6) % 7; // la semana empieza en lunes
  for (let i = 0; i < blanks; i++) cells.push(el('span'));
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  for (let d = 1; d <= days; d++) {
    const iso = toIso(new Date(month.getFullYear(), month.getMonth(), d));
    const mine = events.filter((p) => p.date === iso);
    cells.push(el('div', { className: 'day' + (iso === today ? ' today' : '') + (mine.length ? ' busy' : '') },
      el('span', { textContent: d }),
      ...mine.map((p) => el('small', { textContent: p.event, title: p.event }))));
  }
  $('month').replaceChildren(...cells);

  const next = events.filter((p) => p.date >= today);
  $('upcoming').replaceChildren(...(next.length
    ? next.map((p) => el('li', {}, el('span', { className: 'date', textContent: shortDate(p.date) }), el('strong', { textContent: p.event }), el('div', { textContent: p.text })))
    : [el('li', { textContent: 'No hay fechas próximas. El profesorado las añade desde el canal del aula.' })]));
}

function renderSurvey() {
  const questions = state.bank.filter((q) => q.on).map((q, i) => el('fieldset', {},
    el('legend', { textContent: q.text }),
    el('div', { className: 'scale' }, ...[1, 2, 3, 4, 5].map((n) => {
      const radio = el('input', { type: 'radio', name: 'q' + i, checked: state.answers[q.text] === n, ariaLabel: n + ' de 5' });
      radio.onchange = () => { state.answers[q.text] = n; toast(); };
      return el('label', {}, radio, el('span', { textContent: n }));
    })),
    el('div', { className: 'ends' }, el('span', { textContent: 'Muy poco' }), el('span', { textContent: 'Mucho' }))
  ));
  $('survey').replaceChildren(...questions, el('button', { className: 'btn', textContent: 'Enviar respuestas anónimas' }));
}

function renderResults() {
  $('count').textContent = state.sent ? 20 : 19;
  $('bars').replaceChildren(...state.bank.filter((q) => q.score).map((q) => {
    const fill = el('i');
    fill.style.width = q.score * 20 + '%';
    return el('div', {},
      el('div', { className: 'bar-head' }, el('span', { textContent: q.text }), el('strong', { textContent: q.score.toLocaleString('es-ES') })),
      el('div', { className: 'bar' }, fill));
  }));
  $('bank').replaceChildren(...state.bank.map((q) => {
    const box = el('input', { type: 'checkbox', checked: q.on });
    box.onchange = () => { q.on = box.checked; };
    return el('label', { className: 'check' }, box, el('span', { textContent: q.text }));
  }));
}

function render() {
  const { role } = state;
  const views = viewsFor(role);
  if (!views.includes(state.view)) state.view = views[0];
  const view = state.view;
  const student = role === 'alumno';

  $('menu').replaceChildren(...views.map((v) => {
    const b = el('button', { type: 'button', textContent: TITLES[v] });
    if (v === view) b.setAttribute('aria-current', 'page');
    b.onclick = () => { state.view = v; toast(); render(); };
    return b;
  }));
  document.querySelectorAll('[data-role]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.role === role));

  $('person').textContent = PEOPLE[role] + { profesor: ', profesora', alumno: ', alumna', direccion: '' }[role];
  $('title').textContent = TITLES[view];
  $('subtitle').textContent = view === 'personalizar' ? 'Pon el nombre, el logo y el color de vuestro centro.'
    : view === 'canal' || view === 'calendario' ? 'Matemáticas II · 2.º Bach B · 27 alumnos'
    : student ? 'Valora las clases de Matemáticas II. Tus respuestas son anónimas.'
    : 'Matemáticas II · Laura Martín. Las respuestas son anónimas.';

  $('viewFeed').hidden = view !== 'canal';
  $('viewCalendar').hidden = view !== 'calendario';
  $('viewAnswer').hidden = !(view === 'encuestas' && student);
  $('viewResults').hidden = !(view === 'encuestas' && !student);
  $('viewCustom').hidden = view !== 'personalizar';

  $('composerLabel').textContent = student ? 'Pregunta, duda o propuesta' : 'Nuevo aviso para la clase';
  $('draft').placeholder = student ? 'Escribe aquí lo que quieras plantear' : 'Fecha de examen, cambio de horario, aviso general';
  $('allowWrap').hidden = student;
  $('signed').hidden = !student;
  $('eventFields').hidden = student;
  $('survey').hidden = state.sent;
  $('surveyDone').hidden = !state.sent;

  renderPosts();
  renderCalendar();
  renderSurvey();
  renderResults();
}

// Eventos
const moveMonth = (n) => { month = new Date(month.getFullYear(), month.getMonth() + n, 1); renderCalendar(); };
$('prevMonth').onclick = () => moveMonth(-1);
$('nextMonth').onclick = () => moveMonth(1);
document.querySelectorAll('[data-role]').forEach((b) => {
  b.onclick = () => { state.role = b.dataset.role; $('draft').value = $('eventDate').value = $('eventName').value = ''; toast(); render(); };
});

$('composer').onsubmit = (e) => {
  e.preventDefault();
  const text = $('draft').value.trim();
  if (!text) return toast('Escribe un mensaje antes de publicar.');
  const teacher = state.role === 'profesor';
  state.posts.unshift({ id: Date.now(), teacher, author: PEOPLE[state.role], meta: teacher ? 'Profesora · ahora' : 'Publicación de un alumno · ahora', text, allow: teacher ? $('allow').checked : true, comments: [],
    ...(teacher && $('eventDate').value ? { date: $('eventDate').value, event: $('eventName').value.trim() || 'Evento' } : {}) });
  save();
  $('eventDate').value = $('eventName').value = '';
  $('draft').value = '';
  toast(teacher ? 'Publicado. Se ha avisado a los 27 alumnos.' : 'Publicado. Tu profesora ya puede verlo.');
  renderPosts();
  renderCalendar();
};

$('survey').onsubmit = (e) => {
  e.preventDefault();
  if (state.bank.some((q) => q.on && !state.answers[q.text])) return toast('Responde todas las preguntas antes de enviar.');
  state.sent = true;
  toast();
  render();
};

$('addQuestion').onsubmit = (e) => {
  e.preventDefault();
  const text = $('newQ').value.trim();
  if (!text || state.bank.some((q) => q.text === text)) return;
  state.bank.push({ text, on: true });
  $('newQ').value = '';
  render();
};

$('inName').value = $('centreName').textContent;
$('inName').oninput = (e) => { $('centreName').textContent = e.target.value; };
$('inLogo').value = $('centreLogo').textContent;
$('inLogo').oninput = (e) => { $('centreLogo').textContent = e.target.value.toUpperCase(); };

$('swatches').replaceChildren(...COLORS.map(([hex, name]) => {
  const b = el('button', { type: 'button', title: name, ariaLabel: name });
  b.style.background = hex;
  b.setAttribute('aria-pressed', hex === state.color);
  b.onclick = () => {
    state.color = hex;
    document.documentElement.style.setProperty('--center', hex);
    [...$('swatches').children].forEach((x) => x.setAttribute('aria-pressed', x === b));
  };
  return b;
}));

// Modo claro y oscuro
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  $('themeToggle').textContent = theme === 'dark' ? 'Modo claro' : 'Modo oscuro';
}
$('themeToggle').onclick = () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(theme);
  try { localStorage.setItem('foroclase-tema', theme); } catch (e) { /* sin almacenamiento */ }
};
setTheme(document.documentElement.dataset.theme);

render();
