// Reads your GitHub repos, then rebuilds:
//   assets/card.svg   the library checkout card (projects you're working on)
//   assets/stack.svg  the tech stamps (found in your code + your extra list)
//   assets/shelf/*    the shelf (finished projects + the ones in profile.json)
// and rewrites the matching parts of README.md.
//
// Run it yourself with:  node scripts/update.mjs
// With a token (needed for private repos and repos shared with you):
//   $env:GH_TOKEN="your-token"; node scripts/update.mjs     (PowerShell)
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { ROOT, profile, fontFaces, esc, save, seeded, inkFilter } from "./lib.mjs";
import { buildShelf } from "./shelf.mjs";

const TOKEN = process.env.GH_TOKEN || "";
const { user, exclude = [], max = 5, showPrivate = false } = profile.card;
const DATA = join(ROOT, "assets/data.json");

async function gh(path, raw = false) {
  const res = await fetch("https://api.github.com" + path, {
    headers: {
      Accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json",
      "User-Agent": "profile-readme",
      ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
    },
  });
  if (res.status === 404 || res.status === 409) return null; // missing file or empty repo
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
  return raw ? res.text() : res.json();
}

// ---------- 1. find the tech in a repo ----------
const LANG = { JavaScript: "JavaScript", TypeScript: "TypeScript", HTML: "HTML", CSS: "CSS", SCSS: "CSS", Python: "Python", "Jupyter Notebook": "Python", "C++": "C++", "C#": "C#", C: "C", Java: "Java", Dockerfile: "Docker", Go: "Go", Rust: "Rust", Kotlin: "Kotlin", PHP: "PHP" };
const NPM = { react: "React", "react-dom": "React", express: "Express", mongoose: "MongoDB", mongodb: "MongoDB", three: "Three.js", vite: "Vite", next: "Next.js", tailwindcss: "Tailwind", eslint: "ESLint", prettier: "Prettier", gsap: "GSAP", typescript: "TypeScript", vue: "Vue", "@angular/core": "Angular", firebase: "Firebase", "socket.io": "Socket.IO" };
const SERVER = ["express", "fastify", "koa", "mongoose", "socket.io"];
const PY = { mlflow: "MLflow", dvc: "DVC", fastapi: "FastAPI", flask: "Flask", django: "Django", torch: "PyTorch", tensorflow: "TensorFlow", "scikit-learn": "scikit-learn", pandas: "pandas", airflow: "Airflow", "apache-airflow": "Airflow", kubeflow: "Kubeflow" };

async function techOf(repo) {
  const found = new Set();
  const langs = (await gh(`/repos/${repo.full_name}/languages`)) || {};
  Object.keys(langs).forEach((l) => LANG[l] && found.add(LANG[l]));
  if (repo.homepage?.includes("vercel.app")) found.add("Vercel");

  const tree = await gh(`/repos/${repo.full_name}/git/trees/${repo.default_branch}?recursive=1`);
  const paths = (tree?.tree || []).map((t) => t.path).filter((p) => !p.includes("node_modules/"));
  if (paths.some((p) => p.startsWith(".github/workflows/"))) found.add("GitHub Actions");
  if (paths.some((p) => /(^|\/)(Dockerfile|docker-compose\.ya?ml)$/.test(p))) found.add("Docker");

  for (const p of paths.filter((p) => /(^|\/)package\.json$/.test(p)).slice(0, 6)) {
    try {
      const pkg = JSON.parse(await gh(`/repos/${repo.full_name}/contents/${p}`, true));
      const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
      deps.forEach((d) => NPM[d] && found.add(NPM[d]));
      if (deps.some((d) => SERVER.includes(d))) found.add("Node.js");
    } catch {}
  }
  for (const p of paths.filter((p) => /(^|\/)(requirements[^/]*\.txt|pyproject\.toml)$/.test(p)).slice(0, 4)) {
    const txt = ((await gh(`/repos/${repo.full_name}/contents/${p}`, true)) || "").toLowerCase();
    Object.entries(PY).forEach(([k, v]) => new RegExp(`(^|[\\s"'])${k}([\\s=<>~!\\[;"']|$)`, "m").test(txt) && found.add(v));
  }
  return [...found];
}

// ---------- 2. collect the data (or reuse the last run if GitHub can't be reached) ----------
async function collect() {
  const repos = TOKEN
    ? await gh(`/user/repos?per_page=100&affiliation=owner,collaborator,organization_member&sort=pushed`)
    : await gh(`/users/${user}/repos?per_page=100&sort=pushed`);
  const mine = repos.filter((r) => !r.fork && !exclude.includes(r.name));
  const tech = new Set();
  const out = [];
  for (const r of mine) {
    const t = await techOf(r);
    t.forEach((x) => tech.add(x));
    const finished = r.archived || (r.topics || []).some((x) => (profile.finishedTopics || []).includes(x));
    if (r.private && !showPrivate) continue; // its tech still counts, its name stays hidden
    out.push({ name: r.name, url: r.homepage || r.html_url, created: r.created_at, pushed: r.pushed_at, finished, tech: t });
  }
  return { repos: out, tech: [...tech] };
}

let data;
try {
  data = await collect();
  writeFileSync(DATA, JSON.stringify(data, null, 2) + "\n");
} catch (e) {
  if (!existsSync(DATA)) throw e;
  console.warn("Couldn't reach GitHub, using the last saved data:", e.message);
  data = JSON.parse(readFileSync(DATA, "utf8"));
}

// ---------- 3. the checkout card ----------
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const stampDate = (iso) => { const d = new Date(iso); return `${String(d.getUTCDate()).padStart(2, "0")} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const daysAgo = (iso) => (Date.now() - new Date(iso)) / 864e5;

function card(rows) {
  const W = 900, ROW = 44, TOP = 150, N = Math.max(rows.length, 4);
  const H = TOP + N * ROW + 50;
  const cols = [30, 190, 540, 710, 870];
  const ink = { purple: "#4b2e83", red: "#9b2226" };
  const body = rows.map((r, i) => {
    const rnd = seeded(r.name);
    const y = TOP + i * ROW + 29;
    const tilt = () => (rnd() * 6 - 3).toFixed(1);
    const status = daysAgo(r.pushed) <= 30 ? ["CHECKED OUT", ink.purple] : ["OVERDUE", ink.red];
    const sw = status[0].length * 9 + 16;
    return `
    <g filter="url(#ink)">
      <text x="${cols[0] + 8}" y="${y}" font-family="mono" font-size="15" fill="${ink.purple}" transform="rotate(${tilt()} ${cols[0] + 70} ${y})">${stampDate(r.created)}</text>
      <text x="${cols[2] + 8}" y="${y}" font-family="mono" font-size="15" fill="${ink.purple}" transform="rotate(${tilt()} ${cols[2] + 70} ${y})">${stampDate(r.pushed)}</text>
      <g transform="rotate(${tilt()} ${cols[3] + 80} ${y - 5})" opacity=".9">
        <rect x="${cols[3] + 80 - sw / 2}" y="${y - 19}" width="${sw}" height="26" rx="3" fill="none" stroke="${status[1]}" stroke-width="2"/>
        <text x="${cols[3] + 80}" y="${y}" text-anchor="middle" font-family="mono" font-size="14" fill="${status[1]}" letter-spacing="1">${status[0]}</text>
      </g>
    </g>
    <text x="${cols[1] + 12}" y="${y + 1}" font-family="hand" font-size="17" fill="#22304f">${esc(profile.titles?.[r.name] || r.name)}</text>`;
  }).join("");
  const lines = Array.from({ length: N + 1 }, (_, i) => `<line x1="20" y1="${TOP + i * ROW}" x2="${W - 20}" y2="${TOP + i * ROW}" stroke="#8fa6c9" stroke-width="1"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Library checkout card: what I'm working on now">
  <title>What I'm working on now</title>
  <style>${fontFaces("hand", "body", "mono")}</style>
  <defs>${inkFilter("ink")}
    <filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="3" seed="9"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .33  0 0 0 0 .15  0 0 0 .18 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
  </defs>
  <rect width="${W}" height="${H}" rx="6" fill="#efe0b9"/>
  <rect width="${W}" height="${H}" rx="6" fill="#000" filter="url(#paper)"/>
  <text x="${W / 2}" y="48" text-anchor="middle" font-family="body" font-size="30" fill="#2b1d12">${esc(profile.card.library)}</text>
  <text x="${W / 2}" y="76" text-anchor="middle" font-family="mono" font-size="13" fill="#2b1d12" letter-spacing="2">BORROWER: ${esc(profile.card.borrower.toUpperCase())}   ·   PROJECTS ON LOAN</text>
  <line x1="20" y1="96" x2="${W - 20}" y2="96" stroke="#b5453a" stroke-width="2"/>
  <line x1="20" y1="100" x2="${W - 20}" y2="100" stroke="#b5453a" stroke-width=".8"/>
  ${["DATE OUT", "TITLE", "LAST STAMPED", "STATUS"].map((t, i) => `<text x="${(cols[i] + cols[i + 1]) / 2}" y="132" text-anchor="middle" font-family="mono" font-size="12" fill="#2b1d12" letter-spacing="2">${t}</text>`).join("")}
  ${lines}
  ${cols.slice(1, 4).map((x) => `<line x1="${x}" y1="108" x2="${x}" y2="${TOP + N * ROW}" stroke="#b5453a" stroke-width="1.2"/>`).join("")}
  ${body}
  ${rows.length ? "" : `<text x="${W / 2}" y="${TOP + 30}" text-anchor="middle" font-family="hand" font-size="17" fill="#22304f">Nothing checked out right now.</text>`}
  <text x="${W / 2}" y="${H - 18}" text-anchor="middle" font-family="mono" font-size="11" fill="#6b5a44" letter-spacing="1">RE-STAMPED AUTOMATICALLY FROM MY COMMITS</text>
</svg>`;
}

// ---------- 4. the tech stamps ----------
const ORDER = ["HTML", "CSS", "JavaScript", "TypeScript", "React", "Node.js", "Express", "MongoDB", "Next.js", "Vue", "Angular", "Tailwind", "Three.js", "GSAP", "Vite", "C", "C++", "C#", "Java", "Python", "Go", "Rust", "Kotlin", "PHP", "FastAPI", "Flask", "Django", "pandas", "scikit-learn", "PyTorch", "TensorFlow", "MLflow", "DVC", "Airflow", "Kubeflow", "MLOps", "SDN", "Docker", "Firebase", "Socket.IO", "GitHub Actions", "Vercel", "ESLint", "Prettier"];
const CODE = { JavaScript: "JS", TypeScript: "TS", "Node.js": "NODE", Express: "EXP", MongoDB: "MDB", "Next.js": "NEXT", Tailwind: "TW", "Three.js": "3JS", Python: "PY", PyTorch: "TORCH", TensorFlow: "TF", "scikit-learn": "SKL", MLflow: "MLF", Docker: "DKR", Firebase: "FIRE", "Socket.IO": "SOCK", "GitHub Actions": "CI", Vercel: "VCL", ESLint: "LINT", Prettier: "PRTR", FastAPI: "API", Airflow: "FLOW", Kubeflow: "KF", Angular: "NG", Kotlin: "KT", pandas: "PD" };
const INKS = ["#4b2e83", "#9b2226", "#1d3c6e", "#2d5a3d", "#2a2a2a", "#7a3e12"];

function stack(list) {
  const COLS = 6, CELL = 140, W = 900, top = 96;
  const rows = Math.ceil(list.length / COLS);
  const H = top + rows * CELL + 20;
  const x0 = (W - COLS * CELL) / 2;
  const stamps = list.map((name, i) => {
    const rnd = seeded(name);
    const cx = x0 + (i % COLS) * CELL + CELL / 2, cy = top + Math.floor(i / COLS) * CELL + CELL / 2;
    const color = INKS[i % INKS.length];
    const code = CODE[name] || name.toUpperCase();
    const size = code.length <= 2 ? 34 : code.length <= 3 ? 28 : code.length <= 4 ? 23 : 18;
    const ring = `${name.toUpperCase()} · ${profile.card.borrower.toUpperCase()}'S LIBRARY · `;
    const id = "r" + i;
    return `
    <g transform="rotate(${(rnd() * 24 - 12).toFixed(1)} ${cx} ${cy})" filter="url(#ink)" opacity="${(0.85 + rnd() * 0.13).toFixed(2)}" fill="${color}" stroke="${color}">
      <path id="${id}" d="M${cx - 44} ${cy} a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0" fill="none" stroke="none"/>
      <circle cx="${cx}" cy="${cy}" r="56" fill="none" stroke-width="3"/>
      <circle cx="${cx}" cy="${cy}" r="35" fill="none" stroke-width="1.2"/>
      <text font-family="mono" font-size="10" stroke="none" letter-spacing="1"><textPath href="#${id}" textLength="270" lengthAdjust="spacing">${esc(ring)}</textPath></text>
      <text x="${cx}" y="${cy + size * 0.35}" text-anchor="middle" font-family="body" font-size="${size}" stroke="none">${esc(code)}</text>
    </g>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Tools I've worked with: ${esc(list.join(", "))}">
  <title>Tools I've worked with</title>
  <style>${fontFaces("body", "mono")}</style>
  <defs>${inkFilter("ink", 11)}
    <filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="3" seed="2"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .33  0 0 0 0 .15  0 0 0 .18 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
  </defs>
  <rect width="${W}" height="${H}" rx="6" fill="#efe0b9"/>
  <rect width="${W}" height="${H}" rx="6" fill="#000" filter="url(#paper)"/>
  <text x="${W / 2}" y="48" text-anchor="middle" font-family="body" font-size="30" fill="#2b1d12">Catalogue of Tools</text>
  <text x="${W / 2}" y="74" text-anchor="middle" font-family="mono" font-size="12" fill="#6b5a44" letter-spacing="2">STAMPED FROM THE CODE IN MY REPOS</text>
  ${stamps}
</svg>`;
}

// ---------- 5. write everything ----------
const active = data.repos.filter((r) => !r.finished).slice(0, max);
const finished = data.repos.filter((r) => r.finished);
const hide = profile.tech?.hide || [];
const techList = [...new Set([...data.tech, ...(profile.tech?.extra || [])])]
  .filter((t) => !hide.includes(t))
  .sort((a, b) => (ORDER.indexOf(a) + 1 || 999) - (ORDER.indexOf(b) + 1 || 999));

const cardSvg = card(active), stackSvg = stack(techList);
save("assets/card.svg", cardSvg);
save("assets/stack.svg", stackSvg);
const shelfItems = [
  ...finished.map((r) => ({ title: profile.titles?.[r.name] || r.name, url: r.url, year: r.created.slice(0, 4) })),
  ...profile.projects,
];
const shelfHtml = buildShelf(shelfItems);

// "?v=" changes when the picture changes, so GitHub's image cache shows the new one.
const v = (s) => createHash("sha1").update(s).digest("hex").slice(0, 8);
const readmePath = join(ROOT, "README.md");
let readme = readFileSync(readmePath, "utf8");
const put = (name, html) => {
  const re = new RegExp(`(<!-- ${name}:start -->)[\\s\\S]*?(<!-- ${name}:end -->)`);
  readme = readme.replace(re, `$1\n${html}\n$2`);
};
put("card", `<img src="assets/card.svg?v=${v(cardSvg)}" alt="Library checkout card listing what I'm working on now" width="100%">`);
put("stack", `<img src="assets/stack.svg?v=${v(stackSvg)}" alt="Tools I've worked with: ${esc(techList.join(", "))}" width="100%">`);
put("shelf", `<p align="center">${shelfHtml.replace(/\.svg"/g, `.svg?v=${v(JSON.stringify(shelfItems))}"`)}</p>`);
writeFileSync(readmePath, readme);
console.log(`card: ${active.length} on loan · shelf: ${shelfItems.length} books · stamps: ${techList.length}`);
