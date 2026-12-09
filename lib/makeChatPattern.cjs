// Regenerate the chat wallpaper:  node lib/makeChatPattern.cjs src/assets/chat-pattern.svg
// Generates src/assets/chat-pattern.svg: a dense, seamless tile of small
// rental-themed line doodles (WhatsApp-wallpaper density), deterministic.
const fs = require('fs');

// 24x24 line icons (stroke only)
const ICONS = {
  house: '<path d="M3 11 12 3l9 8"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
  key: '<circle cx="7" cy="12" r="4"/><path d="M11 12h10"/><path d="M17 12v3"/><path d="M20 12v2"/>',
  pin: '<path d="M12 21s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  chat: '<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4v-4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/><path d="M8 10h8"/><path d="M8 13h5"/>',
  heart: '<path d="M12 20s-8-5-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15 12 20 12 20z"/>',
  building: '<path d="M5 21V3h14v18"/><path d="M3 21h18"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2"/>',
  sofa: '<path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3"/><path d="M3 11a2 2 0 0 1 4 0v3h10v-3a2 2 0 0 1 4 0v6H3z"/><path d="M6 17v2M18 17v2"/>',
  bed: '<path d="M3 18V6"/><path d="M3 14h18v4"/><path d="M21 18v-4a3 3 0 0 0-3-3H10v3"/><circle cx="6.5" cy="11.5" r="1.5"/>',
  door: '<path d="M6 21V3h12v18"/><path d="M4 21h16"/><circle cx="15" cy="12" r="0.8"/>',
  window: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M12 4v16M4 12h16"/>',
  plant: '<path d="M7 15h10l-1.5 6h-7z"/><path d="M12 15V8"/><path d="M12 11c0-3-2-5-5-5 0 3 2 5 5 5z"/><path d="M12 9c0-3 2-5 5-5 0 3-2 5-5 5z"/>',
  lamp: '<path d="M8 3h8l3 8H5z"/><path d="M12 11v8"/><path d="M8 21h8"/>',
  coins: '<ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7"/><path d="M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="1.5"/><path d="M4 10h16"/><path d="M8 3v4M16 3v4"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  wifi: '<path d="M3 9.5a13 13 0 0 1 18 0"/><path d="M6.5 13a8 8 0 0 1 11 0"/><path d="M10 16.5a3 3 0 0 1 4 0"/><circle cx="12" cy="19.5" r="0.6"/>',
  sparkle: '<path d="M12 4v16M4 12h16"/><path d="M7 7l10 10M17 7 7 17" opacity="0"/>',
};
const names = Object.keys(ICONS);

// deterministic PRNG (mulberry32)
let seed = 20261209;
const rand = () => {
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const TILE = 320;
const GAP = 2.5;            // minimum clear space between any two shapes (px)
const STROKE = 1.35;        // on-screen line width

// Packing rounds: big shapes first, then progressively smaller ones fill the
// gaps they leave, until (almost) nothing else fits. [min size, max size, tries]
const ROUNDS = [
  [19, 22, 4000],
  [16, 19, 6000],
  [13, 16, 9000],
  [11, 13, 14000],
  [9, 11, 24000],   // tiny shapes for the last pockets
];

// distance on a torus so spacing also holds across the tile's repeating edges
const torusDist = (a, b) => {
  let dx = Math.abs(a.x - b.x); dx = Math.min(dx, TILE - dx);
  let dy = Math.abs(a.y - b.y); dy = Math.min(dy, TILE - dy);
  return Math.hypot(dx, dy);
};

// Every icon's drawing sits inside ~0.59 x its size from the centre at any
// rotation (24px box, ~2px inset), plus half a stroke. This circle is what
// keeps shapes from ever touching.
const radiusOf = (size) => 0.59 * size + STROKE / 2;

const placed = []; // { x, y, size, r }
for (const [minS, maxS, tries] of ROUNDS) {
  for (let t = 0; t < tries; t++) {
    const size = minS + rand() * (maxS - minS);
    const p = { x: rand() * TILE, y: rand() * TILE, size, r: radiusOf(size) };
    if (placed.every((q) => torusDist(p, q) >= p.r + q.r + GAP)) placed.push(p);
  }
}

const parts = [];
let lastName = '';
placed.forEach((p) => {
  // random icon, never the same as the one placed just before
  let name;
  do { name = names[Math.floor(rand() * names.length)]; } while (name === lastName);
  lastName = name;
  const size = p.size;
  const scale = size / 24;
  const rot = Math.round(rand() * 360);        // any direction
  const sw = (STROKE / scale).toFixed(2);      // same on-screen width at any size
  const half = size / 2;
  // draw the icon (centred on the point) plus wrapped copies near edges -> seamless tile
  for (const ox of [-TILE, 0, TILE]) {
    for (const oy of [-TILE, 0, TILE]) {
      const cx = p.x + ox, cy = p.y + oy;
      if (cx < -size || cx > TILE + size || cy < -size || cy > TILE + size) continue;
      parts.push(`<g transform="translate(${(cx - half).toFixed(1)} ${(cy - half).toFixed(1)}) rotate(${rot} ${half.toFixed(1)} ${half.toFixed(1)}) scale(${scale.toFixed(3)})" stroke-width="${sw}">${ICONS[name]}</g>`);
    }
  }
});

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE}" height="${TILE}" viewBox="0 0 ${TILE} ${TILE}" fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round" shape-rendering="geometricPrecision">
<!-- My Broker chat wallpaper (generated): dense rental-themed line doodles on a seamless ${TILE}px tile.
     Used as a CSS mask; the colour comes from the theme (see .chat-wallpaper in index.css). -->
${parts.join('\n')}
</svg>
`;
fs.writeFileSync(process.argv[2], svg);
console.log('shapes:', placed.length, 'drawn (incl. edge copies):', parts.length, 'bytes:', svg.length);
