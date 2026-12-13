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

function complete() {
  const i = state.run.i, st = steps[i];
  if (st.type === "work") state.run.log[i] = { exId: st.exId, sec: st.sec, reps: st.reps, side: st.side };
  enter(i + 1, true);
}

function render() {
  const i = state.run.i, st = steps[i];
  const rest = st.type === "rest";
  const w = rest ? steps[i + 1] : st;
  const ex = getEx(w.exId);
  const side = w.side ? ` · ${w.side}` : "";
  const setTxt = w.sets > 1 || w.side ? `Satz ${w.set} von ${w.sets}${side}` : "";
  const nextIsNewEx = rest && steps[i - 1] && steps[i - 1].ei !== w.ei;
  const progress = Math.round((i / steps.length) * 100);
  const prevWork = steps.slice(0, i).some((s) => s.type === "work");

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
    </div>
    <div class="pl-body">
      ${mediaHtml(ex, "pl-demo")}
      ${main}
      ${cueHtml}
      <button class="btn ghost" data-pl="info">Alle Hinweise &amp; Video</button>
    </div>
    <div class="pl-ctl">
      <button class="pl-sm" data-pl="prev" ${prevWork ? "" : "disabled"} aria-label="Zurück">‹</button>
      <button class="pl-main" id="pl-main" data-pl="main"></button>
      <button class="pl-sm" data-pl="${rest ? "plus" : "next"}" aria-label="${rest ? "15 Sekunden mehr" : "Überspringen"}">${rest ? "+15" : "›"}</button>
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

function jumpPrev() {
  let j = state.run.i - 1;
  while (j >= 0 && steps[j].type !== "work") j--;
  if (j >= 0) enter(j, false);
}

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
    case "next": enter(st.type === "work" && steps[i + 1]?.type === "rest" ? i + 2 : i + 1, st.type === "rest"); break;
    case "prev": jumpPrev(); break;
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
