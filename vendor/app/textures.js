// A kártyák képei: offscreen canvasra rajzolt, tipografikus "poszterek".
// Nincs kitalált metrika: csak a valódi nevek, állapotok, stackek és tények.

export const ACCENT = '#00E25B';
const INK = '#0B0B0B';
const PAPER = '#F1F1EF';
const WHITE = '#FFFFFF';
const GREY = '#8C8C8C';
const DARKGREY = '#5A5A5A';
const LINE = '#DADADA';

const UI = 'Michroma, "Arial Narrow", sans-serif';
const DISP = 'Allo, Inter, "Segoe UI", system-ui, sans-serif';
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

export const SHAPES = { p: [384, 512], l: [560, 350], s: [440, 440] };

const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

function label(c, t, x, y, size, color, align = 'left', base = 'alphabetic') {
  c.font = `400 ${size}px ${UI}`;
  c.letterSpacing = `${size * 0.04}px`;
  c.fillStyle = color; c.textAlign = align; c.textBaseline = base;
  c.fillText(String(t).toUpperCase(), x, y);
  c.letterSpacing = '0px';
}
function disp(c, t, x, y, size, color, { w = 800, align = 'left', max = 0, track = -0.035, base = 'alphabetic', upper = false } = {}) {
  let s = size;
  const txt = upper ? String(t).toUpperCase() : String(t);
  for (;;) {
    c.font = `${w} ${s}px ${DISP}`;
    c.letterSpacing = `${s * track}px`;
    if (!max || c.measureText(txt).width <= max || s < 10) break;
    s *= 0.94;
  }
  c.fillStyle = color; c.textAlign = align; c.textBaseline = base;
  c.fillText(txt, x, y);
  c.letterSpacing = '0px';
  return s;
}
function mono(c, t, x, y, size, color) {
  c.font = `500 ${size}px ${MONO}`; c.fillStyle = color; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillText(t, x, y);
}
function led(c, x, y, r, on = true) {
  c.beginPath(); c.rect(x - r, y - r, r * 2, r * 2);
  if (on) { c.fillStyle = ACCENT; c.fill(); } else { c.strokeStyle = GREY; c.lineWidth = 1.5; c.stroke(); }
}
// fejléc: bal oldalt sorszám, jobbra terület
function head(c, W, it, fg, grey, pad) {
  label(c, it.no, pad, pad + 10, 11, fg);
  label(c, it.area, W - pad, pad + 10, 11, grey, 'right');
}
// lábléc: állapotpont + állapot, jobbra nyíl
function foot(c, W, H, it, fg, grey, pad) {
  const y = H - pad;
  if (it.live !== undefined) { led(c, pad + 4, y - 4, 4, it.live); label(c, it.status, pad + 16, y, 10.5, fg); }
  else label(c, it.status, pad, y, 10.5, fg);
  label(c, '↗', W - pad, y, 11, grey, 'right');
}
function tagsRow(c, tags, x, y, maxW, size, color) {
  c.font = `400 ${size}px ${UI}`; c.letterSpacing = `${size * 0.04}px`;
  let line = '', yy = y; const out = [];
  for (const t of tags) {
    const next = line ? `${line}, ${t.toUpperCase()}` : t.toUpperCase();
    if (c.measureText(next).width > maxW && line) { out.push(line + ','); line = t.toUpperCase(); }
    else line = next;
  }
  if (line) out.push(line);
  c.fillStyle = color; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  out.forEach((l, i) => c.fillText(l, x, yy + i * size * 1.6));
  c.letterSpacing = '0px';
  return out.length;
}

// ---------------- rajzok típusonként ----------------
const K = {};

K.terminal = (c, W, H, it) => {
  const p = 26;
  c.fillStyle = INK; c.fillRect(0, 0, W, H);
  head(c, W, it, WHITE, GREY, p);
  let y = 74;
  for (const [k, t] of it.lines.slice(0, 5)) {
    if (k === 'cmd') { mono(c, '~', p, y, 15, ACCENT); const [bin, ...rest] = t.split(' '); mono(c, bin, p + 18, y, 15, WHITE); c.font = `500 15px ${MONO}`; mono(c, ' ' + rest.join(' '), p + 18 + c.measureText(bin).width, y, 15, '#BDBDBD'); }
    else mono(c, t, p, y, 14, k === 'ok' ? ACCENT : '#7C7C7C');
    y += 24;
  }
  c.fillStyle = ACCENT; c.fillRect(p, y - 14, 9, 17);
  disp(c, it.name, p - 2, H - 58, 64, WHITE, { max: W - p * 2 });
  label(c, it.sub, W - p, H - 64, 11, ACCENT, 'right');
  foot(c, W, H, it, WHITE, GREY, p);
};

K.poster = (c, W, H, it) => {
  const p = 22;
  c.fillStyle = ACCENT; c.fillRect(0, 0, W, H);
  head(c, W, it, INK, 'rgba(0,0,0,.55)', p);
  // kitakart képkocka: rács, amiben a "nem gyerekeknek való" blokk pixelesen ki van takarva
  const gx = p, gy = 58, cols = 8, rows = 6, cw = (W - p * 2) / cols, ch = cw * 0.8;
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
    const masked = q >= 3 && q <= 5 && r >= 1 && r <= 3;
    c.fillStyle = masked ? INK : 'rgba(0,0,0,' + (0.06 + ((q * 7 + r * 3) % 5) * 0.025) + ')';
    c.fillRect(gx + q * cw + 1, gy + r * ch + 1, cw - 2, ch - 2);
  }
  label(c, 'Mask', gx + 3 * cw + 6, gy + ch + 16, 9, ACCENT);
  const s = disp(c, 'SAFE', p - 3, H - 112, 118, INK, { w: 900, max: W - p * 2, track: -0.06 });
  disp(c, 'FRAME', p - 3, H - 112 + s * 0.84, s, INK, { w: 900, max: W - p * 2, track: -0.06 });
  label(c, it.sub, W - p, H - 112 - s * 0.82, 12, INK, 'right');
  foot(c, W, H, it, INK, 'rgba(0,0,0,.55)', p);
};

K.upload = (c, W, H, it) => {
  const p = 26;
  c.fillStyle = WHITE; c.fillRect(0, 0, W, H);
  head(c, W, it, INK, GREY, p);
  disp(c, it.name, p - 3, 128, 104, INK, { w: 800 });
  // nyíl fel
  c.strokeStyle = INK; c.lineWidth = 7; c.lineCap = 'square';
  c.beginPath(); c.moveTo(W - p - 40, 128); c.lineTo(W - p - 40, 62); c.moveTo(W - p - 64, 86); c.lineTo(W - p - 40, 62); c.lineTo(W - p - 16, 86); c.stroke();
  // darabolt feltöltés: chunkok
  const n = 16, gw = (W - p * 2) / n, y = 176;
  for (let i = 0; i < n; i++) {
    const x = p + i * gw;
    if (i < 10) { c.fillStyle = INK; c.fillRect(x + 1.5, y, gw - 3, 34); }
    else if (i === 10) { c.fillStyle = ACCENT; c.fillRect(x + 1.5, y, gw - 3, 34); }
    else { c.strokeStyle = LINE; c.lineWidth = 1.5; c.strokeRect(x + 2.25, y + 0.75, gw - 4.5, 32.5); }
  }
  label(c, 'Chunk 4–64 MB', p, y + 58, 10.5, INK);
  label(c, 'Folytatható', W - p, y + 58, 10.5, GREY, 'right');
  foot(c, W, H, it, INK, GREY, p);
};

K.glass = (c, W, H, it) => {
  const p = 26;
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#E4E4E2'); g.addColorStop(1, '#CFCFCD');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  head(c, W, it, INK, DARKGREY, p);
  const glass = (x, y, w, h, r, hot) => {
    c.save(); rr(c, x, y, w, h, r); c.fillStyle = hot ? 'rgba(0,226,91,.9)' : 'rgba(255,255,255,.55)'; c.fill();
    c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,.95)'; c.stroke();
    c.clip(); const hg = c.createLinearGradient(x, y, x, y + h); hg.addColorStop(0, 'rgba(255,255,255,.7)'); hg.addColorStop(.25, 'rgba(255,255,255,0)'); c.fillStyle = hg; c.fillRect(x, y, w, h); c.restore();
  };
  glass(p, 52, 250, 150, 26);
  glass(200, 92, 230, 120, 26);
  glass(W - p - 96, 60, 96, 96, 24, true);
  label(c, 'Proxmox', p + 18, 82, 9, INK); label(c, 'Uptime', 218, 122, 9, INK); label(c, 'ntfy', W - p - 80, 88, 9, INK);
  disp(c, 'LIQUID GLASS', p - 2, H - 58, 54, INK, { w: 800, max: W - p * 2 });
  foot(c, W, H, it, INK, DARKGREY, p);
};

K.phone = (c, W, H, it) => {
  const p = 22;
  c.fillStyle = WHITE; c.fillRect(0, 0, W, H);
  head(c, W, it, INK, GREY, p);
  const pw = 150, ph = 250, px = (W - pw) / 2, py = 52;
  rr(c, px, py, pw, ph, 26); c.fillStyle = INK; c.fill();
  rr(c, px + 8, py + 8, pw - 16, ph - 16, 19); c.fillStyle = '#1C1C1C'; c.fill();
  const t = (x, y, w, h, hot) => { rr(c, x, y, w, h, 10); c.fillStyle = hot ? ACCENT : '#3A3A3A'; c.fill(); };
  t(px + 18, py + 30, 54, 54, true); t(px + 78, py + 30, 54, 54); t(px + 18, py + 90, 114, 54); t(px + 18, py + 150, 114, 54);
  c.strokeStyle = WHITE; c.lineWidth = 2; c.beginPath(); c.moveTo(px + 26, py + 132); for (let i = 0; i <= 8; i++) c.lineTo(px + 26 + i * 12.25, py + 128 - Math.sin(i * 1.1) * 9 - i); c.stroke();
  rr(c, px + pw / 2 - 20, py + ph - 20, 40, 4, 2); c.fillStyle = '#555'; c.fill();
  disp(c, 'HOMELAB', p - 2, H - 82, 60, INK, { w: 850, max: W - p * 2 });
  label(c, it.sub, p, H - 58, 12, GREY);
  foot(c, W, H, it, INK, GREY, p);
};

K.graph = (c, W, H, it) => {
  const p = 26;
  c.fillStyle = WHITE; c.fillRect(0, 0, W, H);
  head(c, W, it, INK, GREY, p);
  c.strokeStyle = '#EDEDED'; c.lineWidth = 1;
  for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(p, 60 + i * 34); c.lineTo(W - p, 60 + i * 34); c.stroke(); }
  const pts = [92, 82, 88, 54, 66, 36, 58, 44, 64, 34, 42].map((v, i, a) => [p + i * (W - p * 2) / (a.length - 1), 60 + v * 1.5]);
  c.strokeStyle = INK; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
  const [hx, hy] = pts[7]; c.beginPath(); c.arc(hx, hy, 9, 0, 7); c.fillStyle = ACCENT; c.fill(); c.lineWidth = 3; c.stroke();
  disp(c, it.name, p - 3, H - 66, 76, INK, { w: 850 });
  label(c, it.sub, W - p, H - 70, 11, INK, 'right');
  foot(c, W, H, it, INK, GREY, p);
};

K.cams = (c, W, H, it) => {
  const p = 22;
  c.fillStyle = INK; c.fillRect(0, 0, W, H);
  head(c, W, it, WHITE, GREY, p);
  const gw = (W - p * 2 - 8) / 2, gh = 120;
  for (let i = 0; i < 4; i++) {
    const x = p + (i % 2) * (gw + 8), y = 48 + Math.floor(i / 2) * (gh + 8);
    c.fillStyle = '#1B1B1B'; c.fillRect(x, y, gw, gh);
    c.strokeStyle = '#6A6A6A'; c.lineWidth = 2; const L = 14;
    [[x + 8, y + 8, 1, 1], [x + gw - 8, y + 8, -1, 1], [x + 8, y + gh - 8, 1, -1], [x + gw - 8, y + gh - 8, -1, -1]].forEach(([a, b, sx, sy]) => { c.beginPath(); c.moveTo(a, b + L * sy); c.lineTo(a, b); c.lineTo(a + L * sx, b); c.stroke(); });
    label(c, 'Cam 0' + (i + 1), x + 16, y + gh - 16, 9, '#9A9A9A');
    led(c, x + gw - 18, y + 20, 3.5, true);
  }
  disp(c, 'SMART HOME', p - 2, H - 54, 44, WHITE, { w: 800, max: W - p * 2 });
  foot(c, W, H, it, WHITE, GREY, p);
};

K.map = (c, W, H, it) => {
  const p = 22;
  c.fillStyle = PAPER; c.fillRect(0, 0, W, H);
  head(c, W, it, INK, GREY, p);
  c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1.5;
  for (let k = 0; k < 9; k++) {
    c.beginPath();
    for (let x = -10; x <= W + 10; x += 8) { const y = 70 + k * 28 + Math.sin(x * 0.018 + k * 0.7) * 16 + Math.sin(x * 0.041 + k) * 6; x < -9 ? c.moveTo(x, y) : c.lineTo(x, y); }
    c.stroke();
  }
  // tű
  const cx = W * 0.62, cy = 150;
  c.beginPath(); c.moveTo(cx, cy + 58); c.bezierCurveTo(cx - 10, cy + 40, cx - 38, cy + 18, cx - 38, cy - 8); c.arc(cx, cy - 8, 38, Math.PI, 0); c.bezierCurveTo(cx + 38, cy + 18, cx + 10, cy + 40, cx, cy + 58);
  c.fillStyle = ACCENT; c.fill(); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke();
  c.beginPath(); c.arc(cx, cy - 8, 11, 0, 7); c.fillStyle = INK; c.fill();
  disp(c, 'GEOLENS', p - 2, H - 82, 70, INK, { w: 850, max: W - p * 2 });
  label(c, it.sub, p, H - 58, 12, GREY);
  foot(c, W, H, it, INK, GREY, p);
};

K.topo = (c, W, H, it) => {
  const p = 26;
  c.fillStyle = WHITE; c.fillRect(0, 0, W, H);
  head(c, W, it, INK, GREY, p);
  const box = (x, y, w, h, t, hot) => { c.fillStyle = hot ? ACCENT : WHITE; c.fillRect(x, y, w, h); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, w - 2, h - 2); label(c, t, x + w / 2, y + h / 2 + 4, 9.5, INK, 'center'); };
  c.strokeStyle = INK; c.lineWidth = 2; c.setLineDash([6, 8]);
  c.beginPath(); c.moveTo(W / 2, 84); c.lineTo(W / 2, 108); c.lineTo(120, 108); c.lineTo(120, 130); c.moveTo(W / 2, 108); c.lineTo(W - 120, 108); c.lineTo(W - 120, 130); c.stroke();
  c.setLineDash([2, 6]); c.beginPath(); c.moveTo(120, 172); c.lineTo(120, 196); c.moveTo(W - 120, 172); c.lineTo(W - 120, 196); c.stroke(); c.setLineDash([]);
  box(W / 2 - 90, 48, 180, 36, 'CF Tunnel', true);
  box(40, 130, 160, 42, 'prxmox'); box(W - 200, 130, 160, 42, 'pve-laptop');
  c.beginPath(); c.moveTo(200, 151); c.lineTo(W - 200, 151); c.stroke();
  box(40, 196, 160, 30, 'gcp · FRA'); box(W - 200, 196, 160, 30, 'gcp · IOWA');
  disp(c, 'DIAGRAM', p - 2, H - 50, 44, INK, { w: 800 });
  label(c, 'YAML → SVG', W - p, H - 54, 10.5, GREY, 'right');
  foot(c, W, H, it, INK, GREY, p);
};

K.rack = (c, W, H, it) => {
  const p = 22;
  c.fillStyle = INK; c.fillRect(0, 0, W, H);
  head(c, W, it, WHITE, GREY, p);
  // két rack egység
  for (let u = 0; u < 2; u++) {
    const y = 48 + u * 46;
    rr(c, p, y, W - p * 2, 38, 5); c.fillStyle = '#1E1E1E'; c.fill();
    for (let i = 0; i < 14; i++) { c.fillStyle = '#2E2E2E'; c.fillRect(p + 88 + i * 13, y + 10, 6, 18); }
    led(c, p + 20, y + 19, 4, true); led(c, p + 36, y + 19, 4, u === 0); led(c, p + 52, y + 19, 4, true);
    label(c, 'U' + (u + 1), W - p - 12, y + 24, 9, '#7A7A7A', 'right');
  }
  disp(c, it.name, p - 2, 196, 54, WHITE, { w: 800, max: W - p * 2 });
  label(c, it.sub, p, 222, 10.5, ACCENT);
  let y = 256;
  for (const [n, k] of (it.services || []).slice(0, 7)) {
    c.fillStyle = '#262626'; c.fillRect(p, y - 15, W - p * 2, 1);
    label(c, n, p, y, 9.5, '#D0D0D0'); label(c, k, W - p, y, 9, '#7A7A7A', 'right');
    y += 24;
    if (y > H - 50) break;
  }
  foot(c, W, H, it, WHITE, GREY, p);
};

K.tunnel = (c, W, H, it) => {
  const p = 24;
  c.fillStyle = ACCENT; c.fillRect(0, 0, W, H);
  head(c, W, it, INK, 'rgba(0,0,0,.55)', p);
  disp(c, '0', p - 10, 290, 300, INK, { w: 900, track: -0.06 });
  label(c, 'nyitott', W - p, 150, 14, INK, 'right'); label(c, 'port', W - p, 174, 14, INK, 'right');
  c.strokeStyle = INK; c.lineWidth = 2.5; c.setLineDash([7, 9]);
  c.beginPath(); c.moveTo(W - p, 214); c.lineTo(W * 0.52, 214); c.lineTo(W * 0.52, 300); c.lineTo(W - p, 300); c.stroke(); c.setLineDash([]);
  label(c, 'Cloudflare', W - p, 340, 11, INK, 'right'); label(c, 'Tunnel', W - p, 358, 11, INK, 'right');
  foot(c, W, H, it, INK, 'rgba(0,0,0,.55)', p);
};

const budParts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Budapest', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' });
export function backupLeft(now = new Date()) {
  const q = Object.fromEntries(budParts.formatToParts(now).map(x => [x.type, x.value]));
  let left = 21 * 3600 - ((+q.hour) * 3600 + (+q.minute) * 60 + (+q.second)); if (left <= 0) left += 86400;
  const z = n => String(n).padStart(2, '0');
  return `${z(Math.floor(left / 3600))}:${z(Math.floor(left / 60) % 60)}:${z(left % 60)}`;
}
K.backup = (c, W, H, it) => {
  const p = 24;
  c.fillStyle = WHITE; c.fillRect(0, 0, W, H);
  head(c, W, it, INK, GREY, p);
  label(c, 'Következő mentés', p, 92, 11, GREY);
  c.font = `800 74px ${DISP}`; c.letterSpacing = '-2px'; c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fontVariantNumeric = 'tabular-nums';
  c.fillText(backupLeft(), p - 3, 166); c.letterSpacing = '0px';
  c.fillStyle = INK; c.fillRect(p, 196, W - p * 2, 2);
  const cells = [['Napi', 7], ['Heti', 4], ['Havi', 1]];
  cells.forEach(([t, n], i) => {
    const x = p + i * ((W - p * 2) / 3);
    disp(c, String(n), x - 2, 290, 84, i === 0 ? INK : INK, { w: 850 });
    if (i === 0) { c.fillStyle = ACCENT; c.fillRect(x, 304, 40, 8); }
    label(c, t, x, 334, 10.5, GREY);
  });
  foot(c, W, H, it, INK, GREY, p);
};

K.status = (c, W, H, it) => {
  const p = 26;
  c.fillStyle = INK; c.fillRect(0, 0, W, H);
  head(c, W, it, WHITE, GREY, p);
  led(c, p + 8, 84, 8, true);
  label(c, 'Élő', p + 28, 90, 14, ACCENT);
  c.strokeStyle = '#3A3A3A'; c.lineWidth = 2; c.beginPath();
  const y0 = 150; c.moveTo(p, y0);
  const xs = [0.2, 0.26, 0.3, 0.34, 0.38, 0.6, 0.64, 0.68, 0.72];
  const ys = [0, -26, 22, -48, 0, 0, -20, 16, 0];
  xs.forEach((f, i) => c.lineTo(p + f * (W - p * 2), y0 + ys[i])); c.lineTo(W - p, y0); c.stroke();
  disp(c, 'status', p - 2, H - 82, 62, WHITE, { w: 800 });
  disp(c, '.xdrandom.me', p - 1, H - 50, 30, '#7A7A7A', { w: 700 });
  foot(c, W, H, it, WHITE, GREY, p);
};

const STACK_BG = { '01': [PAPER, INK, GREY], '02': [INK, WHITE, GREY], '03': [WHITE, INK, GREY], '04': [INK, WHITE, GREY], '05': [ACCENT, INK, 'rgba(0,0,0,.55)'], '06': [PAPER, INK, GREY] };
K.stack = (c, W, H, it) => {
  const p = 22;
  const [bg, fg, gr] = STACK_BG[it.n] || STACK_BG['01'];
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  label(c, 'Fókusz', p, p + 10, 11, fg); label(c, it.n + ' / 06', W - p, p + 10, 11, gr, 'right');
  disp(c, it.n, p - 12, 230, 210, fg, { w: 900, track: -0.07 });
  const s = disp(c, it.name, p - 2, 300, 50, fg, { w: 850, max: W - p * 2 });
  if (it.sub) label(c, it.sub, p, 300 + 26, 11, gr);
  tagsRow(c, it.tags, p, 372, W - p * 2, 10, fg);
  label(c, '↗', W - p, H - p, 11, gr, 'right');
};

const GLYPHS = {
  house: c => { c.beginPath(); c.moveTo(-30, -2); c.lineTo(0, -30); c.lineTo(30, -2); c.moveTo(-22, -9); c.lineTo(-22, 28); c.lineTo(22, 28); c.lineTo(22, -9); c.moveTo(-7, 28); c.lineTo(-7, 8); c.lineTo(7, 8); c.lineTo(7, 28); c.stroke(); },
  photo: c => { c.strokeRect(-30, -24, 60, 48); c.beginPath(); c.moveTo(-30, 16); c.lineTo(-10, -4); c.lineTo(6, 12); c.lineTo(16, 2); c.lineTo(30, 16); c.stroke(); c.beginPath(); c.arc(14, -11, 5, 0, 7); c.stroke(); },
  chart: c => { c.beginPath(); c.moveTo(-30, 28); c.lineTo(30, 28); c.stroke(); [[-24, 10], [-8, -6], [8, 4], [24, -22]].forEach(([x, h]) => { c.strokeRect(x - 5, h, 10, 28 - h); }); },
  pulse: c => { c.beginPath(); c.moveTo(-32, 0); c.lineTo(-14, 0); c.lineTo(-6, -22); c.lineTo(4, 22); c.lineTo(12, 0); c.lineTo(32, 0); c.stroke(); },
  mesh: c => { const P = [[-24, -20], [24, -20], [0, 0], [-24, 22], [24, 22]]; c.beginPath(); [[0, 2], [1, 2], [3, 2], [4, 2], [0, 1], [3, 4], [0, 3], [1, 4]].forEach(([a, b]) => { c.moveTo(...P[a]); c.lineTo(...P[b]); }); c.stroke(); P.forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 5.5, 0, 7); c.fill(); }); },
  claw: c => { c.beginPath(); c.moveTo(-18, -8); c.lineTo(-30, 0); c.lineTo(-18, 8); c.moveTo(-10, 18); c.lineTo(10, -18); c.moveTo(18, -8); c.lineTo(30, 0); c.lineTo(18, 8); c.stroke(); },
};
const TILE_BG = { 'home-assistant': [WHITE, INK, ACCENT], immich: [PAPER, INK, INK], grafana: [INK, WHITE, ACCENT], 'uptime-kuma': [WHITE, INK, ACCENT], tailscale: [PAPER, INK, INK], openclaw: [INK, WHITE, ACCENT] };
K.tile = (c, W, H, it) => {
  const p = 24;
  const [bg, fg, gl] = TILE_BG[it.slug] || [WHITE, INK, ACCENT];
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  head(c, W, it, fg, GREY, p);
  const s = 132, x = p, y = 64;
  rr(c, x, y, s, s, 30); c.fillStyle = fg === WHITE ? '#1E1E1E' : INK; c.fill();
  c.save(); c.translate(x + s / 2, y + s / 2); c.scale(1.25, 1.25); c.strokeStyle = gl === INK ? WHITE : gl; c.fillStyle = gl === INK ? WHITE : gl; c.lineWidth = 4.5; c.lineCap = 'square'; c.lineJoin = 'miter'; (GLYPHS[it.glyph] || GLYPHS.pulse)(c); c.restore();
  disp(c, it.name, p - 2, H - 98, 52, fg, { w: 800, max: W - p * 2 });
  label(c, it.sub, p, H - 70, 11, fg === WHITE ? '#BDBDBD' : DARKGREY);
  label(c, it.area, W - p, H - 70, 10, GREY, 'right');
  foot(c, W, H, it, fg, GREY, p);
};

export function drawCard(it, scale = 1, canvas) {
  const [W, H] = SHAPES[it.shape];
  const cv = canvas || document.createElement('canvas');
  cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
  const c = cv.getContext('2d');
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.clearRect(0, 0, W, H);
  (K[it.kind] || K.stack)(c, W, H, it);
  return cv;
}

// a projektoldal második képe: "adatlap" a valódi tényekkel
export function drawSheet(it, scale = 1) {
  const W = 960, H = 640;
  const cv = document.createElement('canvas'); cv.width = W * scale; cv.height = H * scale;
  const c = cv.getContext('2d'); c.scale(scale, scale);
  const dark = ['terminal', 'rack', 'cams', 'status'].includes(it.kind);
  const bg = dark ? INK : PAPER, fg = dark ? WHITE : INK;
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  const p = 44;
  label(c, it.no + ' — ' + it.area, p, p + 12, 13, GREY);
  label(c, 'xdrandom.me', W - p, p + 12, 13, GREY, 'right');
  disp(c, it.name, p - 4, 170, 110, fg, { w: 850, max: W - p * 2 });
  if (it.sub) label(c, it.sub, p, 214, 15, dark ? ACCENT : DARKGREY);
  const rows = it.steps || it.services || it.lines?.filter(l => l[0] === 'cmd' || l[0] === 'ok').map(l => [l[1], '']) || it.tags.map(t => [t, '']);
  let y = 290;
  rows.slice(0, 8).forEach((r, i) => {
    c.fillStyle = dark ? '#2A2A2A' : LINE; c.fillRect(p, y - 26, W - p * 2, 1.5);
    label(c, String(i + 1).padStart(2, '0'), p, y, 12, GREY);
    label(c, r[0], p + 60, y, 13, fg);
    if (r[1]) { c.font = `400 17px ${DISP}`; c.fillStyle = GREY; c.textAlign = 'right'; c.fillText(r[1].length > 62 ? r[1].slice(0, 60) + '…' : r[1], W - p, y); }
    y += 42;
  });
  led(c, p + 5, H - p - 4, 5, it.live !== false);
  label(c, it.status, p + 20, H - p, 12, fg);
  return cv;
}
