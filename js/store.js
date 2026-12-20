// Datenhaltung: alles lokal im Browser (localStorage), plus Backup als JSON-Datei.
const KEY = "train-smarter-v1";

const DEFAULT = () => ({
  version: 1,
  settings: { increment: 2.5, restSec: 120, bar: 20 },
  customExercises: [],
  exNotes: {},
  mesos: [],
  activeMesoId: null,
  workouts: [],
  deleted: [], // IDs gelöschter Trainings (für das Zusammenführen zweier Geräte)
  current: null,
  run: null, // laufendes Programm (Rücken & Core)
});

export let state = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT();
    const d = DEFAULT(), s = JSON.parse(raw);
    return { ...d, ...s, settings: { ...d.settings, ...s.settings } };
  } catch {
    return DEFAULT();
  }
}

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    alert("Speichern fehlgeschlagen: " + e.message);
  }
}

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function exportBackup() {
  const blob = new Blob([JSON.stringify(state, null, 1)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `train-smarter-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export async function importBackup(file) {
  const data = JSON.parse(await file.text());
  if (!data || !Array.isArray(data.workouts) || !Array.isArray(data.mesos)) {
    throw new Error("Das ist keine Train-Smarter-Sicherung.");
  }
  state = { ...DEFAULT(), ...data };
  save();
}

// Zusammenführen statt Ersetzen: Daten vom zweiten Gerät dazunehmen, nichts Lokales überschreiben.
// Trainings, Zyklen und eigene Übungen werden über ihre ID verglichen (IDs sind geräteübergreifend eindeutig).
// Bei Konflikten gewinnt der lokale Stand. Gelöschte Trainings bleiben gelöscht.
export function mergeData(data) {
  const add = (mine, theirs, skip = () => false) => {
    const ids = new Set(mine.map((x) => x.id));
    const fresh = (theirs || []).filter((x) => x && x.id && !ids.has(x.id) && !skip(x));
    mine.push(...fresh);
    return fresh.length;
  };
  const gone = new Set([...(state.deleted || []), ...(data.deleted || [])]);
  state.deleted = [...gone];
  state.workouts = state.workouts.filter((w) => !gone.has(w.id));
  const r = {
    workouts: add(state.workouts, data.workouts, (w) => gone.has(w.id)),
    mesos: add(state.mesos, data.mesos),
    exercises: add(state.customExercises, data.customExercises),
    notes: 0,
  };
  state.workouts.sort((a, b) => new Date(a.date) - new Date(b.date));
  for (const [k, v] of Object.entries(data.exNotes || {})) {
    if (!state.exNotes[k]) { state.exNotes[k] = v; r.notes++; }
  }
  if (!state.activeMesoId && data.activeMesoId && state.mesos.some((m) => m.id === data.activeMesoId)) state.activeMesoId = data.activeMesoId;
  save();
  return r;
}

export async function mergeBackup(file) {
  const data = JSON.parse(await file.text());
  if (!data || !Array.isArray(data.workouts) || !Array.isArray(data.mesos)) {
    throw new Error("Das ist keine Train-Smarter-Sicherung.");
  }
  return mergeData(data);
}

// Sicherung über das Teilen-Menü des Telefons senden (AirDrop, Mail, Nachrichten, Dateien …); sonst als Download
export async function shareBackup() {
  const name = `train-smarter-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([JSON.stringify(state)], name, { type: "application/json" });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: "Train Smarter" }); return "shared"; }
    catch (e) { if (e.name === "AbortError") return "cancelled"; }
  }
  exportBackup();
  return "downloaded";
}

export function resetAll() {
  state = DEFAULT();
  save();
}

// Browser bitten, die Daten nicht automatisch zu löschen
navigator.storage?.persist?.().catch(() => {});
