// 标题插画：倒悬的灯城、明月、小烬与一盏灯。
import { W, H } from './data.js';
import { TAU, ellipse, fillStroke, line, shadow, glowDot, rr } from './art-core.js';

export function drawTitleScene(ctx, time) {
  const t = time;
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#091313');
  bg.addColorStop(0.48, '#112925');
  bg.addColorStop(1, '#0a1415');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  // 远月
  const mx = 946, my = 172;
  const halo = ctx.createRadialGradient(mx, my, 30, mx, my, 280);
  halo.addColorStop(0, 'rgba(240,205,132,.28)'); halo.addColorStop(0.45, 'rgba(163,198,173,.10)'); halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(mx, my, 280, 0, TAU); ctx.fill();
  ctx.save(); ctx.strokeStyle = 'rgba(234,210,164,.2)'; ctx.lineWidth = 1.5;
  for (const rr2 of [122, 165, 212]) { ctx.beginPath(); ctx.arc(mx, my, rr2, 0, TAU); ctx.stroke(); }
  ctx.setLineDash([2, 11]); ctx.beginPath(); ctx.arc(mx, my, 188, t * 0.02, t * 0.02 + TAU); ctx.stroke(); ctx.restore();
  ctx.save(); ctx.strokeStyle = 'rgba(240,225,190,.5)'; ctx.fillStyle = 'rgba(229,217,183,.12)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(mx, my, 108, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(mx - 40, my - 28); ctx.quadraticCurveTo(mx, my - 43, mx + 34, my - 20);
  ctx.moveTo(mx - 55, my + 15); ctx.quadraticCurveTo(mx - 8, my + 4, mx + 48, my + 28);
  ctx.strokeStyle = 'rgba(20,42,38,.45)'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();

  // 地平线远镇
  ctx.save();
  ctx.fillStyle = '#0b1b1a';
  ctx.beginPath(); ctx.moveTo(0, 590);
  for (let i = 0; i <= 22; i++) {
    const x = i * 64;
    const h = 42 + Math.sin(i * 7.3) * 26 + (i % 4 === 0 ? 40 : 0);
    ctx.lineTo(x, 590 - h); ctx.lineTo(x + 32, 590 - h - (i % 3) * 12); ctx.lineTo(x + 64, 590 - h + 8);
  }
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(240,183,92,.5)';
  for (let i = 0; i < 15; i++) { const x = 60 + i * 82 + (i % 3) * 13, y = 530 + Math.sin(i * 4.2) * 28; ctx.fillRect(x, y, 3.5, 6); }
  ctx.restore();

  // 倒悬的灯楼
  const lx = 952;
  ctx.save();
  const beamSway = Math.sin(t * 0.22) * 0.12;
  ctx.save(); ctx.translate(lx, 322); ctx.rotate(beamSway);
  const beam = ctx.createLinearGradient(0, 0, 0, 430);
  beam.addColorStop(0, 'rgba(250,203,115,.28)'); beam.addColorStop(1, 'rgba(250,203,115,0)');
  ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-235, 430); ctx.lineTo(225, 430); ctx.lineTo(26, 0); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#0a1112'; ctx.strokeStyle = '#07100f'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(lx - 108, -20); ctx.lineTo(lx + 108, -20); ctx.lineTo(lx + 68, 228);
  ctx.lineTo(lx + 54, 283); ctx.lineTo(lx - 54, 283); ctx.lineTo(lx - 68, 228); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(130,163,143,.25)'; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) { const y = 20 + i * 44, half = 103 - i * 7; ctx.beginPath(); ctx.moveTo(lx - half, y); ctx.lineTo(lx + half, y); ctx.stroke(); }
  for (let i = 0; i < 11; i++) { const y = 30 + (i % 3) * 36, x = lx - 82 + (i * 37) % 150; ctx.strokeStyle = 'rgba(8,14,14,.75)'; ctx.strokeRect(x, y, 16, 24); }
  for (const [wx, wy] of [[-50, 94], [52, 142], [-34, 186], [37, 234], [-9, 52]]) {
    ctx.save(); ctx.translate(lx + wx, wy); ctx.rotate(Math.PI * 0.25);
    ctx.fillStyle = 'rgba(240,188,100,.65)'; ctx.fillRect(-5, -5, 10, 10); ctx.strokeStyle = '#0b1414'; ctx.lineWidth = 2; ctx.strokeRect(-5, -5, 10, 10); ctx.restore();
  }
  ctx.strokeStyle = '#0b1111'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(lx - 50, 280); ctx.quadraticCurveTo(lx - 92, 306, lx - 74, 330);
  ctx.moveTo(lx + 50, 280); ctx.quadraticCurveTo(lx + 92, 306, lx + 74, 330); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(lx, 280); ctx.lineTo(lx, 302); ctx.stroke();
  ctx.fillStyle = '#171e1c'; ctx.strokeStyle = '#0a1010'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(lx - 55, 309); ctx.lineTo(lx + 55, 309); ctx.lineTo(lx + 36, 292); ctx.lineTo(lx - 36, 292); ctx.closePath(); ctx.fill(); ctx.stroke();
  glowDot(ctx, lx, 340, 170, 'rgba(255,188,86,.56)', 0.95);
  const lg = ctx.createLinearGradient(0, 306, 0, 376);
  lg.addColorStop(0, '#f7d998'); lg.addColorStop(0.55, '#eeb557'); lg.addColorStop(1, '#9f642f');
  ctx.fillStyle = lg; ctx.strokeStyle = '#0a1010'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(lx - 47, 310); ctx.lineTo(lx + 47, 310); ctx.lineTo(lx + 61, 360);
  ctx.quadraticCurveTo(lx, 389, lx - 61, 360); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.translate(lx, 346); ctx.scale(1 + Math.sin(t * 5) * 0.04, 1 + Math.cos(t * 4.2) * 0.07);
  ctx.beginPath(); ctx.moveTo(0, -46); ctx.quadraticCurveTo(27, -10, 8, 17); ctx.quadraticCurveTo(-4, 31, -15, 12);
  ctx.quadraticCurveTo(-36, -13, 0, -46); ctx.closePath(); fillStroke(ctx, '#fff2c0', 2.5, '#5d3e22');
  ctx.fillStyle = '#e79a45'; ctx.beginPath(); ctx.moveTo(1, -18); ctx.quadraticCurveTo(14, 4, 3, 18); ctx.quadraticCurveTo(-10, 9, 1, -18); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#31261b'; ctx.lineWidth = 3.5;
  for (const dx of [-26, 0, 26]) { ctx.beginPath(); ctx.moveTo(lx + dx, 311); ctx.quadraticCurveTo(lx + dx * 1.5, 352, lx + dx * 1.35, 372); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(lx - 52, 338); ctx.quadraticCurveTo(lx, 350, lx + 52, 338); ctx.stroke();
  ctx.fillStyle = '#171e1c'; ctx.strokeStyle = '#0a1010'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(lx - 48, 365); ctx.quadraticCurveTo(lx, 385, lx + 48, 365); ctx.lineTo(lx + 33, 388); ctx.lineTo(lx - 33, 388); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lx, 386); ctx.lineTo(lx, 403); ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const xx = 892 + i * 20, len = 28 + Math.sin(i * 3.8 + t * 0.6) * 12;
    ctx.beginPath(); ctx.moveTo(xx, 400); ctx.quadraticCurveTo(xx + Math.sin(t + i) * 7, 400 + len, xx - 4, 400 + len + 16);
    ctx.strokeStyle = 'rgba(12,20,18,.9)'; ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.restore();
  // 远处倒生的小灯楼
  for (const [x, wdt, hgt] of [[1150, 26, 145], [742, 20, 118], [1082, 16, 80]]) {
    ctx.save(); ctx.translate(x, 0); ctx.fillStyle = 'rgba(7,16,15,.72)';
    ctx.beginPath(); ctx.moveTo(-wdt, 0); ctx.lineTo(wdt, 0); ctx.lineTo(wdt * 0.55, hgt); ctx.lineTo(-wdt * 0.55, hgt); ctx.closePath(); ctx.fill();
    glowDot(ctx, 0, hgt + 5, 28, 'rgba(240,178,86,.28)', 0.9);
    ellipse(ctx, 0, hgt + 5, 7, 10, 'rgba(240,184,98,.7)', 0);
    line(ctx, 0, hgt + 14, 0, hgt + 52, 'rgba(7,16,15,.7)', 2.5); ctx.restore();
  }

  // 前景的小烬
  ctx.save();
  ctx.translate(704, 602);
  const walkBob = Math.sin(t * 2.2) * 1.6;
  shadow(ctx, 0, 42, 45, 11, 0.45);
  ctx.beginPath(); ctx.moveTo(-250, 90); ctx.quadraticCurveTo(-146, 42, -55, 56);
  ctx.quadraticCurveTo(37, 43, 155, 67); ctx.quadraticCurveTo(247, 73, 320, 120); ctx.lineTo(320, 260); ctx.lineTo(-250, 260); ctx.closePath();
  ctx.fillStyle = '#0b1817'; ctx.fill();
  ctx.strokeStyle = 'rgba(112,150,130,.22)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-250, 91); ctx.quadraticCurveTo(-146, 42, -55, 56); ctx.quadraticCurveTo(37, 43, 155, 67); ctx.quadraticCurveTo(247, 73, 320, 120); ctx.stroke();
  for (let i = 0; i < 14; i++) {
    const x = -195 + i * 32 + (i % 3) * 7, y = 94 + Math.sin(i * 2.7) * 18;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 2, y - 9 - (i % 3) * 4); ctx.lineTo(x + 5, y - 1); ctx.strokeStyle = 'rgba(126,160,139,.3)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.save(); ctx.translate(0, walkBob);
  ctx.beginPath(); ctx.moveTo(-22, -43); ctx.quadraticCurveTo(-44, 6, -49, 43);
  ctx.quadraticCurveTo(-25, 38, -12, 49); ctx.quadraticCurveTo(0, 36, 15, 49);
  ctx.quadraticCurveTo(29, 37, 47, 44); ctx.quadraticCurveTo(40, 4, 22, -43); ctx.closePath();
  fillStroke(ctx, '#dca64f', 3.8, '#1a1c16');
  ctx.fillStyle = '#b57c3f'; ctx.beginPath(); ctx.ellipse(17, 15, 19, 32, 0.15, 0, TAU); ctx.fill();
  rr(ctx, -28, 10, 16, 13, 2); fillStroke(ctx, '#789b8f', 2, '#253732'); line(ctx, -25, 12, -21, 21, '#41675e', 1.3); line(ctx, -19, 12, -15, 21, '#41675e', 1.3);
  ellipse(ctx, 11, 25, 5, 5, '#efca78', 1.6, '#3c2e19');
  ctx.beginPath(); ctx.moveTo(-24, -38); ctx.quadraticCurveTo(-29, -77, -3, -85);
  ctx.quadraticCurveTo(28, -87, 30, -52); ctx.quadraticCurveTo(27, -32, 9, -27);
  ctx.quadraticCurveTo(-10, -23, -24, -38); ctx.closePath(); fillStroke(ctx, '#e7b25d', 3.8, '#1a1c16');
  line(ctx, 2, -83, -2, -63, '#9a682f', 2.2);
  ctx.beginPath(); ctx.moveTo(-22, -33); ctx.quadraticCurveTo(-52, -16, -65 - Math.sin(t * 2.2) * 6, 5);
  ctx.quadraticCurveTo(-46, -2, -32, -15); ctx.quadraticCurveTo(-17, -15, -15, -26); ctx.closePath();
  fillStroke(ctx, '#7bb1a1', 3.2, '#152522');
  ctx.beginPath(); ctx.moveTo(20, -17); ctx.quadraticCurveTo(46, 1, 63, 17); ctx.strokeStyle = '#1a1c16'; ctx.lineWidth = 11; ctx.stroke();
  ctx.strokeStyle = '#db9f50'; ctx.lineWidth = 6; ctx.stroke();
  ctx.save(); ctx.translate(67, 19);
  glowDot(ctx, 0, 22, 108, 'rgba(255,190,90,.5)', 0.95);
  ctx.beginPath(); ctx.arc(0, 6, 11, Math.PI, 0); ctx.strokeStyle = '#131816'; ctx.lineWidth = 4; ctx.stroke();
  rr(ctx, -13, 4, 26, 8, 3); fillStroke(ctx, '#222a27', 2.8, '#0a0e0d');
  ctx.beginPath(); ctx.moveTo(-11, 12); ctx.lineTo(11, 12); ctx.lineTo(15, 39); ctx.quadraticCurveTo(0, 47, -15, 39); ctx.closePath();
  fillStroke(ctx, '#f5d383', 3, '#1a1c16');
  ctx.beginPath(); ctx.moveTo(0, 16); ctx.quadraticCurveTo(10, 27, 0, 37); ctx.quadraticCurveTo(-10, 27, 0, 16); ctx.closePath();
  fillStroke(ctx, '#fff5d5', 1.8, '#674927');
  line(ctx, 0, 13, 0, 41, 'rgba(63,43,23,.55)', 2);
  rr(ctx, -15, 38, 30, 7, 3); fillStroke(ctx, '#222a27', 2.8, '#0a0e0d');
  ctx.beginPath(); ctx.moveTo(-7, 22); ctx.lineTo(-4, 27); ctx.lineTo(-7, 30); ctx.strokeStyle = '#9f712f'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.restore();

  // 飞蛾与浮尘
  ctx.save();
  for (let i = 0; i < 26; i++) {
    const seed = i * 37.17 + 1.9;
    const bx = 560 + ((i * 149) % 610), by = 260 + ((i * 83) % 400);
    const orbit = t * (0.18 + (i % 5) * 0.035) + seed;
    const x = bx + Math.cos(orbit) * (16 + (i % 4) * 7) + (lx - bx) * (0.1 + 0.12 * Math.sin(t * 0.13 + i));
    const y = by + Math.sin(orbit * 1.4) * 12 - (i % 3) * 9;
    const a = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(t * 1.8 + seed));
    if (i % 3 === 0) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(orbit) * 0.6);
      const f = 0.5 + Math.abs(Math.sin(t * 11 + seed)) * 0.5;
      ctx.fillStyle = `rgba(232,214,177,${a * 0.8})`;
      ctx.beginPath(); ctx.ellipse(-4 * f, -1, 5 * f, 2.6, -0.5, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(4 * f, -1, 5 * f, 2.6, 0.5, 0, TAU); ctx.fill();
      ctx.fillStyle = `rgba(19,28,25,${a})`; ctx.fillRect(-0.9, -3.5, 1.8, 7);
      ctx.restore();
    } else {
      glowDot(ctx, x, y, 6 + (i % 3) * 3, `rgba(248,204,120,${a * 0.75})`, 1);
      ctx.fillStyle = `rgba(255,232,173,${a})`; ctx.beginPath(); ctx.arc(x, y, 1.2 + (i % 2) * 0.8, 0, TAU); ctx.fill();
    }
  }
  ctx.restore();

  const shade = ctx.createLinearGradient(0, 0, 700, 0);
  shade.addColorStop(0, 'rgba(6,13,13,.96)'); shade.addColorStop(0.62, 'rgba(7,15,14,.7)'); shade.addColorStop(1, 'rgba(7,15,14,0)');
  ctx.fillStyle = shade; ctx.fillRect(0, 0, 760, H);
  const bottom = ctx.createLinearGradient(0, 500, 0, H);
  bottom.addColorStop(0, 'rgba(4,10,10,0)'); bottom.addColorStop(1, 'rgba(4,10,10,.7)');
  ctx.fillStyle = bottom; ctx.fillRect(0, 480, W, H - 480);
}
