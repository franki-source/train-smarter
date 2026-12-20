import { state, save, uid, exportBackup, importBackup, resetAll, mergeBackup, shareBackup } from "./store.js";
import {
  GROUPS, TARGET, CATEGORY, TEMPLATES, loadExercises, reindex, getEx, exName, isCardio,
  searchExercises, equipName, catIcon,
} from "./data.js";
import {
  activeMeso, mesoProgress, isDeload, targetRir, targetSets, suggest, lastPerformance,
  num, fmt, e1rm, weekStart, weeklyVolume, feedbackDelta, bestE1rm, warmupSets, platesPerSide,
} from "./logic.js";
import { h, mediaHtml, howtoHtml, ytUrl } from "./ui.js";
import { PROGRAMS, getProgram, progMinutes, progExerciseCount, LIB } from "./library.js";
import { initPlayer, startProgram, resumeProgram } from "./player.js";

const APP_VERSION = "ts-v6"; // gleich wie VERSION in sw.js halten
const $ = (s, el = document) => el.querySelector(s);
const view = $("#view");
const dateFmt = (d, o = { weekday: "short", day: "2-digit", month: "2-digit" }) => new Date(d).toLocaleDateString("de-DE", o);
const timeFmt = (d) => new Date(d).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
const mins = (a, b) => Math.max(0, Math.round((new Date(b) - new Date(a)) / 60000));

function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2200);
}

function setTop(title, actionHtml = "") {
  $("#title").textContent = title;
  $("#top-action").innerHTML = actionHtml;
}

// Bild mit Platzhalter-Rückfall
function thumb(ex) {
  if (ex.img?.length) return `<div class="thumb${ex.src === "lib" ? " cover" : ""}"><img loading="lazy" alt="" src="${h(ex.img[ex.thumb || 0])}" data-fb="${h(catIcon(ex.c))}"></div>`;
  return `<div class="thumb ph">${catIcon(ex.c)}</div>`;
}
document.addEventListener("error", (e) => {
  const img = e.target;
  if (img.tagName === "IMG" && img.dataset.fb) {
    const p = img.parentElement;
    p.classList.add("ph");
    p.textContent = img.dataset.fb;
  } else if (img.tagName === "IMG" && img.closest(".gallery, .demo")) img.remove();
}, true);

const exSub = (ex) => [ex.de && ex.n !== ex.de ? ex.n : "", ...(ex.pm || []).map((g) => GROUPS[g]), isCardio(ex) ? "Cardio" : ""].filter(Boolean).join(" · ");

// ================= Router =================
const routes = [
  [/^#\/training$/, renderTraining],
  [/^#\/workout$/, renderWorkout],
  [/^#\/history$/, renderHistory],
  [/^#\/w\/(.+)$/, renderWorkoutDetail],
  [/^#\/prog$/, renderPrograms],
  [/^#\/prog\/(.+)$/, renderProgram],
  [/^#\/plan$/, renderPlan],
  [/^#\/plan\/(.+)$/, renderMesoEdit],
  [/^#\/ex$/, renderExercises],
  [/^#\/ex\/(.+)$/, renderExerciseDetail],
  [/^#\/volume$/, renderVolume],
  [/^#\/more$/, renderMore],
];

function render() {
  const hash = location.hash || "#/training";
  const tab = hash.split("/")[1];
  const tabName = { workout: "training", w: "training", volume: "training", history: "training", plan: "prog" }[tab] || tab;
  document.querySelectorAll("#tabs a").forEach((a) => a.classList.toggle("on", a.dataset.tab === tabName));
  for (const [re, fn] of routes) {
    const m = hash.match(re);
    if (m) { fn(...m.slice(1).map(decodeURIComponent)); return; }
  }
  location.hash = "#/training";
}
let lastHash = "";
window.addEventListener("hashchange", () => {
  closeSheet();
  const scrollReset = location.hash !== lastHash;
  lastHash = location.hash;
  render();
  if (scrollReset) window.scrollTo(0, 0);
});
const go = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };

// ================= Training (Start) =================
function renderTraining() {
  setTop("Training");
  const meso = activeMeso();
  let html = "";

  if (state.run) {
    const rp = getProgram(state.run.progId);
    html += `<div class="card hero">
      <h3>Programm läuft</h3>
      <p class="muted">${h(rp?.name || "")} · seit ${timeFmt(state.run.start)} Uhr</p>
      <button class="btn primary block mt" data-act="run-resume">Fortsetzen</button></div>`;
  } else if (state.current) {
    html += `<div class="card hero">
      <h3>Training läuft</h3>
      <p class="muted">${h(state.current.name)} · seit ${timeFmt(state.current.date)} Uhr</p>
      <a class="btn primary block mt" href="#/workout">Fortsetzen</a></div>`;
  } else if (meso) {
    const p = mesoProgress(meso);
    if (p.finished) {
      html += `<div class="card hero"><h3>${h(meso.name)} abgeschlossen</h3>
        <p class="muted">Alle ${meso.weeks} Wochen erledigt. Zeit für einen neuen Mesozyklus.</p>
        <a class="btn primary block mt" href="#/plan">Neuen Zyklus planen</a></div>`;
    } else {
      const day = meso.days[p.dayIndex];
      const dl = isDeload(meso, p.week);
      html += `<div class="card hero">
        <div class="row between"><span class="muted small">${h(meso.name)}</span><span class="tag p">Woche ${p.week}/${meso.weeks}${dl ? " · Deload" : ""}</span></div>
        <h3 class="mt">${h(day?.name || "Tag")}</h3>
        <p class="muted small">${day ? day.items.length : 0} Übungen · Ziel-RIR ${targetRir(meso, p.week)}</p>
        ${weekPills(meso, p)}
        <button class="btn primary block mt" data-act="start-meso">Training starten</button>
      </div>`;
    }
  }

  // Fertige Programme: immer sichtbar, solange kein Programm läuft
  if (!state.run) html += `<h2>Rücken &amp; Core</h2><p class="small muted">Such dir ein Programm aus und tippe auf Starten. Die App führt dich durch jede Übung.</p>${PROGRAMS.map(progCard).join("")}`;
  if (!state.current && !state.run) html += `<button class="btn block" data-act="start-free">Freies Krafttraining starten</button>`;

  // Wochenüberblick
  const wv = weeklyVolume(weekStart(new Date()));
  html += `<div class="row between"><h2>Diese Woche</h2><a class="small" href="#/volume">Volumen ›</a></div><div class="stat">
    <div><b>${wv.workouts}</b><span>Trainings</span></div>
    <div><b>${wv.sets}</b><span>Sätze</span></div>
    <div><b>${Math.round(wv.tonnage).toLocaleString("de-DE")}</b><span>kg bewegt</span></div></div>`;

  html += `<div class="row between"><h2>Letzte Trainings</h2>${state.workouts.length ? `<a class="small" href="#/history">Alle ansehen ›</a>` : ""}</div>`;
  const recent = sortedWorkouts().slice(0, 5);
  html += recent.length
    ? `<div class="list">${recent.map((w) => `<a class="item chev" href="#/w/${w.id}">
        <div class="grow"><div class="name">${h(w.name)}</div>
        <div class="sub">${dateFmt(w.date, { weekday: "long", day: "2-digit", month: "2-digit" })} · ${w.entries.length} Übungen · ${w.entries.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0)} Sätze · ${mins(w.date, w.end)} min</div></div></a>`).join("")}</div>
      ${state.workouts.length > recent.length ? `<a class="btn block" href="#/history">Alle ${state.workouts.length} Trainings im Verlauf</a>` : ""}`
    : `<div class="empty">Noch keine Trainings gespeichert.</div>`;
  view.innerHTML = html;
}

// Neueste zuerst (nach Datum, nicht nach Speicherreihenfolge – wichtig, wenn Daten von einem zweiten Gerät zusammengeführt wurden)
const sortedWorkouts = () => [...state.workouts].sort((a, b) => new Date(b.date) - new Date(a.date));

// ================= Verlauf =================
let histWeeks = 4;
function setLine(s, cardio) {
  if (s.u) return `${fmt(s.r)} ${s.u === "s" ? "s" : "Wdh."}`;
  if (cardio) return `${fmt(s.w) || "–"} min`;
  return `${fmt(s.w) || 0}×${s.r}`;
}
function histCard(w) {
  const doneSets = w.entries.reduce((a, e) => a + e.sets.length, 0);
  const prog = !!w.program;
  const MAX = 8;
  const rows = w.entries.slice(0, MAX).map((en) => {
    const ex = getEx(en.exId), cardio = isCardio(ex);
    const sets = en.sets.filter((s) => s.type !== "W");
    let txt;
    if (prog) {
      const s0 = sets[0];
      txt = s0 ? `${sets.length} × ${s0.u === "s" ? `${fmt(s0.r)} s` : `${fmt(s0.r)} Wdh.`}` : "";
    } else {
      txt = sets.map((s) => setLine(s, cardio)).join(" · ");
    }
    return `<li><span>${h(exName(ex))}</span><span>${h(txt)}</span></li>`;
  }).join("");
  const more = w.entries.length > MAX ? `<div class="more">+ ${w.entries.length - MAX} weitere Übungen</div>` : "";
  return `<a class="hcard" href="#/w/${w.id}">
    <div class="hd"><span class="day">${dateFmt(w.date, { weekday: "long", day: "numeric", month: "long" })}</span><span class="small muted">${timeFmt(w.date)} · ${mins(w.date, w.end)} min</span></div>
    <div class="nm">${h(w.name)}</div>
    <div class="small muted">${w.entries.length} Übungen · ${doneSets} Sätze</div>
    <ul>${rows}</ul>${more}</a>`;
}
function renderHistory() {
  setTop("Verlauf");
  const all = sortedWorkouts();
  if (!all.length) { view.innerHTML = `<div class="empty">Noch keine Trainings gespeichert.</div>`; return; }
  const groups = new Map();
  for (const w of all) {
    const k = weekStart(w.date).getTime();
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(w);
  }
  const keys = [...groups.keys()];
  const shown = keys.slice(0, histWeeks);
  const thisWeek = weekStart(new Date()).getTime();
  const lw = new Date(thisWeek); lw.setDate(lw.getDate() - 7);
  const lastWeek = lw.getTime();
  let html = `<p class="small muted">${all.length} ${all.length === 1 ? "Training" : "Trainings"}, nach Wochen sortiert. Tippe auf ein Training für alle Details.</p>`;
  for (const k of shown) {
    const start = new Date(k), end = new Date(k); end.setDate(end.getDate() + 6);
    const label = k === thisWeek ? "Diese Woche" : k === lastWeek ? "Letzte Woche" : `Woche ab ${dateFmt(start, { day: "2-digit", month: "2-digit" })}`;
    const list = groups.get(k);
    html += `<h2 class="hist-week"><span>${label}</span><small>${dateFmt(start, { day: "2-digit", month: "2-digit" })} – ${dateFmt(end, { day: "2-digit", month: "2-digit", year: "numeric" })} · ${list.length} ${list.length === 1 ? "Training" : "Trainings"}</small></h2>${list.map(histCard).join("")}`;
  }
  if (keys.length > shown.length) html += `<button class="btn block" data-act="more-hist">Ältere Wochen anzeigen</button>`;
  view.innerHTML = html;
}

function weekPills(meso, p) {
  let s = "";
  for (let w = 1; w <= meso.weeks; w++) {
    const cls = [w < p.week ? "done" : w === p.week ? "cur" : "", isDeload(meso, w) ? "deload" : ""].join(" ");
    s += `<span class="${cls}"></span>`;
  }
  return `<div class="week-pills">${s}</div>`;
}

// ================= Programme (Rücken & Core) =================
function progCard(p) {
  const cover = getEx(p.cover);
  return `<a class="pcard" href="#/prog/${p.id}">
    <div class="pc-img">${cover.img?.length ? `<img loading="lazy" alt="" src="${h(cover.img[cover.thumb || 0])}">` : ""}</div>
    <div class="pc-txt"><b>${h(p.name)}</b>
      <span>ca. ${progMinutes(p)} Min · ${h(p.level)}</span>
      <span class="muted">${h(p.equip)}</span></div></a>`;
}

function renderPrograms() {
  setTop("Programme");
  view.innerHTML = `<p class="muted small">Fertige Programme für Rücken und Core. Jedes dauert 45 bis 60 Minuten mit Aufwärmen und Abkühlen.</p>
    ${PROGRAMS.map(progCard).join("")}
    <h2>Eigener Kraftplan</h2>
    <div class="list"><a class="item chev" href="#/plan"><div class="grow"><div class="name">Mesozyklen</div>
      <div class="sub">${state.mesos.length ? `${state.mesos.length} Zyklen` : "Trainingsblöcke mit Progression selbst planen"}</div></div></a></div>`;
}

function renderProgram(id) {
  const p = getProgram(id);
  if (!p) { go("#/prog"); return; }
  setTop(p.name);
  const blocks = p.blocks.map((b) => `<h2>${h(b.name)}</h2><div class="list">${b.items.map((it) => {
    const ex = getEx("k-" + it.k);
    const dose = `${it.sets} × ${it.sec ? `${it.sec} s` : `${it.reps} Wdh.`}${it.perSide ? " pro Seite" : it.alt ? " wechselnd" : ""}`;
    return `<button class="item chev" data-act="ex-view" data-id="${h(ex.id)}">${thumb(ex)}
      <div class="grow"><div class="name">${h(exName(ex))}</div><div class="sub">${dose}</div></div></button>`;
  }).join("")}</div>`).join("");
  view.innerHTML = `<div class="stat"><div><b>${progMinutes(p)}</b><span>Minuten</span></div><div><b>${progExerciseCount(p)}</b><span>Übungen</span></div><div><b>${h(p.level)}</b><span>Niveau</span></div></div>
    <p class="mt">${h(p.desc)}</p><p class="small muted">Du brauchst: ${h(p.equip)}</p>
    <button class="btn primary block mt" data-act="prog-start" data-id="${p.id}">Programm starten</button>
    <p class="small muted mt">Tippe auf eine Übung, um sie vorher anzuschauen.</p>
    ${blocks}
    <p class="small muted mt">Bei Schmerzen die Übung abbrechen. Bei bekannten Rückenproblemen vorher ärztlich abklären, welche Übungen für dich passen.</p>
    <button class="btn primary block mt" data-act="prog-start" data-id="${p.id}">Programm starten</button>`;
}

// Übung anschauen, ohne den aktuellen Bildschirm zu verlassen (auch mitten im Training)
function openViewer(id) {
  const ex = getEx(id);
  openSheet(exName(ex), `${mediaHtml(ex)}
    <div class="mt">${(ex.pm || []).map((g) => `<span class="tag p">${GROUPS[g]}</span>`).join("")}${(ex.sm || []).map((g) => `<span class="tag">${GROUPS[g]}</span>`).join("")}</div>
    <h2>So geht's</h2>${howtoHtml(ex)}
    <a class="btn block mt" href="${h(ytUrl(ex))}" target="_blank" rel="noopener">▶ Video-Anleitung suchen</a>
    <a class="btn ghost block mt" href="#/ex/${h(ex.id)}" data-act="close-sheet">Verlauf und Notiz</a>`);
}
function openSmall(title, html) { openSheet(title, html); sheet.querySelector(".panel").style.height = "auto"; }

function newEntry(exId, opts = {}) {
  const ex = getEx(exId);
  const sets = opts.sets ?? (isCardio(ex) ? 1 : 3);
  const repMin = opts.repMin ?? 8, repMax = opts.repMax ?? 12;
  const sg = suggest(exId, { sets, repMin, repMax, rir: opts.rir ?? "", deload: opts.deload, inc: opts.inc });
  const fbNote = opts.fb ? ` · ${opts.fb > 0 ? "+" : ""}${opts.fb} Satz wegen deines Feedbacks` : "";
  return { exId, repMin, repMax, rir: opts.rir ?? "", hint: sg.hint + fbNote, sets: sg.sets.map((s) => ({ ...s, done: false })) };
}

function startWorkout(fromMeso) {
  const meso = activeMeso();
  let w = { id: uid(), date: new Date().toISOString(), name: "Freies Training", entries: [] };
  if (fromMeso && meso) {
    const p = mesoProgress(meso);
    const day = meso.days[p.dayIndex];
    const rir = targetRir(meso, p.week);
    const deload = isDeload(meso, p.week);
    w = { ...w, name: day.name, mesoId: meso.id, week: p.week, dayId: day.id,
      entries: day.items.map((it) => newEntry(it.exId, {
        sets: targetSets(meso, it, p.week, day.id), repMin: it.repMin, repMax: it.repMax, rir, deload, inc: it.inc,
        fb: deload ? 0 : feedbackDelta(meso, day.id, it.exId),
      })) };
  }
  state.current = w;
  save();
  go("#/workout");
}

// ================= Workout =================
let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && !wakeLock && "wakeLock" in navigator) {
      wakeLock = await navigator.wakeLock.request("screen");
      wakeLock.addEventListener?.("release", () => (wakeLock = null));
    }
    if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { /* nicht unterstützt */ }
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && location.hash === "#/workout" && state.current) keepAwake(true); });

function renderWorkout() {
  const w = state.current;
  if (!w) { go("#/training"); return; }
  keepAwake(true);
  setTop(w.name, `<button class="btn primary sm" data-act="finish">Fertig</button>`);
  let html = `<p class="muted small">Start ${timeFmt(w.date)} Uhr${w.week ? ` · Woche ${w.week}` : ""} · <span id="elapsed">${mins(w.date, new Date())}</span> min</p>`;
  w.entries.forEach((en, ei) => {
    const ex = getEx(en.exId);
    const cardio = isCardio(ex);
    const last = lastPerformance(en.exId, w.id);
    html += `<div class="ex-card">
      <div class="ex-head"><button class="ex-open" data-act="ex-view" data-id="${h(ex.id)}" aria-label="Übung anschauen">${thumb(ex)}<span class="play">▶</span></button>
        <div class="grow"><button class="name linkish" data-act="ex-view" data-id="${h(ex.id)}">${h(exName(ex))}</button>
        <div class="target">${cardio ? "Cardio" : `${en.sets.filter((s) => s.type !== "W").length} × ${en.repMin}–${en.repMax}${en.rir !== "" ? ` · RIR ${en.rir}` : ""}`}${last ? ` · zuletzt ${dateFmt(last.date, { day: "2-digit", month: "2-digit" })}` : ""}</div></div>
        <button class="btn ghost sm" data-act="entry-menu" data-e="${ei}" aria-label="Optionen">⋯</button></div>
      ${en.hint ? `<div class="hint${en.hint.startsWith("Deload") ? " warn" : ""}">${h(en.hint)}</div>` : ""}
      <input class="note-in" data-note="${h(ex.id)}" value="${h(state.exNotes?.[ex.id] || "")}" placeholder="Notiz (z. B. Sitzhöhe, Griff) …">
      <table class="sets"><thead><tr><th>#</th><th>Vorher</th><th>${cardio ? "Min" : "kg"}</th><th>${cardio ? "km" : "Wdh"}</th>${cardio ? "" : "<th>RIR</th>"}<th></th></tr></thead><tbody>
      ${(() => { let wi = 0; return en.sets.map((s, si) => {
        const warm = s.type === "W";
        const prev = warm ? null : last?.sets[wi];
        if (!warm) wi++;
        return `<tr class="${s.done ? "done" : ""}${warm ? " warm" : ""}">
        <td class="n">${warm ? "W" : wi}${s.pr ? "★" : ""}</td>
        <td class="prev">${prev ? (prev.u ? `${fmt(prev.r)}${prev.u === "s" ? " s" : "×"}` : cardio ? `${fmt(prev.w)}′` : `${fmt(prev.w) || 0}×${prev.r}`) : "–"}</td>
        <td><input inputmode="decimal" data-e="${ei}" data-s="${si}" data-f="w" value="${h(fmt(s.w))}" placeholder="–"></td>
        <td><input inputmode="${cardio ? "decimal" : "numeric"}" data-e="${ei}" data-s="${si}" data-f="r" value="${h(cardio ? fmt(s.r) : s.r)}" placeholder="–"></td>
        ${cardio ? "" : `<td><input inputmode="numeric" data-e="${ei}" data-s="${si}" data-f="rir" value="${h(s.rir)}" placeholder="–"></td>`}
        <td><button class="check${s.done ? " on" : ""}" data-act="toggle" data-e="${ei}" data-s="${si}" aria-label="Satz erledigt">✓</button></td></tr>`; }).join(""); })()}
      </tbody></table>
      <div class="row between mt"><button class="btn ghost sm" data-act="add-set" data-e="${ei}">+ Satz</button>
      ${en.sets.length > 1 ? `<button class="btn ghost sm" data-act="del-set" data-e="${ei}" style="color:var(--muted)">− Satz</button>` : ""}</div>
    </div>`;
  });
  html += `<button class="btn block" data-act="add-ex">+ Übung hinzufügen</button>
    <button class="btn danger block mt" data-act="discard">Training verwerfen</button>`;
  view.innerHTML = html;
}

view.addEventListener("input", (e) => {
  const t = e.target;
  if (t.dataset.note) {
    state.exNotes ||= {};
    const v = t.value.trim();
    if (v) state.exNotes[t.dataset.note] = v; else delete state.exNotes[t.dataset.note];
    save();
    return;
  }
  if (t.dataset.f && state.current && location.hash === "#/workout") {
    const s = state.current.entries[t.dataset.e].sets[t.dataset.s];
    s[t.dataset.f] = t.value.trim();
    save();
  }
});

function finishWorkout() {
  const w = state.current;
  const entries = w.entries
    .map((en) => ({ exId: en.exId, repMin: en.repMin, repMax: en.repMax, rir: en.rir, sets: en.sets.filter((s) => s.done) }))
    .filter((en) => en.sets.length);
  if (!entries.length) {
    if (confirm("Kein Satz abgehakt. Training verwerfen?")) { state.current = null; save(); stopTimer(); keepAwake(false); go("#/training"); }
    return;
  }
  const open = w.entries.reduce((a, en) => a + en.sets.filter((s) => !s.done).length, 0);
  if (open && !confirm(`${open} Satz/Sätze nicht abgehakt – die werden nicht gespeichert. Trotzdem beenden?`)) return;
  const groups = [...new Set(entries.flatMap((en) => getEx(en.exId).pm || []))];
  if (w.mesoId && groups.length) openFeedback(entries, groups);
  else commitWorkout(entries, null);
}

// RP-ähnliches Feedback: Belastung je Muskelgruppe → Sätze am selben Tag nächste Woche ±1
const fbDraft = {};
function openFeedback(entries, groups) {
  for (const k in fbDraft) delete fbDraft[k];
  groups.forEach((g) => (fbDraft[g] = 0));
  const row = (g) => `<div class="card"><b>${GROUPS[g]}</b><div class="grid3 mt">
    ${[[1, "zu wenig"], [0, "passend"], [-1, "zu viel"]].map(([v, l]) => `<button class="btn sm${v === 0 ? " primary" : ""}" data-act="fb" data-g="${g}" data-v="${v}">${l}</button>`).join("")}</div></div>`;
  openSheet("Wie war die Belastung?", `<p class="small muted">Pump, Muskelkater-Erwartung und Anstrengung zusammen. „Zu wenig“ = nächste Woche +1 Satz an diesem Tag, „zu viel“ = −1 Satz.</p>
    ${groups.map(row).join("")}<button class="btn primary block mt" data-act="fb-save">Training speichern</button>`);
  sheet._entries = entries;
}

function commitWorkout(entries, feedback) {
  const w = state.current;
  const done = { ...w, entries, end: new Date().toISOString() };
  if (feedback && Object.values(feedback).some((v) => v)) done.feedback = { ...feedback };
  state.workouts.push(done);
  state.current = null;
  save();
  stopTimer();
  keepAwake(false);
  closeSheet();
  const prs = entries.reduce((a, en) => a + en.sets.filter((s) => s.pr).length, 0);
  toast(prs ? `Gespeichert · ${prs} neue Rekorde ★` : "Training gespeichert");
  go(`#/w/${done.id}`);
}

// ================= Pausentimer =================
let timerEnd = 0, timerInt = null;
const timerEl = $("#timer");
function startTimer(sec = state.settings.restSec) {
  timerEnd = Date.now() + sec * 1000;
  timerEl.hidden = false;
  clearInterval(timerInt);
  timerInt = setInterval(tick, 250);
  tick();
}
function stopTimer() { clearInterval(timerInt); timerEl.hidden = true; timerEl.classList.remove("over"); }
function tick() {
  const left = Math.round((timerEnd - Date.now()) / 1000);
  const a = Math.abs(left);
  const over = left <= 0;
  if (over && !timerEl.classList.contains("over")) navigator.vibrate?.([200, 100, 200]);
  timerEl.classList.toggle("over", over);
  timerEl.innerHTML = `<span class="t">${over ? "Pause vorbei +" : "Pause "}${Math.floor(a / 60)}:${String(a % 60).padStart(2, "0")}</span>
    <button data-t="-15">−15</button><button data-t="15">+15</button><button data-t="x">✕</button>`;
  const el = $("#elapsed");
  if (el && state.current) el.textContent = mins(state.current.date, new Date());
  if (left < -300) stopTimer();
}
timerEl.addEventListener("click", (e) => {
  const t = e.target.dataset.t;
  if (!t) return;
  if (t === "x") stopTimer();
  else { timerEnd += Number(t) * 1000; tick(); }
});

// ================= Workout-Detail =================
function renderWorkoutDetail(id) {
  const w = state.workouts.find((x) => x.id === id);
  if (!w) { go("#/training"); return; }
  setTop(w.name, `<a class="btn ghost sm" href="#/history">‹ Verlauf</a>`);
  const work = w.entries.flatMap((en) => (isCardio(getEx(en.exId)) ? [] : en.sets.filter((s) => s.type !== "W")));
  const prs = w.entries.reduce((a, en) => a + en.sets.filter((s) => s.pr).length, 0);
  let html = `<p class="muted">${dateFmt(w.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · ${timeFmt(w.date)}–${timeFmt(w.end)} Uhr</p>
    <div class="stat"><div><b>${mins(w.date, w.end)}</b><span>Minuten</span></div><div><b>${work.length}</b><span>Sätze</span></div>
    ${w.program ? `<div><b>${w.entries.length}</b><span>Übungen</span></div>` : `<div><b>${Math.round(work.reduce((a, s) => a + num(s.w) * num(s.r), 0)).toLocaleString("de-DE")}</b><span>kg bewegt</span></div><div><b>${prs}</b><span>Rekorde</span></div>`}</div>
    ${w.feedback ? `<p class="small muted mt">Feedback: ${Object.entries(w.feedback).filter(([, v]) => v).map(([g, v]) => `${GROUPS[g]} ${v > 0 ? "zu wenig" : "zu viel"}`).join(", ")}</p>` : ""}
    <div class="mt"></div>`;
  for (const en of w.entries) {
    const ex = getEx(en.exId);
    const cardio = isCardio(ex);
    html += `<div class="card"><div class="ex-head">${thumb(ex)}<div class="grow"><a class="name" style="color:var(--text);text-decoration:none" href="#/ex/${h(ex.id)}">${h(exName(ex))}</a></div></div>
      ${en.sets.map((s, i) => `<div class="row between small"><span class="muted">${s.type === "W" ? "Aufwärmen" : `Satz ${i + 1 - en.sets.slice(0, i).filter((x) => x.type === "W").length}`}${s.pr ? " ★" : ""}</span><span>${s.u ? `${fmt(s.r)} ${s.u === "s" ? "s" : "Wdh."}${s.side ? ` · ${s.side}` : ""}` : cardio ? `${fmt(s.w) || "–"} min${s.r ? ` · ${fmt(s.r)} km` : ""}` : `${fmt(s.w) || 0} kg × ${s.r}${s.rir !== "" && s.rir != null ? ` · RIR ${s.rir}` : ""}`}</span></div>`).join("")}
    </div>`;
  }
  html += `${w.program && getProgram(w.program) ? `<button class="btn primary block" data-act="prog-start" data-id="${h(w.program)}">Programm noch einmal starten</button>` : state.current || w.program ? "" : `<button class="btn block" data-act="repeat" data-id="${w.id}">Dieses Training wiederholen</button>`}
    <button class="btn danger block mt" data-act="del-workout" data-id="${w.id}">Training löschen</button>`;
  view.innerHTML = html;
}

// ================= Plan / Mesozyklen =================
function renderPlan() {
  setTop("Plan", `<button class="btn primary sm" data-act="new-meso">+ Neu</button>`);
  let html = `<p class="muted small">Ein Mesozyklus ist ein Trainingsblock von meist 4–6 Wochen. Die Anstrengung steigt von Woche zu Woche (RIR sinkt), am Ende kommt optional eine Deload-Woche.</p>`;
  if (!state.mesos.length) html += `<div class="empty">Noch kein Mesozyklus. Tippe auf „+ Neu“.</div>`;
  else {
    html += `<div class="list">${[...state.mesos].reverse().map((m) => {
      const p = mesoProgress(m);
      const active = m.id === state.activeMesoId;
      return `<a class="item chev" href="#/plan/${m.id}"><div class="grow">
        <div class="name">${h(m.name)} ${active ? `<span class="tag p">aktiv</span>` : ""}</div>
        <div class="sub">${m.days.length} Tage/Woche · ${m.weeks} Wochen · ${p.finished ? "abgeschlossen" : `${p.done}/${p.total} Trainings`}</div></div></a>`;
    }).join("")}</div>`;
  }
  view.innerHTML = html;
}

function newMeso(tpl) {
  const m = {
    id: uid(), name: tpl ? tpl.name : "Mein Mesozyklus", weeks: 5, deload: true, rirStart: 3, addSetsWeekly: false,
    created: new Date().toISOString(),
    days: tpl ? tpl.days.map((d) => ({ id: uid(), name: d.name, items: d.items.map((i) => ({ ...i })) })) : [{ id: uid(), name: "Tag 1", items: [] }],
  };
  state.mesos.push(m);
  if (!activeMeso() || mesoProgress(activeMeso()).finished) state.activeMesoId = m.id;
  save();
  closeSheet();
  go(`#/plan/${m.id}`);
}

function renderMesoEdit(id) {
  const m = state.mesos.find((x) => x.id === id);
  if (!m) { go("#/plan"); return; }
  setTop("Mesozyklus bearbeiten");
  const p = mesoProgress(m);
  const active = m.id === state.activeMesoId;
  const opt = (vals, cur, lab = (v) => v) => vals.map((v) => `<option value="${v}"${String(v) === String(cur) ? " selected" : ""}>${lab(v)}</option>`).join("");
  let html = `<div class="card">
    <label class="lbl">Name</label><input class="field" data-m="name" value="${h(m.name)}">
    <div class="grid2"><div><label class="lbl">Wochen</label><select class="field" data-m="weeks">${opt([3, 4, 5, 6, 7, 8], m.weeks)}</select></div>
    <div><label class="lbl">Start-RIR (Woche 1)</label><select class="field" data-m="rirStart">${opt([1, 2, 3, 4], m.rirStart)}</select></div></div>
    <label class="row mt"><input type="checkbox" data-m="deload"${m.deload ? " checked" : ""}> Letzte Woche als Deload</label>
    <label class="row mt"><input type="checkbox" data-m="addSetsWeekly"${m.addSetsWeekly ? " checked" : ""}> Jede Woche +1 Satz pro Übung (max. +3)</label>
    <p class="small muted mt">RIR-Verlauf: ${Array.from({ length: m.weeks }, (_, i) => isDeload(m, i + 1) ? "Deload" : targetRir(m, i + 1)).join(" → ")}</p>
    <p class="small muted">Fortschritt: ${p.done}/${p.total} Trainings${p.finished ? " (abgeschlossen)" : ` · nächstes: Woche ${p.week}, ${h(m.days[p.dayIndex]?.name || "")}`}</p>
    ${active ? `<span class="tag p">aktiver Zyklus</span>` : `<button class="btn block mt" data-act="activate" data-id="${m.id}">Als aktiven Zyklus setzen</button>`}
  </div>`;

  m.days.forEach((d, di) => {
    html += `<div class="card"><div class="row"><input class="field grow" data-d="${di}" data-k="name" value="${h(d.name)}">
      <button class="btn ghost sm" data-act="del-day" data-d="${di}" style="color:var(--bad)">✕</button></div>`;
    d.items.forEach((it, ii) => {
      const ex = getEx(it.exId);
      html += `<div class="mt" style="border-top:1px solid var(--line);padding-top:10px">
        <div class="row">${thumb(ex)}<div class="grow"><div class="name">${h(exName(ex))}</div><div class="sub small muted">${h(exSub(ex))}</div></div>
        ${ii > 0 ? `<button class="btn ghost sm" data-act="up-item" data-d="${di}" data-i="${ii}" aria-label="nach oben">↑</button>` : ""}
        <button class="btn ghost sm" data-act="del-item" data-d="${di}" data-i="${ii}" style="color:var(--muted)" aria-label="entfernen">✕</button></div>
        <div class="grid3 mt"><div><label class="lbl">Sätze</label><input class="field" inputmode="numeric" data-d="${di}" data-i="${ii}" data-k="sets" value="${it.sets}"></div>
        <div><label class="lbl">Wdh. von</label><input class="field" inputmode="numeric" data-d="${di}" data-i="${ii}" data-k="repMin" value="${it.repMin}"></div>
        <div><label class="lbl">bis</label><input class="field" inputmode="numeric" data-d="${di}" data-i="${ii}" data-k="repMax" value="${it.repMax}"></div></div></div>`;
    });
    html += `<button class="btn ghost block mt" data-act="add-item" data-d="${di}">+ Übung</button></div>`;
  });
  html += `<button class="btn block" data-act="add-day">+ Trainingstag</button>
    <button class="btn danger block mt" data-act="del-meso" data-id="${m.id}">Mesozyklus löschen</button>`;
  view.innerHTML = html;
  view.dataset.meso = m.id;
}

view.addEventListener("change", (e) => {
  const t = e.target;
  const m = state.mesos.find((x) => x.id === view.dataset.meso);
  if (!m || !location.hash.startsWith("#/plan/")) return;
  if (t.dataset.m) {
    const k = t.dataset.m;
    m[k] = t.type === "checkbox" ? t.checked : ["weeks", "rirStart"].includes(k) ? Number(t.value) : t.value.trim() || m[k];
    save();
    render();
  } else if (t.dataset.d !== undefined) {
    const d = m.days[t.dataset.d];
    if (t.dataset.i === undefined) d.name = t.value.trim() || d.name;
    else {
      const it = d.items[t.dataset.i];
      it[t.dataset.k] = Math.max(1, Math.round(num(t.value)) || 1);
      if (it.repMax < it.repMin) it.repMax = it.repMin;
    }
    save();
  }
});

// ================= Übungen =================
const exFilter = { q: "", g: "", img: false, limit: 60 };

function filterChips(f) {
  const chip = (val, label) => `<button class="chip${f.g === val ? " on" : ""}" data-act="chip" data-g="${val}">${label}</button>`;
  return `<div class="chips">${chip("", "Alle")}${Object.entries(GROUPS).map(([k, v]) => chip(k, v)).join("")}${chip("cardio", "Cardio")}${chip("eigene", "Eigene")}
    <button class="chip${f.img ? " on" : ""}" data-act="chip-img">mit Bild</button></div>`;
}

function exListHtml(f, pick = false) {
  const list = searchExercises(f.q, f.g, f.img);
  const shown = list.slice(0, f.limit);
  if (!list.length) return `<div class="empty">Keine Übung gefunden.</div>`;
  return `<p class="small muted">${list.length} Übungen</p><div class="list">${shown.map((ex) =>
    `<${pick ? "button" : "a"} class="item${pick ? "" : " chev"}" ${pick ? `data-act="pick" data-id="${h(ex.id)}"` : `href="#/ex/${h(ex.id)}"`}>${thumb(ex)}
      <div class="grow"><div class="name">${h(exName(ex))}</div><div class="sub">${h(exSub(ex))}</div></div></${pick ? "button" : "a"}>`).join("")}</div>
    ${list.length > shown.length ? `<button class="btn block" data-act="more-ex">Weitere ${Math.min(60, list.length - shown.length)} anzeigen</button>` : ""}`;
}

function renderExercises() {
  setTop("Übungen", `<button class="btn primary sm" data-act="new-ex">+ Eigene</button>`);
  view.innerHTML = `<div class="search"><input class="field" type="search" id="exq" placeholder="Suchen (deutsch oder englisch)…" value="${h(exFilter.q)}"></div>
    ${filterChips(exFilter)}<div id="exlist">${exListHtml(exFilter)}</div>`;
  $("#exq").addEventListener("input", (e) => { exFilter.q = e.target.value; exFilter.limit = 60; $("#exlist").innerHTML = exListHtml(exFilter); });
}

function renderExerciseDetail(id) {
  const ex = getEx(id);
  setTop(exName(ex));
  let html = "";
  if (ex.img?.length) html += mediaHtml(ex);
  html += `<div class="card">${ex.de && ex.de !== ex.n ? `<p class="muted small">${h(ex.n)}</p>` : ""}
    <div>${(ex.pm || []).map((g) => `<span class="tag p">${GROUPS[g]}</span>`).join("")}${(ex.sm || []).map((g) => `<span class="tag">${GROUPS[g]}</span>`).join("")}${isCardio(ex) ? `<span class="tag p">Cardio</span>` : ""}</div>
    ${ex.eq?.length ? `<p class="small muted mt">Geräte: ${ex.eq.map(equipName).join(", ")}</p>` : ""}
    <div class="mt">${howtoHtml(ex)}</div>
    <a class="btn block mt" href="${h(ytUrl(ex))}" target="_blank" rel="noopener">▶ Video-Anleitung suchen</a></div>`;

  // eigene Historie
  const hist = [];
  for (let i = state.workouts.length - 1; i >= 0 && hist.length < 10; i--) {
    const w = state.workouts[i];
    const en = w.entries.find((x) => x.exId === id);
    if (en) hist.push({ w, en });
  }
  html += `<label class="lbl">Deine Notiz</label><input class="field" data-note="${h(ex.id)}" value="${h(state.exNotes?.[ex.id] || "")}" placeholder="z. B. Sitzhöhe 4, enger Griff">`;
  if (hist.length) {
    const best = bestE1rm(id);
    html += `<h2>Deine Einheiten</h2>`;
    if (best && !isCardio(ex)) {
      html += `<p class="small muted">Geschätztes 1RM (Bestwert): <b style="color:var(--text)">${fmt(Math.round(best * 2) / 2)} kg</b></p>`;
      html += progressChart(id);
    }
    html += `<div class="list">${hist.map(({ w, en }) => `<a class="item" href="#/w/${w.id}"><div class="grow"><div class="sub">${dateFmt(w.date)}</div>
      <div>${en.sets.map((s) => isCardio(ex) ? `${fmt(s.w)} min` : `${fmt(s.w) || 0}×${s.r}`).join(" · ")}</div></div></a>`).join("")}</div>`;
  }
  if (ex.src && ex.img?.length) html += `<p class="small muted mt">Bildquelle: ${ex.src === "lib" ? h(ex.credit) : ex.src === "wger" ? "wger.de (CC-BY-SA)" : "free-exercise-db (gemeinfrei)"}</p>`;
  if (ex.custom) html += `<button class="btn danger block mt" data-act="del-custom" data-id="${h(ex.id)}">Eigene Übung löschen</button>`;
  view.innerHTML = html;
}

// Verlauf des geschätzten 1RM pro Einheit als kleine Linie
function progressChart(id) {
  const pts = [];
  for (const w of state.workouts) {
    const en = w.entries.find((x) => x.exId === id);
    if (!en) continue;
    const v = Math.max(0, ...en.sets.filter((s) => s.type !== "W").map((s) => e1rm(s.w, s.r)));
    if (v) pts.push([new Date(w.date), v]);
  }
  if (pts.length < 2) return "";
  const W = 320, H = 110, pad = 8;
  const vs = pts.map((p) => p[1]), lo = Math.min(...vs), hi = Math.max(...vs), span = hi - lo || 1;
  const xy = pts.map((p, i) => [pad + (i / (pts.length - 1)) * (W - 2 * pad), H - pad - ((p[1] - lo) / span) * (H - 2 * pad)]);
  return `<div class="card"><div class="row between small muted"><span>Geschätztes 1RM</span><span>${fmt(Math.round(lo))}–${fmt(Math.round(hi))} kg</span></div>
    <svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="Verlauf geschätztes 1RM">
    <polyline fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" points="${xy.map((p) => p.join(",")).join(" ")}"/>
    ${xy.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="var(--accent)"/>`).join("")}</svg>
    <div class="row between small muted"><span>${dateFmt(pts[0][0], { day: "2-digit", month: "2-digit" })}</span><span>${dateFmt(pts.at(-1)[0], { day: "2-digit", month: "2-digit" })}</span></div></div>`;
}

// ================= Volumen =================
let volOffset = 0;
function renderVolume() {
  setTop("Wochenvolumen");
  const start = weekStart(new Date());
  start.setDate(start.getDate() + volOffset * 7);
  const end = new Date(start); end.setDate(end.getDate() + 6);
  const wv = weeklyVolume(start);
  const scale = TARGET.max + 6;
  let html = `<div class="row between"><button class="btn sm" data-act="vol" data-d="-1">‹</button>
    <b>${volOffset === 0 ? "Diese Woche" : volOffset === -1 ? "Letzte Woche" : `${dateFmt(start, { day: "2-digit", month: "2-digit" })} – ${dateFmt(end, { day: "2-digit", month: "2-digit" })}`}</b>
    <button class="btn sm" data-act="vol" data-d="1"${volOffset >= 0 ? " disabled style='opacity:.3'" : ""}>›</button></div>
    <div class="stat mt"><div><b>${wv.workouts}</b><span>Trainings</span></div><div><b>${wv.sets}</b><span>Sätze</span></div><div><b>${Math.round(wv.cardioMin)}</b><span>Cardio-min</span></div></div>
    <h2>Harte Sätze pro Muskel</h2>
    <p class="small muted">Hauptmuskel zählt 1 Satz, Hilfsmuskel ½. Grüne Zone: ${TARGET.min}–${TARGET.max} Sätze/Woche als grobe Orientierung.</p>`;
  for (const [g, label] of Object.entries(GROUPS)) {
    const v = wv.vol[g];
    const cls = v > TARGET.max ? "hi" : v >= TARGET.min ? "ok" : "";
    html += `<div class="vol"><div class="row between small"><span>${label}</span><b>${fmt(v)}</b></div>
      <div class="bar"><div class="zone" style="left:${(TARGET.min / scale) * 100}%;width:${((TARGET.max - TARGET.min) / scale) * 100}%"></div>
      <div class="fill ${cls}" style="width:${Math.min(100, (v / scale) * 100)}%"></div></div></div>`;
  }
  // Verlauf der letzten 6 Wochen
  html += `<h2>Sätze pro Woche</h2><div class="card">`;
  const weeks = [];
  for (let i = 5; i >= 0; i--) { const s = weekStart(new Date()); s.setDate(s.getDate() - i * 7); weeks.push([s, weeklyVolume(s).sets]); }
  const mx = Math.max(10, ...weeks.map((x) => x[1]));
  html += `<div class="row" style="align-items:flex-end;height:110px;gap:8px">${weeks.map(([s, n]) => `<div class="grow center">
    <div class="small">${n}</div><div style="height:${(n / mx) * 80}px;background:var(--accent);border-radius:6px 6px 2px 2px;opacity:${n ? 1 : .2};min-height:3px"></div>
    <div class="small muted">${dateFmt(s, { day: "2-digit", month: "2-digit" })}</div></div>`).join("")}</div></div>`;
  view.innerHTML = html;
}

// ================= Mehr / Einstellungen =================
function renderMore() {
  setTop("Mehr");
  const st = state.settings;
  const opt = (vals, cur, lab) => vals.map((v) => `<option value="${v}"${v === cur ? " selected" : ""}>${lab(v)}</option>`).join("");
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  view.innerHTML = `
    ${standalone ? "" : `<div class="card hero"><h3>Auf den Homescreen legen</h3>
      <p class="small">In Safari unten auf <b>Teilen</b> (□↑) tippen, dann <b>„Zum Home-Bildschirm“</b>. Danach startet die App wie eine normale App, auch offline.</p></div>`}
    <h2>Auswertung</h2><div class="list"><a class="item chev" href="#/volume"><div class="grow"><div class="name">Wochenvolumen</div><div class="sub">Sätze pro Muskelgruppe</div></div></a></div>
    <h2>Einstellungen</h2><div class="card">
      <label class="lbl">Gewichtssteigerung bei Progression</label>
      <select class="field" data-set="increment">${opt([1, 1.25, 2, 2.5, 5], st.increment, (v) => `${fmt(v)} kg`)}</select>
      <label class="lbl">Pausentimer nach jedem Satz</label>
      <select class="field" data-set="restSec">${opt([0, 60, 90, 120, 150, 180, 240], st.restSec, (v) => (v ? `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")} min` : "aus"))}</select>
      <label class="lbl">Hantelstange (für Scheibenrechner)</label>
      <select class="field" data-set="bar">${opt([10, 15, 20], st.bar, (v) => `${v} kg`)}</select>
    </div>
    <h2>Daten</h2><div class="card">
      <p class="small muted">Deine Daten liegen nur auf diesem Gerät. Mach ab und zu eine Sicherung (z. B. in iCloud Drive).</p>
      <p class="small">${state.workouts.length} Trainings · ${state.mesos.length} Mesozyklen · ${state.customExercises.length} eigene Übungen</p>
      <button class="btn block mt" data-act="export">Sicherung exportieren</button>
      <label class="btn block mt">Sicherung importieren (ersetzt alles)<input type="file" accept="application/json,.json" id="importfile" hidden></label>
      <button class="btn danger block mt" data-act="reset">Alle Daten löschen</button>
    </div>
    <h2>Zweites Telefon</h2><div class="card">
      <p class="small muted">Nutzt du die App auf zwei Telefonen? So gleichst du sie ab, ohne dass etwas verloren geht oder doppelt erscheint:</p>
      <ol class="howto small"><li>Auf Telefon A: <b>Senden</b> und per AirDrop, Mail oder in iCloud Drive ablegen.</li>
        <li>Auf Telefon B: <b>Zusammenführen</b> und die Datei wählen.</li>
        <li>Danach dasselbe in die andere Richtung.</li></ol>
      <button class="btn block mt" data-act="share">Senden an anderes Telefon</button>
      <label class="btn block mt">Zusammenführen mit Datei<input type="file" accept="application/json,.json" id="mergefile" hidden></label>
    </div>
    <h2>Über</h2><div class="card small muted">
      <p>Train Smarter · private Web-App · <b style="color:var(--text)">Version ${APP_VERSION}</b></p>
      <button class="btn block" data-act="update-app">App neu laden (Update erzwingen)</button>
      <p class="small">Löscht nur den Zwischenspeicher der App-Dateien. Trainings und Einstellungen bleiben erhalten.</p>
      <p>Übungen und Bilder: <a href="https://wger.de" target="_blank" rel="noopener">wger.de</a> (CC-BY-SA) und <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noopener">free-exercise-db</a> (gemeinfrei).</p>
    </div>`;
  $("#importfile").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (!confirm("Sicherung importieren? Die aktuellen Daten auf diesem Gerät werden ersetzt.")) return;
    try { await importBackup(f); reindex(); toast("Sicherung importiert"); render(); }
    catch (err) { alert(err.message); }
  });
  $("#mergefile").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const r = await mergeBackup(f);
      reindex();
      const parts = [r.workouts && `${r.workouts} Trainings`, r.mesos && `${r.mesos} Zyklen`, r.exercises && `${r.exercises} eigene Übungen`, r.notes && `${r.notes} Notizen`].filter(Boolean);
      toast(parts.length ? `Übernommen: ${parts.join(", ")}` : "Schon alles vorhanden, nichts Neues");
      render();
    } catch (err) { alert(err.message); }
  });
}
view.addEventListener("change", (e) => {
  const k = e.target.dataset.set;
  if (!k) return;
  state.settings[k] = Number(e.target.value);
  save();
  toast("Gespeichert");
});

// ================= Bottom Sheet =================
const sheet = $("#sheet");
function openSheet(title, bodyHtml) {
  sheet.innerHTML = `<div class="panel"><div class="panel-head"><b>${h(title)}</b><button class="btn ghost sm" data-act="close-sheet">Schließen</button></div><div class="panel-body">${bodyHtml}</div></div>`;
  sheet.hidden = false;
  document.body.style.overflow = "hidden";
}
function closeSheet() { sheet.hidden = true; sheet.innerHTML = ""; document.body.style.overflow = ""; }
sheet.addEventListener("click", (e) => { if (e.target === sheet) closeSheet(); });

let pickCb = null;
const pickFilter = { q: "", g: "", img: false, limit: 60 };
function openPicker(cb) {
  pickCb = cb;
  pickFilter.q = ""; pickFilter.limit = 60;
  openSheet("Übung wählen", `<div class="search"><input class="field" type="search" id="pickq" placeholder="Suchen…"></div>
    <div id="pickchips">${filterChips(pickFilter)}</div><div id="picklist">${exListHtml(pickFilter, true)}</div>`);
  $("#pickq").addEventListener("input", (e) => { pickFilter.q = e.target.value; pickFilter.limit = 60; $("#picklist").innerHTML = exListHtml(pickFilter, true); });
}

function openNewExercise() {
  const opts = (o) => Object.entries(o).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
  openSheet("Eigene Übung", `
    <label class="lbl">Name</label><input class="field" id="nx-name" placeholder="z. B. Brustpresse Maschine">
    <label class="lbl">Kategorie</label><select class="field" id="nx-cat">${opts(CATEGORY)}</select>
    <label class="lbl">Hauptmuskel</label><select class="field" id="nx-pm"><option value="">– keiner (Cardio) –</option>${opts(GROUPS)}</select>
    <label class="lbl">Hilfsmuskel (optional)</label><select class="field" id="nx-sm"><option value="">–</option>${opts(GROUPS)}</select>
    <button class="btn primary block mt" data-act="save-ex">Speichern</button>`);
}

// ================= Klicks =================
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const act = b.dataset.act;
  const cur = state.current;
  const E = b.dataset.e !== undefined ? Number(b.dataset.e) : null;

  switch (act) {
    case "start-meso": startWorkout(true); break;
    case "start-free": startWorkout(false); break;
    case "finish": finishWorkout(); break;
    case "discard":
      if (confirm("Training wirklich verwerfen? Alle Eingaben gehen verloren.")) { state.current = null; save(); stopTimer(); keepAwake(false); go("#/training"); }
      break;
    case "toggle": {
      const en = cur.entries[E];
      const s = en.sets[b.dataset.s];
      s.done = !s.done;
      s.pr = false;
      // Rekord-Erkennung: geschätztes 1RM über bisherigem Bestwert
      if (s.done && s.type !== "W" && !isCardio(getEx(en.exId))) {
        const prev = bestE1rm(en.exId);
        const inSession = Math.max(0, ...en.sets.filter((x) => x !== s && x.done && x.type !== "W").map((x) => e1rm(x.w, x.r)));
        const v = e1rm(s.w, s.r);
        if (prev > 0 && v > prev && v > inSession) {
          s.pr = true;
          toast(`★ Neuer Rekord: ${fmt(s.w)} kg × ${s.r} (1RM ≈ ${fmt(Math.round(v * 2) / 2)} kg)`);
        }
      }
      save();
      const tr = b.closest("tr");
      tr.classList.toggle("done", s.done);
      b.classList.toggle("on", s.done);
      const n = tr.querySelector("td.n");
      n.textContent = n.textContent.replace("★", "") + (s.pr ? "★" : "");
      if (s.done && state.settings.restSec) startTimer(s.type === "W" ? 60 : undefined);
      break;
    }
    case "warmup": {
      const en = cur.entries[E];
      const first = en.sets.find((x) => x.type !== "W" && num(x.w) > 0);
      if (!first) { toast("Erst das Arbeitsgewicht eintragen"); closeSheet(); break; }
      en.sets = [...warmupSets(first.w, state.settings.increment, state.settings.bar), ...en.sets.filter((x) => x.type !== "W")];
      save(); closeSheet(); renderWorkout(); break;
    }
    case "plates": {
      const en = cur.entries[E];
      const ws = [...new Set(en.sets.map((x) => num(x.w)).filter((x) => x > 0))].sort((a, b) => a - b);
      const bar = state.settings.bar;
      const rows = ws.map((w) => {
        const p = platesPerSide(w, bar);
        if (!p) return `<div class="row between"><b>${fmt(w)} kg</b><span class="muted">leichter als die Stange</span></div>`;
        return `<div class="row between mt"><b>${fmt(w)} kg</b><span>${p.plates.length ? p.plates.map((x) => `<span class="tag p">${fmt(x)}</span>`).join("") : "nur Stange"}${p.rest ? ` <span class="muted small">(+${fmt(p.rest)} kg fehlt)</span>` : ""}</span></div>`;
      }).join("");
      openSheet("Scheibenrechner", `<p class="small muted">Scheiben pro Seite, Stange ${bar} kg (änderbar unter „Mehr“).</p>${rows || `<div class="empty">Noch kein Gewicht eingetragen.</div>`}`);
      sheet.querySelector(".panel").style.height = "auto";
      break;
    }
    case "fb": {
      fbDraft[b.dataset.g] = Number(b.dataset.v);
      b.parentElement.querySelectorAll("button").forEach((x) => x.classList.toggle("primary", x === b));
      break;
    }
    case "fb-save": commitWorkout(sheet._entries, fbDraft); break;
    case "repeat": {
      const src = state.workouts.find((w) => w.id === b.dataset.id);
      state.current = { id: uid(), date: new Date().toISOString(), name: src.name.replace(/^(?!Wdh\.)/, "Wdh. "),
        entries: src.entries.map((en) => newEntry(en.exId, { sets: en.sets.filter((s) => s.type !== "W").length || 1, repMin: en.repMin ?? 8, repMax: en.repMax ?? 12, rir: en.rir ?? "" })) };
      save(); go("#/workout"); break;
    }
    case "add-set": {
      const sets = cur.entries[E].sets;
      const l = sets.at(-1) || { w: "", r: "", rir: "" };
      sets.push({ w: l.w, r: l.r, rir: l.rir, done: false });
      save(); renderWorkout(); break;
    }
    case "del-set": cur.entries[E].sets.pop(); save(); renderWorkout(); break;
    case "entry-menu": {
      const cardioEx = isCardio(getEx(cur.entries[E].exId));
      openSheet(exName(getEx(cur.entries[E].exId)), `
        ${cardioEx ? "" : `<button class="btn block" data-act="warmup" data-e="${E}">Aufwärmsätze hinzufügen</button>
        <button class="btn block mt" data-act="plates" data-e="${E}">Scheibenrechner</button>`}
        ${E > 0 ? `<button class="btn block mt" data-act="entry-up" data-e="${E}">Nach oben verschieben</button>` : ""}
        <button class="btn block mt" data-act="entry-swap" data-e="${E}">Übung tauschen</button>
        <button class="btn danger block mt" data-act="entry-del" data-e="${E}">Übung entfernen</button>`);
      sheet.querySelector(".panel").style.height = "auto";
      break;
    }
    case "entry-up": { const a = cur.entries; [a[E - 1], a[E]] = [a[E], a[E - 1]]; save(); closeSheet(); renderWorkout(); break; }
    case "entry-del": cur.entries.splice(E, 1); save(); closeSheet(); renderWorkout(); break;
    case "entry-swap": {
      const old = cur.entries[E];
      openPicker((id) => {
        cur.entries[E] = newEntry(id, { sets: old.sets.length, repMin: old.repMin, repMax: old.repMax, rir: old.rir });
        save(); renderWorkout();
      });
      break;
    }
    case "add-ex": openPicker((id) => { cur.entries.push(newEntry(id)); save(); renderWorkout(); window.scrollTo(0, document.body.scrollHeight); }); break;
    case "ex-view": case "ex-info": e.preventDefault(); openViewer(b.dataset.id); break;
    case "prog-start": startProgram(b.dataset.id); break;
    case "run-resume": resumeProgram(); break;
    case "del-workout":
      if (confirm("Dieses Training löschen?")) {
        state.workouts = state.workouts.filter((w) => w.id !== b.dataset.id);
        (state.deleted ||= []).push(b.dataset.id); // merkt sich das Löschen, damit es beim Zusammenführen nicht zurückkommt
        save(); go("#/history");
      }
      break;

    // Plan
    case "new-meso":
      openSheet("Neuer Mesozyklus", `<p class="muted small">Mit einer Vorlage starten (später frei anpassbar) oder leer beginnen.</p>
        ${TEMPLATES.map((t, i) => `<button class="item card" data-act="tpl" data-i="${i}"><div class="grow"><div class="name">${h(t.name)}</div>
          <div class="sub">${t.days.map((d) => h(d.name)).join(" · ")}</div></div></button>`).join("")}
        <button class="btn block mt" data-act="tpl" data-i="-1">Leer beginnen</button>`);
      break;
    case "tpl": newMeso(TEMPLATES[Number(b.dataset.i)] || null); break;
    case "activate": state.activeMesoId = b.dataset.id; save(); toast("Aktiver Zyklus gesetzt"); render(); break;
    case "del-meso":
      if (confirm("Mesozyklus löschen? Gespeicherte Trainings bleiben erhalten.")) {
        state.mesos = state.mesos.filter((m) => m.id !== b.dataset.id);
        if (state.activeMesoId === b.dataset.id) state.activeMesoId = null;
        save(); go("#/plan");
      }
      break;
    case "add-day": { const m = state.mesos.find((x) => x.id === view.dataset.meso); m.days.push({ id: uid(), name: `Tag ${m.days.length + 1}`, items: [] }); save(); render(); break; }
    case "del-day": {
      const m = state.mesos.find((x) => x.id === view.dataset.meso);
      if (m.days.length > 1 && confirm(`„${m.days[b.dataset.d].name}“ löschen?`)) { m.days.splice(b.dataset.d, 1); save(); render(); }
      break;
    }
    case "add-item": {
      const m = state.mesos.find((x) => x.id === view.dataset.meso);
      const d = m.days[b.dataset.d];
      openPicker((id) => { d.items.push({ exId: id, sets: 3, repMin: 8, repMax: 12 }); save(); render(); });
      break;
    }
    case "del-item": { const m = state.mesos.find((x) => x.id === view.dataset.meso); m.days[b.dataset.d].items.splice(b.dataset.i, 1); save(); render(); break; }
    case "up-item": {
      const m = state.mesos.find((x) => x.id === view.dataset.meso);
      const a = m.days[b.dataset.d].items, i = Number(b.dataset.i);
      [a[i - 1], a[i]] = [a[i], a[i - 1]]; save(); render(); break;
    }

    // Übungen
    case "chip": case "chip-img": case "more-ex": {
      const inSheet = !!b.closest("#sheet");
      const f = inSheet ? pickFilter : exFilter;
      if (act === "chip") { f.g = b.dataset.g; f.limit = 60; }
      if (act === "chip-img") { f.img = !f.img; f.limit = 60; }
      if (act === "more-ex") f.limit += 60;
      if (inSheet) { $("#pickchips").innerHTML = filterChips(f); $("#picklist").innerHTML = exListHtml(f, true); }
      else { const chips = view.querySelector(".chips"); chips.outerHTML = filterChips(f); $("#exlist").innerHTML = exListHtml(f); }
      break;
    }
    case "pick": { const cb = pickCb; closeSheet(); cb?.(b.dataset.id); break; }
    case "new-ex": openNewExercise(); break;
    case "save-ex": {
      const name = $("#nx-name").value.trim();
      if (!name) { $("#nx-name").focus(); return; }
      const pm = $("#nx-pm").value, sm = $("#nx-sm").value, c = $("#nx-cat").value;
      const ex = { id: "c" + uid(), n: name, c, pm: pm ? [pm] : [], sm: sm && sm !== pm ? [sm] : [], eq: [], custom: true };
      state.customExercises.push(ex);
      save(); reindex(); closeSheet(); toast("Übung angelegt");
      go(`#/ex/${ex.id}`);
      break;
    }
    case "del-custom":
      if (confirm("Eigene Übung löschen? Sie verschwindet auch aus Plänen.")) {
        const id = b.dataset.id;
        state.customExercises = state.customExercises.filter((x) => x.id !== id);
        for (const m of state.mesos) for (const d of m.days) d.items = d.items.filter((i) => i.exId !== id);
        save(); reindex(); go("#/ex");
      }
      break;

    case "update-app":
      (async () => {
        try {
          for (const r of await navigator.serviceWorker?.getRegistrations?.() || []) await r.unregister();
          for (const k of await caches.keys()) if (k.startsWith("ts-v")) await caches.delete(k);
        } catch { /* egal, dann eben nur neu laden */ }
        location.reload();
      })();
      break;
    case "more-hist": histWeeks += 4; renderHistory(); break;
    case "vol": volOffset = Math.min(0, volOffset + Number(b.dataset.d)); renderVolume(); break;
    case "close-sheet": closeSheet(); break;
    case "export": exportBackup(); break;
    case "share": shareBackup().then((r) => { if (r === "downloaded") toast("Datei gespeichert"); }); break;
    case "reset":
      if (confirm("Wirklich ALLE Trainings, Pläne und eigenen Übungen auf diesem Gerät löschen?") && confirm("Sicher? Das lässt sich nicht rückgängig machen.")) {
        resetAll(); reindex(); stopTimer(); toast("Alle Daten gelöscht"); go("#/training");
      }
      break;
  }
});

// ================= Start =================
(async function init() {
  view.innerHTML = `<div class="empty">Lade Übungen…</div>`;
  try { await loadExercises(); }
  catch { view.innerHTML = `<div class="empty">Übungen konnten nicht geladen werden. Bitte mit Internet erneut öffnen.</div>`; return; }
  initPlayer({ openViewer, openSmall, openSheet, closeSheet, toast, go, keepAwake });
  lastHash = location.hash;
  render();
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    // Neue Version erkannt: Seite neu laden (nicht mitten im Programm, dann erst danach)
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController) return;
      if (state.run || state.current) toast("Update bereit, App nach dem Training neu öffnen");
      else location.reload();
    });
    navigator.serviceWorker.register("sw.js").then((r) => r.update()).catch(() => {});
    // Übungsbilder im Hintergrund laden, damit Programme auch ohne Netz laufen
    const imgs = LIB.flatMap((e) => e.img);
    (window.requestIdleCallback || setTimeout)(async () => { for (const u of imgs) { try { await fetch(u); } catch { return; } } });
  }
})();
