/* Trening – logika aplikacji */
'use strict';

/* ================= Stałe ================= */
const COLORS = [
  '#E5484D', '#F76B15', '#F5A524', '#D4C21E', '#46A758', '#12A594',
  '#0EA5C6', '#3E63DD', '#6E56CF', '#AB4ABA', '#D6409F', '#8B8D98'
];
const EMOJIS = [
  '💪', '🏋️', '🤸', '🧘', '🏃', '🚴', '🏊', '🥊', '🦵', '🦾', '🫀', '🔥',
  '⚡', '🎯', '🏆', '🥇', '⭐', '🚀', '💥', '🦍', '🦁', '🐻', '🐺', '🐂',
  '⛰️', '🧱', '🪨', '🛡️', '⚔️', '🔱', '⬆️', '⬇️', '↔️', '🔄', '🔝', '👟',
  '❤️', '🧠', '🌪️', '🎽', '🪃', '🏹'
];
const SEED_EXERCISES = [
  ['Przysiad ze sztangą', '🦵', 4],
  ['Wyciskanie leżąc', '🏋️', 7],
  ['Martwy ciąg', '🔥', 0],
  ['Podciąganie', '⬆️', 5],
  ['Wiosłowanie sztangą', '🔄', 6],
  ['Wyciskanie nad głowę', '🚀', 1],
  ['Uginanie ramion', '💪', 8],
  ['Pompki na poręczach', '⬇️', 9]
];
const STEPS = { sets: 1, reps: 1, weight: 2.5 };
const MINS = { sets: 1, reps: 0, weight: 0 };
const RATING_LABELS = ['', 'Słabo', 'Tak sobie', 'Dobrze', 'Bardzo dobrze', 'Rewelacja!'];

const ICON = {
  dumbbell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 20v-8M12 20V5M19 20v-5M3 20h18"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h9M19 7h1M4 17h3M13 17h7"/><circle cx="16" cy="7" r="2.5"/><circle cx="10" cy="17" r="2.5"/></svg>'
};

/* ================= Stan ================= */
const state = {
  exercises: [],
  workouts: [],
  sessions: [],
  tab: 'workouts',
  statsExerciseId: null
};

/* ================= Narzędzia ================= */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const uid = () => (window.crypto && crypto.randomUUID)
  ? crypto.randomUUID()
  : Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = (o) => JSON.parse(JSON.stringify(o));
const round2 = (n) => Math.round(n * 100) / 100;
const nf = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 2 });
const nfCompact = new Intl.NumberFormat('pl-PL', { notation: 'compact', maximumFractionDigits: 1 });
const fmtNum = (n) => nf.format(n || 0);
const fmtInput = (n) => String(round2(n || 0)).replace('.', ',');
const parseNum = (s) => {
  const v = parseFloat(String(s).replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(v) ? v : NaN;
};
const fmtDate = (ms) => new Date(ms).toLocaleDateString('pl-PL', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const fmtShortDate = (ms) => new Date(ms).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' });
const fmtTime = (ms) => new Date(ms).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
function fmtDuration(ms) {
  const min = Math.max(0, Math.round(ms / 60000));
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`;
}
function plural(n, one, few, many) {
  if (n === 1) return one;
  const d = n % 10, h = n % 100;
  return d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
}
function textOn(hex) {
  const v = parseInt(String(hex).replace('#', ''), 16);
  const r = (v >> 16) & 255, g = (v >> 8) & 255, b = v & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? '#111114' : '#ffffff';
}
const colorVars = (c) => `--c:${esc(c)};--on:${textOn(c)}`;
const starsText = (n) => `${'★'.repeat(n || 0)}<span class="off">${'★'.repeat(5 - (n || 0))}</span>`;
function startOfWeek(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x.getTime();
}
const mk = (cls) => { const el = document.createElement('div'); el.className = cls; return el; };
/* Powtórzenia i ciężar: jedna wartość dla wszystkich serii (reps/weight)
   albo osobno dla każdej serii (repsPerSet/weightPerSet). reps/weight trzymają wtedy maksimum. */
const PER = { reps: 'repsPerSet', weight: 'weightPerSet' };
const perSet = (e, key) => { const a = e[PER[key]]; return Array.isArray(a) && a.length ? a : null; };
const setReps = (e) => perSet(e, 'reps');
const setVal = (e, key, k) => { const a = perSet(e, key); return a ? (a[k] ?? a[a.length - 1] ?? 0) : (e[key] || 0); };
const totalReps = (e) => { let t = 0; for (let k = 0; k < (e.sets || 0); k++) t += setVal(e, 'reps', k); return t; };
const entryVolume = (e) => { let v = 0; for (let k = 0; k < (e.sets || 0); k++) v += setVal(e, 'reps', k) * setVal(e, 'weight', k); return v; };
// „3 × 10 × 50 kg”, „8/10/10 × 50 kg”, „3 × 10 × 50/45/45 kg”, „8×50 / 10×45 / 10×45 kg”
const setsText = (e) => {
  const r = perSet(e, 'reps'), w = perSet(e, 'weight');
  if (r && w) return r.map((x, k) => `${x}×${fmtNum(setVal(e, 'weight', k))}`).join(' / ') + ' kg';
  if (w) return `${e.sets} × ${e.reps} × ${w.map(fmtNum).join('/')} kg`;
  if (r) return `${r.join('/')} × ${fmtNum(e.weight)} kg`;
  return `${e.sets} × ${e.reps} × ${fmtNum(e.weight)} kg`;
};

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}
function reportErr(e) {
  console.error(e);
  toast('Błąd zapisu danych');
}

/* ================= Arkusz akcji (zamiast alert/confirm) ================= */
function sheet({ title, message, actions, cancelLabel = 'Anuluj' }) {
  return new Promise((resolve) => {
    const ov = mk('sheet-overlay');
    ov.innerHTML = `
      <div class="sheet" role="dialog" aria-modal="true">
        <div class="sheet-group">
          ${title || message ? `<div class="sheet-head">${title ? `<b>${esc(title)}</b>` : ''}${message ? `<p>${esc(message)}</p>` : ''}</div>` : ''}
          ${actions.map((a, i) => `<button class="sheet-btn ${a.style || ''}" data-i="${i}">${esc(a.label)}</button>`).join('')}
        </div>
        <button class="sheet-btn sheet-cancel" data-i="-1">${esc(cancelLabel)}</button>
      </div>`;
    document.body.appendChild(ov);
    requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add('open')));
    let closed = false;
    ov.addEventListener('click', (e) => {
      if (closed) return;
      const b = e.target.closest('[data-i]');
      if (!b && e.target !== ov) return;
      closed = true;
      const i = b ? +b.dataset.i : -1;
      ov.classList.remove('open');
      setTimeout(() => ov.remove(), 320);
      resolve(i >= 0 ? actions[i].value : null);
    });
  });
}
async function confirmSheet(title, message, label, danger = true) {
  const v = await sheet({ title, message, actions: [{ label, value: true, style: danger ? 'danger' : '' }] });
  return v === true;
}

/* ================= Nawigacja z przejściami ================= */
const Nav = {
  host: null,
  stack: [],
  top() { return this.stack[this.stack.length - 1]; },

  _create(name, params) {
    const scr = Screens[name](params || {});
    scr.name = name;
    scr.el.classList.add('screen');
    return scr;
  },
  _move(el, pos, done) {
    el.classList.remove('is-hidden');
    el.classList.add('animating');
    el.classList.remove('pos-right', 'pos-left');
    if (pos) el.classList.add(pos);
    let finished = false;
    const end = () => {
      if (finished) return;
      finished = true;
      el.removeEventListener('transitionend', onEnd);
      el.classList.remove('animating');
      if (done) done();
    };
    const onEnd = (e) => { if (e.target === el && e.propertyName === 'transform') end(); };
    el.addEventListener('transitionend', onEnd);
    setTimeout(end, 450);
  },
  _enter(scr, from) {
    scr.el.classList.add(from);
    this.host.appendChild(scr.el);
    void scr.el.offsetWidth; // wymuszenie reflow przed animacją
  },

  push(name, params) {
    const prev = this.top();
    const scr = this._create(name, params);
    this.stack.push(scr);
    this._enter(scr, 'pos-right');
    this._move(scr.el, null);
    if (prev) this._move(prev.el, 'pos-left', () => { if (this.stack.includes(prev) && this.top() !== prev) prev.el.classList.add('is-hidden'); });
  },

  /* Podmienia bieżący ekran (np. kolejne ćwiczenie). dir: 'forward' | 'back' */
  replace(name, params, dir = 'forward') {
    const old = this.stack.pop();
    const scr = this._create(name, params);
    this.stack.push(scr);
    this._enter(scr, dir === 'forward' ? 'pos-right' : 'pos-left');
    this._move(scr.el, null);
    if (old) {
      if (old.destroy) old.destroy();
      this._move(old.el, dir === 'forward' ? 'pos-left' : 'pos-right', () => old.el.remove());
    }
  },

  pop(n = 1) {
    if (this.stack.length <= 1) return;
    n = Math.min(n, this.stack.length - 1);
    for (let i = 0; i < n - 1; i++) {
      const s = this.stack.splice(this.stack.length - 2, 1)[0];
      if (s.destroy) s.destroy();
      s.el.remove();
    }
    const top = this.stack.pop();
    const prev = this.top();
    if (top.destroy) top.destroy();
    if (prev.onResume) prev.onResume();
    this._move(prev.el, null);
    this._move(top.el, 'pos-right', () => top.el.remove());
  },

  reset(name, params) {
    for (const s of this.stack) { if (s.destroy) s.destroy(); s.el.remove(); }
    this.stack = [];
    const scr = this._create(name, params);
    this.stack.push(scr);
    scr.el.classList.add('fade-in');
    scr.el.addEventListener('animationend', () => scr.el.classList.remove('fade-in'), { once: true });
    setTimeout(() => scr.el.classList.remove('fade-in'), 400);
    this.host.appendChild(scr.el);
  }
};

/* ================= Dane / sesje ================= */
const exById = (id) => state.exercises.find((e) => e.id === id);
const workoutById = (id) => state.workouts.find((w) => w.id === id);
const sessionById = (id) => state.sessions.find((s) => s.id === id);
const sortedSessions = () => [...state.sessions].sort((a, b) => b.startedAt - a.startedAt);
const doneSessions = () => sortedSessions().filter((s) => s.status === 'done');
const activeSession = () => sortedSessions().find((s) => s.status === 'active');
const doneEntries = (s) => (s.entries || []).filter((e) => e && e.done !== false);

async function loadAll() {
  const [ex, wo, se] = await Promise.all([DB.all('exercises'), DB.all('workouts'), DB.all('sessions')]);
  state.exercises = ex;
  state.workouts = wo.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.createdAt ?? 0) - (b.createdAt ?? 0));
  state.sessions = se;
}

function lastEntryFor(exId, excludeSessionId) {
  for (const s of doneSessions()) {
    if (s.id === excludeSessionId) continue;
    const e = doneEntries(s).find((x) => x.exerciseId === exId);
    if (e) return { ...e, date: s.startedAt };
  }
  return null;
}

/* Zapis na bieżąco – z krótkim opóźnieniem, by nie pisać przy każdym znaku */
const pendingSaves = new Map();
function saveSessionSoon(s) {
  const p = pendingSaves.get(s.id);
  if (p) clearTimeout(p.t);
  pendingSaves.set(s.id, {
    s,
    t: setTimeout(() => { pendingSaves.delete(s.id); DB.put('sessions', s).catch(reportErr); }, 250)
  });
}
async function saveSession(s) {
  const p = pendingSaves.get(s.id);
  if (p) { clearTimeout(p.t); pendingSaves.delete(s.id); }
  await DB.put('sessions', s);
}
function flushSaves() {
  const items = [...pendingSaves.values()];
  pendingSaves.clear();
  return Promise.all(items.map(({ s, t }) => { clearTimeout(t); return DB.put('sessions', s); })).catch(reportErr);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSaves(); });
window.addEventListener('pagehide', flushSaves);

async function deleteSession(id) {
  const p = pendingSaves.get(id);
  if (p) { clearTimeout(p.t); pendingSaves.delete(id); }
  await DB.del('sessions', id);
  state.sessions = state.sessions.filter((s) => s.id !== id);
}

async function finalizeSession(s, rating) {
  s.entries = (s.entries || []).filter((e) => e && e.done);
  if (!s.entries.length && !rating) { await deleteSession(s.id); return false; }
  s.status = 'done';
  s.endedAt = Date.now();
  s.rating = rating ?? s.rating ?? null;
  delete s.currentIndex;
  await saveSession(s);
  return true;
}

async function startWorkout(id) {
  const w = workoutById(id);
  if (!w) return;
  const ids = w.exerciseIds.filter(exById);
  if (!ids.length) {
    toast('Najpierw dodaj ćwiczenia do treningu');
    Nav.push('editor', { workoutId: id });
    return;
  }
  const act = activeSession();
  if (act) {
    const choice = await sheet({
      title: `Masz niedokończony trening „${act.workoutName}”`,
      message: 'Co chcesz z nim zrobić?',
      actions: [
        { label: 'Wznów go', value: 'resume' },
        { label: 'Zapisz go i zacznij nowy', value: 'save' },
        { label: 'Usuń go i zacznij nowy', value: 'drop', style: 'danger' }
      ]
    });
    if (!choice) return;
    if (choice === 'resume') { resumeSession(act); return; }
    if (choice === 'save') await finalizeSession(act, null);
    if (choice === 'drop') await deleteSession(act.id);
  }
  const s = {
    id: uid(),
    workoutId: w.id,
    workoutName: w.name,
    workoutIcon: w.icon,
    workoutColor: w.color,
    exerciseIds: ids,
    startedAt: Date.now(),
    endedAt: null,
    rating: null,
    status: 'active',
    currentIndex: 0,
    entries: ids.map(() => null)
  };
  state.sessions.push(s);
  await saveSession(s);
  Nav.push('exercise', { sessionId: s.id });
}

function resumeSession(s) {
  Nav.push(s.currentIndex >= s.exerciseIds.length ? 'rating' : 'exercise', { sessionId: s.id });
}

async function abortMenu(s) {
  const choice = await sheet({
    title: 'Przerwać trening?',
    message: 'Postęp zapisuje się na bieżąco – możesz go później wznowić.',
    actions: [
      { label: 'Wstrzymaj – wznowię później', value: 'pause' },
      { label: 'Zakończ teraz i oceń', value: 'finish' },
      { label: 'Usuń ten trening', value: 'delete', style: 'danger' }
    ]
  });
  if (choice === 'pause') {
    await flushSaves();
    await saveSession(s);
    Nav.reset('home');
    toast('Trening wstrzymany ⏸');
  } else if (choice === 'finish') {
    if (document.activeElement) document.activeElement.blur();
    s.currentIndex = s.exerciseIds.length;
    await saveSession(s);
    Nav.replace('rating', { sessionId: s.id }, 'forward');
  } else if (choice === 'delete') {
    if (await confirmSheet('Usunąć ten trening?', 'Wpisane wyniki zostaną utracone.', 'Usuń trening')) {
      await deleteSession(s.id);
      Nav.reset('home');
      toast('Trening usunięty');
    }
  }
}

/* ================= Wspólne fragmenty UI ================= */
function emojiGridHtml(selected) {
  return `<div class="emoji-grid">${EMOJIS.map((e) =>
    `<button class="emoji ${e === selected ? 'sel' : ''}" data-emoji="${e}" aria-label="Ikona ${e}">${e}</button>`).join('')}</div>`;
}
function colorGridHtml(selected) {
  return `<div class="color-grid">${COLORS.map((c) =>
    `<button class="swatch ${c === selected ? 'sel' : ''}" data-color="${c}" style="${colorVars(c)}" aria-label="Kolor ${c}"></button>`).join('')}</div>`;
}
/* Obsługa wyboru ikony i koloru w formularzu; d – edytowany obiekt */
function bindPickers(root, d, onChange) {
  root.addEventListener('click', (e) => {
    const em = e.target.closest('[data-emoji]');
    if (em) {
      d.icon = em.dataset.emoji;
      $$('.emoji', root).forEach((b) => b.classList.toggle('sel', b === em));
      onChange();
      return;
    }
    const sw = e.target.closest('[data-color]');
    if (sw) {
      d.color = sw.dataset.color;
      $$('.swatch', root).forEach((b) => b.classList.toggle('sel', b === sw));
      onChange();
    }
  });
}

function tileHtml(w, preview = false) {
  const n = w.exerciseIds.filter(exById).length;
  const tag = preview ? 'div' : 'button';
  return `<${tag} class="tile ${preview ? 'preview' : ''}" ${preview ? '' : `data-id="${w.id}"`} style="${colorVars(w.color)}">
    <span class="tile-icon">${esc(w.icon)}</span>
    <span class="tile-name">${esc(w.name || 'Nowy trening')}</span>
    <span class="tile-meta">${n} ${plural(n, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')}</span>
  </${tag}>`;
}

/* Długie przytrzymanie (z obsługą zwykłego tapnięcia) */
function bindLongPress(root, selector, onTap, onLong) {
  let timer = null, target = null, sx = 0, sy = 0, fired = false;
  const cancel = () => {
    clearTimeout(timer);
    if (target) target.classList.remove('pressing');
    target = null;
  };
  root.addEventListener('pointerdown', (e) => {
    const t = e.target.closest(selector);
    if (!t) return;
    target = t; fired = false; sx = e.clientX; sy = e.clientY;
    t.classList.add('pressing');
    timer = setTimeout(() => {
      fired = true;
      if (target) target.classList.remove('pressing');
      const t2 = target;
      target = null;
      onLong(t2);
    }, 520);
  });
  root.addEventListener('pointermove', (e) => {
    if (target && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) cancel();
  });
  root.addEventListener('pointerup', () => {
    const t = target;
    cancel();
    if (t && !fired) onTap(t);
  });
  root.addEventListener('pointercancel', cancel);
  root.addEventListener('contextmenu', (e) => { if (e.target.closest(selector)) e.preventDefault(); });
}

/* ================= Ekrany ================= */
const Screens = {};

/* ---------- Ekran główny z zakładkami ---------- */
Screens.home = () => {
  const el = mk('screen-home');
  el.innerHTML = `
    <div class="tab-view" data-view="workouts"></div>
    <div class="tab-view" data-view="stats" hidden></div>
    <nav class="tabbar">
      <button class="tab" data-tab="workouts">${ICON.dumbbell}<span>Treningi</span></button>
      <button class="tab" data-tab="stats">${ICON.chart}<span>Statystyki</span></button>
    </nav>`;
  const views = { workouts: $('[data-view=workouts]', el), stats: $('[data-view=stats]', el) };

  function render() {
    if (state.tab === 'workouts') renderWorkouts(views.workouts);
    else renderStats(views.stats);
  }
  function show(tab) {
    state.tab = tab;
    for (const k in views) views[k].hidden = k !== tab;
    $$('.tab', el).forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    render();
  }

  $('.tabbar', el).addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (b && b.dataset.tab !== state.tab) show(b.dataset.tab);
  });

  // Zakładka Treningi
  views.workouts.addEventListener('click', (e) => {
    const a = e.target.closest('[data-action]');
    if (!a) return;
    const act = a.dataset.action;
    if (act === 'settings') Nav.push('settings');
    else if (act === 'new-workout') Nav.push('editor', {});
    else if (act === 'resume') { const s = activeSession(); if (s) resumeSession(s); }
  });
  bindLongPress(views.workouts, '.tile[data-id]',
    (t) => startWorkout(t.dataset.id),
    (t) => tileMenu(t.dataset.id));

  // Zakładka Statystyki
  views.stats.addEventListener('click', (e) => {
    const a = e.target.closest('[data-action]');
    if (!a) return;
    if (a.dataset.action === 'settings') Nav.push('settings');
    else if (a.dataset.action === 'session') Nav.push('session', { id: a.dataset.id });
  });
  views.stats.addEventListener('change', (e) => {
    if (e.target.matches('[data-action=pick-ex]')) {
      state.statsExerciseId = e.target.value;
      renderStats(views.stats);
    }
  });

  const onResize = () => { if (state.tab === 'stats') drawStatsCharts(views.stats); };
  window.addEventListener('resize', onResize);

  show(state.tab);
  return { el, onResume: render, destroy() { window.removeEventListener('resize', onResize); } };
};

async function tileMenu(id) {
  const w = workoutById(id);
  if (!w) return;
  const choice = await sheet({
    title: w.name,
    actions: [
      { label: 'Rozpocznij', value: 'start' },
      { label: 'Edytuj', value: 'edit' },
      { label: 'Usuń trening', value: 'delete', style: 'danger' }
    ]
  });
  if (choice === 'start') startWorkout(id);
  else if (choice === 'edit') Nav.push('editor', { workoutId: id });
  else if (choice === 'delete') deleteWorkout(id);
}

async function deleteWorkout(id) {
  const w = workoutById(id);
  if (!w) return false;
  const ok = await confirmSheet(`Usunąć „${w.name}”?`, 'Historia wykonanych sesji zostanie zachowana.', 'Usuń trening');
  if (!ok) return false;
  await DB.del('workouts', id);
  state.workouts = state.workouts.filter((x) => x.id !== id);
  const top = Nav.top();
  if (top && top.onResume) top.onResume();
  toast('Trening usunięty');
  return true;
}

function renderWorkouts(c) {
  const act = activeSession();
  let resume = '';
  if (act) {
    const idx = Math.min(act.currentIndex + 1, act.exerciseIds.length);
    const where = act.currentIndex >= act.exerciseIds.length ? 'ocena' : `ćwiczenie ${idx}/${act.exerciseIds.length}`;
    resume = `
      <button class="resume" data-action="resume" style="${colorVars(act.workoutColor)}">
        <span class="chip">${esc(act.workoutIcon)}</span>
        <span class="grow"><b>Niedokończony trening</b><small>${esc(act.workoutName)} · ${where} · ${fmtTime(act.startedAt)}</small></span>
        <span class="pill">Wznów</span>
      </button>`;
  }
  const tiles = state.workouts.length
    ? `<div class="tiles">${state.workouts.map((w) => tileHtml(w)).join('')}</div>`
    : `<div class="empty"><div class="empty-icon">🏋️</div><b>Brak treningów</b>Utwórz pierwszy trening i dodaj do niego ćwiczenia.</div>`;
  c.innerHTML = `
    <header class="bar">
      <h1 class="title">Treningi</h1>
      <button class="icon-btn" data-action="settings" aria-label="Ustawienia">${ICON.settings}</button>
    </header>
    <div class="scroll">
      ${resume}
      ${tiles}
      <button class="btn btn-dashed btn-block" data-action="new-workout">＋ Nowy trening</button>
      ${state.workouts.length ? '<p class="hint">Przytrzymaj kafelek, aby edytować lub usunąć trening.</p>' : ''}
    </div>`;
}

/* ---------- Statystyki ---------- */
function exerciseSeries(exId) {
  const sessions = doneSessions().reverse(); // chronologicznie
  const weight = [], volume = [];
  let tech = 0, total = 0, best = 0, count = 0;
  for (const s of sessions) {
    const es = doneEntries(s).filter((e) => e.exerciseId === exId);
    if (!es.length) continue;
    count++;
    const maxW = Math.max(...es.map((e) => e.weight || 0));
    best = Math.max(best, maxW);
    weight.push({ x: s.startedAt, y: maxW });
    volume.push({ x: s.startedAt, y: es.reduce((a, e) => a + entryVolume(e), 0) });
    tech += es.filter((e) => e.technicalFailure).length;
    total += es.filter((e) => e.totalFailure).length;
  }
  return { weight, volume, tech, total, best, count };
}

function renderStats(c) {
  const done = doneSessions();
  const now = new Date();
  const weekStart = startOfWeek(now);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const week = done.filter((s) => s.startedAt >= weekStart).length;
  const month = done.filter((s) => s.startedAt >= monthStart).length;
  const rated = done.filter((s) => s.rating);
  const avg = rated.length ? rated.reduce((a, s) => a + s.rating, 0) / rated.length : null;

  const usedIds = new Set();
  done.forEach((s) => doneEntries(s).forEach((e) => usedIds.add(e.exerciseId)));
  const exList = state.exercises.filter((e) => usedIds.has(e.id))
    .sort((a, b) => a.name.localeCompare(b.name, 'pl'));
  if (!exList.some((e) => e.id === state.statsExerciseId)) state.statsExerciseId = exList[0] ? exList[0].id : null;

  let progress;
  if (exList.length) {
    const ser = exerciseSeries(state.statsExerciseId);
    progress = `
      <select class="select" data-action="pick-ex" aria-label="Wybierz ćwiczenie">
        ${exList.map((e) => `<option value="${e.id}" ${e.id === state.statsExerciseId ? 'selected' : ''}>${esc(e.icon)}  ${esc(e.name)}</option>`).join('')}
      </select>
      <div class="mini-stats">
        <div class="mini-stat"><b>${fmtNum(ser.best)} kg</b><span>Rekord ciężaru</span></div>
        <div class="mini-stat"><b>${ser.count}</b><span>${plural(ser.count, 'Sesja', 'Sesje', 'Sesji')}</span></div>
        <div class="mini-stat warn"><b>${ser.tech}</b><span>Upadki techniczne</span></div>
        <div class="mini-stat danger"><b>${ser.total}</b><span>Upadki całkowite</span></div>
      </div>
      <div class="chart-card">
        <div class="chart-head"><span>Ciężar</span><small>maks. kg w sesji</small></div>
        <canvas class="chart" data-chart="weight"></canvas>
      </div>
      <div class="chart-card">
        <div class="chart-head"><span>Objętość</span><small>serie × powt. × kg</small></div>
        <canvas class="chart" data-chart="volume"></canvas>
      </div>`;
  } else {
    progress = '<p class="muted" style="padding:0 4px">Ukończ pierwszy trening, aby zobaczyć wykresy progresu.</p>';
  }

  const history = done.length
    ? done.map((s) => `
        <button class="list-row" data-action="session" data-id="${s.id}">
          <span class="chip" style="${colorVars(s.workoutColor)}">${esc(s.workoutIcon)}</span>
          <span class="grow">
            <b>${esc(s.workoutName)}</b>
            <small>${fmtDate(s.startedAt)} · ${fmtDuration((s.endedAt || s.startedAt) - s.startedAt)}</small>
          </span>
          ${s.rating ? `<span class="stars-sm">${starsText(s.rating)}</span>` : ''}
        </button>`).join('')
    : '<p class="muted" style="padding:0 4px">Brak zapisanych sesji.</p>';

  c.innerHTML = `
    <header class="bar">
      <h1 class="title">Statystyki</h1>
      <button class="icon-btn" data-action="settings" aria-label="Ustawienia">${ICON.settings}</button>
    </header>
    <div class="scroll">
      <div class="stat-grid">
        <div class="stat"><span class="stat-value">${week}</span><span class="stat-label">W tym tygodniu</span></div>
        <div class="stat"><span class="stat-value">${month}</span><span class="stat-label">W tym miesiącu</span></div>
        <div class="stat"><span class="stat-value">${done.length}</span><span class="stat-label">Łącznie</span></div>
        <div class="stat"><span class="stat-value">${avg ? nf.format(Math.round(avg * 10) / 10) : '–'} <span class="star-i">★</span></span><span class="stat-label">Średnia ocena</span></div>
      </div>
      <h2 class="section-title">Progres ćwiczenia</h2>
      ${progress}
      <h2 class="section-title">Historia</h2>
      ${history}
    </div>`;
  requestAnimationFrame(() => drawStatsCharts(c));
}

function drawStatsCharts(c) {
  const exId = state.statsExerciseId;
  if (!exId) return;
  const ex = exById(exId);
  const ser = exerciseSeries(exId);
  const wc = $('[data-chart=weight]', c);
  const vc = $('[data-chart=volume]', c);
  if (wc) LineChart.draw(wc, ser.weight, { color: ex && ex.color !== '#8B8D98' ? ex.color : undefined, format: (v) => nf.format(v) });
  if (vc) LineChart.draw(vc, ser.volume, { format: (v) => (v >= 10000 ? nfCompact.format(v) : nf.format(v)) });
}

/* ---------- Edytor treningu ---------- */
Screens.editor = ({ workoutId }) => {
  const orig = workoutId ? workoutById(workoutId) : null;
  const d = orig ? clone(orig) : {
    id: uid(), name: '', icon: '💪', color: COLORS[7], exerciseIds: [],
    createdAt: Date.now(), order: state.workouts.length
  };
  const startJson = JSON.stringify(d);
  const el = mk('screen-editor');
  el.innerHTML = `
    <header class="bar bar-nav">
      <button class="text-btn" data-action="cancel">Anuluj</button>
      <h1 class="bar-title">${orig ? 'Edytuj trening' : 'Nowy trening'}</h1>
      <button class="text-btn right accent" data-action="save">Zapisz</button>
    </header>
    <div class="scroll">
      <div class="preview-slot"></div>
      <label class="label" for="w-name">Nazwa</label>
      <input id="w-name" class="input" maxlength="40" placeholder="np. Trening A – góra" value="${esc(d.name)}" autocomplete="off" enterkeyhint="done">
      <div class="label">Ikona</div>
      ${emojiGridHtml(d.icon)}
      <div class="label">Kolor</div>
      ${colorGridHtml(d.color)}
      <div class="label">Ćwiczenia <span class="ex-count"></span></div>
      <div class="ex-list"></div>
      <button class="btn btn-dashed btn-block" data-action="add-ex">＋ Dodaj ćwiczenie</button>
      ${orig ? '<button class="btn btn-danger btn-block" data-action="delete" style="margin-top:32px">Usuń trening</button>' : ''}
    </div>`;

  const nameInput = $('#w-name', el);
  const renderPreview = () => { $('.preview-slot', el).innerHTML = tileHtml(d, true); };
  const renderList = () => {
    d.exerciseIds = d.exerciseIds.filter(exById);
    const list = $('.ex-list', el);
    $('.ex-count', el).textContent = d.exerciseIds.length ? `(${d.exerciseIds.length})` : '';
    list.innerHTML = d.exerciseIds.length
      ? d.exerciseIds.map((id, i) => {
          const ex = exById(id);
          return `<div class="row">
            <button class="row-main" data-action="edit-ex" data-id="${id}">
              <span class="row-num">${i + 1}</span>
              <span class="chip" style="${colorVars(ex.color)}">${esc(ex.icon)}</span>
              <span class="row-name">${esc(ex.name)}</span>
            </button>
            <button class="mini" data-action="up" data-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="W górę">↑</button>
            <button class="mini" data-action="down" data-i="${i}" ${i === d.exerciseIds.length - 1 ? 'disabled' : ''} aria-label="W dół">↓</button>
            <button class="mini danger" data-action="remove" data-i="${i}" aria-label="Usuń z treningu">✕</button>
          </div>`;
        }).join('')
      : '<p class="muted" style="padding:4px 4px 0">Brak ćwiczeń – dodaj pierwsze z biblioteki.</p>';
    renderPreview();
  };

  nameInput.addEventListener('input', () => { d.name = nameInput.value; renderPreview(); });
  nameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') nameInput.blur(); });
  bindPickers(el, d, renderPreview);

  el.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-action]');
    if (!a) return;
    const act = a.dataset.action;
    const i = +a.dataset.i;
    if (act === 'up' && i > 0) {
      [d.exerciseIds[i - 1], d.exerciseIds[i]] = [d.exerciseIds[i], d.exerciseIds[i - 1]];
      renderList();
    } else if (act === 'down' && i < d.exerciseIds.length - 1) {
      [d.exerciseIds[i + 1], d.exerciseIds[i]] = [d.exerciseIds[i], d.exerciseIds[i + 1]];
      renderList();
    } else if (act === 'remove') {
      d.exerciseIds.splice(i, 1);
      renderList();
    } else if (act === 'add-ex') {
      Nav.push('library', { selected: d.exerciseIds });
    } else if (act === 'edit-ex') {
      Nav.push('exerciseForm', { exerciseId: a.dataset.id });
    } else if (act === 'cancel') {
      if (JSON.stringify(d) !== startJson &&
          !(await confirmSheet('Odrzucić zmiany?', 'Niezapisane zmiany zostaną utracone.', 'Odrzuć zmiany'))) return;
      Nav.pop();
    } else if (act === 'delete') {
      if (await deleteWorkout(d.id)) Nav.pop();
    } else if (act === 'save') {
      d.name = nameInput.value.trim();
      if (!d.name) { toast('Podaj nazwę treningu'); nameInput.focus(); return; }
      try {
        await DB.put('workouts', d);
        const idx = state.workouts.findIndex((w) => w.id === d.id);
        if (idx >= 0) state.workouts[idx] = d; else state.workouts.push(d);
        Nav.pop();
        toast('Trening zapisany');
      } catch (err) { reportErr(err); }
    }
  });

  renderList();
  return { el, onResume: renderList };
};

/* ---------- Biblioteka ćwiczeń ---------- */
Screens.library = ({ selected }) => {
  const el = mk('screen-library');
  el.innerHTML = `
    <header class="bar bar-nav">
      <button class="text-btn" data-action="back">‹ Wróć</button>
      <h1 class="bar-title">Biblioteka ćwiczeń</h1>
      <button class="text-btn right accent" data-action="back">Gotowe</button>
    </header>
    <div class="scroll">
      <button class="btn btn-primary btn-block" data-action="new" style="margin-top:8px">＋ Nowe ćwiczenie</button>
      <input class="input" type="search" placeholder="Szukaj ćwiczenia…" style="margin:12px 0" autocomplete="off" enterkeyhint="search">
      <div class="lib-list"></div>
      <p class="hint">Dotknij, aby dodać lub usunąć z treningu. ✎ – edycja ćwiczenia.</p>
    </div>`;
  const search = $('input[type=search]', el);
  const render = () => {
    const q = search.value.trim().toLowerCase();
    const list = state.exercises
      .filter((e) => !q || e.name.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name, 'pl'));
    $('.lib-list', el).innerHTML = list.length
      ? list.map((ex) => {
          const added = selected.includes(ex.id);
          return `<div class="row ${added ? 'added' : ''}">
            <button class="row-main" data-action="toggle" data-id="${ex.id}">
              <span class="chip" style="${colorVars(ex.color)}">${esc(ex.icon)}</span>
              <span class="row-name">${esc(ex.name)}</span>
              <span class="check-tag">✓</span>
            </button>
            <button class="mini" data-action="edit" data-id="${ex.id}" aria-label="Edytuj ćwiczenie">✎</button>
          </div>`;
        }).join('')
      : `<p class="muted" style="padding:4px">${q ? 'Nic nie znaleziono.' : 'Biblioteka jest pusta.'}</p>`;
  };
  search.addEventListener('input', render);
  search.addEventListener('keydown', (e) => { if (e.key === 'Enter') search.blur(); });
  el.addEventListener('click', (e) => {
    const a = e.target.closest('[data-action]');
    if (!a) return;
    const act = a.dataset.action;
    if (act === 'back') Nav.pop();
    else if (act === 'new') {
      Nav.push('exerciseForm', { onSaved: (ex) => { if (!selected.includes(ex.id)) selected.push(ex.id); } });
    } else if (act === 'edit') {
      Nav.push('exerciseForm', { exerciseId: a.dataset.id });
    } else if (act === 'toggle') {
      const id = a.dataset.id;
      const i = selected.indexOf(id);
      if (i >= 0) selected.splice(i, 1); else selected.push(id);
      render();
    }
  });
  render();
  return { el, onResume: render };
};

/* ---------- Formularz ćwiczenia ---------- */
Screens.exerciseForm = ({ exerciseId, onSaved }) => {
  const orig = exerciseId ? exById(exerciseId) : null;
  const d = orig ? clone(orig) : { id: uid(), name: '', icon: '🏋️', color: COLORS[6], createdAt: Date.now() };
  const el = mk('screen-exform');
  el.innerHTML = `
    <header class="bar bar-nav">
      <button class="text-btn" data-action="cancel">Anuluj</button>
      <h1 class="bar-title">${orig ? 'Edytuj ćwiczenie' : 'Nowe ćwiczenie'}</h1>
      <button class="text-btn right accent" data-action="save">Zapisz</button>
    </header>
    <div class="scroll">
      <div class="row" style="margin-top:12px;padding:12px"><span class="chip preview-chip"></span><span class="row-name preview-name"></span></div>
      <label class="label" for="e-name">Nazwa</label>
      <input id="e-name" class="input" maxlength="40" placeholder="np. Przysiad ze sztangą" value="${esc(d.name)}" autocomplete="off" enterkeyhint="done">
      <div class="label">Ikona</div>
      ${emojiGridHtml(d.icon)}
      <div class="label">Kolor</div>
      ${colorGridHtml(d.color)}
      ${orig ? '<button class="btn btn-danger btn-block" data-action="delete" style="margin-top:32px">Usuń z biblioteki</button>' : ''}
    </div>`;
  const nameInput = $('#e-name', el);
  const renderPreview = () => {
    const chip = $('.preview-chip', el);
    chip.setAttribute('style', colorVars(d.color));
    chip.textContent = d.icon;
    $('.preview-name', el).textContent = d.name || 'Nazwa ćwiczenia';
  };
  nameInput.addEventListener('input', () => { d.name = nameInput.value; renderPreview(); });
  nameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') nameInput.blur(); });
  bindPickers(el, d, renderPreview);

  el.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-action]');
    if (!a) return;
    const act = a.dataset.action;
    if (act === 'cancel') Nav.pop();
    else if (act === 'save') {
      d.name = nameInput.value.trim();
      if (!d.name) { toast('Podaj nazwę ćwiczenia'); nameInput.focus(); return; }
      const dup = state.exercises.find((x) => x.id !== d.id && x.name.toLowerCase() === d.name.toLowerCase());
      if (dup) { toast('Takie ćwiczenie już istnieje'); return; }
      try {
        await DB.put('exercises', d);
        const i = state.exercises.findIndex((x) => x.id === d.id);
        if (i >= 0) state.exercises[i] = d; else state.exercises.push(d);
        if (onSaved) onSaved(d);
        Nav.pop();
      } catch (err) { reportErr(err); }
    } else if (act === 'delete') {
      const used = state.sessions.some((s) => (s.entries || []).some((en) => en && en.exerciseId === d.id) || (s.status === 'active' && s.exerciseIds.includes(d.id)));
      if (used) {
        await sheet({ title: 'Nie można usunąć', message: 'To ćwiczenie ma zapisaną historię. Możesz je usunąć z treningu, ale nie z biblioteki.', actions: [], cancelLabel: 'OK' });
        return;
      }
      if (!(await confirmSheet(`Usunąć „${d.name}”?`, 'Ćwiczenie zniknie też ze wszystkich treningów.', 'Usuń ćwiczenie'))) return;
      const affected = state.workouts.filter((w) => w.exerciseIds.includes(d.id));
      affected.forEach((w) => { w.exerciseIds = w.exerciseIds.filter((x) => x !== d.id); });
      await DB.putMany('workouts', affected);
      await DB.del('exercises', d.id);
      state.exercises = state.exercises.filter((x) => x.id !== d.id);
      Nav.pop();
      toast('Ćwiczenie usunięte');
    }
  });
  renderPreview();
  return { el };
};

/* ---------- Ekran ćwiczenia w trakcie treningu ---------- */
Screens.exercise = ({ sessionId }) => {
  const s = sessionById(sessionId);
  const el = mk('screen-exercise');
  if (!s) { setTimeout(() => Nav.reset('home')); return { el }; }

  const i = s.currentIndex;
  const total = s.exerciseIds.length;
  const exId = s.exerciseIds[i];
  const ex = exById(exId) || { name: '(usunięte ćwiczenie)', icon: '❔', color: '#8B8D98' };
  const prev = lastEntryFor(exId, s.id);
  let entry = s.entries[i];
  if (!entry || entry.exerciseId !== exId) {
    entry = {
      exerciseId: exId,
      sets: prev ? prev.sets : 3,
      reps: prev ? prev.reps : 10,
      repsPerSet: prev && setReps(prev) ? [...prev.repsPerSet] : null,
      weight: prev ? prev.weight : 0,
      weightPerSet: prev && perSet(prev, 'weight') ? [...prev.weightPerSet] : null,
      technicalFailure: false,
      totalFailure: false,
      done: false
    };
    s.entries[i] = entry;
    saveSessionSoon(s);
  }
  const isLast = i === total - 1;

  // idx != null → pole konkretnej serii (entry.repsPerSet[idx] / entry.weightPerSet[idx])
  const getV = (key, idx) => (idx == null ? entry[key] : entry[PER[key]][idx]);
  const setV = (key, idx, v) => {
    if (idx == null) entry[key] = v;
    else { entry[PER[key]][idx] = v; entry[key] = Math.max(...entry[PER[key]]); }
  };
  const field = (key, label, idx = null) => {
    const id = idx == null ? `f-${key}` : `f-${key}-${idx}`;
    const ia = idx == null ? '' : ` data-idx="${idx}"`;
    return `
    <div class="field">
      <label for="${id}">${label}</label>
      <div class="stepper">
        <button class="step" data-step="-1" data-key="${key}"${ia} aria-label="${label}: zmniejsz">−</button>
        <input id="${id}" class="num" type="text" inputmode="decimal" data-key="${key}"${ia} value="${fmtInput(getV(key, idx))}" autocomplete="off" enterkeyhint="done">
        <button class="step" data-step="1" data-key="${key}"${ia} aria-label="${label}: zwiększ">+</button>
      </div>
    </div>`;
  };
  const PS = {
    reps: { toggle: 'Różne powtórzenia w seriach', one: 'Powtórzenia', each: 'powtórzenia' },
    weight: { toggle: 'Różny ciężar w seriach', one: 'Ciężar (kg)', each: 'ciężar (kg)' }
  };
  const perHtml = (key) => `
      <label class="check perset">
        <input type="checkbox" data-perset="${key}" ${perSet(entry, key) ? 'checked' : ''}>
        <span class="check-box">✓</span><span>${PS[key].toggle}</span>
      </label>
      ${perSet(entry, key)
        ? entry[PER[key]].map((_, k) => field(key, `Seria ${k + 1} – ${PS[key].each}`, k)).join('')
        : field(key, PS[key].one)}`;
  // dopasuj długość list do liczby serii (nowe serie kopiują ostatnią wartość)
  const fitPerSet = () => {
    for (const key in PER) {
      const r = entry[PER[key]];
      if (!r || !r.length) continue;
      while (r.length < entry.sets) r.push(r[r.length - 1]);
      r.length = entry.sets;
      entry[key] = Math.max(...r);
      $(`#${key}-wrap`, el).innerHTML = perHtml(key);
    }
  };
  const renderPer = (key) => { $(`#${key}-wrap`, el).innerHTML = perHtml(key); };

  el.innerHTML = `
    <header class="ex-head" style="${colorVars(ex.color)}">
      <div class="ex-head-top">
        <button class="icon-btn" data-action="abort" aria-label="Przerwij trening">✕</button>
        <span class="counter">${i + 1}/${total}</span>
      </div>
      <div class="progress">${s.exerciseIds.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>
      <div class="ex-title"><span class="ex-icon">${esc(ex.icon)}</span><h1>${esc(ex.name)}</h1></div>
      <div class="ex-sub">${prev
        ? `Poprzednio: ${setsText(prev)} · ${fmtShortDate(prev.date)}`
        : 'Pierwszy raz – powodzenia! 💪'}</div>
    </header>
    <div class="scroll ex-body">
      ${field('sets', 'Serie')}
      <div id="reps-wrap">${perHtml('reps')}</div>
      <div id="weight-wrap">${perHtml('weight')}</div>
      <label class="check">
        <input type="checkbox" data-flag="technicalFailure" ${entry.technicalFailure ? 'checked' : ''}>
        <span class="check-box">✓</span><span>Upadek techniczny</span>
      </label>
      <label class="check total">
        <input type="checkbox" data-flag="totalFailure" ${entry.totalFailure ? 'checked' : ''}>
        <span class="check-box">✓</span><span>Upadek całkowity</span>
      </label>
    </div>
    <footer class="foot">
      <div class="row2">
        <button class="btn btn-ghost" data-action="back" ${i === 0 ? 'disabled' : ''}>‹ Wstecz</button>
        <button class="btn btn-ghost" data-action="skip">Pomiń ›</button>
      </div>
      <button class="btn btn-next" data-action="next">${isLast ? 'ZAKOŃCZ ✓' : 'DALEJ ›'}</button>
    </footer>`;

  const clampVal = (key, v) => {
    v = Math.max(MINS[key], v);
    return key === 'weight' ? round2(v) : Math.round(v);
  };

  el.addEventListener('input', (e) => {
    const inp = e.target.closest('.num');
    if (!inp) return;
    const v = parseNum(inp.value);
    if (Number.isNaN(v)) return;
    const key = inp.dataset.key;
    setV(key, inp.dataset.idx ?? null, clampVal(key, v));
    if (key === 'sets') fitPerSet();
    saveSessionSoon(s);
  });
  el.addEventListener('focusout', (e) => {
    const inp = e.target.closest('.num');
    if (inp) inp.value = fmtInput(getV(inp.dataset.key, inp.dataset.idx ?? null));
  });
  el.addEventListener('focusin', (e) => {
    const inp = e.target.closest('.num');
    if (inp) setTimeout(() => inp.select(), 0);
  });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.closest('.num')) e.target.blur();
  });
  el.addEventListener('change', (e) => {
    const cb = e.target.closest('[data-flag]');
    if (cb) { entry[cb.dataset.flag] = cb.checked; saveSessionSoon(s); return; }
    const ps = e.target.closest('[data-perset]');
    if (ps) {
      const key = ps.dataset.perset, pk = PER[key];
      if (ps.checked) entry[pk] = Array(entry.sets).fill(entry[key]);
      else { if (entry[pk]) entry[key] = entry[pk][0]; entry[pk] = null; }
      renderPer(key);
      saveSessionSoon(s);
    }
  });

  const go = async (dir) => {
    if (document.activeElement) document.activeElement.blur();
    if (dir === 'back') {
      s.currentIndex = i - 1;
      await saveSession(s);
      Nav.replace('exercise', { sessionId }, 'back');
      return;
    }
    entry.done = dir === 'next';
    s.currentIndex = i + 1;
    await saveSession(s);
    Nav.replace(isLast ? 'rating' : 'exercise', { sessionId }, 'forward');
  };

  el.addEventListener('click', (e) => {
    const st = e.target.closest('[data-step]');
    if (st) {
      const key = st.dataset.key;
      const idx = st.dataset.idx ?? null;
      setV(key, idx, clampVal(key, (getV(key, idx) || 0) + STEPS[key] * +st.dataset.step));
      $(idx == null ? `#f-${key}` : `#f-${key}-${idx}`, el).value = fmtInput(getV(key, idx));
      if (key === 'sets') fitPerSet();
      saveSessionSoon(s);
      return;
    }
    const a = e.target.closest('[data-action]');
    if (!a) return;
    const act = a.dataset.action;
    if (act === 'abort') abortMenu(s);
    else if (act === 'next' || act === 'skip' || act === 'back') go(act);
  });

  return { el };
};

/* ---------- Ocena treningu ---------- */
Screens.rating = ({ sessionId }) => {
  const s = sessionById(sessionId);
  const el = mk('screen-rating');
  if (!s) { setTimeout(() => Nav.reset('home')); return { el }; }

  const entries = doneEntries(s);
  const vol = entries.reduce((a, e) => a + entryVolume(e), 0);
  const fails = entries.filter((e) => e.technicalFailure || e.totalFailure).length;

  el.innerHTML = `
    <header class="ex-head" style="${colorVars(s.workoutColor)}">
      <div class="ex-head-top">
        <button class="icon-btn" data-action="back" aria-label="Wróć do ostatniego ćwiczenia">‹</button>
        <span class="counter">✓</span>
      </div>
      <div class="ex-title" style="margin-top:12px"><span class="ex-icon">${esc(s.workoutIcon)}</span><h1>Oceń swój trening</h1></div>
      <div class="ex-sub">${esc(s.workoutName)}</div>
    </header>
    <div class="scroll">
      <div class="stars" role="radiogroup" aria-label="Ocena">
        ${[1, 2, 3, 4, 5].map((n) => `<button class="star" data-n="${n}" role="radio" aria-label="${n} z 5">★</button>`).join('')}
      </div>
      <p class="rating-label"></p>
      <div class="summary">
        <div class="stat"><span class="stat-value">${fmtDuration(Date.now() - s.startedAt)}</span><span class="stat-label">Czas</span></div>
        <div class="stat"><span class="stat-value">${entries.length}/${s.exerciseIds.length}</span><span class="stat-label">Wykonane ćwiczenia</span></div>
        <div class="stat"><span class="stat-value">${vol >= 100000 ? nfCompact.format(vol) : fmtNum(vol)}</span><span class="stat-label">Objętość (kg)</span></div>
        <div class="stat"><span class="stat-value">${fails}</span><span class="stat-label">Ćwiczenia z upadkiem</span></div>
      </div>
    </div>
    <footer class="foot">
      <button class="btn btn-next" data-action="save">ZAPISZ</button>
    </footer>`;

  const paint = () => {
    $$('.star', el).forEach((b) => {
      const on = +b.dataset.n <= (s.rating || 0);
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', String(+b.dataset.n === s.rating));
    });
    $('.rating-label', el).textContent = s.rating ? RATING_LABELS[s.rating] : 'Dotknij gwiazdki';
    $('[data-action=save]', el).disabled = !s.rating;
  };

  el.addEventListener('click', async (e) => {
    const star = e.target.closest('.star');
    if (star) {
      s.rating = +star.dataset.n;
      star.classList.remove('pop'); void star.offsetWidth; star.classList.add('pop');
      paint();
      saveSessionSoon(s);
      return;
    }
    const a = e.target.closest('[data-action]');
    if (!a) return;
    if (a.dataset.action === 'back') {
      s.currentIndex = s.exerciseIds.length - 1;
      await saveSession(s);
      Nav.replace('exercise', { sessionId }, 'back');
    } else if (a.dataset.action === 'save') {
      if (!s.rating) return;
      try {
        await finalizeSession(s, s.rating);
        Nav.reset('home');
        toast('Trening zapisany 💪');
      } catch (err) { reportErr(err); }
    }
  });
  paint();
  return { el };
};

/* ---------- Szczegóły sesji ---------- */
Screens.session = ({ id }) => {
  const s = sessionById(id);
  const el = mk('screen-session');
  if (!s) { setTimeout(() => Nav.pop()); return { el }; }
  const entries = doneEntries(s);
  const vol = entries.reduce((a, e) => a + entryVolume(e), 0);

  el.innerHTML = `
    <header class="bar bar-nav">
      <button class="text-btn" data-action="back">‹ Wróć</button>
      <h1 class="bar-title">Szczegóły treningu</h1>
      <span></span>
    </header>
    <div class="scroll">
      <div class="hero" style="${colorVars(s.workoutColor)}">
        <div class="hero-top">
          <span class="ex-icon">${esc(s.workoutIcon)}</span>
          <div><h2>${esc(s.workoutName)}</h2><p>${fmtDate(s.startedAt)}</p></div>
        </div>
        <p style="margin-top:10px">${fmtTime(s.startedAt)}–${fmtTime(s.endedAt || s.startedAt)} · ${fmtDuration((s.endedAt || s.startedAt) - s.startedAt)}</p>
        <div class="stars">${[1, 2, 3, 4, 5].map((n) => `<button class="star" data-n="${n}" aria-label="Ocena ${n} z 5">★</button>`).join('')}</div>
      </div>
      <div class="mini-stats">
        <div class="mini-stat"><b>${entries.length}</b><span>${plural(entries.length, 'Ćwiczenie', 'Ćwiczenia', 'Ćwiczeń')}</span></div>
        <div class="mini-stat"><b>${vol >= 100000 ? nfCompact.format(vol) : fmtNum(vol)}</b><span>Objętość (kg)</span></div>
      </div>
      <h2 class="section-title">Ćwiczenia</h2>
      ${entries.length ? entries.map((e) => {
        const ex = exById(e.exerciseId) || { name: '(usunięte ćwiczenie)', icon: '❔', color: '#8B8D98' };
        return `<div class="entry">
          <div class="entry-top"><span class="chip" style="${colorVars(ex.color)}">${esc(ex.icon)}</span><span class="row-name">${esc(ex.name)}</span></div>
          <div class="entry-line">${setsText(e)}</div>
          <div class="entry-sub">${e.sets} ${plural(e.sets, 'seria', 'serie', 'serii')} · ${setReps(e) ? `${totalReps(e)} powt. łącznie` : `${e.reps} powt.`} · objętość ${fmtNum(entryVolume(e))} kg</div>
          ${e.technicalFailure ? '<span class="badge">Upadek techniczny</span>' : ''}
          ${e.totalFailure ? '<span class="badge total">Upadek całkowity</span>' : ''}
        </div>`;
      }).join('') : '<p class="muted" style="padding:0 4px">Brak wykonanych ćwiczeń.</p>'}
      <button class="btn btn-danger btn-block" data-action="delete" style="margin-top:28px">Usuń tę sesję</button>
    </div>`;

  const paint = () => $$('.star', el).forEach((b) => b.classList.toggle('on', +b.dataset.n <= (s.rating || 0)));
  el.addEventListener('click', async (e) => {
    const star = e.target.closest('.star');
    if (star) {
      s.rating = +star.dataset.n;
      paint();
      saveSession(s).catch(reportErr);
      return;
    }
    const a = e.target.closest('[data-action]');
    if (!a) return;
    if (a.dataset.action === 'back') Nav.pop();
    else if (a.dataset.action === 'delete') {
      if (await confirmSheet('Usunąć tę sesję?', 'Tej operacji nie można cofnąć.', 'Usuń sesję')) {
        await deleteSession(s.id);
        Nav.pop();
        toast('Sesja usunięta');
      }
    }
  });
  paint();
  return { el };
};

/* ---------- Ustawienia ---------- */
Screens.settings = () => {
  const el = mk('screen-settings');
  const render = () => {
    const done = state.sessions.filter((s) => s.status === 'done').length;
    $('.scroll', el).innerHTML = `
      <h2 class="section-title" style="margin-top:12px">Kopia zapasowa</h2>
      <div class="card">
        <p>Zapisz wszystkie dane (${state.workouts.length} ${plural(state.workouts.length, 'trening', 'treningi', 'treningów')},
          ${state.exercises.length} ${plural(state.exercises.length, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')},
          ${done} ${plural(done, 'sesja', 'sesje', 'sesji')}) do pliku JSON – np. w aplikacji Pliki lub iCloud Drive.</p>
        <button class="btn btn-primary btn-block" data-action="export">Eksportuj dane (JSON)</button>
        <button class="btn btn-block" data-action="import">Importuj z pliku</button>
        <input type="file" accept="application/json,.json" hidden>
      </div>
      <h2 class="section-title">Strefa niebezpieczna</h2>
      <div class="card">
        <p>Usuwa wszystkie treningi, ćwiczenia i historię z tego urządzenia.</p>
        <button class="btn btn-danger btn-block" data-action="wipe">Usuń wszystkie dane</button>
      </div>
      <p class="hint" style="margin-top:28px">Trening · wersja 1.0 · dane przechowywane tylko na tym urządzeniu</p>`;
  };
  el.innerHTML = `
    <header class="bar bar-nav">
      <button class="text-btn" data-action="back">‹ Wróć</button>
      <h1 class="bar-title">Ustawienia</h1>
      <span></span>
    </header>
    <div class="scroll"></div>`;
  render();

  el.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-action]');
    if (!a) return;
    const act = a.dataset.action;
    if (act === 'back') Nav.pop();
    else if (act === 'export') exportData();
    else if (act === 'import') $('input[type=file]', el).click();
    else if (act === 'wipe') {
      if (!(await confirmSheet('Usunąć wszystkie dane?', 'Tej operacji nie można cofnąć. Najpierw zrób eksport.', 'Usuń wszystko'))) return;
      await DB.clearAll();
      pendingSaves.clear();
      state.exercises = []; state.workouts = []; state.sessions = [];
      Nav.reset('home');
      toast('Dane usunięte');
    }
  });
  el.addEventListener('change', async (e) => {
    const input = e.target.closest('input[type=file]');
    if (!input || !input.files[0]) return;
    const file = input.files[0];
    input.value = '';
    await importData(file);
    render();
  });
  return { el, onResume: render };
};

async function exportData() {
  try {
    await flushSaves();
    const data = await DB.exportAll();
    const json = JSON.stringify(data, null, 2);
    const d = new Date();
    const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const name = `trening-kopia-${ymd}.json`;
    const file = new File([json], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Kopia treningów' });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    toast('Plik kopii zapisany');
  } catch (err) {
    console.error(err);
    toast('Nie udało się wyeksportować danych');
  }
}

function validateBackup(d) {
  if (!d || typeof d !== 'object') throw new Error('bad');
  for (const k of ['exercises', 'workouts', 'sessions']) {
    if (!Array.isArray(d[k]) || d[k].some((o) => !o || typeof o.id !== 'string')) throw new Error('bad');
  }
  d.workouts.forEach((w) => { if (!Array.isArray(w.exerciseIds)) w.exerciseIds = []; });
  d.sessions.forEach((s) => {
    if (!Array.isArray(s.entries)) s.entries = [];
    if (!Array.isArray(s.exerciseIds)) s.exerciseIds = s.entries.filter(Boolean).map((e) => e.exerciseId);
    if (!s.status) s.status = 'done';
  });
  return d;
}

async function importData(file) {
  let data;
  try {
    data = validateBackup(JSON.parse(await file.text()));
  } catch {
    toast('To nie jest prawidłowy plik kopii');
    return;
  }
  const ok = await confirmSheet(
    'Zastąpić wszystkie dane?',
    `Plik zawiera: ${data.workouts.length} tren., ${data.exercises.length} ćw., ${data.sessions.length} sesji. Obecne dane zostaną zastąpione.`,
    'Importuj i zastąp'
  );
  if (!ok) return;
  try {
    pendingSaves.forEach(({ t }) => clearTimeout(t));
    pendingSaves.clear();
    await DB.importAll(data);
    await loadAll();
    toast('Dane zaimportowane ✓');
  } catch (err) {
    console.error(err);
    toast('Import nie powiódł się');
  }
}

/* ================= Start ================= */
document.addEventListener('gesturestart', (e) => e.preventDefault()); // blokada pinch-zoom (iOS)

async function init() {
  Nav.host = $('#app');
  try {
    await loadAll();
    if (!state.exercises.length && !(await DB.getMeta('seeded'))) {
      const seeded = SEED_EXERCISES.map(([name, icon, ci], i) => ({ id: uid(), name, icon, color: COLORS[ci], createdAt: Date.now() + i }));
      await DB.putMany('exercises', seeded);
      await DB.setMeta('seeded', true);
      state.exercises = seeded;
    }
  } catch (err) {
    console.error(err);
    $('#app').innerHTML = '<div class="empty" style="padding-top:30vh"><div class="empty-icon">⚠️</div><b>Nie można otworzyć bazy danych</b>Sprawdź, czy przeglądarka nie działa w trybie prywatnym.</div>';
    return;
  }
  Nav.reset('home');

  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('SW', e));
  }
}

init();
