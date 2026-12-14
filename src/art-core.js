// 原创手绘风 Canvas 基础笔触、小烬、提灯与残物图标。
import { ITEM_BY_ID } from './data.js';

export const INK = '#0c0e0d';
export const PAPER = '#efe2c5';
export const GOLD = '#efb65e';
export const FLAME = '#ffe3a0';
export const CORAL = '#ff876c';
export const TAU = Math.PI * 2;

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeInOut = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

export function rr(ctx, x, y, w, h, r) {
  const q = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + q, y);
  ctx.lineTo(x + w - q, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + q);
  ctx.lineTo(x + w, y + h - q);
  ctx.quadraticCurveTo(x + w, y + h, x + w - q, y + h);
  ctx.lineTo(x + q, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - q);
  ctx.lineTo(x, y + q);
  ctx.quadraticCurveTo(x, y, x + q, y);
  ctx.closePath();
}

export function blob(ctx, x, y, rx, ry, n = 9, wob = 0.07, seed = 1, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * TAU;
    const w = 1 + Math.sin(i * 2.41 + seed * 1.73) * wob + Math.sin(i * 4.7 + seed) * wob * 0.45;
    const px = x + Math.cos(a) * rx * w, py = y + Math.sin(a) * ry * w;
    if (i === 0) ctx.moveTo(px, py);
    else {
      const pa = rot + ((i - 0.5) / n) * TAU;
      const cw = 1 + Math.sin((i - 0.5) * 3.3 + seed * 3.1) * wob * 0.7;
      ctx.quadraticCurveTo(x + Math.cos(pa) * rx * cw, y + Math.sin(pa) * ry * cw, px, py);
    }
  }
  ctx.closePath();
}

export function fillStroke(ctx, fill, lw = 3, stroke = INK) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw > 0) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
}

export function line(ctx, x1, y1, x2, y2, color = INK, lw = 3) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke();
}

export function ellipse(ctx, x, y, rx, ry, fill, lw = 3, stroke = INK) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); fillStroke(ctx, fill, lw, stroke);
}

export function shadow(ctx, x, y, rx, ry, alpha = 0.3) {
  ctx.save();
  ctx.fillStyle = `rgba(3,7,7,${alpha})`;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill();
  ctx.restore();
}

export function star(ctx, x, y, r, color, points = 4, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = rot + (i / (points * 2)) * TAU - Math.PI / 2;
    const q = i % 2 === 0 ? r : r * 0.28;
    if (i === 0) ctx.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    else ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}

export function glowDot(ctx, x, y, r, color, alpha = 0.7) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(0.35, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalAlpha *= alpha; ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.restore();
}

export function wobbleText(ctx, text, x, y, size, color = PAPER, align = 'center', weight = 600) {
  ctx.save();
  ctx.font = `${weight} ${size}px "Songti SC", "STSong", "Noto Serif SC", "SimSun", serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

// ───────────────────────────── 玩家：提灯的小烬 ─────────────────────────────
export function drawPlayer(ctx, p, time) {
  const blink = p.invuln > 0 && Math.floor(p.invuln * 22) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (blink) ctx.globalAlpha = 0.48;
  const moving = Math.hypot(p.vx, p.vy) > 12;
  const bob = (moving ? Math.sin(time * 13) * 1.8 : Math.sin(time * 2.6) * 1.0) + (p.dash.active ? -3 : 0);
  const aim = p.aimAngle;
  const ax = Math.cos(aim), ay = Math.sin(aim);
  shadow(ctx, 0, 18, 18, 6.5, 0.38);

  // 披风下摆
  ctx.save();
  ctx.translate(0, 3 + bob);
  const sway = Math.sin(time * 5.2) * 3 - p.vx * 0.025;
  ctx.beginPath();
  ctx.moveTo(-17, -2);
  ctx.quadraticCurveTo(-25 - sway, 18, -15 - sway * 0.4, 22);
  ctx.quadraticCurveTo(0, 16, 17 - sway * 0.2, 21);
  ctx.quadraticCurveTo(24, 12, 16, -1);
  ctx.closePath(); fillStroke(ctx, '#c58f42', 3.2);
  // 补丁
  rr(ctx, -12, 9, 10, 8, 2); fillStroke(ctx, '#8bb1a1', 1.8);
  line(ctx, -9, 10, -7, 15, '#43685f', 1.2); line(ctx, -5, 10, -3, 15, '#43685f', 1.2);

  // 小靴子
  const step = moving ? Math.sin(time * 13) * 3.2 : 0;
  ellipse(ctx, -7 + step * 0.35, 21, 6, 4, '#23302e', 2.4);
  ellipse(ctx, 8 - step * 0.35, 21, 6, 4, '#23302e', 2.4);

  // 围巾尾巴（朝瞄准反方向飘）
  ctx.beginPath();
  ctx.moveTo(-9, -3);
  ctx.quadraticCurveTo(-25 - ax * 8, 1 + Math.sin(time * 8) * 4, -33 - ax * 4, 11 + Math.cos(time * 6) * 3);
  ctx.quadraticCurveTo(-21, 9, -11, 5);
  ctx.closePath(); fillStroke(ctx, '#79b1a2', 3);

  // 雨披主体
  blob(ctx, 0, 4, 18, 19, 9, 0.035, 4);
  fillStroke(ctx, '#e3ad55', 3.4);
  ctx.save(); ctx.globalAlpha *= 0.35; blob(ctx, 6, 8, 10, 13, 8, 0.05, 2); ctx.fillStyle = '#8c5a2b'; ctx.fill(); ctx.restore();
  // 前襟线与铜扣
  line(ctx, 1, 7, 2, 21, '#76502a', 2);
  ellipse(ctx, 4, 12, 2.2, 2.2, '#f3d27c', 1.2);
  ellipse(ctx, 5, 18, 2.2, 2.2, '#f3d27c', 1.2);

  // 兜帽
  const hx = ax * 3, hy = -10 + bob + ay * 2;
  ctx.beginPath();
  ctx.moveTo(-21 + hx, -11 + hy);
  ctx.quadraticCurveTo(-24 + hx, -31 + hy, -2 + hx, -34 + hy);
  ctx.quadraticCurveTo(18 + hx, -35 + hy, 22 + hx, -14 + hy);
  ctx.quadraticCurveTo(22 + hx, 1 + hy, 4 + hx, 4 + hy);
  ctx.quadraticCurveTo(-12 + hx, 4 + hy, -21 + hx, -11 + hy);
  ctx.closePath(); fillStroke(ctx, '#ecba63', 3.5);
  // 帽顶缝线
  ctx.beginPath(); ctx.moveTo(-3 + hx, -33 + hy); ctx.quadraticCurveTo(-7 + hx, -26 + hy, -3 + hx, -22 + hy);
  ctx.strokeStyle = '#8d5e30'; ctx.lineWidth = 1.8; ctx.stroke();

  // 兜帽阴影里的脸
  ctx.save();
  ctx.translate(hx + ax * 2, hy + 1);
  ellipse(ctx, 0, 0, 13, 11.5, '#1b2523', 2.4);
  const ex = ax * 3.2, ey = ay * 2.2;
  ellipse(ctx, -4.5 + ex * 0.55, -1.5 + ey * 0.55, 3.4, 4, '#f7e7c2', 1.5);
  ellipse(ctx, 5 + ex * 0.55, -1.5 + ey * 0.55, 3.4, 4, '#f7e7c2', 1.5);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-4 + ex, -1 + ey, 1.5, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(5.5 + ex, -1 + ey, 1.5, 0, TAU); ctx.fill();
  // 腮红与小小的一横嘴
  ctx.fillStyle = 'rgba(217,115,84,.55)';
  ctx.beginPath(); ctx.ellipse(-9, 5, 2.6, 1.5, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(10, 5, 2.6, 1.5, 0, 0, TAU); ctx.fill();
  line(ctx, -1.5, 5.5, 2.5, 5.2, '#bca384', 1.5);
  ctx.restore();
  ctx.restore();

  // 提灯的手臂与灯
  const lampX = ax * 31 + 5, lampY = ay * 19 - 4 + bob * 0.4;
  ctx.beginPath(); ctx.moveTo(ax * 11, 3 + bob * 0.6);
  ctx.quadraticCurveTo(lampX * 0.65 - ay * 5, lampY * 0.55 - 3, lampX, lampY - 7);
  ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
  ctx.strokeStyle = '#dfa955'; ctx.lineWidth = 3.6; ctx.stroke();
  drawLantern(ctx, lampX, lampY, time, p.fireAnim > 0 ? p.fireAnim / 0.12 : 0, 1);

  if (p.shield > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(247,210,127,.7)'; ctx.lineWidth = 2;
    ctx.setLineDash([3, 7]); ctx.lineDashOffset = -time * 18;
    ctx.beginPath(); ctx.ellipse(0, 0, 30, 33, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

export function drawLantern(ctx, x, y, time, fire = 0, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(Math.sin(time * 4.3) * 0.1);
  // 提梁
  ctx.beginPath(); ctx.arc(0, -11, 7, Math.PI, 0); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  // 玻璃罩
  glowDot(ctx, 0, 2, 30 + fire * 15, 'rgba(255,190,90,.46)', 0.9);
  ctx.beginPath();
  ctx.moveTo(-8, -7); ctx.lineTo(8, -7); ctx.lineTo(10, 10); ctx.quadraticCurveTo(0, 14, -10, 10); ctx.closePath();
  fillStroke(ctx, '#f6d384', 2.8);
  // 烛火
  ctx.beginPath(); ctx.moveTo(0, -3 - fire * 3);
  ctx.quadraticCurveTo(7, 4, 0, 9); ctx.quadraticCurveTo(-7, 4, 0, -3 - fire * 3); ctx.closePath();
  fillStroke(ctx, '#fff4c7', 1.4);
  ctx.fillStyle = '#e97d3f'; ctx.beginPath(); ctx.ellipse(0, 5, 2.3, 3.4, 0, 0, TAU); ctx.fill();
  // 铁帽与底座
  rr(ctx, -10, -11, 20, 5, 2); fillStroke(ctx, '#293230', 2);
  rr(ctx, -10, 9, 20, 5, 2); fillStroke(ctx, '#293230', 2);
  line(ctx, 0, -7, 0, 10, 'rgba(60,41,20,.55)', 1.5);
  ctx.restore();
}

// ───────────────────────────── 残物图标 ─────────────────────────────
export function drawItemIcon(ctx, itemId, x, y, s = 1) {
  const item = typeof itemId === 'string' ? ITEM_BY_ID[itemId] : itemId;
  if (!item) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  switch (item.icon) {
    case 'wick3': {
      for (const [dx, dy, c] of [[-9, 2, '#e3ad55'], [0, -3, '#f0c775'], [9, 2, '#d99b51']]) {
        rr(ctx, dx - 3, dy, 6, 17, 2); fillStroke(ctx, c, 2.3);
        ctx.beginPath(); ctx.moveTo(dx, dy - 9); ctx.quadraticCurveTo(dx + 6, dy - 3, dx, dy + 1);
        ctx.quadraticCurveTo(dx - 6, dy - 3, dx, dy - 9); ctx.closePath(); fillStroke(ctx, '#ffe0a0', 1.7);
      }
      break;
    }
    case 'moon': {
      ctx.beginPath(); ctx.arc(1, 0, 16, 0.55, TAU - 0.55, false);
      ctx.quadraticCurveTo(3, 0, -8, -10); ctx.closePath();
      fillStroke(ctx, '#cbd6cf', 2.6);
      ctx.beginPath(); ctx.moveTo(6, -9); ctx.lineTo(1, -2); ctx.lineTo(6, 1); ctx.lineTo(2, 8);
      ctx.strokeStyle = '#344c48'; ctx.lineWidth = 2; ctx.stroke();
      star(ctx, 12, -9, 4, '#f5db91', 4, 0.2);
      break;
    }
    case 'oil': {
      ellipse(ctx, 0, 6, 12, 12, '#d18b3e', 2.6);
      rr(ctx, -5, -12, 10, 10, 2); fillStroke(ctx, '#dfb25f', 2.4);
      rr(ctx, -7, -16, 14, 5, 2); fillStroke(ctx, '#6b4a2c', 2.2);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(6, 7, 0, 11); ctx.quadraticCurveTo(-6, 7, 0, 0); ctx.closePath();
      fillStroke(ctx, '#ffe3a0', 1.5);
      break;
    }
    case 'needle': {
      ctx.save(); ctx.rotate(-0.6);
      rr(ctx, -14, -6, 13, 14, 2); fillStroke(ctx, '#9c4f4c', 2.3);
      ctx.beginPath(); ctx.moveTo(-1, -6); ctx.lineTo(19, -2); ctx.lineTo(-1, 1); ctx.closePath();
      fillStroke(ctx, '#d8d8cc', 2.1);
      line(ctx, 19, -2, 22, 0, '#f7efe0', 1.4);
      ellipse(ctx, 0, -1, 2, 2, '#f2d792', 1.2);
      ctx.restore();
      break;
    }
    case 'cicada': {
      ctx.save(); ctx.rotate(0.3);
      ellipse(ctx, -8, -3, 8, 14, '#c8b48c', 2.2);
      ellipse(ctx, 8, -3, 8, 14, '#b9a77f', 2.2);
      ellipse(ctx, 0, 1, 6, 14, '#7e623d', 2.3);
      ellipse(ctx, 0, -13, 5, 5, '#59442d', 2.2);
      line(ctx, 0, 1, 0, 13, '#e8d7b0', 1.6);
      line(ctx, -6, -14, -11, -19, INK, 1.5); line(ctx, 6, -14, 11, -19, INK, 1.5);
      ellipse(ctx, -8, -2, 3, 4, '#9e6a54', 1.2); ellipse(ctx, 8, -2, 3, 4, '#9e6a54', 1.2);
      ctx.restore();
      break;
    }
    case 'bell': {
      ctx.beginPath(); ctx.moveTo(-5, -13); ctx.quadraticCurveTo(-5, -20, 0, -20);
      ctx.quadraticCurveTo(5, -20, 5, -13); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-8, -11); ctx.quadraticCurveTo(-16, 6, -16, 10);
      ctx.lineTo(16, 10); ctx.quadraticCurveTo(16, 6, 8, -11); ctx.closePath();
      fillStroke(ctx, '#cf9d55', 2.7);
      ellipse(ctx, 0, 13, 4.5, 4.5, '#3a2e20', 2.2);
      line(ctx, 12, -4, 19, -8, '#f2cb7c', 2); line(ctx, 15, 2, 22, 2, '#f2cb7c', 2);
      break;
    }
    case 'moth': {
      ctx.save(); ctx.rotate(-0.15);
      ellipse(ctx, -10, -4, 9, 12, '#d9c9aa', 2.3);
      ellipse(ctx, 10, -4, 9, 12, '#d9c9aa', 2.3);
      ellipse(ctx, -8, 9, 6, 7, '#af806c', 2);
      ellipse(ctx, 8, 9, 6, 7, '#af806c', 2);
      ellipse(ctx, 0, 0, 4.5, 13, '#4e4439', 2.2);
      ellipse(ctx, -10, -4, 3.2, 3.2, '#b55f52', 1.3); ellipse(ctx, 10, -4, 3.2, 3.2, '#b55f52', 1.3);
      line(ctx, -2, -12, -7, -19, INK, 1.6); line(ctx, 2, -12, 7, -19, INK, 1.6);
      ctx.restore();
      break;
    }
    case 'brazier': {
      glowDot(ctx, 0, -7, 23, 'rgba(255,170,76,.65)', 0.9);
      ctx.beginPath(); ctx.ellipse(0, 5, 15, 9, 0, 0, Math.PI); fillStroke(ctx, '#674a32', 2.6);
      rr(ctx, -17, 3, 34, 5, 2); fillStroke(ctx, '#8d653b', 2.4);
      ctx.beginPath(); ctx.moveTo(0, -16); ctx.quadraticCurveTo(10, -4, 0, 5);
      ctx.quadraticCurveTo(-10, -4, 0, -16); ctx.closePath(); fillStroke(ctx, '#f8c568', 2);
      ctx.beginPath(); ctx.moveTo(0, -7); ctx.quadraticCurveTo(4, -1, 0, 3); ctx.quadraticCurveTo(-4, -1, 0, -7);
      ctx.closePath(); ctx.fillStyle = '#fff2c2'; ctx.fill();
      line(ctx, -17, 8, -20, 15, INK, 2.5); line(ctx, 17, 8, 20, 15, INK, 2.5);
      break;
    }
    case 'zoetrope': {
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, TAU); fillStroke(ctx, '#52655f', 2.6);
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, TAU); fillStroke(ctx, '#d9b468', 2);
      ctx.save(); ctx.rotate(0.3);
      for (let i = 0; i < 6; i++) {
        const a = i * TAU / 6;
        line(ctx, Math.cos(a) * 9, Math.sin(a) * 9, Math.cos(a) * 15, Math.sin(a) * 15, '#1e302b', 1.8);
      }
      ctx.restore();
      ctx.beginPath(); ctx.moveTo(-4, 3); ctx.quadraticCurveTo(0, -8, 4, 3); ctx.quadraticCurveTo(0, 7, -4, 3);
      fillStroke(ctx, '#ffe1a0', 1.6);
      break;
    }
    case 'sole': {
      ctx.beginPath(); ctx.ellipse(0, 2, 12, 17, 0, 0, TAU); fillStroke(ctx, '#77807a', 2.6);
      ctx.save(); ctx.beginPath(); ctx.ellipse(0, 2, 9, 14, 0, 0, TAU); ctx.clip();
      ctx.fillStyle = '#4c5551'; ctx.fillRect(-12, -3, 24, 10);
      ctx.restore();
      for (const [dx, dy] of [[-5, -6], [5, -6], [-6, 6], [6, 6], [0, 11]]) ellipse(ctx, dx, dy, 2, 2, '#d7c38e', 1.2);
      ctx.beginPath(); ctx.ellipse(0, 2, 12, 17, 0, 0, TAU); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
      break;
    }
    case 'net': {
      ctx.beginPath(); ctx.ellipse(-2, 0, 13, 15, 0.4, 0, TAU); fillStroke(ctx, 'rgba(145,190,176,.32)', 2.7);
      for (let i = -2; i <= 2; i++) {
        line(ctx, -4 + i * 4, -12, -2 + i * 4, 12, '#82ad9e', 1.2);
        line(ctx, -13, i * 5, 10, i * 4, '#82ad9e', 1.2);
      }
      line(ctx, 8, 11, 19, 20, '#8a643d', 3.2);
      glowDot(ctx, 0, -1, 12, 'rgba(255,224,148,.9)', 1); ellipse(ctx, 0, -1, 3.5, 3.5, '#ffe9ad', 1.4);
      break;
    }
    case 'porcelain': {
      ctx.beginPath(); ctx.moveTo(-12, -6); ctx.lineTo(12, -6); ctx.quadraticCurveTo(12, 4, 5, 6);
      ctx.lineTo(5, 11); ctx.lineTo(-5, 11); ctx.lineTo(-5, 6); ctx.quadraticCurveTo(-12, 4, -12, -6); ctx.closePath();
      fillStroke(ctx, '#e6ddc9', 2.6);
      rr(ctx, -8, 11, 16, 4, 2); fillStroke(ctx, '#c8c1b0', 2.1);
      ctx.beginPath(); ctx.moveTo(-2, -6); ctx.lineTo(1, -1); ctx.lineTo(-2, 3); ctx.lineTo(2, 6);
      ctx.strokeStyle = '#b4574c'; ctx.lineWidth = 2; ctx.stroke();
      line(ctx, 4, -6, 5, -2, '#756e64', 1.6);
      break;
    }
    case 'coin': {
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, TAU); fillStroke(ctx, '#a57c45', 2.7);
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, TAU); ctx.strokeStyle = '#e0b672'; ctx.lineWidth = 1.5; ctx.stroke();
      rr(ctx, 1, -4, 8, 8, 1.5); fillStroke(ctx, '#1b241f', 2.2);
      line(ctx, -4, -9, -4, 9, '#d9ad66', 1.5);
      break;
    }
    case 'tooth': {
      ctx.beginPath(); ctx.moveTo(-10, -10); ctx.quadraticCurveTo(-14, 3, -7, 5);
      ctx.quadraticCurveTo(-3, 5, -3, 17); ctx.quadraticCurveTo(2, 6, 6, 5);
      ctx.quadraticCurveTo(14, 5, 11, -11); ctx.quadraticCurveTo(2, -17, -10, -10); ctx.closePath();
      fillStroke(ctx, '#e8dfc9', 2.7);
      line(ctx, 1, -12, 3, -4, '#766d5c', 1.8); line(ctx, 3, -4, -1, 0, '#766d5c', 1.8);
      star(ctx, 12, -11, 4, '#f5d48e', 4, 0.5);
      break;
    }
    case 'wax': {
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, TAU); fillStroke(ctx, '#c78c42', 2.7);
      blob(ctx, 0, 1, 10, 11, 8, 0.13, 9); fillStroke(ctx, '#edc171', 2.2);
      line(ctx, 0, -8, 0, 9, '#5c3e28', 2.2); line(ctx, -6, 0, 6, 0, '#5c3e28', 2.2);
      ellipse(ctx, 0, 11, 4, 4, '#c78c42', 2); ctx.beginPath(); ctx.ellipse(0, 13, 5, 2.5, 0, 0, TAU); ctx.fillStyle = '#edc171'; ctx.fill();
      break;
    }
    case 'yarn': {
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = i * TAU / 12, q = i % 2 ? 14 : 19;
        if (i === 0) ctx.moveTo(Math.cos(a) * q, Math.sin(a) * q); else ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q);
      }
      ctx.closePath(); fillStroke(ctx, '#a9574e', 2.6);
      ctx.beginPath(); ctx.arc(0, 0, 10, 0.5, 4.8); ctx.strokeStyle = '#e4b08a'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(2, 1, 10, 3.2, 6.2); ctx.strokeStyle = '#e4b08a'; ctx.lineWidth = 2; ctx.stroke();
      ellipse(ctx, 0, 0, 3.5, 3.5, '#e4c07e', 1.5);
      break;
    }
    case 'tag': {
      ctx.save(); ctx.rotate(-0.25);
      ctx.beginPath(); ctx.moveTo(-12, -10); ctx.lineTo(7, -10); ctx.lineTo(16, 0); ctx.lineTo(7, 10); ctx.lineTo(-12, 10); ctx.closePath();
      fillStroke(ctx, '#d8c7a4', 2.6);
      ellipse(ctx, 9, 0, 2.4, 2.4, '#2e3935', 1.2);
      line(ctx, 9, 0, 18, -15, '#a38154', 2); line(ctx, 18, -15, 22, -9, '#a38154', 2);
      line(ctx, -7, -3, 2, -3, '#7b6a52', 1.7); line(ctx, -7, 3, 0, 3, '#7b6a52', 1.7);
      ctx.restore();
      break;
    }
    default: ellipse(ctx, 0, 0, 14, 14, GOLD, 2.5);
  }
  ctx.restore();
}
