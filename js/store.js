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

export function resetAll() {
  state = DEFAULT();
  save();
}

// Browser bitten, die Daten nicht automatisch zu löschen
navigator.storage?.persist?.().catch(() => {});
