// Builds the shelf of project spines: one small SVG per book, so each one
// can be its own link in the README, plus the two ends of the shelf.
// Images sit side by side with no gap, so the plank looks like one piece.
import { rmSync } from "node:fs";
import { join } from "node:path";
import { ROOT, profile, fontFaces, esc, save, seeded } from "./lib.mjs";

const H = 300, PLANK = 26, GOLD = "#d6b36c";

const plank = (w) => `
  <rect x="0" y="${H - PLANK}" width="${w}" height="${PLANK}" fill="url(#wood)"/>
  <rect x="0" y="${H - PLANK}" width="${w}" height="3" fill="#8a5e36"/>
  <rect x="0" y="${H - 4}" width="${w}" height="4" fill="#2a170c"/>`;

const defs = `
  <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e4526"/><stop offset="1" stop-color="#3f2614"/></linearGradient>
  <linearGradient id="round" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset=".25" stop-color="#fff" stop-opacity=".12"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>`;

function spine(p, i, empty) {
  const r = seeded(p.title + i);
  const w = empty ? 44 + Math.round(r() * 14) : 64 + Math.round(r() * 10);
  const h = empty ? 190 + Math.round(r() * 40) : 230 + Math.round(r() * 30);
  const W = w + 6;
  const x = 3, y = H - PLANK - h;
  const color = p.color || ["#3d2a1c", "#2f3326", "#3a2230"][i % 3];
  const cx = x + w / 2;
  const title = empty ? "" : `
    <text transform="translate(${cx + 7} ${y + h / 2}) rotate(-90)" text-anchor="middle" font-family="body" font-size="${Math.min(20, Math.floor((h - 100) / (p.title.length * 0.5)))}" fill="${GOLD}">${esc(p.title)}</text>`;
  const year = !empty && p.year ? `<text x="${cx}" y="${y + h - 20}" text-anchor="middle" font-family="mono" font-size="10" fill="${GOLD}">${esc(p.year)}</text>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${empty ? "Empty spot on the shelf" : esc(p.title)}">
  <title>${empty ? "Coming soon" : esc(p.title)}</title>
  <style>${empty ? fontFaces("mono") : fontFaces("body", "mono")}</style>
  <defs>${defs}</defs>
  ${plank(W)}
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${color}" ${empty ? 'opacity=".55"' : ""}/>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="url(#round)"/>
  <g stroke="${GOLD}" stroke-width="1.5" opacity="${empty ? 0.35 : 1}">
    <line x1="${x + 5}" y1="${y + 16}" x2="${x + w - 5}" y2="${y + 16}"/><line x1="${x + 5}" y1="${y + 21}" x2="${x + w - 5}" y2="${y + 21}"/>
    <line x1="${x + 5}" y1="${y + h - 38}" x2="${x + w - 5}" y2="${y + h - 38}"/><line x1="${x + 5}" y1="${y + h - 43}" x2="${x + w - 5}" y2="${y + h - 43}"/>
  </g>
  ${title}${year}
  ${empty ? `<text x="${cx}" y="${y + h / 2}" text-anchor="middle" font-family="mono" font-size="10" fill="${GOLD}" opacity=".45">${esc(["II", "III", "IV", "V", "VI"][i % 5])}</text>` : ""}
</svg>`;
}

const end = (side) => `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="${H}" viewBox="0 0 28 ${H}" aria-hidden="true">
  <defs>${defs}</defs>
  ${plank(28)}
  <path d="${side === "left" ? `M28 ${H - PLANK} L4 ${H - PLANK} L4 ${H - PLANK - 16} Q4 ${H - PLANK - 4} 16 ${H - PLANK - 4} L28 ${H - PLANK - 4}` : `M0 ${H - PLANK} L24 ${H - PLANK} L24 ${H - PLANK - 16} Q24 ${H - PLANK - 4} 12 ${H - PLANK - 4} L0 ${H - PLANK - 4}`} Z" fill="#4a2d18"/>
</svg>`;

// items: [{ title, url, year, color }]. Writes the images and returns the
// README snippet that lines them up, each finished book linked.
export function buildShelf(items) {
  rmSync(join(ROOT, "assets/shelf"), { recursive: true, force: true });
  const img = (f, alt) => `<img src="assets/shelf/${f}" alt="${esc(alt)}" height="300">`;
  let html = img("end-left.svg", "");
  items.forEach((p, i) => {
    save(`assets/shelf/book-${i + 1}.svg`, spine(p, i, false));
    const tag = img(`book-${i + 1}.svg`, p.title);
    html += p.url ? `<a href="${esc(p.url)}">${tag}</a>` : tag;
  });
  const empties = Math.max(profile.emptySpines ?? 3, 0);
  for (let i = 0; i < empties; i++) {
    save(`assets/shelf/empty-${i + 1}.svg`, spine({ title: "empty" + i }, i, true));
    html += img(`empty-${i + 1}.svg`, "Coming soon");
  }
  save("assets/shelf/end-left.svg", end("left"));
  save("assets/shelf/end-right.svg", end("right"));
  return html + img("end-right.svg", "");
}
