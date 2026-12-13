// Trainingslogik: Mesozyklus-Wochen, Progression, Wochenvolumen
import { state } from "./store.js";
import { getEx, isCardio, GROUPS } from "./data.js";

// ---------- Mesozyklus ----------
export const activeMeso = () => state.mesos.find((m) => m.id === state.activeMesoId) || null;

export function mesoProgress(meso) {
  const done = state.workouts.filter((w) => w.mesoId === meso.id).length;
  const perWeek = Math.max(1, meso.days.length);
  const week = Math.floor(done / perWeek) + 1;
  const dayIndex = done % perWeek;
  return { done, week, dayIndex, finished: week > meso.weeks, total: perWeek * meso.weeks };
}

export const isDeload = (meso, week) => meso.deload && week === meso.weeks && meso.weeks > 1;

export function targetRir(meso, week) {
  if (isDeload(meso, week)) return 4;
  const trainWeeks = meso.deload ? meso.weeks - 1 : meso.weeks;
  if (trainWeeks <= 1) return meso.rirStart;
  return Math.max(0, Math.round(meso.rirStart * (1 - (week - 1) / (trainWeeks - 1))));
}

// Feedback-Anpassung: Summe der Bewertungen (−1/0/+1) für die Hauptmuskelgruppe
// aus früheren Einheiten desselben Trainingstags in diesem Zyklus.
export function feedbackDelta(meso, dayId, exId) {
  const g = getEx(exId).pm?.[0];
  if (!g) return 0;
  let d = 0;
  for (const w of state.workouts) if (w.mesoId === meso.id && w.dayId === dayId && w.feedback?.[g]) d += w.feedback[g];
  return Math.max(-2, Math.min(3, d));
}

export function targetSets(meso, item, week, dayId) {
  if (isDeload(meso, week)) return Math.max(1, Math.ceil(item.sets / 2));
  const fb = dayId ? feedbackDelta(meso, dayId, item.exId) : 0;
  return Math.max(1, item.sets + (meso.addSetsWeekly ? Math.min(week - 1, 3) : 0) + fb);
}

// ---------- Progression (doppelte Progression) ----------
// Letzte Einheit dieser Übung finden (nur erledigte Sätze)
export function lastPerformance(exId, beforeWorkoutId) {
  for (let i = state.workouts.length - 1; i >= 0; i--) {
    const w = state.workouts[i];
    if (w.id === beforeWorkoutId) continue;
    const en = w.entries.find((e) => e.exId === exId);
    const sets = en?.sets.filter((s) => s.done && s.type !== "W" && num(s.r) > 0);
    if (sets?.length) return { date: w.date, sets };
  }
  return null;
}

export const num = (v) => {
  const n = parseFloat(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};

const roundTo = (x, step) => Math.round(x / step) * step;

/**
 * Vorschlag für eine Übung: Liste von Sätzen {w, r, rir} plus Hinweistext.
 * Regel: Alle Sätze der letzten Einheit am oberen Ende der Wiederholungsspanne
 * → Gewicht erhöhen und unten neu starten. Sonst gleiches Gewicht, +1 Wdh.
 */
export function suggest(exId, { sets = 3, repMin = 8, repMax = 12, rir = "", deload = false, inc } = {}) {
  const ex = getEx(exId);
  const step = inc || state.settings.increment || 2.5;
  const last = lastPerformance(exId);
  const out = [];
  let hint = "";
  if (isCardio(ex)) {
    for (let i = 0; i < sets; i++) out.push({ w: last?.sets[i]?.w ?? last?.sets.at(-1)?.w ?? "", r: last?.sets[i]?.r ?? "", rir: "" });
    return { sets: out, hint: last ? "Letztes Mal: " + last.sets.map((s) => `${s.w || "–"} min`).join(", ") : "" };
  }
  if (last?.sets.some((s) => s.u === "s")) {
    // Zeitübung (z. B. Plank aus einem Programm): Sekunden statt Wiederholungen
    for (let i = 0; i < sets; i++) out.push({ w: "", r: last.sets[i]?.r ?? last.sets.at(-1).r, rir: "" });
    return { sets: out, hint: `Zeitübung: in der Spalte Wdh die Sekunden eintragen (letztes Mal ${last.sets.map((s) => s.r).join(", ")} s)` };
  }
  if (!last) {
    for (let i = 0; i < sets; i++) out.push({ w: "", r: repMin, rir });
    return { sets: out, hint: "Erstes Mal: Gewicht wählen, bei dem " + repMin + "–" + repMax + " Wdh. mit RIR " + (rir === "" ? "2" : rir) + " gehen." };
  }
  const topW = Math.max(...last.sets.map((s) => num(s.w)));
  const topSets = last.sets.filter((s) => num(s.w) === topW);
  const allAtTop = topSets.length >= Math.min(sets, last.sets.length) && topSets.every((s) => num(s.r) >= repMax);
  if (deload) {
    for (let i = 0; i < sets; i++) out.push({ w: fmt(topW), r: repMin, rir });
    hint = "Deload: gleiches Gewicht, wenige Wdh., locker bleiben.";
  } else if (allAtTop && topW > 0) {
    const nw = roundTo(topW + step, 0.25);
    for (let i = 0; i < sets; i++) out.push({ w: fmt(nw), r: repMin, rir });
    hint = `↑ Gewicht +${fmt(step)} kg (letztes Mal alle Sätze ≥ ${repMax} Wdh.)`;
  } else {
    for (let i = 0; i < sets; i++) {
      const ref = last.sets[i] || last.sets.at(-1);
      const r = Math.min(repMax, Math.max(repMin, num(ref.r) + 1));
      out.push({ w: ref.w === "" ? "" : fmt(num(ref.w)), r, rir });
    }
    hint = "Ziel: +1 Wdh. pro Satz gegenüber letztem Mal";
  }
  return { sets: out, hint };
}

export const fmt = (n) => (n === "" || n == null ? "" : String(Math.round(num(n) * 100) / 100).replace(".", ","));

export const e1rm = (w, r) => (num(r) > 0 && num(w) > 0 ? num(w) * (1 + num(r) / 30) : 0);

// Bestwert (geschätztes 1RM) einer Übung aus gespeicherten Trainings
export function bestE1rm(exId) {
  let best = 0;
  for (const w of state.workouts) for (const en of w.entries) if (en.exId === exId)
    for (const s of en.sets) if (s.type !== "W") best = Math.max(best, e1rm(s.w, s.r));
  return best;
}

// Aufwärmsätze zum Arbeitsgewicht (40/60/80 %)
export function warmupSets(workW, step = 2.5, bar = 20) {
  const w = num(workW);
  if (w <= 0) return [];
  const plan = w >= 60 ? [[0.4, 10], [0.6, 5], [0.8, 3]] : w >= 30 ? [[0.5, 8], [0.75, 4]] : [[0.5, 8]];
  const out = [];
  for (const [p, r] of plan) {
    const x = Math.max(Math.min(bar, w), roundTo(w * p, step));
    if (x < w && !out.some((s) => num(s.w) === x)) out.push({ w: fmt(x), r, rir: "", done: false, type: "W" });
  }
  return out;
}

// Scheiben pro Seite für ein Zielgewicht
export function platesPerSide(target, bar = 20, plates = [25, 20, 15, 10, 5, 2.5, 1.25]) {
  let rest = (num(target) - bar) / 2;
  if (rest < 0) return null;
  const out = [];
  for (const p of plates) while (rest >= p - 1e-9) { out.push(p); rest -= p; }
  return { plates: out, rest: Math.round(rest * 2 * 100) / 100 };
}

// ---------- Wochenvolumen ----------
export function weekStart(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  const day = (x.getDay() + 6) % 7; // Montag = 0
  x.setDate(x.getDate() - day);
  return x;
}

export function weeklyVolume(start) {
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  const vol = Object.fromEntries(Object.keys(GROUPS).map((g) => [g, 0]));
  let workouts = 0, sets = 0, tonnage = 0, cardioMin = 0;
  for (const w of state.workouts) {
    const d = new Date(w.date);
    if (d < start || d >= end) continue;
    workouts++;
    for (const en of w.entries) {
      const ex = getEx(en.exId);
      const done = en.sets.filter((s) => s.done && s.type !== "W");
      if (isCardio(ex)) { cardioMin += done.reduce((a, s) => a + num(s.w), 0); continue; }
      sets += done.length;
      tonnage += done.reduce((a, s) => a + num(s.w) * num(s.r), 0);
      for (const g of ex.pm || []) if (g in vol) vol[g] += done.length;
      for (const g of ex.sm || []) if (g in vol) vol[g] += done.length * 0.5;
    }
  }
  return { vol, workouts, sets, tonnage, cardioMin };
}
