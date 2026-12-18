// Shared helpers for the profile images.
// Fonts are embedded inside each SVG because GitHub shows SVGs as plain
// images, and images aren't allowed to load fonts from anywhere else.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const profile = JSON.parse(readFileSync(join(ROOT, "profile.json"), "utf8"));

const FONTS = {
  hand: "homemade-apple",
  title: "monsieur-la-doulaise",
  body: "im-fell-english",
  mono: "cutive-mono",
};

// Returns a <style> block with @font-face rules for the fonts you ask for.
export function fontFaces(...keys) {
  return keys
    .map((k) => {
      const b64 = readFileSync(join(ROOT, "assets/fonts", FONTS[k] + ".woff2")).toString("base64");
      return `@font-face{font-family:${k};src:url(data:font/woff2;base64,${b64}) format('woff2');}`;
    })
    .join("\n");
}

// Escapes text so characters like & and < can't break the SVG.
export const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Small seeded random, so the same input always gives the same picture.
export function seeded(seedText) {
  let h = 2166136261;
  for (const c of String(seedText)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export function save(rel, svg) {
  const out = join(ROOT, rel);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, svg.replace(/\n\s+/g, "\n").trim() + "\n");
  console.log("wrote", rel, Math.round(svg.length / 1024) + " KB");
}

// Grainy "ink" filter used by stamps and the checkout card.
export const inkFilter = (id, seed = 3) => `
  <filter id="${id}" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="${seed}" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.9 1.4" result="holes"/>
    <feComposite in="SourceGraphic" in2="holes" operator="in" result="speckled"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="${seed + 7}" result="w"/>
    <feDisplacementMap in="speckled" in2="w" scale="2.2"/>
  </filter>`;
