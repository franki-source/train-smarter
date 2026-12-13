// Übungsdatenbank, Muskelgruppen, Vorlagen
import { state } from "./store.js";
import { LIB } from "./library.js";

export const GROUPS = {
  brust: "Brust",
  ruecken: "Rücken",
  schultern: "Schultern",
  bizeps: "Bizeps",
  trizeps: "Trizeps",
  quadrizeps: "Quadrizeps",
  beinbeuger: "Beinbeuger",
  gesaess: "Gesäß",
  waden: "Waden",
  bauch: "Bauch",
};

// Richtwerte harte Sätze pro Woche (grobe Orientierung, anpassbar später)
export const TARGET = { min: 10, max: 20 };

export const CATEGORY = {
  Chest: "Brust", Back: "Rücken", Shoulders: "Schultern", Arms: "Arme",
  Legs: "Beine", Calves: "Waden", Abs: "Bauch", Cardio: "Cardio",
};

const CAT_ICON = { Cardio: "♥", Legs: "⟂", Calves: "⟂", Abs: "▦", Back: "◭" };
export const catIcon = (c) => CAT_ICON[c] || "▬";

const EQUIP = {
  Kettlebell: "Kettlebell", Dumbbell: "Kurzhantel", Barbell: "Langhantel", Bench: "Bank",
  "Gym mat": "Matte", "none (bodyweight exercise)": "Körpergewicht", "SZ-Bar": "SZ-Stange",
  "Cable machine": "Kabelzug", "Pull-up bar": "Klimmzugstange", "Incline bench": "Schrägbank",
  "Swiss Ball": "Gymnastikball", "Resistance band": "Widerstandsband",
};
export const equipName = (e) => EQUIP[e] || e;

let base = [];
let byId = new Map();

export async function loadExercises() {
  const res = await fetch("data/exercises.json");
  base = [...LIB, ...(await res.json())]; // kuratierte Rücken-/Core-Übungen zuerst
  reindex();
}

export function reindex() {
  byId = new Map([...base, ...state.customExercises].map((e) => [e.id, e]));
}

export const allExercises = () => [...state.customExercises, ...base];
export const getEx = (id) => byId.get(id) || { id, n: "Unbekannte Übung", c: "", pm: [], sm: [], eq: [] };
export const exName = (e) => e.de || e.n;
export const isCardio = (e) => e.c === "Cardio";

const fold = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss");

export function searchExercises(q, group, onlyImg) {
  const terms = fold(q || "").split(/\s+/).filter(Boolean);
  let list = allExercises();
  if (group === "cardio") list = list.filter(isCardio);
  else if (group === "eigene") list = list.filter((e) => e.custom);
  else if (group) list = list.filter((e) => e.pm.includes(group));
  if (onlyImg) list = list.filter((e) => e.img);
  if (terms.length) {
    list = list.filter((e) => {
      const hay = fold(`${e.n} ${e.de || ""} ${(e.eq || []).map(equipName).join(" ")}`);
      return terms.every((t) => hay.includes(t));
    });
  }
  // Übungen mit Bild und bereits genutzte zuerst
  const used = usedCounts();
  return list.sort((a, b) => (used[b.id] || 0) - (used[a.id] || 0) || (!!b.lib - !!a.lib) || (!!b.img - !!a.img) || exName(a).localeCompare(exName(b), "de"));
}

let usedCache = null, usedLen = -1;
export function usedCounts() {
  if (usedLen === state.workouts.length && usedCache) return usedCache;
  usedCache = {};
  for (const w of state.workouts) for (const en of w.entries) usedCache[en.exId] = (usedCache[en.exId] || 0) + 1;
  usedLen = state.workouts.length;
  return usedCache;
}

// Vorlagen für Mesozyklen
const it = (exId, sets = 3, repMin = 8, repMax = 12) => ({ exId, sets, repMin, repMax });
export const TEMPLATES = [
  {
    name: "Ganzkörper 3×/Woche",
    days: [
      { name: "Ganzkörper A", items: [it("w615", 3, 6, 10), it("w73", 3, 6, 10), it("w1117"), it("w348", 2, 10, 15), it("w92", 2, 10, 15)] },
      { name: "Ganzkörper B", items: [it("w507", 3, 6, 10), it("w567"), it("w355"), it("w365", 2, 10, 15), it("w805", 2, 10, 15)] },
      { name: "Ganzkörper C", items: [it("w371", 3, 10, 15), it("w537"), it("w81"), it("w622", 3, 10, 15), it("w167", 2, 10, 20)] },
    ],
  },
  {
    name: "Oberkörper / Unterkörper 4×",
    days: [
      { name: "Oberkörper 1", items: [it("w73", 3, 6, 10), it("w83", 3, 6, 10), it("w567"), it("w355"), it("w92", 2, 10, 15), it("w805", 2, 10, 15)] },
      { name: "Unterkörper 1", items: [it("w615", 3, 6, 10), it("w507", 3, 8, 12), it("w365", 3, 10, 15), it("w622", 3, 10, 15), it("w167", 2, 10, 20)] },
      { name: "Oberkörper 2", items: [it("w537"), it("w1117"), it("w348", 3, 12, 20), it("w475", 3, 5, 10), it("w204", 2, 10, 15), it("w1900", 2, 10, 15)] },
      { name: "Unterkörper 2", items: [it("w371", 3, 10, 15), it("w294", 3, 8, 12), it("w367", 3, 10, 15), it("w590", 3, 12, 20), it("w171", 2, 10, 20)] },
    ],
  },
];
