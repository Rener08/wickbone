// 原创怪物：潮墨、衣蛾、烛眼、乱线轮、空手套、齿花、蜡客、影仆、惊钟。
import { TAU, ellipse, blob, fillStroke, line, shadow, glowDot, rr, INK } from './art-core.js';

export function drawEnemy(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  const s = e.champion ? 1.18 : 1;
  ctx.scale(s, s);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (e.champion) glowDot(ctx, 0, 0, 38, 'rgba(240,170,90,.22)', 0.9);
  shadow(ctx, 0, e.r * 0.8 + 7, e.r * 0.95, e.r * 0.35, 0.3);
  const t = time + (e.seed || 0);
  switch (e.type) {
    case 'inkling': drawInkling(ctx, e, t); break;
    case 'moth': drawMoth(ctx, e, t); break;
    case 'candle': drawCandle(ctx, e, t); break;
    case 'roller': drawRoller(ctx, e, t); break;
    case 'glove': drawGlove(ctx, e, t); break;
    case 'bloom': drawBloom(ctx, e, t); break;
    case 'wax': drawWax(ctx, e, t); break;
    case 'shade': drawShade(ctx, e, t); break;
    case 'bell': drawBell(ctx, e, t); break;
    default: ellipse(ctx, 0, -5, 17, 19, '#a85d52', 3);
  }
  if (e.champion) {
    ctx.save(); ctx.translate(0, -e.r - 19 + Math.sin(time * 4) * 2);
    ctx.beginPath(); ctx.moveTo(-9, 5); ctx.lineTo(-10, -6); ctx.lineTo(-3, -1); ctx.lineTo(0, -8);
    ctx.lineTo(4, -1); ctx.lineTo(10, -6); ctx.lineTo(9, 5); ctx.closePath(); fillStroke(ctx, '#f2c15f', 2.2);
    ctx.restore();
  }
  if (e.flash > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(0.75, e.flash * 6);
    blob(ctx, 0, -3, e.r * 1.05, e.r * 1.05, 9, 0.06, 2); ctx.fillStyle = '#fff3cf'; ctx.fill(); ctx.restore();
  }
  ctx.restore();
}

function drawInkling(ctx, e, t) {
  const stretch = 1 + Math.sin(t * 8) * 0.065;
  ctx.save();
  ctx.scale(1 / stretch, stretch);
  ellipse(ctx, -22, 11, 4, 3, '#2d444c', 2); ellipse(ctx, 22, 15, 3, 2.5, '#2d444c', 1.8);
  blob(ctx, 0, -4, 21, 19, 9, 0.085, 2);
  fillStroke(ctx, '#263e47', 3.3);
  ctx.save(); blob(ctx, 0, -4, 21, 19, 9, 0.085, 2); ctx.clip();
  ctx.fillStyle = '#3f5f67'; ctx.beginPath(); ctx.ellipse(-7, -13, 10, 6, -0.4, 0, TAU); ctx.fill();
  ctx.fillStyle = '#203339'; ctx.fillRect(-25, 8, 50, 14);
  ctx.restore();
  const lx = (e.aimX || 0) * 2.5, ly = (e.aimY || 0) * 1.8;
  ellipse(ctx, -7.5, -7, 5.5, 6, '#f3e8cd', 2); ellipse(ctx, 8, -7, 5.5, 6, '#f3e8cd', 2);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-7 + lx, -6.5 + ly, 2.2, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(8.5 + lx, -6.5 + ly, 2.2, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-5, 4); ctx.quadraticCurveTo(0, 8, 5, 4);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-12, 13); ctx.quadraticCurveTo(-13, 23, -9, 24);
  ctx.quadraticCurveTo(-6, 22, -7, 14); ctx.closePath(); fillStroke(ctx, '#263e47', 2.2);
  ctx.restore();
}

function drawMoth(ctx, e, t) {
  const flut = e.windup > 0 ? 1.15 : 0.42 + Math.abs(Math.sin(t * 15)) * 0.62;
  ctx.save();
  ctx.rotate((e.ang || 0) + Math.PI / 2);
  for (const side of [-1, 1]) {
    ctx.save(); ctx.scale(side * flut, 1);
    ctx.beginPath(); ctx.moveTo(0, -2);
    ctx.quadraticCurveTo(25, -30, 30, -4); ctx.quadraticCurveTo(30, 9, 12, 12); ctx.closePath();
    fillStroke(ctx, '#d9c9aa', 2.8);
    ctx.beginPath(); ctx.moveTo(4, 5); ctx.quadraticCurveTo(24, 7, 22, 22); ctx.quadraticCurveTo(8, 25, 3, 13); ctx.closePath();
    fillStroke(ctx, '#b48573', 2.6);
    ellipse(ctx, 18, -8, 6.3, 6.3, '#b95f51', 2.1);
    ellipse(ctx, 17, -8, 2.5, 2.5, '#2d211b', 1.3);
    line(ctx, 11, 11, 17, 5, '#f2dfb8', 1.5); line(ctx, 17, 5, 20, 12, '#f2dfb8', 1.5);
    ctx.restore();
  }
  blob(ctx, 0, 1, 6, 15, 7, 0.07, 4); fillStroke(ctx, '#51453a', 2.6);
  ellipse(ctx, -2.5, -8, 1.8, 2.3, '#f2e6c7', 1); ellipse(ctx, 2.5, -8, 1.8, 2.3, '#f2e6c7', 1);
  ctx.beginPath(); ctx.moveTo(-2, -14); ctx.quadraticCurveTo(-10, -27, -15, -22);
  ctx.moveTo(2, -14); ctx.quadraticCurveTo(10, -27, 15, -22);
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

function drawCandle(ctx, e, t) {
  const bob = Math.sin(t * 3.5) * 3;
  ctx.translate(0, bob);
  ctx.beginPath(); ctx.moveTo(-23, 15); ctx.quadraticCurveTo(0, 28, 23, 15); ctx.lineTo(17, 22);
  ctx.quadraticCurveTo(0, 31, -17, 22); ctx.closePath(); fillStroke(ctx, '#8b663d', 2.8);
  ellipse(ctx, 0, 16, 26, 6, '#b78a4e', 2.8);
  ctx.beginPath(); ctx.moveTo(-11, 15); ctx.lineTo(-12, -9); ctx.quadraticCurveTo(-5, -16, 0, -10);
  ctx.quadraticCurveTo(7, -16, 13, -8); ctx.lineTo(11, 15); ctx.closePath(); fillStroke(ctx, '#e9d4a1', 2.9);
  ctx.beginPath(); ctx.moveTo(-9, -4); ctx.quadraticCurveTo(-10, 6, -7, 10); ctx.quadraticCurveTo(-3, 5, -4, -4); ctx.closePath(); fillStroke(ctx, '#f4e4b8', 1.5);
  glowDot(ctx, 0, -25, 33, 'rgba(255,154,76,.45)', 0.95);
  ctx.beginPath(); ctx.moveTo(0, -42); ctx.quadraticCurveTo(15, -26, 8, -13); ctx.quadraticCurveTo(0, -8, -8, -13);
  ctx.quadraticCurveTo(-15, -26, 0, -42); ctx.closePath(); fillStroke(ctx, '#f1a24d', 2.6);
  ellipse(ctx, 0, -25, 11, 11, '#f5e6c5', 2.6);
  const lx = (e.aimX || 0) * 3, ly = (e.aimY || 0) * 2.2;
  ellipse(ctx, lx, -25 + ly, 5, 5.5, '#7a9d6b', 1.8);
  ellipse(ctx, lx, -25 + ly, 2.2, 3.5, INK, 0);
  line(ctx, -9, -12, -13, -3, '#e9d4a1', 2.2);
}

function drawRoller(ctx, e, t) {
  ctx.save();
  ctx.rotate(e.roll || 0);
  for (let i = 0; i < 10; i++) {
    const a = i * TAU / 10;
    ctx.save(); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(17, -5); ctx.lineTo(29 + (i % 2) * 3, 0); ctx.lineTo(17, 5); ctx.closePath();
    fillStroke(ctx, i % 2 ? '#d6c5a0' : '#8d4d4b', 2.2);
    ctx.restore();
  }
  ellipse(ctx, 0, 0, 20, 20, '#9c4e4b', 3.1);
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.clip();
  ctx.fillStyle = '#743b3e'; ctx.beginPath(); ctx.ellipse(7, 7, 19, 13, 0.5, 0, TAU); ctx.fill();
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(-20, i * 9); ctx.quadraticCurveTo(0, i * 9 - 9, 20, i * 9 + 7);
    ctx.strokeStyle = '#e1bfa1'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i * 9, -20); ctx.quadraticCurveTo(i * 9 + 8, 0, i * 9 - 5, 20);
    ctx.strokeStyle = '#e1bfa1'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
  ellipse(ctx, 0, 0, 5.5, 5.5, '#e6c275', 2.2);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    ellipse(ctx, Math.cos(a) * 2, Math.sin(a) * 2, 0.9, 0.9, '#3d241e', 0);
  }
  ctx.restore();
}

function drawGlove(ctx, e, t) {
  ctx.save();
  ctx.rotate(e.ang || 0);
  const stretch = e.lunge > 0 ? 1.25 : 1 + Math.sin(t * 5) * 0.03;
  glowDot(ctx, 0, 0, 34, 'rgba(255,200,140,.12)', 1);
  rr(ctx, -27, -12, 12, 24, 3); fillStroke(ctx, '#b9a987', 2.8);
  for (let i = 0; i < 3; i++) line(ctx, -25, -6 + i * 6, -17, -6 + i * 6, '#6f634f', 1.6);
  ctx.save(); ctx.scale(stretch, 1);
  blob(ctx, -2, 0, 22, 16, 9, 0.045, 5); fillStroke(ctx, '#e6dcc6', 3);
  for (let i = 0; i < 4; i++) {
    const fy = -11 + i * 7.3;
    const len = [15, 20, 21, 16][i];
    rr(ctx, 15, fy - 3.1, len, 6.4, 3.2); fillStroke(ctx, '#e6dcc6', 2.6);
    line(ctx, 18 + len, fy - 3, 18 + len, fy + 3, '#8b8170', 1.5);
  }
  ctx.save(); ctx.translate(0, -11); ctx.rotate(-0.7);
  rr(ctx, 0, -3, 18, 6.5, 3); fillStroke(ctx, '#e6dcc6', 2.6);
  ctx.restore();
  ellipse(ctx, 1, 0, 10, 10.5, '#c06b5e', 2.4);
  ellipse(ctx, 1, 0, 5.5, 7, '#f3e7c9', 2);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(2.5, 0, 2.6, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawBloom(ctx, e, t) {
  const sway = Math.sin(t * 2.4) * 0.06;
  ctx.beginPath(); ctx.moveTo(0, 9); ctx.quadraticCurveTo(-8, 26, 0, 35);
  ctx.strokeStyle = '#15241d'; ctx.lineWidth = 6; ctx.stroke();
  ctx.strokeStyle = '#5e7a59'; ctx.lineWidth = 3; ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.save(); ctx.scale(side, 1); ctx.translate(2, 21);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(15, -8, 25, 6); ctx.quadraticCurveTo(12, 11, 0, 0);
    fillStroke(ctx, '#506c4b', 2.6); ctx.restore();
  }
  ctx.save(); ctx.rotate(sway); ctx.translate(0, -11);
  for (let i = 0; i < 8; i++) {
    ctx.save(); ctx.rotate(i * TAU / 8);
    ctx.beginPath(); ctx.moveTo(-7, -9); ctx.quadraticCurveTo(0, -31, 7, -9); ctx.closePath();
    fillStroke(ctx, i % 2 ? '#c28078' : '#b36b6c', 2.5);
    ctx.restore();
  }
  blob(ctx, 0, 0, 21, 20, 9, 0.045, 6); fillStroke(ctx, '#e5cba4', 3);
  const lx = (e.aimX || 0) * 2.5, ly = (e.aimY || 0) * 2;
  ellipse(ctx, -8, -6, 4.3, 4.3, '#25312b', 0); ellipse(ctx, 8, -6, 4.3, 4.3, '#25312b', 0);
  ctx.fillStyle = '#f1e5c7'; ctx.beginPath(); ctx.arc(-8 + lx, -6 + ly, 1.5, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(8 + lx, -6 + ly, 1.5, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-10, 5); ctx.quadraticCurveTo(0, 18, 10, 5); ctx.quadraticCurveTo(0, 8, -10, 5); ctx.closePath();
  fillStroke(ctx, '#281c1a', 2.2);
  for (const dx of [-5, 0, 5]) { ctx.beginPath(); ctx.moveTo(dx - 2, 7); ctx.lineTo(dx, 11); ctx.lineTo(dx + 2, 7); ctx.closePath(); fillStroke(ctx, '#efe1c1', 1.1); }
  ctx.restore();
}

function drawWax(ctx, e, t) {
  const bob = Math.sin(t * 3.1) * 2.2;
  ctx.translate(0, bob);
  glowDot(ctx, 4, -24, 30, 'rgba(255,163,74,.25)', 0.85);
  ctx.beginPath(); ctx.moveTo(-13, -9); ctx.quadraticCurveTo(-22, 6, -17, 17);
  ctx.quadraticCurveTo(-20, 25, -22, 29); ctx.quadraticCurveTo(-8, 25, -5, 18);
  ctx.quadraticCurveTo(0, 28, 5, 20); ctx.quadraticCurveTo(12, 30, 21, 25);
  ctx.quadraticCurveTo(14, 11, 16, -3); ctx.quadraticCurveTo(13, -19, 0, -22);
  ctx.quadraticCurveTo(-12, -21, -13, -9); ctx.closePath(); fillStroke(ctx, '#e7d2a1', 3.1);
  ctx.fillStyle = '#f6e6bb'; ctx.beginPath(); ctx.ellipse(-5, -11, 6, 10, -0.2, 0, TAU); ctx.fill();
  ellipse(ctx, -6, -5, 3.8, 5.2, '#2b211d', 0); ellipse(ctx, 5, -5, 3.8, 5.2, '#251c19', 0);
  ctx.beginPath(); ctx.moveTo(-4, 4); ctx.quadraticCurveTo(0, 9, 5, 3); ctx.strokeStyle = '#5a3b2c'; ctx.lineWidth = 2.3; ctx.stroke();
  rr(ctx, -3, -25, 6, 11, 2); fillStroke(ctx, '#e7d2a1', 2.3);
  ctx.beginPath(); ctx.moveTo(0, -40); ctx.quadraticCurveTo(10, -30, 2, -23); ctx.quadraticCurveTo(-7, -29, 0, -40); ctx.closePath();
  fillStroke(ctx, '#f09a45', 2.3);
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.quadraticCurveTo(4, -29, 0, -26); ctx.quadraticCurveTo(-4, -29, 0, -34); ctx.closePath(); ctx.fillStyle = '#ffe6a6'; ctx.fill();
}

function drawShade(ctx, e, t) {
  const ghost = e.hidden || e.teleporting;
  ctx.save();
  if (ghost) ctx.globalAlpha *= 0.3 + Math.abs(Math.sin(t * 14)) * 0.35;
  const sway = Math.sin(t * 3.2) * 3;
  ctx.beginPath(); ctx.moveTo(-14, -17); ctx.quadraticCurveTo(-26, -4, -23 - sway, 15);
  ctx.lineTo(-27 + sway, 27); ctx.lineTo(-13, 22); ctx.lineTo(-8 - sway, 30); ctx.lineTo(0, 21);
  ctx.lineTo(8 + sway, 29); ctx.lineTo(13, 21); ctx.lineTo(26 - sway, 27); ctx.lineTo(21, 13);
  ctx.quadraticCurveTo(23, -6, 13, -18); ctx.quadraticCurveTo(0, -29, -14, -17); ctx.closePath();
  fillStroke(ctx, '#181f2a', 3.1, '#06090d');
  ctx.fillStyle = '#2d3a49'; ctx.beginPath(); ctx.ellipse(-7, -15, 8, 5, -0.4, 0, TAU); ctx.fill();
  const a = e.ang || 0, lx = Math.cos(a) * 2.2, ly = Math.sin(a) * 1.2;
  ctx.save(); ctx.shadowColor = '#f4e9c4'; ctx.shadowBlur = 8;
  ellipse(ctx, -6 + lx, -9 + ly, 3.6, 4.8, '#f0e7c9', 0, '#f0e7c9');
  ellipse(ctx, 6 + lx, -9 + ly, 3.6, 4.8, '#f0e7c9', 0, '#f0e7c9');
  ctx.restore();
  ctx.fillStyle = '#1b2837'; ctx.beginPath(); ctx.arc(-6 + lx * 1.5, -9 + ly, 1.3, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(6 + lx * 1.5, -9 + ly, 1.3, 0, TAU); ctx.fill();
  line(ctx, -20, 5 + sway * 0.3, -31, 14, '#0b1017', 4.5); line(ctx, 20, 5, 32, 12 - sway * 0.3, '#0b1017', 4.5);
  ctx.restore();
}

function drawBell(ctx, e, t) {
  const tilt = Math.sin(t * 3) * 0.12;
  ctx.translate(0, -6 + Math.sin(t * 4) * 2);
  ctx.rotate(tilt);
  ctx.beginPath(); ctx.arc(0, -22, 7, Math.PI, 0); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-8, -16); ctx.quadraticCurveTo(-17, 3, -23, 16);
  ctx.quadraticCurveTo(0, 26, 23, 16); ctx.quadraticCurveTo(17, 3, 8, -16); ctx.quadraticCurveTo(0, -21, -8, -16); ctx.closePath();
  fillStroke(ctx, '#b58a4d', 3.2);
  ctx.save(); ctx.clip();
  ctx.fillStyle = '#d9b571'; ctx.beginPath(); ctx.ellipse(-9, -3, 7, 22, 0.15, 0, TAU); ctx.fill();
  ctx.fillStyle = '#896437'; ctx.beginPath(); ctx.ellipse(13, 12, 14, 11, 0.2, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(4, -12); ctx.lineTo(-1, -1); ctx.lineTo(5, 6); ctx.lineTo(1, 15);
  ctx.strokeStyle = '#4d3923'; ctx.lineWidth = 2.2; ctx.stroke();
  ellipse(ctx, 0, 20, 24, 8, '#5e472d', 2.8);
  ellipse(ctx, 2, 21, 7.5, 6.5, '#efe3c5', 2.2);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(3, 21, 3.2, 0, TAU); ctx.fill();
  ctx.fillStyle = '#e7c379'; ctx.beginPath(); ctx.arc(-0.5, 19.5, 1, 0, TAU); ctx.fill();
}
