// Builds the opening-book banner in two versions:
// assets/book-dark.svg  (night: the lantern is lit and flickers)
// assets/book-light.svg (day: the lantern is off)
// GitHub shows the one that matches the visitor's theme.
import { profile, fontFaces, esc, save } from "./lib.mjs";

const W = 1000, H = 440;
const SPINE = 520, PW = 300, TOP = 70, BOT = 370;
const CT = TOP - 8, CB = BOT + 8; // covers stick out a little past the pages
const SHIFT = 174; // how far left the closed book sits before it opens

function lantern(lit) {
  const metal = lit ? "#8a6634" : "#5c4630";
  const glass = lit ? "url(#glass)" : "#cfd0c8";
  return `
  <g id="lantern" transform="translate(-22 0)">
    <circle cx="120" cy="92" r="8" fill="none" stroke="${metal}" stroke-width="3"/>
    <path d="M86 130 L120 100 L154 130 Z" fill="${metal}"/>
    <rect x="82" y="128" width="76" height="9" rx="2" fill="${metal}"/>
    <rect x="92" y="137" width="56" height="131" rx="6" fill="${glass}" ${lit ? "" : 'opacity=".7"'}/>
    <rect x="112" y="226" width="16" height="36" rx="2" fill="#efe6d0"/>
    ${lit ? `<ellipse class="a flame" cx="120" cy="212" rx="7" ry="15" fill="#fff3c8"/>` : `<line x1="120" y1="226" x2="120" y2="218" stroke="#3b2a1c" stroke-width="2"/>`}
    <g stroke="${metal}" stroke-width="4"><line x1="94" y1="137" x2="94" y2="268"/><line x1="146" y1="137" x2="146" y2="268"/><line x1="120" y1="137" x2="120" y2="160"/></g>
    <rect x="82" y="266" width="76" height="12" rx="2" fill="${metal}"/>
    <rect x="96" y="278" width="48" height="10" rx="2" fill="${metal}"/>
  </g>`;
}

function build(mode) {
  const lit = mode === "dark";
  const paper = "#ecdfc0", ink = "#3a2618", gold = "#d6b36c";
  const lines = profile.intro.slice(0, 6);
  const lineY = (j) => 128 + j * 46;

  const pageFlips = [0, 1, 2]
    .map((i) => `
      <rect class="a pf" style="animation-delay:${1.9 + i * 0.35}s" x="${SPINE}" y="${TOP + 2}" width="${PW - 4}" height="${BOT - TOP - 4}" fill="${paper}" stroke="#d2c29c"/>
      <rect class="a pb" style="animation-delay:${2.35 + i * 0.35}s" x="${SPINE - PW + 4}" y="${TOP + 2}" width="${PW - 4}" height="${BOT - TOP - 4}" fill="${paper}" stroke="#d2c29c"/>`)
    .join("");

  const handLines = lines
    .map((t, j) => `
      <text x="${SPINE + 26}" y="${lineY(j)}" class="hand">${esc(t)}</text>
      <rect class="a mask" style="animation-delay:${3.6 + j * 1.0}s" x="${SPINE + 18}" y="${lineY(j) - 32}" width="${PW - 26}" height="44" fill="${paper}"/>`)
    .join("");

  const edges = (x0, dir) =>
    [0, 2, 4].map((d) => `<line x1="${x0 + dir * d}" y1="${TOP + 3}" x2="${x0 + dir * d}" y2="${BOT - 3}" stroke="#c4b48c" stroke-width="1"/>`).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(profile.name)}: ${esc(lines.join(" "))}">
  <title>${esc(profile.name)}</title>
  <style>
    ${fontFaces("hand", "title", "body", "mono")}
    .hand{font-family:hand;font-size:16px;fill:${ink}}
    .a{animation-fill-mode:both;transform-box:fill-box}
    .move{animation:move .9s .9s cubic-bezier(.5,0,.2,1) both}
    @keyframes move{from{transform:translateX(-${SHIFT}px)}to{transform:none}}
    .front{transform-origin:0% 50%;animation:shut .5s .9s ease-in both}
    @keyframes shut{from{transform:none}to{transform:scaleX(0) skewY(-7deg)}}
    .inside{transform-origin:100% 50%;animation:open .5s 1.4s ease-out both}
    @keyframes open{from{transform:scaleX(0) skewY(7deg)}to{transform:none}}
    .pf{transform-origin:0% 50%;animation:flipA .45s ease-in both}
    .pb{transform-origin:100% 50%;animation:flipB .45s ease-out both}
    @keyframes flipA{from{transform:none}to{transform:scaleX(0) skewY(-3deg)}}
    @keyframes flipB{from{transform:scaleX(0) skewY(3deg)}to{transform:none}}
    .fade{animation:fade .8s 3.2s ease-out both}
    @keyframes fade{from{opacity:0}to{opacity:1}}
    .mask{transform-origin:100% 50%;animation:write 1s linear both}
    @keyframes write{from{transform:none}to{transform:scaleX(0)}}
    .glow{animation:flicker 3.2s infinite ease-in-out}
    @keyframes flicker{0%,100%{opacity:.9}30%{opacity:.75}55%{opacity:1}70%{opacity:.82}}
    .flame{transform-origin:50% 100%;animation:sway 1.6s infinite ease-in-out}
    @keyframes sway{0%,100%{transform:scale(1,1)}50%{transform:scale(.85,1.12)}}
    @media (prefers-reduced-motion: reduce){.a{animation:none!important}.front,.pf,.mask{display:none}}
  </style>
  <defs>
    <radialGradient id="glow" cx="98" cy="200" r="560" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#ffb35c" stop-opacity=".42"/><stop offset=".45" stop-color="#c96a22" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="day" cx="900" cy="20" r="800" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#e3d6bd"/>
    </radialGradient>
    <radialGradient id="glass" cx=".5" cy=".6" r=".6"><stop offset="0" stop-color="#ffe7a8"/><stop offset="1" stop-color="#d98a2b"/></radialGradient>
    <linearGradient id="leather" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a3220"/><stop offset=".5" stop-color="#43241a"/><stop offset="1" stop-color="#2c1710"/></linearGradient>
    <linearGradient id="gutterR" x1="0" x2="1"><stop offset="0" stop-color="#7a5a32" stop-opacity=".35"/><stop offset="1" stop-color="#7a5a32" stop-opacity="0"/></linearGradient>
    <linearGradient id="gutterL" x1="1" x2="0"><stop offset="0" stop-color="#7a5a32" stop-opacity=".35"/><stop offset="1" stop-color="#7a5a32" stop-opacity="0"/></linearGradient>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .45 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
  </defs>

  <rect width="${W}" height="${H}" rx="16" fill="${lit ? "#140d08" : "url(#day)"}"/>
  ${lit ? `<rect class="glow" width="${W}" height="${H}" rx="16" fill="url(#glow)"/>` : ""}
  ${lantern(lit)}
  <ellipse cx="${SPINE}" cy="${CB + 22}" rx="340" ry="16" fill="#000" opacity="${lit ? 0.45 : 0.12}"/>

  <g class="a move">
    <!-- back cover and the right-hand pages -->
    <rect x="${SPINE}" y="${CT}" width="${PW + 8}" height="${CB - CT}" rx="5" fill="url(#leather)"/>
    <rect x="${SPINE}" y="${TOP}" width="${PW}" height="${BOT - TOP}" fill="${paper}"/>
    ${edges(SPINE + PW - 6, 1)}

    <!-- inside of the front cover and the left-hand page -->
    <g class="a inside">
      <rect x="${SPINE - PW - 8}" y="${CT}" width="${PW + 8}" height="${CB - CT}" rx="5" fill="url(#leather)"/>
      <rect x="${SPINE - PW}" y="${TOP}" width="${PW}" height="${BOT - TOP}" fill="${paper}"/>
      ${edges(SPINE - PW + 2, 1)}
      <rect x="${SPINE - 34}" y="${TOP}" width="34" height="${BOT - TOP}" fill="url(#gutterL)"/>
    </g>

    ${handLines}
    ${pageFlips}

    <g class="a fade" text-anchor="middle" fill="${ink}">
      <text x="${SPINE - PW / 2}" y="205" font-family="title" font-size="100">${esc(profile.name)}</text>
      <text x="${SPINE - PW / 2}" y="250" font-family="body" font-size="${profile.tagline.length > 28 ? 17 : 20}">${esc(profile.tagline)}</text>
      <path d="M${SPINE - PW / 2 - 40} 272 h30 m20 0 h30 M${SPINE - PW / 2} 266 l6 6 -6 6 -6 -6 z" stroke="${ink}" fill="${ink}" stroke-width="1"/>
      <text x="${SPINE - PW / 2}" y="306" font-family="mono" font-size="13" letter-spacing="1">${esc(profile.volume)}</text>
    </g>

    <rect x="${SPINE}" y="${TOP}" width="34" height="${BOT - TOP}" fill="url(#gutterR)"/>

    <!-- front cover (swings shut to the left, then the inside swings in) -->
    <g class="a front">
      <rect x="${SPINE}" y="${CT}" width="${PW + 8}" height="${CB - CT}" rx="5" fill="url(#leather)"/>
      <rect x="${SPINE}" y="${CT}" width="${PW + 8}" height="${CB - CT}" rx="5" fill="#000" filter="url(#grain)"/>
      <rect x="${SPINE}" y="${CT}" width="16" height="${CB - CT}" fill="#000" opacity=".25"/>
      <g stroke="${gold}" fill="none">
        <rect x="${SPINE + 30}" y="${CT + 18}" width="${PW - 44}" height="${CB - CT - 36}" rx="3" stroke-width="2"/>
        <rect x="${SPINE + 37}" y="${CT + 25}" width="${PW - 58}" height="${CB - CT - 50}" rx="2" stroke-width=".8"/>
        <line x1="${SPINE + 3}" y1="${CT + 40}" x2="${SPINE + 13}" y2="${CT + 40}" stroke-width="2"/>
        <line x1="${SPINE + 3}" y1="${CB - 40}" x2="${SPINE + 13}" y2="${CB - 40}" stroke-width="2"/>
      </g>
      <g text-anchor="middle" fill="${gold}">
        <text x="${SPINE + 4 + PW / 2 + 8}" y="${(CT + CB) / 2 + 8}" font-family="title" font-size="96">${esc(profile.name)}</text>
        <text x="${SPINE + 4 + PW / 2 + 8}" y="${(CT + CB) / 2 + 52}" font-family="body" font-size="${profile.tagline.length > 28 ? 9.5 : 12}" letter-spacing="${profile.tagline.length > 28 ? 0.4 : 1.5}">${esc(profile.tagline.toUpperCase())}</text>
      </g>
    </g>
  </g>
</svg>`;
}

save("assets/book-dark.svg", build("dark"));
save("assets/book-light.svg", build("light"));
