// Dessins de La Potion qui Vole
export const INK = '#241536';
function st(c, w) { c.lineWidth = w; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }

export function drawIng(c, ing, x, y, s, t, opts = {}) {
  if (opts.cut) {
    const o2 = Object.assign({}, opts, { cut: false });
    for (const k of [-1, 1]) { c.save(); c.beginPath(); c.rect(k < 0 ? x - s : x, y - s, s, s * 2); c.clip(); drawIng(c, ing, x + k * s * 0.09, y + k * s * 0.03, s, t, o2); c.restore(); }
    c.save(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(x, y - s * 0.5); c.lineTo(x, y + s * 0.5); c.stroke(); c.restore();
    return;
  }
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
    case 'slime': {
      const wob = Math.sin(t * 4) * s * 0.03;
      c.beginPath(); c.moveTo(0, -s * 0.42); c.bezierCurveTo(s * 0.18, -s * 0.2, s * 0.42 + wob, s * 0.05, s * 0.3, s * 0.3); c.quadraticCurveTo(0, s * 0.48, -s * 0.3, s * 0.3); c.bezierCurveTo(-s * 0.42 - wob, s * 0.05, -s * 0.18, -s * 0.2, 0, -s * 0.42);
      c.fillStyle = '#a6e22e'; c.fill(); st(c, lw);
      c.beginPath(); c.ellipse(-s * 0.1, s * 0.05, s * 0.07, s * 0.12, -0.3, 0, 7); c.fillStyle = 'rgba(255,255,255,.6)'; c.fill();
      c.fillStyle = INK; c.beginPath(); c.arc(-s * 0.06, s * 0.15, s * 0.03, 0, 7); c.arc(s * 0.1, s * 0.15, s * 0.03, 0, 7); c.fill();
      break;
    }
    case 'bat': {
      const f = Math.sin(t * 9) * 0.15;
      for (const k of [-1, 1]) { c.save(); c.scale(k, 1); c.rotate(f); c.beginPath(); c.moveTo(0, -s * 0.05); c.quadraticCurveTo(s * 0.25, -s * 0.38, s * 0.48, -s * 0.2); c.quadraticCurveTo(s * 0.4, -s * 0.02, s * 0.45, s * 0.12); c.quadraticCurveTo(s * 0.3, s * 0.02, s * 0.22, s * 0.16); c.quadraticCurveTo(s * 0.12, s * 0.05, 0, s * 0.12); c.closePath(); c.fillStyle = '#4b3a6b'; c.fill(); st(c, lw * 0.8); c.restore(); }
      c.beginPath(); c.ellipse(0, s * 0.02, s * 0.12, s * 0.16, 0, 0, 7); c.fillStyle = '#3a2b55'; c.fill(); st(c, lw * 0.8);
      c.fillStyle = '#ff5d5d'; c.beginPath(); c.arc(-s * 0.05, -s * 0.02, s * 0.03, 0, 7); c.arc(s * 0.05, -s * 0.02, s * 0.03, 0, 7); c.fill();
      break;
    }
    case 'tooth': {
      c.rotate(0.2);
      c.beginPath(); c.moveTo(-s * 0.22, -s * 0.38); c.quadraticCurveTo(0, -s * 0.5, s * 0.22, -s * 0.38); c.quadraticCurveTo(s * 0.26, s * 0.05, 0, s * 0.48); c.quadraticCurveTo(-s * 0.26, s * 0.05, -s * 0.22, -s * 0.38);
      c.fillStyle = '#fffbea'; c.fill(); st(c, lw);
      c.beginPath(); c.ellipse(-s * 0.07, -s * 0.15, s * 0.04, s * 0.16, 0.1, 0, 7); c.fillStyle = 'rgba(200,190,160,.5)'; c.fill();
      break;
    }
    case 'crystal': {
      const pts = [[0, -0.48], [0.28, -0.15], [0.18, 0.42], [-0.18, 0.42], [-0.28, -0.15]];
      c.beginPath(); pts.forEach(([a, b], i) => i ? c.lineTo(a * s, b * s) : c.moveTo(a * s, b * s)); c.closePath();
      c.fillStyle = '#6ef2ff'; c.fill(); st(c, lw);
      c.beginPath(); c.moveTo(0, -s * 0.48); c.lineTo(0, s * 0.42); c.moveTo(-s * 0.28, -s * 0.15); c.lineTo(s * 0.28, -s * 0.15); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = lw * 0.6; c.stroke();
      c.globalAlpha = 0.5 + 0.5 * Math.sin(t * 5); c.fillStyle = '#fff'; c.beginPath(); c.arc(-s * 0.1, -s * 0.25, s * 0.04, 0, 7); c.fill(); c.globalAlpha = 1;
      break;
    }
    case 'flower': {
      c.rotate(t * 0.3);
      for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * 1.047); c.beginPath(); c.ellipse(0, -s * 0.24, s * 0.12, s * 0.2, 0, 0, 7); c.fillStyle = '#c9d8ff'; c.fill(); st(c, lw * 0.7); c.restore(); }
      c.beginPath(); c.arc(0, 0, s * 0.13, 0, 7); c.fillStyle = '#ffe36b'; c.fill(); st(c, lw * 0.7);
      break;
    }
    case 'star': {
      c.strokeStyle = 'rgba(255,230,120,.6)'; c.lineWidth = lw * 1.5;
      c.beginPath(); c.moveTo(s * 0.15, s * 0.15); c.lineTo(s * 0.5, s * 0.45); c.stroke();
      c.rotate(Math.sin(t * 3) * 0.2);
      c.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * 0.18 : s * 0.42; i ? c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      c.closePath(); c.fillStyle = '#ffd23f'; c.fill(); st(c, lw);
      c.fillStyle = INK; c.beginPath(); c.arc(-s * 0.07, -s * 0.02, s * 0.03, 0, 7); c.arc(s * 0.07, -s * 0.02, s * 0.03, 0, 7); c.fill();
      break;
    }
    case 'log': {
      c.rotate(-0.2);
      c.beginPath(); c.roundRect(-s * 0.45, -s * 0.16, s * 0.9, s * 0.32, s * 0.12); c.fillStyle = '#8a5a2b'; c.fill(); st(c, lw);
      c.beginPath(); c.ellipse(s * 0.38, 0, s * 0.08, s * 0.15, 0, 0, 7); c.fillStyle = '#d9a35c'; c.fill(); st(c, lw * 0.7);
      c.strokeStyle = '#5b3520'; c.lineWidth = lw * 0.5; c.beginPath(); c.moveTo(-s * 0.3, -s * 0.05); c.lineTo(s * 0.1, -s * 0.05); c.moveTo(-s * 0.2, s * 0.07); c.lineTo(s * 0.2, s * 0.07); c.stroke();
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

export function drawCauldron(c, x, y, r, t, ings, ready, boom, stir, pcol, lit = true) {
  c.save(); c.translate(x, y);
  // feu
  for (let i = -1; i <= 1 && lit; i++) {
    const h = r * (0.35 + Math.sin(t * 12 + i * 2) * 0.06);
    c.beginPath(); c.moveTo(i * r * 0.28 - r * 0.12, r * 0.95); c.quadraticCurveTo(i * r * 0.28, r * 0.95 - h * 1.6, i * r * 0.28 + r * 0.12, r * 0.95); c.fillStyle = '#ff9f1c'; c.fill();
  }
  // pieds
  c.fillStyle = INK;
  c.fillRect(-r * 0.62, r * 0.6, r * 0.12, r * 0.38); c.fillRect(r * 0.5, r * 0.6, r * 0.12, r * 0.38);
  // marmite
  c.beginPath(); c.moveTo(-r * 0.95, -r * 0.2); c.quadraticCurveTo(-r * 1.05, r * 0.85, 0, r * 0.85); c.quadraticCurveTo(r * 1.05, r * 0.85, r * 0.95, -r * 0.2); c.closePath();
  c.fillStyle = pcol === 'blue' ? '#1f4f9a' : pcol === 'red' ? '#9a1f35' : '#3a2b4f'; c.fill(); st(c, 4);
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
  ings.forEach((g, i) => drawIng(c, g.ing || g, (i - (ings.length - 1) / 2) * r * 0.46, r * 0.35, r * 0.4, t, { cut: !!g.cut }));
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

export const POT_COL = { n: '#7dffb0', blue: '#5ab4ff', red: '#ff6b6b' };

export function drawBottle(c, x, y, s, t, col, rec, burn) {
  c.save(); c.translate(x, y);
  if (burn != null && burn < 0.4) c.translate(Math.sin(t * 40) * 2, 0);
  c.beginPath(); c.moveTo(-s * 0.1, -s * 0.42); c.lineTo(-s * 0.1, -s * 0.2); c.quadraticCurveTo(-s * 0.36, -s * 0.08, -s * 0.34, s * 0.18); c.quadraticCurveTo(-s * 0.32, s * 0.44, 0, s * 0.44); c.quadraticCurveTo(s * 0.32, s * 0.44, s * 0.34, s * 0.18); c.quadraticCurveTo(s * 0.36, -s * 0.08, s * 0.1, -s * 0.2); c.lineTo(s * 0.1, -s * 0.42); c.closePath();
  c.fillStyle = 'rgba(255,255,255,.55)'; c.fill();
  c.save(); c.clip(); c.fillStyle = POT_COL[col] || POT_COL.n; c.fillRect(-s * 0.4, -s * 0.02 + Math.sin(t * 3) * s * 0.02, s * 0.8, s * 0.5); c.restore();
  c.lineWidth = Math.max(2, s * 0.07); c.strokeStyle = INK; c.stroke();
  c.fillStyle = '#a8763e'; c.fillRect(-s * 0.12, -s * 0.52, s * 0.24, s * 0.12); c.strokeRect(-s * 0.12, -s * 0.52, s * 0.24, s * 0.12);
  c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-s * 0.15, s * 0.12, s * 0.05, s * 0.12, 0.3, 0, 7); c.fill();
  if (burn != null) {
    c.beginPath(); c.arc(0, 0, s * 0.62, -Math.PI / 2, -Math.PI / 2 + burn * Math.PI * 2); c.strokeStyle = burn > 0.4 ? '#ffd23f' : '#ff4d2e'; c.lineWidth = 4; c.stroke();
  }
  c.restore();
  if (rec && rec.length) {
    const iw = s * 0.42;
    rec.forEach((g, i) => drawIng(c, g, x - (rec.length - 1) * iw / 2 + i * iw, y - s * 0.78, iw, t, {}));
  }
}

export function drawBoard(c, x, y, w, h, prog) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 10); c.fillStyle = '#d9a35c'; c.fill(); st(c, 3);
  c.strokeStyle = 'rgba(120,70,30,.35)'; c.lineWidth = 2;
  for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(-w / 2 + 8, i * h * 0.15); c.lineTo(w / 2 - 8, i * h * 0.15); c.stroke(); }
  c.beginPath(); c.arc(w / 2 - 10, -h / 2 + 10, 4, 0, 7); c.fillStyle = INK; c.fill();
  // couteau
  c.save(); c.translate(w / 2 + 6, 0); c.rotate(0.5);
  c.fillStyle = '#d8dce6'; c.beginPath(); c.moveTo(0, -h * 0.5); c.lineTo(h * 0.15, -h * 0.5); c.lineTo(h * 0.12, 0); c.lineTo(0, 0); c.closePath(); c.fill(); st(c, 2);
  c.fillStyle = '#5b3520'; c.fillRect(0, 0, h * 0.13, h * 0.35); c.strokeRect(0, 0, h * 0.13, h * 0.35);
  c.restore();
  if (prog > 0) { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-w / 2 + 6, h / 2 - 9, w - 12, 5); c.fillStyle = '#7dffb0'; c.fillRect(-w / 2 + 6, h / 2 - 9, (w - 12) * prog, 5); }
  c.restore();
}

export function drawFuel(c, x, y, w, fuel, t) {
  c.save();
  c.font = '800 11px Nunito, sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillStyle = '#ffd9a0'; c.fillText('bois', x - w / 2 - 4, y + 5);
  c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.roundRect(x - w / 2, y, w, 9, 4); c.fill();
  c.fillStyle = fuel > 0.35 ? '#ff9f1c' : fuel > 0 ? '#ff4d2e' : '#666'; c.beginPath(); c.roundRect(x - w / 2, y, w * Math.max(0, fuel), 9, 4); c.fill();
  c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.roundRect(x - w / 2, y, w, 9, 4); c.stroke();
  if (fuel <= 0) { c.fillStyle = '#fff'; c.font = '800 12px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('ÉTEINT : une bûche !', x, y + 24); }
  c.restore();
}

export function drawConveyor(c, x0, x1, y, h, t, dir) {
  c.save();
  c.fillStyle = '#4a4a5a'; c.fillRect(x0, y, x1 - x0, h);
  c.strokeStyle = '#2a2a36'; c.lineWidth = 3;
  const off = (t * 60 * dir) % 24;
  for (let x = x0 - 24 + off; x < x1 + 24; x += 24) { c.beginPath(); c.moveTo(x, y + 2); c.lineTo(x + dir * 8, y + h / 2); c.lineTo(x, y + h - 2); c.stroke(); }
  c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(x0, y, x1 - x0, h);
  c.restore();
}

export function drawStirArrow(c, x, y, r, dir, t) {
  c.save(); c.translate(x, y);
  c.rotate((dir === 'cw' ? 1 : -1) * t * 2);
  c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 1.4, dir !== 'cw'); c.stroke();
  const a = dir === 'cw' ? Math.PI * 1.4 : -Math.PI * 1.4;
  const ex = Math.cos(a) * r, ey = Math.sin(a) * r;
  c.save(); c.translate(ex, ey); c.rotate(a + (dir === 'cw' ? Math.PI / 2 : -Math.PI / 2));
  c.beginPath(); c.moveTo(-8, -6); c.lineTo(0, 4); c.lineTo(8, -6); c.stroke(); c.restore();
  c.restore();
}

export function drawCandle(c, x, y, s, t) {
  c.save(); c.translate(x, y);
  c.fillStyle = '#fff3d6'; c.fillRect(-s * 0.15, -s * 0.6, s * 0.3, s * 0.6); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(-s * 0.15, -s * 0.6, s * 0.3, s * 0.6);
  const f = 1 + Math.sin(t * 13 + x) * 0.15;
  const g = c.createRadialGradient(0, -s * 0.8, 0, 0, -s * 0.8, s * 1.2);
  g.addColorStop(0, 'rgba(255,210,120,.35)'); g.addColorStop(1, 'rgba(255,210,120,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, -s * 0.8, s * 1.2, 0, 7); c.fill();
  c.beginPath(); c.ellipse(0, -s * 0.78, s * 0.1, s * 0.2 * f, 0, 0, 7); c.fillStyle = '#ffd23f'; c.fill();
  c.restore();
}

// Décors des 10 mondes
export function bgWorld(kind, cols, W, H) {
  const cv = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  let seed = 7; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const candles = [];
  const shade = a => `rgba(0,0,0,${a})`;
  switch (kind) {
    case 'cave': case 'castle': {
      c.strokeStyle = shade(.28); c.lineWidth = 2;
      for (let y = 0, row = 0; y < H; y += 34, row++) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); for (let x = (row % 2) * 30; x < W; x += 60) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 34); c.stroke(); } }
      if (kind === 'castle') { for (const x of [W * 0.12, W * 0.88]) { c.fillStyle = '#8b1e3f'; c.beginPath(); c.moveTo(x - 22, H * 0.06); c.lineTo(x + 22, H * 0.06); c.lineTo(x + 22, H * 0.3); c.lineTo(x, H * 0.26); c.lineTo(x - 22, H * 0.3); c.closePath(); c.fill(); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(x, H * 0.14, 7, 0, 7); c.fill(); } }
      else { c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1.2; for (const [cx, cy] of [[0, 0], [W, 0]]) for (let k = 1; k < 5; k++) { c.beginPath(); c.arc(cx, cy, k * 18, 0, 7); c.stroke(); } }
      break;
    }
    case 'swamp': {
      for (let i = 0; i < 14; i++) { const x = R() * W, h = H * (0.1 + R() * 0.15); c.strokeStyle = 'rgba(80,140,70,.5)'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, H * 0.62); c.quadraticCurveTo(x + 8, H * 0.62 - h / 2, x + 4, H * 0.62 - h); c.stroke(); }
      c.fillStyle = 'rgba(40,90,50,.6)'; c.fillRect(0, H * 0.62, W, H * 0.06);
      break;
    }
    case 'forest': {
      for (let i = 0; i < 7; i++) { const x = R() * W, w = 40 + R() * 40; c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x, 0, w * 0.3, H * 0.65); c.beginPath(); c.arc(x + w * 0.15, H * 0.1, w, 0, 7); c.fill(); }
      for (let i = 0; i < 5; i++) { c.fillStyle = '#ffd23f'; const x = R() * W, y = R() * H * 0.5; c.beginPath(); c.arc(x, y, 2.5, 0, 7); c.arc(x + 9, y, 2.5, 0, 7); c.fill(); }
      break;
    }
    case 'volcano': {
      c.strokeStyle = 'rgba(255,120,40,.55)'; c.lineWidth = 3;
      for (let i = 0; i < 9; i++) { let x = R() * W, y = R() * H * 0.7; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (R() - 0.5) * 40; y += 20 + R() * 20; c.lineTo(x, y); } c.stroke(); }
      const gg = c.createLinearGradient(0, H * 0.6, 0, H); gg.addColorStop(0, 'rgba(255,90,30,0)'); gg.addColorStop(1, 'rgba(255,90,30,.35)'); c.fillStyle = gg; c.fillRect(0, H * 0.6, W, H * 0.4);
      break;
    }
    case 'glacier': {
      c.fillStyle = 'rgba(255,255,255,.75)';
      for (let x = 0; x < W; x += 26) { const h = 18 + R() * 30; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 13, h); c.lineTo(x + 26, 0); c.closePath(); c.fill(); }
      for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(R() * W, R() * H, 1.5 + R() * 2, 0, 7); c.fill(); }
      break;
    }
    case 'grave': {
      c.fillStyle = 'rgba(255,250,220,.85)'; c.beginPath(); c.arc(W * 0.8, H * 0.12, 30, 0, 7); c.fill();
      c.fillStyle = cols[0]; c.beginPath(); c.arc(W * 0.8 + 12, H * 0.12 - 6, 26, 0, 7); c.fill();
      for (let i = 0; i < 6; i++) { const x = R() * W, h = 30 + R() * 20; c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.moveTo(x, H * 0.64); c.lineTo(x, H * 0.64 - h); c.arc(x + 14, H * 0.64 - h, 14, Math.PI, 0); c.lineTo(x + 28, H * 0.64); c.fill(); }
      break;
    }
    case 'clouds': {
      c.fillStyle = 'rgba(255,255,255,.35)';
      for (let i = 0; i < 9; i++) { const x = R() * W, y = R() * H * 0.7, r = 25 + R() * 30; c.beginPath(); c.arc(x, y, r, 0, 7); c.arc(x + r, y + 5, r * 0.8, 0, 7); c.arc(x - r, y + 8, r * 0.7, 0, 7); c.fill(); }
      break;
    }
    case 'abyss': {
      for (let i = 0; i < 30; i++) { c.strokeStyle = 'rgba(160,220,255,.35)'; c.lineWidth = 1.5; c.beginPath(); c.arc(R() * W, R() * H, 2 + R() * 5, 0, 7); c.stroke(); }
      for (let i = 0; i < 4; i++) { const x = R() * W, y = R() * H * 0.6; c.fillStyle = 'rgba(120,255,220,.4)'; c.beginPath(); c.ellipse(x, y, 14, 6, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(x + 12, y); c.lineTo(x + 22, y - 6); c.lineTo(x + 22, y + 6); c.fill(); }
      break;
    }
    case 'moon': {
      c.fillStyle = '#fff';
      for (let i = 0; i < 70; i++) { c.globalAlpha = 0.3 + R() * 0.7; c.fillRect(R() * W, R() * H * 0.7, 2, 2); }
      c.globalAlpha = 1;
      c.fillStyle = 'rgba(200,200,220,.25)'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(R() * W, H * 0.66 + R() * H * 0.1, 10 + R() * 20, 0, 7); c.fill(); }
      break;
    }
  }
  // étagères du fond
  c.fillStyle = 'rgba(0,0,0,.28)';
  for (const yy of [0.26, 0.47]) c.fillRect(0, H * yy, W, 7);
  const cl = ['#7dffb0', '#ff7ab8', '#ffd23f', '#7cc6ff', '#c9a0ff'];
  for (let i = 0; i < 10; i++) {
    const x = 18 + i * (W - 36) / 9, yy = (i % 2 ? 0.26 : 0.47) * H;
    c.globalAlpha = 0.45; c.fillStyle = cl[i % 5]; c.beginPath(); c.roundRect(x - 8, yy - 24, 16, 24, 4); c.fill(); c.globalAlpha = 1;
    if (i % 4 === 1) candles.push([x, yy]);
  }
  return { cv, candles };
}
