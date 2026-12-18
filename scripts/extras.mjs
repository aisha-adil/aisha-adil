// Builds the themed pieces under the main sections:
//   assets/heading-*.svg   section titles in IM Fell (dark and light versions)
//   assets/reading.svg     "Currently reading" card (edit "reading" in profile.json)
//   assets/ratings.svg     "How I rate books" ledger (edit "ratings" in profile.json)
//   assets/visit.svg       leather "Visit the library" plate
// GitHub won't let a README change its text font, so text that should look
// vintage has to be drawn inside an image, with the font packed in.
import { profile, fontFaces, esc, save } from "./lib.mjs";

const INK = "#2b1d12", HAND = "#22304f", GOLD = "#d6b36c";
const paper = (W, H) => `
  <defs><filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="3" seed="5"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .33  0 0 0 0 .15  0 0 0 .18 0"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>
  <rect width="${W}" height="${H}" rx="6" fill="#efe0b9"/>
  <rect width="${W}" height="${H}" rx="6" fill="#000" filter="url(#paper)"/>`;

// Section headings: a title and a short line under it, no background,
// so there's a light-text version for dark mode and a dark-text one for light mode.
function heading(title, sub, mode) {
  const W = 900, H = sub ? 86 : 56;
  const c = mode === "dark" ? "#e8d9b5" : INK, c2 = mode === "dark" ? "#b9a98a" : "#6b5a44";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}${sub ? ". " + esc(sub) : ""}">
  <title>${esc(title)}</title>
  <style>${fontFaces("body")}</style>
  <text x="${W / 2}" y="40" text-anchor="middle" font-family="body" font-size="32" fill="${c}">${esc(title)}</text>
  <path d="M${W / 2 - 90} 54 h70 m40 0 h70 M${W / 2} 48 l6 6 -6 6 -6 -6 z" stroke="${c2}" fill="${c2}"/>
  ${sub ? `<text x="${W / 2}" y="80" text-anchor="middle" font-family="body" font-size="17" fill="${c2}">${esc(sub)}</text>` : ""}
</svg>`;
}

function reading(r) {
  const W = 900, H = 190;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Currently reading: ${esc(r.title)} by ${esc(r.author)}. ${esc(r.note)}">
  <title>Currently reading</title>
  <style>${fontFaces("body", "hand", "mono")}</style>
  ${paper(W, H)}
  <path d="M${W - 110} 0 h44 v120 l-22 -18 l-22 18 z" fill="#7a1f1f"/>
  <path d="M${W - 110} 0 h44 v120 l-22 -18 l-22 18 z" fill="none" stroke="#000" stroke-opacity=".25"/>
  <text x="40" y="44" font-family="mono" font-size="12" letter-spacing="3" fill="#6b5a44">CURRENTLY READING</text>
  <text x="40" y="92" font-family="body" font-size="34" font-style="italic" fill="${INK}">${esc(r.title)}</text>
  <text x="40" y="122" font-family="body" font-size="19" fill="#4a3a2a">by ${esc(r.author)}</text>
  <text x="40" y="166" font-family="hand" font-size="17" fill="${HAND}">${esc(r.note)}</text>
</svg>`;
}

function ratings(list) {
  const W = 900, ROW = 54, TOP = 100, H = TOP + list.length * ROW + 24;
  const rows = list.map((r, i) => {
    const y = TOP + i * ROW;
    const marks = Array.from({ length: list.length }, (_, k) => {
      const x = 60 + k * 16, cy = y + 30, on = k < list.length - i;
      return `<path d="M${x} ${cy - 6} l6 6 -6 6 -6 -6z" fill="${on ? "#9b2226" : "none"}" stroke="#9b2226" stroke-width="1"/>`;
    }).join("");
    return `${marks}
    <text x="160" y="${y + 37}" font-family="body" font-size="23" fill="${INK}">${esc(r.name)}</text>
    <text x="450" y="${y + 37}" font-family="hand" font-size="17" fill="${HAND}">${esc(r.meaning)}</text>
    <line x1="30" y1="${y + ROW}" x2="${W - 30}" y2="${y + ROW}" stroke="#8fa6c9"/>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="How I rate books: ${esc(list.map((r) => r.name + ", " + r.meaning).join(" "))}">
  <title>How I rate books</title>
  <style>${fontFaces("body", "hand", "mono")}</style>
  ${paper(W, H)}
  <text x="${W / 2}" y="50" text-anchor="middle" font-family="body" font-size="30" fill="${INK}">How I Rate Books</text>
  <line x1="30" y1="${TOP - 6}" x2="${W - 30}" y2="${TOP - 6}" stroke="#b5453a" stroke-width="2"/>
  <line x1="430" y1="${TOP - 6}" x2="430" y2="${H - 24}" stroke="#b5453a"/>
  ${rows}
</svg>`;
}

function visit(url) {
  const W = 460, H = 120;
  const host = url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Visit the library at ${esc(host)}">
  <title>Visit the library</title>
  <style>${fontFaces("body", "mono")}</style>
  <defs><linearGradient id="l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a3220"/><stop offset="1" stop-color="#2c1710"/></linearGradient></defs>
  <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="8" fill="url(#l)"/>
  <rect x="12" y="12" width="${W - 24}" height="${H - 24}" rx="4" fill="none" stroke="${GOLD}" stroke-width="1.5"/>
  <text x="${W / 2}" y="60" text-anchor="middle" font-family="body" font-size="30" fill="${GOLD}">Visit the Library</text>
  <text x="${W / 2}" y="88" text-anchor="middle" font-family="mono" font-size="13" letter-spacing="1" fill="${GOLD}" opacity=".85">${esc(host)}</text>
</svg>`;
}

const headings = profile.headings || {};
for (const [key, h] of Object.entries(headings)) {
  for (const mode of ["dark", "light"]) save(`assets/heading-${key}-${mode}.svg`, heading(h.title, h.sub, mode));
}
save("assets/reading.svg", reading(profile.reading));
save("assets/ratings.svg", ratings(profile.ratings));
save("assets/visit.svg", visit(profile.library));
