// Dessins de La Potion qui Vole
export const INK = '#241536';
function st(c, w) { c.lineWidth = w; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }

export function drawIng(c, ing, x, y, s, t, opts = {}) {
  c.save(); c.translate(x, y);
  if (opts.rot) c.rotate(opts.rot);
  const lw = Math.max(2, s * 0.07);
  switch (ing) {
    case 'frog': {
      const sq = opts.hop ? 0.85 : 1;
      c.scale(1, sq);
      c.beginPath(); c.ellipse(0, s * 0.08, s * 0.42, s * 0.32, 0, 0, 7); c.fillStyle = '#5ccf5c'; c.fill(); st(c, lw);
      c.beginPath(); c.ellipse(0, s * 0.18, s * 0.26, s * 0.14, 0, 0, 7); c.fillStyle = '#c8f5a8'; c.fill();
      for (const k of [-1, 1]) {
        c.beginPath(); c.arc(k * s * 0.2, -s * 0.2, s * 0.14, 0, 7); c.fillStyle = '#5ccf5c'; c.fill(); st(c, lw);
        c.beginPath(); c.arc(k * s * 0.2, -s * 0.2, s * 0.08, 0, 7); c.fillStyle = '#fff'; c.fill();
        c.beginPath(); c.arc(k * s * 0.21, -s * 0.19, s * 0.04, 0, 7); c.fillStyle = INK; c.fill();
      }
      c.beginPath(); c.arc(0, s * 0.02, s * 0.16, 0.2, Math.PI - 0.2); st(c, lw * 0.8);
      break;
    }
    case 'mandra': {
      const sh = Math.sin(t * 30) * s * 0.02;
      for (let i = -1; i <= 1; i++) { c.beginPath(); c.ellipse(i * s * 0.12, -s * 0.38, s * 0.07, s * 0.18, i * 0.5, 0, 7); c.fillStyle = '#4caf50'; c.fill(); st(c, lw * 0.7); }
      c.beginPath(); c.moveTo(-s * 0.25, -s * 0.22); c.quadraticCurveTo(-s * 0.32, s * 0.2, -s * 0.06, s * 0.45); c.lineTo(s * 0.06, s * 0.45); c.quadraticCurveTo(s * 0.32, s * 0.2, s * 0.25, -s * 0.22); c.closePath();
      c.fillStyle = '#e3c08d'; c.fill(); st(c, lw);
      c.fillStyle = INK; c.beginPath(); c.arc(-s * 0.09 + sh, -s * 0.06, s * 0.035, 0, 7); c.arc(s * 0.09 + sh, -s * 0.06, s * 0.035, 0, 7); c.fill();
      c.beginPath(); c.ellipse(sh, s * 0.1, s * 0.07, s * 0.1, 0, 0, 7); c.fillStyle = '#7a2b2b'; c.fill();
      break;
    }
    case 'chili': {
      c.rotate(-0.5);
      c.beginPath(); c.moveTo(-s * 0.1, -s * 0.3); c.quadraticCurveTo(s * 0.35, -s * 0.2, s * 0.1, s * 0.45); c.quadraticCurveTo(-s * 0.3, s * 0.05, -s * 0.1, -s * 0.3);
      c.fillStyle = opts.hot ? '#ff2a00' : '#e8342b'; c.fill(); st(c, lw);
      c.beginPath(); c.moveTo(-s * 0.1, -s * 0.3); c.quadraticCurveTo(-s * 0.05, -s * 0.45, s * 0.08, -s * 0.48); st(c, lw * 1.4); c.strokeStyle = '#3fae49'; c.lineWidth = lw * 0.8; c.stroke();
      c.beginPath(); c.ellipse(-s * 0.02, -s * 0.12, s * 0.04, s * 0.1, 0.3, 0, 7); c.fillStyle = 'rgba(255,255,255,.5)'; c.fill();
      break;
    }
    case 'shroom': {
      c.beginPath(); c.moveTo(-s * 0.12, -s * 0.02); c.lineTo(-s * 0.14, s * 0.4); c.quadraticCurveTo(0, s * 0.48, s * 0.14, s * 0.4); c.lineTo(s * 0.12, -s * 0.02); c.closePath(); c.fillStyle = '#fff3dc'; c.fill(); st(c, lw);
      c.beginPath(); c.moveTo(-s * 0.42, 0); c.quadraticCurveTo(-s * 0.4, -s * 0.42, 0, -s * 0.44); c.quadraticCurveTo(s * 0.4, -s * 0.42, s * 0.42, 0); c.closePath(); c.fillStyle = '#e8342b'; c.fill(); st(c, lw);
      c.fillStyle = '#fff'; [[-0.2, -0.18, 0.07], [0.12, -0.28, 0.06], [0.22, -0.1, 0.05], [-0.02, -0.1, 0.045]].forEach(([a, b, r]) => { c.beginPath(); c.arc(a * s, b * s, r * s, 0, 7); c.fill(); });
      break;
    }
    case 'eye': {
      c.beginPath(); c.arc(0, 0, s * 0.36, 0, 7); c.fillStyle = '#fff'; c.fill();
      c.strokeStyle = '#e05555'; c.lineWidth = lw * 0.5;
      for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.4; c.beginPath(); c.moveTo(Math.cos(a) * s * 0.34, Math.sin(a) * s * 0.34); c.lineTo(Math.cos(a + 0.2) * s * 0.2, Math.sin(a + 0.2) * s * 0.2); c.stroke(); }
      c.beginPath(); c.arc(0, 0, s * 0.36, 0, 7); st(c, lw);
      const lx = Math.sin(t * 1.3) * s * 0.08, ly = Math.cos(t * 0.9) * s * 0.05;
      c.beginPath(); c.arc(lx, ly, s * 0.15, 0, 7); c.fillStyle = '#3d7bd9'; c.fill();
      c.beginPath(); c.arc(lx, ly, s * 0.07, 0, 7); c.fillStyle = INK; c.fill();
      c.beginPath(); c.arc(lx - s * 0.04, ly - s * 0.04, s * 0.03, 0, 7); c.fillStyle = '#fff'; c.fill();
      break;
    }
    case 'feather': {
      c.rotate(0.6 + Math.sin(t * 2) * 0.1);
      c.beginPath(); c.moveTo(0, s * 0.48); c.quadraticCurveTo(-s * 0.3, s * 0.05, 0, -s * 0.48); c.quadraticCurveTo(s * 0.3, s * 0.05, 0, s * 0.48); c.fillStyle = '#b07cff'; c.fill(); st(c, lw);
      c.beginPath(); c.moveTo(0, s * 0.5); c.lineTo(0, -s * 0.4); c.strokeStyle = '#fff'; c.lineWidth = lw * 0.6; c.stroke();
      c.strokeStyle = '#8a55e0'; c.lineWidth = lw * 0.5;
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(0, i * s * 0.12); c.lineTo(-s * 0.13, i * s * 0.12 - s * 0.08); c.moveTo(0, i * s * 0.12); c.lineTo(s * 0.13, i * s * 0.12 - s * 0.08); c.stroke(); }
      break;
    }
  }
  c.restore();
}

export function drawCauldron(c, x, y, r, t, ings, ready, boom, stir) {
  c.save(); c.translate(x, y);
  // feu
  for (let i = -1; i <= 1; i++) {
    const h = r * (0.35 + Math.sin(t * 12 + i * 2) * 0.06);
    c.beginPath(); c.moveTo(i * r * 0.28 - r * 0.12, r * 0.95); c.quadraticCurveTo(i * r * 0.28, r * 0.95 - h * 1.6, i * r * 0.28 + r * 0.12, r * 0.95); c.fillStyle = '#ff9f1c'; c.fill();
  }
  // pieds
  c.fillStyle = INK;
  c.fillRect(-r * 0.62, r * 0.6, r * 0.12, r * 0.38); c.fillRect(r * 0.5, r * 0.6, r * 0.12, r * 0.38);
  // marmite
  c.beginPath(); c.moveTo(-r * 0.95, -r * 0.2); c.quadraticCurveTo(-r * 1.05, r * 0.85, 0, r * 0.85); c.quadraticCurveTo(r * 1.05, r * 0.85, r * 0.95, -r * 0.2); c.closePath();
  c.fillStyle = '#3a2b4f'; c.fill(); st(c, 4);
  c.beginPath(); c.ellipse(-r * 0.45, r * 0.25, r * 0.12, r * 0.3, 0.3, 0, 7); c.fillStyle = 'rgba(255,255,255,.12)'; c.fill();
  // liquide
  const col = boom > 0 ? '#ff6b3d' : ready ? '#ffd23f' : '#7dffb0';
  c.beginPath(); c.ellipse(0, -r * 0.2, r * 0.95, r * 0.28, 0, 0, 7); c.fillStyle = '#241536'; c.fill(); st(c, 4);
  c.beginPath(); c.ellipse(0, -r * 0.18, r * 0.82, r * 0.2, 0, 0, 7); c.fillStyle = col; c.fill();
  if (ready) { c.save(); c.translate(0, -r * 0.18); c.rotate(stir); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, r * 0.45, 0, 4); c.stroke(); c.restore(); }
  // bulles
  for (let i = 0; i < 4; i++) {
    const ph = (t * 1.2 + i * 0.27) % 1;
    c.beginPath(); c.arc((i - 1.5) * r * 0.35, -r * 0.25 - ph * r * 0.7, r * 0.06 * (1 - ph * 0.5), 0, 7);
    c.fillStyle = col; c.globalAlpha = 1 - ph; c.fill(); c.globalAlpha = 1;
  }
  // contenu
  ings.forEach((g, i) => drawIng(c, g, (i - (ings.length - 1) / 2) * r * 0.5, r * 0.35, r * 0.42, t));
  c.restore();
}

export function drawShelf(c, x0, x1, y, h) {
  c.fillStyle = '#7a4a2e'; c.fillRect(x0, y, x1 - x0, h);
  c.fillStyle = '#9c6236'; c.fillRect(x0, y, x1 - x0, h * 0.35);
  c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(x0, y, x1 - x0, h);
  c.fillStyle = '#5b3520';
  for (const k of [0.15, 0.85]) c.fillRect(x0 + (x1 - x0) * k - 6, y + h, 12, h * 1.6);
}

const SKIN = { gob: '#8bd36b', ghost: '#f4f1ff', witch: '#b6e3a8', knight: '#c9ccd8', cat: '#ffb26b' };
export function drawCustomer(c, type, x, y, s, t, mood) {
  c.save(); c.translate(x, y + Math.sin(t * 2 + x) * s * 0.03);
  const lw = Math.max(2.5, s * 0.04);
  if (type === 'ghost') {
    c.beginPath(); c.moveTo(-s * 0.4, s * 0.5);
    c.lineTo(-s * 0.4, -s * 0.05); c.arc(0, -s * 0.05, s * 0.4, Math.PI, 0); c.lineTo(s * 0.4, s * 0.5);
    for (let i = 3; i >= 0; i--) c.quadraticCurveTo(-s * 0.4 + (i + 0.5) * s * 0.2, s * 0.4 + Math.sin(t * 6 + i) * s * 0.04, -s * 0.4 + i * s * 0.2, s * 0.5);
    c.fillStyle = SKIN.ghost; c.fill(); st(c, lw);
  } else {
    c.beginPath(); c.ellipse(0, s * 0.42, s * 0.42, s * 0.22, 0, Math.PI, 0); c.fillStyle = type === 'knight' ? '#8d93a8' : type === 'witch' ? '#6a3fa0' : type === 'cat' ? '#3a6fc4' : '#a0522d'; c.fill(); st(c, lw);
    c.beginPath(); c.arc(0, 0, s * 0.36, 0, 7); c.fillStyle = SKIN[type]; c.fill(); st(c, lw);
    if (type === 'gob') for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * s * 0.3, -s * 0.05); c.lineTo(k * s * 0.62, -s * 0.22); c.lineTo(k * s * 0.32, s * 0.1); c.fillStyle = SKIN.gob; c.fill(); st(c, lw); }
    if (type === 'cat') for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * s * 0.12, -s * 0.32); c.lineTo(k * s * 0.3, -s * 0.5); c.lineTo(k * s * 0.32, -s * 0.18); c.fillStyle = SKIN.cat; c.fill(); st(c, lw); }
    if (type === 'witch') { c.beginPath(); c.moveTo(-s * 0.5, -s * 0.25); c.lineTo(s * 0.5, -s * 0.25); c.lineTo(s * 0.05, -s * 0.85); c.closePath(); c.fillStyle = '#4b2a7b'; c.fill(); st(c, lw); }
    if (type === 'knight') { c.beginPath(); c.arc(0, -s * 0.02, s * 0.38, Math.PI, 0); c.fillStyle = '#9aa0b5'; c.fill(); st(c, lw); c.beginPath(); c.moveTo(0, -s * 0.4); c.quadraticCurveTo(s * 0.2, -s * 0.7, s * 0.05, -s * 0.75); c.strokeStyle = '#e8342b'; c.lineWidth = lw * 2; c.stroke(); }
  }
  // visage
  c.fillStyle = INK;
  const ey = type === 'ghost' ? -s * 0.08 : s * 0.0;
  if (mood === 'happy') { c.lineWidth = lw; c.strokeStyle = INK; c.beginPath(); c.arc(-s * 0.12, ey + s * 0.02, s * 0.06, Math.PI, 0); c.arc(s * 0.12, ey + s * 0.02, s * 0.06, Math.PI, 0); c.stroke(); c.beginPath(); c.arc(0, ey + s * 0.1, s * 0.12, 0.2, Math.PI - 0.2); c.stroke(); }
  else {
    c.beginPath(); c.arc(-s * 0.12, ey, s * 0.05, 0, 7); c.arc(s * 0.12, ey, s * 0.05, 0, 7); c.fill();
    c.lineWidth = lw; c.strokeStyle = INK; c.beginPath();
    if (mood === 'angry') { c.moveTo(-s * 0.2, ey - s * 0.12); c.lineTo(-s * 0.06, ey - s * 0.07); c.moveTo(s * 0.2, ey - s * 0.12); c.lineTo(s * 0.06, ey - s * 0.07); c.moveTo(-s * 0.1, ey + s * 0.17); c.quadraticCurveTo(0, ey + s * 0.09, s * 0.1, ey + s * 0.17); }
    else { c.moveTo(-s * 0.08, ey + s * 0.14); c.lineTo(s * 0.08, ey + s * 0.14); }
    c.stroke();
  }
  c.restore();
}

export function drawBubble(c, x, y, w, h, pat) {
  c.save();
  c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 14); c.fillStyle = '#fff'; c.fill(); st(c, 3);
  c.beginPath(); c.moveTo(x - 8, y + h / 2 - 1); c.lineTo(x, y + h / 2 + 12); c.lineTo(x + 8, y + h / 2 - 1); c.fillStyle = '#fff'; c.fill();
  c.beginPath(); c.moveTo(x - 8, y + h / 2); c.lineTo(x, y + h / 2 + 12); c.lineTo(x + 8, y + h / 2); st(c, 3);
  // patience
  const bw = w - 16;
  c.fillStyle = '#eee'; c.fillRect(x - bw / 2, y + h / 2 - 9, bw, 5);
  c.fillStyle = pat > 0.5 ? '#3ddc84' : pat > 0.25 ? '#ffd23f' : '#ff5d5d'; c.fillRect(x - bw / 2, y + h / 2 - 9, bw * pat, 5);
  c.restore();
}

export function drawSmoke(c, x, y, r, a, t) {
  c.save(); c.globalAlpha = Math.max(0, Math.min(1, a));
  c.fillStyle = '#7d5ba6';
  for (let i = 0; i < 7; i++) { const ang = i * 0.9 + t * 0.3; c.beginPath(); c.arc(x + Math.cos(ang) * r * 0.5, y + Math.sin(ang) * r * 0.4, r * (0.45 + (i % 3) * 0.1), 0, 7); c.fill(); }
  c.fillStyle = '#9b7cc4';
  c.beginPath(); c.arc(x, y, r * 0.5, 0, 7); c.fill();
  c.restore();
}

export function bgPattern(W, H) {
  const cv = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3b2557'); g.addColorStop(1, '#241536');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2;
  for (let x = 0; x < W; x += 48) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  // étagères du fond avec bocaux
  c.fillStyle = 'rgba(0,0,0,.25)';
  for (const yy of [0.3, 0.62]) c.fillRect(0, H * yy, W, 8);
  const cols = ['#7dffb0', '#ff7ab8', '#ffd23f', '#7cc6ff'];
  for (let i = 0; i < 9; i++) {
    const x = 20 + i * (W - 40) / 8, yy = (i % 2 ? 0.3 : 0.62) * H;
    c.globalAlpha = 0.35;
    c.fillStyle = cols[i % 4]; c.beginPath(); c.roundRect(x - 9, yy - 26, 18, 26, 4); c.fill();
    c.globalAlpha = 1;
  }
  return cv;
}

export const POT_SVG = `<svg viewBox="0 0 120 110" aria-hidden="true"><g stroke="#241536" stroke-width="5" stroke-linejoin="round"><path d="M12 40 Q8 98 60 98 Q112 98 108 40Z" fill="#3a2b4f"/><ellipse cx="60" cy="40" rx="50" ry="14" fill="#7dffb0"/></g><g fill="#7dffb0" stroke="#241536" stroke-width="3"><circle cx="44" cy="22" r="7"/><circle cx="68" cy="12" r="5"/><circle cx="80" cy="26" r="4"/></g></svg>`;
