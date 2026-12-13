// Gemeinsame Anzeige-Bausteine (Übungs-Animation, Anleitung)
import { exName, catIcon } from "./data.js";

export const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Zwei Bilder (Start/Ende) werden als kurze Schleife übergeblendet, sonst Galerie oder Platzhalter
export function mediaHtml(ex, cls = "") {
  const imgs = ex.img || [];
  if (!imgs.length) return `<div class="demo ph ${cls}"><div>${catIcon(ex.c)}${ex.lib ? `<small>Kein Bild vorhanden, Video über die Suche ansehen</small>` : ""}</div></div>`;
  const anim = imgs.length === 2 && (ex.src === "lib" || ex.src === "free-exercise-db");
  if (anim) return `<div class="demo anim ${cls}">${imgs.map((u) => `<img src="${h(u)}" alt="">`).join("")}</div>`;
  if (imgs.length === 1) return `<div class="demo ${cls}"><img src="${h(imgs[0])}" alt=""></div>`;
  return `<div class="gallery">${imgs.map((u) => `<img loading="lazy" src="${h(u)}" alt="">`).join("")}</div>`;
}

export const ytUrl = (ex) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${exName(ex)} Übung richtige Ausführung`)}`;

// Schritt-für-Schritt-Anleitung: eigene Hinweise bei kuratierten Übungen, sonst Beschreibung
export function howtoHtml(ex) {
  if (ex.cues?.length) {
    return `<ol class="howto">${ex.cues.map((c) => `<li>${h(c)}</li>`).join("")}</ol>${ex.tip ? `<p class="tip">Tipp: ${h(ex.tip)}</p>` : ""}`;
  }
  return ex.d ? `<p class="desc">${h(ex.d)}</p>` : `<p class="muted small">Für diese Übung gibt es keine Beschreibung.</p>`;
}
