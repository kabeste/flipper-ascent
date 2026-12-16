// Paints a concept of the Inferno's playfield from its real layout, in the mood board's look:
// a gothic arcade round the walls, cracked flagstones and lava breaking through.
// node art/concepts/inferno-concept.mjs  ->  art/concepts/inferno-concept.html
// Then render that page to a PNG (see the end of this file).
import { writeFileSync } from 'node:fs';
import { buildRun } from '../../src/run.js';
import { FLIPPER } from '../../src/constants.js';

const t = buildRun(1)[0]; // the Inferno is the same in every run
const OX = 70; // the field sits inside a stone frame wide enough for windows
const OY = 70;
const W = 520 + OX * 2;
const H = 1000 + OY;

// Seeded, so the painting comes out the same each time.
let seed = 7;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const range = (a, b) => a + rnd() * (b - a);
const f = (n) => Math.round(n * 10) / 10;

const out = [];
const add = (s) => out.push(s);

// ---- Floor: flagstones, seams, and the stone frame outside the field ----------------------
const FLOOR = `M20,1000 V220 A200,200 0 0 1 220,20 H520 V1000 Z`;

function flagstones() {
  const cw = 58;
  const ch = 44;
  const pts = [];
  for (let r = -1; r <= 24; r++) {
    pts.push([]);
    for (let c = -1; c <= 11; c++) {
      pts[pts.length - 1].push([c * cw + range(-10, 10), r * ch + range(-8, 8)]);
    }
  }
  const s = [];
  for (let r = 0; r < pts.length - 1; r++) {
    for (let c = 0; c < pts[r].length - 1; c++) {
      const [a, b, d, e] = [pts[r][c], pts[r][c + 1], pts[r + 1][c + 1], pts[r + 1][c]];
      const shade = Math.floor(range(20, 38));
      const col = `rgb(${shade + 6},${shade - 4},${shade})`;
      s.push(`<path d="M${f(a[0])},${f(a[1])} L${f(b[0])},${f(b[1])} L${f(d[0])},${f(d[1])} L${f(e[0])},${f(e[1])} Z" fill="${col}" stroke="#07040a" stroke-width="2.2"/>`);
    }
  }
  return s.join('');
}

// A jagged crack: a random walk that drifts in one direction and sometimes forks.
function crack(x, y, angle, length, depth = 0) {
  const pts = [[x, y]];
  let a = angle;
  let l = 0;
  const forks = [];
  while (l < length) {
    const step = range(6, 14);
    a += range(-0.55, 0.55);
    a = angle + Math.max(-0.9, Math.min(0.9, a - angle));
    x += Math.cos(a) * step;
    y += Math.sin(a) * step;
    l += step;
    pts.push([x, y]);
    if (depth < 2 && rnd() < 0.09) forks.push(crack(x, y, a + (rnd() < 0.5 ? -1 : 1) * range(0.5, 1.1), length * range(0.3, 0.55), depth + 1));
  }
  return [{ d: 'M' + pts.map((p) => `${f(p[0])},${f(p[1])}`).join(' L'), w: depth === 0 ? 1 : 0.6 }, ...forks.flat()];
}

const lavaCracks = [];
const darkCracks = [];

// A lava spot: a glowing pool where the floor has given way, with cracks running out of it.
const spots = [
  { x: 62, y: 520, r: 26 },
  { x: 418, y: 600, r: 22 },
  { x: 190, y: 560, r: 17 },
  { x: 300, y: 120, r: 18 },
  { x: 140, y: 150, r: 14 },
];
for (const s of spots) {
  const n = 3 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) lavaCracks.push(...crack(s.x, s.y, (i / n) * Math.PI * 2 + range(-0.4, 0.4), range(60, 150)));
}
// Long cracks across the floor, some lit from below, most just dark.
for (let i = 0; i < 5; i++) lavaCracks.push(...crack(range(60, 420), range(380, 760), range(0, Math.PI * 2), range(90, 180)));
for (let i = 0; i < 14; i++) darkCracks.push(...crack(range(30, 460), range(40, 900), range(0, Math.PI * 2), range(40, 140)));

function blob(cx, cy, r, wobble = 0.28) {
  const n = 14;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 + range(-wobble, wobble));
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.8]);
  }
  // Smooth closed curve through the points.
  let d = `M${f((pts[0][0] + pts[n - 1][0]) / 2)},${f((pts[0][1] + pts[n - 1][1]) / 2)}`;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % n];
    d += ` Q${f(p[0])},${f(p[1])} ${f((p[0] + q[0]) / 2)},${f((p[1] + q[1]) / 2)}`;
  }
  return d + ' Z';
}

function flame(x, y, h, w) {
  const lean = range(-0.25, 0.25) * h;
  return `<path d="M${f(x - w)},${f(y)} C${f(x - w)},${f(y - h * 0.45)} ${f(x + lean - w * 0.2)},${f(y - h * 0.6)} ${f(x + lean)},${f(y - h)} C${f(x + lean + w * 0.3)},${f(y - h * 0.55)} ${f(x + w)},${f(y - h * 0.4)} ${f(x + w)},${f(y)} Z" fill="url(#flame)"/>`;
}

// ---- The gothic surround: tall pointed windows glowing red behind black tracery ------------
function arch(hw, h, spring) {
  // A pointed arch, base on y=0, rising to y=-h; the sides go straight up to `spring`.
  const r = hw * 1.6;
  return `M${-hw},0 V${-spring} A${r},${r} 0 0 1 0,${-h} A${r},${r} 0 0 1 ${hw},${-spring} V0 Z`;
}

function windowAt(x, y, w = 50, h = 82) {
  const hw = w / 2;
  const spring = h * 0.5;
  const drips = Array.from({ length: 3 }, () => `<circle cx="${f(range(-hw + 8, hw - 8))}" cy="${f(range(-spring, -6))}" r="${f(range(0.8, 1.6))}" fill="#ffb44a"/>`).join('');
  return `<g transform="translate(${f(x)},${f(y)})">
    <path d="${arch(hw + 6, h + 8, spring)}" fill="#05030a" stroke="#3e3247" stroke-width="2"/>
    <path d="${arch(hw, h, spring)}" fill="url(#window)"/>
    ${drips}
    <g fill="none" stroke="#05030a" stroke-width="3">
      <path d="M0,0 V${-h * 0.62}"/>
      <path d="${arch(hw / 2 - 3, h * 0.62, h * 0.4)}" transform="translate(${-hw / 2},0)"/>
      <path d="${arch(hw / 2 - 3, h * 0.62, h * 0.4)}" transform="translate(${hw / 2},0)"/>
      <circle cx="0" cy="${f(-h * 0.78)}" r="${f(hw * 0.34)}"/>
    </g>
    <path d="M${-hw - 8},2 H${hw + 8}" stroke="#4a3d52" stroke-width="5"/>
    ${flame(0, 0, 13, 3)}
  </g>`;
}

function roseWindow(cx, cy, r) {
  const petals = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * 360;
    return `<path d="M0,${-r * 0.32} Q${r * 0.2},${-r * 0.62} 0,${-r * 0.92} Q${-r * 0.2},${-r * 0.62} 0,${-r * 0.32} Z" transform="rotate(${a})"/>`;
  }).join('');
  return `<g transform="translate(${cx},${cy})">
    <circle r="${r + 8}" fill="#05030a" stroke="#3e3247" stroke-width="2"/>
    <circle r="${r}" fill="url(#rose)"/>
    <g fill="none" stroke="#05030a" stroke-width="3">${petals}<circle r="${r * 0.3}"/><circle r="${r}"/></g>
    <circle r="${r * 0.12}" fill="#ffe39a"/>
  </g>`;
}

function masonry() {
  // Big dark blocks for the frame, so it reads as stone rather than void.
  const s = [];
  for (let y = -OY; y < 1000; y += 36) {
    const off = (Math.floor((y + OY) / 36) % 2) * 30;
    for (let x = -OX - off; x < 520 + OX; x += 60) s.push(`<rect x="${x}" y="${y}" width="60" height="36" fill="rgb(${Math.floor(range(14, 22))},${Math.floor(range(9, 14))},${Math.floor(range(14, 20))})" stroke="#060408" stroke-width="2"/>`);
  }
  return s.join('');
}

function surround() {
  const s = [];
  for (let y = 330; y <= 1000; y += 96) s.push(windowAt(-26, y));
  for (let y = 140; y <= 1000; y += 96) s.push(windowAt(546, y));
  s.push(windowAt(425, 8, 44, 66));
  s.push(roseWindow(34, 34, 52));
  return s.join('');
}

// ---- Pieces of the table ---------------------------------------------------------------
function walls() {
  const seg = (w) => `M${f(w.ax)},${f(w.ay)} L${f(w.bx)},${f(w.by)}`;
  const shown = t.walls.filter((w) => !w.hidden);
  const d = shown.filter((w) => !w.oneWay).map(seg).join(' ');
  const oneWay = shown.filter((w) => w.oneWay).map(seg).join(' ');
  return `<path d="${d}" stroke="#000" stroke-opacity="0.6" stroke-width="16" stroke-linecap="round" fill="none" transform="translate(2,3)" filter="url(#soft)"/>
    <path d="${d}" stroke="#2a2230" stroke-width="12" stroke-linecap="round" fill="none"/>
    <path d="${d}" stroke="#6b5a74" stroke-width="3" stroke-linecap="round" fill="none" transform="translate(-1,-1.5)"/>
    <path d="${oneWay}" stroke="#ffb44a" stroke-width="3" stroke-dasharray="4 5" fill="none" opacity="0.8"/>`;
}

function slings() {
  return t.slings.map(({ ax, ay, bx, by }) => {
    // The slingshot is the triangle between its face and the guide wall behind it.
    const botY = ay + 110;
    return `<path d="M${f(ax)},${f(ay)} L${f(ax)},${f(botY)} L${f(bx)},${f(by)} Z" fill="#231a28" stroke="#4a3d52" stroke-width="2"/>
      <path d="M${f(ax)},${f(ay)} L${f(bx)},${f(by)}" stroke="#ff3b5c" stroke-width="7" stroke-linecap="round" filter="url(#glow)" opacity="0.9"/>
      <path d="M${f(ax)},${f(ay)} L${f(bx)},${f(by)}" stroke="#ffd0d8" stroke-width="2" stroke-linecap="round"/>`;
  }).join('');
}

function bumpers() {
  // Iron braziers: a gold-rimmed bowl of coals.
  return t.bumpers.map((b) => `<g transform="translate(${b.x},${b.y})">
      <circle r="${b.r + 14}" fill="url(#fireglow)" opacity="0.8"/>
      <circle r="${b.r + 3}" fill="#000" opacity="0.5" transform="translate(3,4)"/>
      <circle r="${b.r}" fill="#1a1218" stroke="#c99a3a" stroke-width="3"/>
      ${Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return `<path d="M${f(Math.cos(a) * (b.r - 1))},${f(Math.sin(a) * (b.r - 1))} L${f(Math.cos(a) * (b.r + 5))},${f(Math.sin(a) * (b.r + 5))}" stroke="#c99a3a" stroke-width="2.5"/>`;
      }).join('')}
      <circle r="${b.r - 6}" fill="url(#coals)"/>
      ${flame(-4, 4, 26, 7)}${flame(5, 6, 20, 6)}
    </g>`).join('');
}

function flippers() {
  return t.pivots.map((p, i) => {
    const dir = i === 0 ? 1 : -1;
    const a = FLIPPER.restAngle;
    const tx = p.x + dir * Math.cos(a) * FLIPPER.length;
    const ty = p.y + Math.sin(a) * FLIPPER.length;
    const len = Math.hypot(tx - p.x, ty - p.y);
    const [nx, ny] = [-(ty - p.y) / len, (tx - p.x) / len];
    const [r0, r1] = [FLIPPER.r0, FLIPPER.r1];
    // A tapered bar: a quad between two round ends.
    const body = `<path d="M${f(p.x + nx * r0)},${f(p.y + ny * r0)} L${f(tx + nx * r1)},${f(ty + ny * r1)} L${f(tx - nx * r1)},${f(ty - ny * r1)} L${f(p.x - nx * r0)},${f(p.y - ny * r0)} Z"/>
      <circle cx="${f(p.x)}" cy="${f(p.y)}" r="${r0}"/><circle cx="${f(tx)}" cy="${f(ty)}" r="${r1}"/>`;
    return `<g fill="#ff3b5c" filter="url(#glow)" opacity="0.7">${body}</g>
      <g fill="#ff3b5c" transform="translate(0,0)">${body}</g>
      <g fill="#1c1218" transform="translate(${f(p.x)},${f(p.y)}) scale(0.8) translate(${f(-p.x)},${f(-p.y)})">${body}</g>
      <circle cx="${f(p.x)}" cy="${f(p.y)}" r="4" fill="#c99a3a"/>`;
  }).join('');
}

function exit() {
  const p = t.platform;
  return `<rect x="${p.ax}" y="${p.y - 46}" width="${p.bx - p.ax}" height="46" fill="url(#exitlight)"/>
    <path d="M${p.ax},${p.y} H${p.bx}" stroke="#f2c14e" stroke-width="7" stroke-linecap="round" filter="url(#glow)"/>
    <path d="M${p.ax},${p.y} H${p.bx}" stroke="#fff1c4" stroke-width="3" stroke-linecap="round"/>`;
}

function hatch() {
  // The iron grate in the ceiling, with pale light falling through from the table above.
  const [a, b] = t.hatch;
  const bars = Array.from({ length: 8 }, (_, i) => a + 8 + i * ((b - a - 16) / 7)).map((x) => `<path d="M${f(x)},10 V30" stroke="#3a3040" stroke-width="4"/>`).join('');
  return `<path d="M${a},20 L${a - 30},160 H${b + 30} L${b},20 Z" fill="url(#heavenlight)"/>
    <rect x="${a}" y="12" width="${b - a}" height="16" fill="#0b070d"/>${bars}
    <path d="M${a},12 H${b} M${a},28 H${b}" stroke="#5c4e66" stroke-width="2"/>`;
}

function lane() {
  return `<rect x="475" y="-80" width="45" height="985" fill="#0d080e"/>
    <rect x="484" y="860" width="26" height="45" rx="3" fill="#2a2230" stroke="#c99a3a" stroke-width="2"/>
    <path d="M497,868 V900" stroke="#c99a3a" stroke-width="3"/>`;
}

function horde() {
  // The drain: a pit of fire and, in it, the horde waiting.
  const eyes = [];
  for (let i = 0; i < 16; i++) {
    const x = range(30, 465);
    const y = range(938, 985);
    eyes.push(`<g transform="translate(${f(x)},${f(y)})">
      <path d="M-11,6 C-11,-6 -6,-10 0,-10 C6,-10 11,-6 11,6 Z" fill="#160606"/>
      <path d="M-9,-6 L-12,-16 L-5,-9 Z M9,-6 L12,-16 L5,-9 Z" fill="#160606"/>
      <circle cx="-3.5" cy="-3" r="1.6" fill="#ffe14a"/><circle cx="3.5" cy="-3" r="1.6" fill="#ffe14a"/>
    </g>`);
  }
  return `<rect x="20" y="925" width="455" height="80" fill="url(#pit)"/>${eyes.join('')}
    ${Array.from({ length: 12 }, () => flame(range(30, 465), range(985, 1000), range(18, 36), range(5, 9))).join('')}`;
}

function demon() {
  // The demon, curled into a ball, mid-flight with a trail of sparks.
  const [x, y] = [262, 655];
  return `<path d="M${x},${y} L${x - 60},${y + 70}" stroke="url(#trail)" stroke-width="20" stroke-linecap="round" opacity="0.7" filter="url(#soft)"/>
    <circle cx="${x}" cy="${y}" r="20" fill="#ff3b5c" filter="url(#glow)" opacity="0.5"/>
    <circle cx="${x}" cy="${y}" r="13" fill="#8e1a2c" stroke="#3a060e" stroke-width="2"/>
    <path d="M${x - 9},${y - 8} L${x - 13},${y - 19} L${x - 4},${y - 11} Z M${x + 9},${y - 8} L${x + 13},${y - 19} L${x + 4},${y - 11} Z" fill="#8e1a2c" stroke="#3a060e" stroke-width="1.5"/>
    <path d="M${x - 8},${y + 3} Q${x},${y + 11} ${x + 9},${y + 2}" stroke="#3a060e" stroke-width="2" fill="none"/>
    <circle cx="${x - 4}" cy="${y - 2}" r="2.6" fill="#ffe14a"/><circle cx="${x + 4}" cy="${y - 2}" r="2.6" fill="#ffe14a"/>`;
}

function embers() {
  return Array.from({ length: 90 }, () => `<circle cx="${f(range(20, 520))}" cy="${f(range(20, 1000))}" r="${f(range(0.6, 1.8))}" fill="${rnd() < 0.5 ? '#ffb44a' : '#ff6a2a'}" opacity="${f(range(0.35, 0.95))}"/>`).join('');
}

// ---- Put it together --------------------------------------------------------------------
add(`<defs>
  <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>
  <filter id="wide" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
  <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="3"/>
    <feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.45  0 0 0 0 0.5  0 0 0 -1.6 0.95"/></filter>
  <filter id="smoke" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="4" seed="11"/>
    <feColorMatrix values="0 0 0 0 0.62  0 0 0 0 0.6  0 0 0 0 0.68  0 0 0 1.3 -0.55"/></filter>
  <linearGradient id="window" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffcf6a"/><stop offset="0.25" stop-color="#ff6a1f"/><stop offset="0.6" stop-color="#b3261a"/><stop offset="1" stop-color="#3a0a10"/></linearGradient>
  <radialGradient id="rose"><stop offset="0" stop-color="#ffe39a"/><stop offset="0.35" stop-color="#ff7a24"/><stop offset="0.75" stop-color="#a81e1a"/><stop offset="1" stop-color="#3a0a10"/></radialGradient>
  <radialGradient id="ember" cx="50%" cy="85%" r="85%"><stop offset="0" stop-color="#ffcf6a"/><stop offset="0.35" stop-color="#e8471c"/><stop offset="0.75" stop-color="#5a0f12"/><stop offset="1" stop-color="#1a0608"/></radialGradient>
  <radialGradient id="lava"><stop offset="0" stop-color="#fff2b0"/><stop offset="0.3" stop-color="#ffb22e"/><stop offset="0.65" stop-color="#e8431a"/><stop offset="1" stop-color="#5a0f12"/></radialGradient>
  <radialGradient id="fireglow"><stop offset="0" stop-color="#ff7a2a" stop-opacity="0.65"/><stop offset="1" stop-color="#ff3b1a" stop-opacity="0"/></radialGradient>
  <radialGradient id="coals"><stop offset="0" stop-color="#ffe07a"/><stop offset="0.5" stop-color="#ff6a1a"/><stop offset="1" stop-color="#6a1408"/></radialGradient>
  <linearGradient id="flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff0a0"/><stop offset="0.35" stop-color="#ffab2e"/><stop offset="0.75" stop-color="#ff4a1a" stop-opacity="0.8"/><stop offset="1" stop-color="#ff2a1a" stop-opacity="0"/></linearGradient>
  <linearGradient id="pit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a0a08" stop-opacity="0"/><stop offset="0.45" stop-color="#7a1a0c"/><stop offset="1" stop-color="#ff6a1a"/></linearGradient>
  <linearGradient id="exitlight" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#f2c14e" stop-opacity="0.45"/><stop offset="1" stop-color="#f2c14e" stop-opacity="0"/></linearGradient>
  <linearGradient id="heavenlight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe6ff" stop-opacity="0.35"/><stop offset="1" stop-color="#cfe6ff" stop-opacity="0"/></linearGradient>
  <linearGradient id="trail" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb44a"/><stop offset="1" stop-color="#ff3b1a" stop-opacity="0"/></linearGradient>
  <radialGradient id="vignette" cx="50%" cy="50%" r="75%"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.75"/></radialGradient>
  <linearGradient id="smokefade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.9"/><stop offset="0.45" stop-color="#fff" stop-opacity="0.15"/><stop offset="0.8" stop-color="#fff" stop-opacity="0.35"/><stop offset="1" stop-color="#fff" stop-opacity="0.1"/></linearGradient>
  <mask id="smokemask"><rect width="${W}" height="${H}" fill="url(#smokefade)"/></mask>
  <clipPath id="floor"><path d="${FLOOR}"/></clipPath>
</defs>`);

// The frame: rough dark masonry.
add(`<rect width="${W}" height="${H}" fill="#0e0910"/>`);
add(`<g transform="translate(${OX},${OY})">`);
add(masonry());
add(surround());
add(`<g clip-path="url(#floor)">${flagstones()}
  ${darkCracks.map((c) => `<path d="${c.d}" stroke="#050306" stroke-width="${1.6 * c.w + 0.4}" fill="none"/>`).join('')}
  <rect x="0" y="0" width="560" height="1000" filter="url(#grain)" opacity="0.5"/>
  <g filter="url(#wide)">${lavaCracks.map((c) => `<path d="${c.d}" stroke="#ff4a12" stroke-width="${7 * c.w}" fill="none" stroke-linecap="round"/>`).join('')}</g>
  ${lavaCracks.map((c) => `<path d="${c.d}" stroke="#2a0604" stroke-width="${3.4 * c.w}" fill="none" stroke-linecap="round"/>`).join('')}
  ${lavaCracks.map((c) => `<path d="${c.d}" stroke="#ff9a2a" stroke-width="${1.8 * c.w}" fill="none" stroke-linecap="round"/>`).join('')}
  ${lavaCracks.map((c) => `<path d="${c.d}" stroke="#ffe39a" stroke-width="${0.7 * c.w}" fill="none" stroke-linecap="round"/>`).join('')}
  ${spots.map((s) => `<ellipse cx="${s.x}" cy="${s.y}" rx="${s.r * 2.6}" ry="${s.r * 2.1}" fill="url(#fireglow)"/>
    <path d="${blob(s.x, s.y, s.r + 4)}" fill="#1a0604"/>
    <path d="${blob(s.x, s.y, s.r)}" fill="url(#lava)"/>
    ${flame(s.x - s.r * 0.3, s.y + 2, s.r * 2.2, s.r * 0.45)}${flame(s.x + s.r * 0.35, s.y + 3, s.r * 1.6, s.r * 0.35)}`).join('')}
  ${hatch()}
  ${lane()}
  ${horde()}
</g>`);
add(walls());
add(slings());
add(exit());
add(bumpers());
add(flippers());
add(demon());
add(`<g clip-path="url(#floor)">${embers()}</g>`);
add(`</g>`);
add(`<rect width="${W}" height="${H}" filter="url(#smoke)" mask="url(#smokemask)" opacity="0.55"/>`);
add(`<rect width="${W}" height="${H}" fill="url(#vignette)"/>`);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${out.join('\n')}</svg>`;
writeFileSync(new URL('./inferno-concept.svg', import.meta.url), svg);
writeFileSync(new URL('./inferno-concept.html', import.meta.url),
  `<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#0e0910}svg{display:block}</style></head><body>${svg}</body></html>`);
console.log('wrote inferno-concept.svg and .html');

// To render: chrome --headless=new --hide-scrollbars --force-device-scale-factor=2
//   --window-size=660,1070 --screenshot=inferno-concept.png art/concepts/inferno-concept.html
