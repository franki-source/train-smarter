// Programm-Modus: führt Schritt für Schritt durch ein Rücken-/Core-Programm.
// Arbeit und Pause wechseln sich ab, Zeitübungen laufen von selbst, Wiederholungsübungen werden abgehakt.
import { state, save, uid } from "./store.js";
import { getEx, exName } from "./data.js";
import { getProgram, buildSteps } from "./library.js";
import { h, mediaHtml } from "./ui.js";

const el = document.getElementById("player");
const $ = (s) => el.querySelector(s);
let ctx = null, steps = [], prog = null, ticker = null, audio = null;
let running = false, endAt = 0, leftMs = 0, totalMs = 0, lastBeep = null;

const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
const countdown = (ms) => mmss(Math.max(0, Math.ceil(ms / 1000)));

export const programRunning = () => !!state.run;

export function initPlayer(c) {
  ctx = c;
  document.addEventListener("click", onClick);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || el.hidden) return;
    ctx.keepAwake(true);
    if (running && endAt - Date.now() < -2000) endAt = Date.now() + 3000; // nach Sperrbildschirm nicht durchrauschen
  });
}

function beep(freq = 880, dur = 0.12) {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = freq; g.gain.value = 0.15;
    o.connect(g); g.connect(audio.destination);
    o.start(); o.stop(audio.currentTime + dur);
  } catch { /* kein Ton möglich */ }
}

export function startProgram(id) {
  if (state.run && !confirm("Es läuft schon ein Programm. Neu starten?")) return;
  state.run = { progId: id, i: 0, start: new Date().toISOString(), log: {} };
  save();
  openPlayer();
}
export const resumeProgram = () => openPlayer();

function openPlayer() {
  prog = getProgram(state.run?.progId);
  if (!prog) { state.run = null; save(); return; }
  steps = buildSteps(prog);
  try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.(); } catch { /* egal */ }
  el.hidden = false;
  document.body.style.overflow = "hidden";
  ctx.keepAwake(true);
  clearInterval(ticker);
  ticker = setInterval(tick, 200);
  enter(Math.min(state.run.i, steps.length - 1), false);
}

function closePlayer() {
  clearInterval(ticker);
  el.hidden = true;
  el.innerHTML = "";
  document.body.style.overflow = "";
  running = false;
  ctx.keepAwake(false);
}

function enter(i, auto) {
  if (i >= steps.length) { finish(); return; }
  state.run.i = i;
  save();
  const st = steps[i];
  lastBeep = null;
  if (st.type === "rest") { totalMs = leftMs = st.dur * 1000; running = true; endAt = Date.now() + leftMs; }
  else if (st.sec) { totalMs = leftMs = st.sec * 1000; running = !!auto; endAt = Date.now() + leftMs; }
  else running = false;
  render();
}

function tick() {
  if (el.hidden || !state.run) return;
  const st = steps[state.run.i];
  const elapsed = $("#pl-el");
  if (elapsed) elapsed.textContent = mmss((Date.now() - new Date(state.run.start)) / 1000);
  if (!st || !running) return;
  const left = endAt - Date.now();
  leftMs = left;
  const t = $("#pl-time");
  if (t) t.textContent = countdown(left);
  const bar = $("#pl-ring i");
  if (bar) bar.style.width = `${Math.min(100, Math.max(0, (1 - left / totalMs) * 100))}%`;
  const sec = Math.ceil(left / 1000);
  if (sec > 0 && sec <= 3 && sec !== lastBeep) { lastBeep = sec; beep(660, 0.08); }
  if (left <= 0) { beep(1000, 0.35); navigator.vibrate?.([200, 100, 200]); complete(); }
}

// ---- Reihenfolge ist frei: Übungen können übersprungen und später nachgeholt werden ----
const isDone = (idx) => !!state.run.log[idx];
const workIdx = (ei) => steps.reduce((a, s, k) => (s.type === "work" && s.ei === ei ? [...a, k] : a), []);
const exCount = () => (steps.find((s) => s.type === "work")?.total ?? 0);
const exOpen = (ei) => workIdx(ei).some((k) => !isDone(k));

// Erster offener Satz einer Übung (sonst der erste Satz, falls schon alles erledigt ist)
const entryStep = (ei) => { const ks = workIdx(ei); return ks.find((k) => !isDone(k)) ?? ks[0]; };

// Nächste Übung mit offenen Sätzen, ab "from" (exklusiv), danach von vorn. Gibt { ei, wrapped } oder null.
function nextOpenExercise(from) {
  const n = exCount();
  for (let d = 1; d <= n; d++) {
    const ei = (from + d) % n;
    if (ei !== from && exOpen(ei)) return { ei, wrapped: from + d >= n };
  }
  return null;
}

// Springt zu einer Übung. Davor läuft (wenn möglich) die Pause, damit der Wechsel zum Gerät Zeit hat.
function gotoExercise(ei, withRest) {
  const k = entryStep(ei);
  if (k === undefined) return;
  if (withRest && k > 0 && steps[k - 1].type === "rest") enter(k - 1, true);
  else enter(k, false);
}

function complete() {
  const i = state.run.i, st = steps[i];
  if (st.type === "work") {
    const wasDone = isDone(i); // Wiederholung einer schon erledigten Übung
    state.run.log[i] = { exId: st.exId, sec: st.sec, reps: st.reps, side: st.side };
    // Folgt in derselben Übung noch ein Satz (offen, oder beim Wiederholen), geht es normal weiter.
    const same = workIdx(st.ei).find((k) => k > i && (wasDone || !isDone(k)));
    if (same !== undefined) { enter(i + 1, true); return; }
    // Übung fertig: nächste offene Übung suchen
    const nx = nextOpenExercise(st.ei);
    if (!nx) {
      if (!wasDone) { finish(); return; }
      running = false; save();
      ctx.openSmall("Alles erledigt", `<p class="muted small">Alle Übungen sind abgeschlossen.</p>
        <button class="btn primary block mt" data-pl="end-save">Beenden und speichern</button>
        <button class="btn block mt" data-act="close-sheet">Weiter ansehen</button>`);
      return;
    }
    if (nx.wrapped) { askWrap(nx.ei); return; }
    gotoExercise(nx.ei, true);
    return;
  }
  enter(i + 1, true);
}

// Am Ende der Liste sind noch übersprungene Übungen offen
function askWrap(ei) {
  running = false; save();
  const open = [...Array(exCount()).keys()].filter(exOpen).length;
  ctx.openSmall("Noch Übungen offen", `<p class="muted small">${open} ${open === 1 ? "Übung ist" : "Übungen sind"} noch nicht fertig, zum Beispiel weil das Gerät besetzt war.</p>
    <button class="btn primary block mt" data-pl="goto" data-ei="${ei}">Zur offenen Übung</button>
    <button class="btn block mt" data-pl="overview">Übersicht ansehen</button>
    <button class="btn danger block mt" data-pl="end-save">Beenden und speichern</button>`);
}

// Übersicht: alle Übungen mit Status, antippen = hinspringen
function openOverview() {
  if (running) { running = false; leftMs = Math.max(0, endAt - Date.now()); syncMain(); } // Timer anhalten, solange man stöbert
  const cur = steps[state.run.i].type === "rest" ? steps[state.run.i + 1]?.ei : steps[state.run.i].ei;
  const n = exCount();
  const info = [];
  for (let ei = 0; ei < n; ei++) {
    const ks = workIdx(ei);
    info.push({ ei, st: steps[ks[0]], done: ks.filter(isDone).length, total: ks.length });
  }
  const finished = info.filter((x) => x.done === x.total).length;
  let html = `<p class="small muted">${finished} von ${n} Übungen erledigt. Tippe auf eine Übung, um direkt dorthin zu springen. Nichts geht verloren.</p>`;
  const blocks = [...new Set(info.map((x) => x.st.block))];
  for (const b of blocks) {
    html += `<h2>${h(b)}</h2><div class="list">`;
    for (const x of info.filter((y) => y.st.block === b)) {
      const ex = getEx(x.st.exId);
      const status = x.done === x.total ? "done" : x.done ? "part" : "open";
      const dose = `${x.st.sets} × ${x.st.sec ? `${x.st.sec} s` : `${x.st.reps} Wdh.`}${x.st.perSide ? " pro Seite" : ""}`;
      const prog = status === "done" ? "erledigt" : status === "part" ? `${x.done} von ${x.total} erledigt` : "offen";
      html += `<button class="item pl-ov ${status}${x.ei === cur ? " cur" : ""}" data-pl="goto" data-ei="${x.ei}">
        <span class="pl-dot">${status === "done" ? "✓" : status === "part" ? "◐" : ""}</span>
        <div class="grow"><div class="name">${h(exName(ex))}${x.ei === cur ? ` <span class="tag p">jetzt</span>` : ""}</div>
        <div class="sub">${dose} · ${prog}</div></div></button>`;
    }
    html += `</div>`;
  }
  ctx.openSheet("Übersicht", html);
}

// Die nächsten offenen Übungen (nach der aktuellen, danach von vorn), zum direkten Antippen
function upcomingHtml(curEi) {
  const n = exCount(), out = [];
  for (let d = 1; d < n && out.length < 3; d++) {
    const ei = (curEi + d) % n;
    if (exOpen(ei)) out.push(ei);
  }
  if (!out.length) return "";
  return `<div class="pl-up"><div class="pl-label">Danach im Programm</div>${out.map((ei) => {
    const s = steps[workIdx(ei)[0]];
    return `<button class="pl-upi" data-pl="goto" data-ei="${ei}"><span>${h(exName(getEx(s.exId)))}</span><i>vorziehen ›</i></button>`;
  }).join("")}</div>`;
}

function render() {
  const i = state.run.i, st = steps[i];
  const rest = st.type === "rest";
  const w = rest ? steps[i + 1] : st;
  const ex = getEx(w.exId);
  const side = w.side ? ` · ${w.side}` : "";
  const setTxt = w.sets > 1 || w.side ? `Satz ${w.set} von ${w.sets}${side}` : "";
  const nextIsNewEx = rest && steps[i - 1] && steps[i - 1].ei !== w.ei;
  const progress = Math.round((Object.keys(state.run.log).length / steps.filter((s) => s.type === "work").length) * 100);
  const curEi = w.ei, nEx = exCount();
  const hasPrev = nEx > 1 && curEi > 0;
  const hasNext = !!nextOpenExercise(curEi) && nEx > 1;

  let main;
  if (rest) {
    main = `<div class="pl-label">${st.change ? "Seite wechseln" : nextIsNewEx ? "Pause, gleich die nächste Übung" : "Pause"}</div>
      <div class="pl-big" id="pl-time">${countdown(leftMs)}</div>
      <div id="pl-ring" class="pl-ring"><i style="width:0"></i></div>
      <div class="pl-next">Als Nächstes: <b>${h(exName(ex))}</b>${setTxt ? ` · ${h(setTxt)}` : ""}</div>`;
  } else {
    main = `<div class="pl-label">${h(w.block)} · Übung ${w.ei + 1} von ${w.total}</div>
      <h2 class="pl-name">${h(exName(ex))}</h2>
      <div class="pl-sub">${h(setTxt)}</div>
      ${w.sec
        ? `<div class="pl-big" id="pl-time">${countdown(leftMs)}</div><div id="pl-ring" class="pl-ring"><i style="width:0"></i></div>`
        : `<div class="pl-big">${w.reps} Wdh.${w.alt ? `<small> wechselnd</small>` : ""}</div>`}`;
  }
  const cues = (ex.cues || []).slice(0, rest ? 1 : 3);
  const cueHtml = cues.length ? `<ul class="pl-cues">${cues.map((c) => `<li>${h(c)}</li>`).join("")}</ul>` : "";

  el.innerHTML = `
    <div class="pl-top">
      <button class="pl-x" data-pl="quit" aria-label="Beenden">✕</button>
      <div class="pl-prog"><i style="width:${progress}%"></i></div>
      <span id="pl-el" class="pl-clock">0:00</span>
      <button class="pl-ovbtn" data-pl="overview" aria-label="Übersicht aller Übungen">☰ Übungen</button>
    </div>
    <div class="pl-body">
      ${mediaHtml(ex, "pl-demo")}
      ${main}
      ${cueHtml}
      <button class="btn ghost" data-pl="info">Alle Hinweise &amp; Video</button>
      ${!rest && hasNext ? `<button class="btn ghost" data-pl="next">Gerät besetzt? Später machen</button>` : ""}
      ${upcomingHtml(curEi)}
    </div>
    <div class="pl-ctl">
      <button class="pl-sm" data-pl="prev" ${hasPrev ? "" : "disabled"} aria-label="Vorherige Übung">‹</button>
      <button class="pl-main" id="pl-main" data-pl="main"></button>
      ${rest ? `<button class="pl-sm" data-pl="plus" aria-label="15 Sekunden mehr">+15</button>`
        : `<button class="pl-sm" data-pl="next" ${hasNext ? "" : "disabled"} aria-label="Übung später machen, zur nächsten springen">›</button>`}
    </div>`;
  syncMain();
  tick();
}

function syncMain() {
  const b = $("#pl-main");
  if (!b) return;
  const st = steps[state.run.i];
  b.textContent = st.type === "rest" ? "Weiter" : st.sec ? (running ? "Pause" : leftMs < totalMs ? "Fortsetzen" : "Start") : "Satz fertig ✓";
  b.classList.toggle("running", running && st.type === "work");
}

// Die Übung, in der man gerade ist (auch während der Pause: die, die als Nächstes kommt)
const currentEi = () => { const s = steps[state.run.i]; return s.type === "rest" ? steps[state.run.i + 1].ei : s.ei; };

function onClick(e) {
  const b = e.target.closest("[data-pl]");
  if (!b || !state.run) return;
  const act = b.dataset.pl;
  const i = state.run.i, st = steps[i];
  switch (act) {
    case "main":
      if (st.type === "rest") complete();
      else if (st.sec) {
        if (running) { running = false; leftMs = endAt - Date.now(); }
        else { running = true; endAt = Date.now() + leftMs; }
        syncMain();
      } else complete();
      break;
    case "next": { // Übung später: zur nächsten offenen springen, diese bleibt offen
      const nx = nextOpenExercise(currentEi());
      if (nx) { ctx.closeSheet(); gotoExercise(nx.ei, false); } else ctx.toast("Keine weitere offene Übung");
      break;
    }
    case "prev": if (currentEi() > 0) gotoExercise(currentEi() - 1, false); break;
    case "overview": ctx.closeSheet(); openOverview(); break;
    case "goto": ctx.closeSheet(); gotoExercise(Number(b.dataset.ei), false); break;
    case "plus": endAt += 15000; leftMs += 15000; totalMs += 15000; break;
    case "info": ctx.openViewer(steps[st.type === "rest" ? i + 1 : i].exId); break;
    case "quit":
      ctx.openSmall("Programm beenden?", `<p class="muted small">${Object.keys(state.run.log).length} Sätze sind schon erledigt.</p>
        <button class="btn primary block mt" data-pl="end-save">Beenden und speichern</button>
        <button class="btn danger block mt" data-pl="end-drop">Verwerfen</button>
        <button class="btn block mt" data-act="close-sheet">Weiter trainieren</button>`);
      break;
    case "end-save": ctx.closeSheet(); finish(); break;
    case "end-drop":
      ctx.closeSheet();
      closePlayer(); state.run = null; save(); ctx.go("#/training");
      break;
  }
}

function finish() {
  const run = state.run;
  const entries = [], byEx = new Map();
  Object.keys(run.log).map(Number).sort((a, b) => a - b).forEach((idx) => {
    const l = run.log[idx];
    let en = byEx.get(l.exId);
    if (!en) { en = { exId: l.exId, repMin: "", repMax: "", rir: "", sets: [] }; byEx.set(l.exId, en); entries.push(en); }
    en.sets.push({ w: "", r: l.sec ?? l.reps, rir: "", done: true, u: l.sec ? "s" : "r", side: l.side || undefined });
  });
  closePlayer();
  if (!entries.length) { state.run = null; save(); ctx.toast("Nichts gespeichert, kein Satz erledigt"); ctx.go("#/training"); return; }
  const w = { id: uid(), date: run.start, end: new Date().toISOString(), name: prog.name, program: prog.id, entries };
  state.workouts.push(w);
  state.run = null;
  save();
  ctx.toast("Programm geschafft ✓");
  ctx.go(`#/w/${w.id}`);
}
