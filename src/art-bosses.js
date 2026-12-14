// 原创守夜人：长脚更夫、锈帷绣娘、无面守夜人。
import { TAU, ellipse, blob, fillStroke, line, shadow, glowDot, rr, INK, star } from './art-core.js';

export function drawBoss(ctx, b, time) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  shadow(ctx, 0, 70, 75, 18, 0.36);
  const t = time + 3.1;
  const p2 = b.phase === 2;
  if (b.type === 'bellman') drawBellman(ctx, b, t, p2);
  else if (b.type === 'stitcher') drawStitcher(ctx, b, t, p2);
  else drawLamplighter(ctx, b, t, p2);
  if (b.flash > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(0.7, b.flash * 5);
    ellipse(ctx, 0, 0, 70, 95, '#fff0c8', 0); ctx.restore();
  }
  ctx.restore();
}

function drawBellman(ctx, b, t, p2) {
  const running = b.state === 'charge' || b.state === 'windup';
  const stride = running ? Math.sin(t * 22) * 22 : Math.sin(t * 2.3) * 4;
  // 披风残片
  ctx.beginPath(); ctx.moveTo(-31, -12); ctx.quadraticCurveTo(-82, 32, -75 + Math.sin(t * 3) * 8, 68);
  ctx.lineTo(-35, 47); ctx.quadraticCurveTo(-4, 68, 31, 48); ctx.lineTo(71, 65 + Math.sin(t * 2.6) * 7);
  ctx.quadraticCurveTo(65, 19, 34, -10); ctx.closePath(); fillStroke(ctx, p2 ? '#633734' : '#1e3e3b', 3.4);
  // 长脚
  for (const side of [-1, 1]) {
    const hipX = side * 19, hipY = 15;
    const kneeX = side * (42 + stride * side * 0.35), kneeY = 50 - Math.abs(stride) * 0.25;
    const footX = side * (55 + stride * 0.55 * side), footY = 76;
    ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(kneeX, kneeY); ctx.lineTo(footX, footY);
    ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.stroke();
    ctx.strokeStyle = '#5b4c3e'; ctx.lineWidth = 5.5; ctx.stroke();
    ellipse(ctx, kneeX, kneeY, 7, 6, '#d9b878', 2.5);
    ctx.beginPath(); ctx.moveTo(footX - 12, footY + 4); ctx.lineTo(footX + side * 20, footY + 1);
    ctx.lineTo(footX + side * 24, footY + 10); ctx.lineTo(footX - 12, footY + 10); ctx.closePath();
    fillStroke(ctx, '#2c2925', 2.8);
  }
  // 铃铛头
  ctx.save(); ctx.rotate(running ? Math.sin(t * 18) * 0.1 : Math.sin(t * 2.2) * 0.04);
  glowDot(ctx, 0, -8, 84, p2 ? 'rgba(255,110,70,.28)' : 'rgba(255,180,86,.28)', 1);
  ctx.beginPath(); ctx.arc(0, -61, 13, Math.PI, 0); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-18, -49); ctx.quadraticCurveTo(-41, -16, -58, 18);
  ctx.quadraticCurveTo(0, 44, 58, 18); ctx.quadraticCurveTo(40, -16, 18, -49);
  ctx.quadraticCurveTo(0, -59, -18, -49); ctx.closePath(); fillStroke(ctx, '#bb8d50', 4.2);
  ctx.save(); ctx.clip();
  ctx.fillStyle = '#e4bd7a'; ctx.beginPath(); ctx.ellipse(-21, -17, 18, 45, 0.16, 0, TAU); ctx.fill();
  ctx.fillStyle = '#8d673c'; ctx.beginPath(); ctx.ellipse(32, 15, 34, 25, 0.2, 0, TAU); ctx.fill();
  ctx.restore();
  // 裂口大眼
  ellipse(ctx, 0, -6, 27, 19, '#1c2422', 3.2);
  ellipse(ctx, (b.aimX || 0) * 4, -6 + (b.aimY || 0) * 2.5, 15, 14, '#f2e4c2', 2.2);
  ellipse(ctx, (b.aimX || 0) * 8, -6 + (b.aimY || 0) * 5, 6.5, 8.5, p2 ? '#d96342' : '#7f9f6e', 2.2);
  ellipse(ctx, (b.aimX || 0) * 8, -6 + (b.aimY || 0) * 5, 2.6, 5.3, INK, 0);
  ellipse(ctx, (b.aimX || 0) * 6 - 4, -10 + (b.aimY || 0) * 4, 2.5, 2, '#fff8de', 0);
  ctx.beginPath(); ctx.moveTo(-29, 21); ctx.quadraticCurveTo(0, 31, 29, 21);
  ctx.strokeStyle = '#5a3d23'; ctx.lineWidth = 3.2; ctx.stroke();
  // 钟锤
  line(ctx, 0, 28, 0, 43, '#49331f', 3.5); ellipse(ctx, 0, 47, 8, 8, p2 ? '#d36b44' : '#cab88e', 2.6);
  ctx.restore();
  // 持槌的手
  ctx.save(); ctx.rotate(running ? -0.25 : Math.sin(t * 2.4) * 0.05);
  line(ctx, -43, -5, -76, 20, INK, 8); line(ctx, -43, -5, -76, 20, '#cf9d58', 4.3);
  line(ctx, -78, -32, -73, 45, '#4f3520', 6); line(ctx, -78, -32, -73, 45, '#aa7a42', 2.7);
  rr(ctx, -95, -43, 35, 24, 5); fillStroke(ctx, '#744937', 3.3);
  ctx.restore();
  if (p2) {
    ctx.save(); ctx.globalAlpha = 0.5 + Math.sin(t * 9) * 0.2;
    ctx.strokeStyle = '#f1875e'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(0, 4, 77, 80, 0, 0, TAU); ctx.stroke(); ctx.restore();
  }
}

function drawStitcher(ctx, b, t, p2) {
  const bob = Math.sin(t * 2.1) * 3;
  ctx.translate(0, bob);
  glowDot(ctx, 0, -20, 92, p2 ? 'rgba(255,95,80,.25)' : 'rgba(240,160,96,.2)', 1);
  // 裙摆
  ctx.beginPath(); ctx.moveTo(-29, -6); ctx.quadraticCurveTo(-63, 32, -92, 63);
  ctx.quadraticCurveTo(-43, 78, -20, 57); ctx.quadraticCurveTo(1, 81, 22, 58);
  ctx.quadraticCurveTo(48, 78, 91, 62); ctx.quadraticCurveTo(64, 27, 30, -10); ctx.closePath();
  fillStroke(ctx, p2 ? '#6e3239' : '#88463f', 4);
  ctx.save(); ctx.clip();
  ctx.fillStyle = '#b96e5c'; ctx.beginPath(); ctx.ellipse(-32, 28, 25, 42, -0.2, 0, TAU); ctx.fill();
  ctx.fillStyle = '#4f2d31'; ctx.beginPath(); ctx.ellipse(39, 45, 37, 26, 0.2, 0, TAU); ctx.fill();
  ctx.setLineDash([8, 7]); ctx.strokeStyle = '#e0b67a'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-58, 48); ctx.quadraticCurveTo(0, 68, 58, 46); ctx.stroke();
  ctx.setLineDash([]); ctx.restore();
  // 线轴发髻
  rr(ctx, -18, -82, 36, 22, 8); fillStroke(ctx, '#7f4c3b', 3.2);
  for (let i = 0; i < 4; i++) line(ctx, -15, -77 + i * 5, 15, -77 + i * 5, '#d89d6d', 2.2);
  // 宽帽檐 / 肩领
  ctx.beginPath(); ctx.moveTo(-51, -30); ctx.quadraticCurveTo(-27, -50, 0, -43);
  ctx.quadraticCurveTo(29, -50, 51, -28); ctx.quadraticCurveTo(17, -12, 0, -18);
  ctx.quadraticCurveTo(-22, -10, -51, -30); ctx.closePath(); fillStroke(ctx, p2 ? '#a34d50' : '#a55d54', 3.5);
  // 瓷面具
  ctx.save(); ctx.translate(0, -25);
  blob(ctx, 0, 0, 27, 32, 9, 0.035, 8); fillStroke(ctx, '#e8dcc6', 3.5);
  ctx.fillStyle = '#cdbfa8'; ctx.beginPath(); ctx.ellipse(9, 7, 15, 22, 0.1, 0, TAU); ctx.fill();
  for (const [dx, dy] of [[-10, -10], [8, -11], [-12, 1], [7, 0]]) {
    ellipse(ctx, dx, dy, 3.5, 4.6, '#1b2623', 0);
    ellipse(ctx, dx + 1, dy - 1, 1.2, 1.4, '#f6eddb', 0);
  }
  ctx.beginPath(); ctx.moveTo(-12, 13); ctx.quadraticCurveTo(0, 22, 14, 13);
  ctx.strokeStyle = p2 ? '#9b2f32' : '#5a3833'; ctx.lineWidth = 3; ctx.stroke();
  for (let i = -2; i <= 2; i++) line(ctx, i * 4.5, 14 + (2 - Math.abs(i)) * 1.8, i * 4.5 + 1.5, 23, '#5a3833', 1.8);
  ctx.beginPath(); ctx.moveTo(13, -24); ctx.lineTo(8, -17); ctx.lineTo(12, -12); ctx.lineTo(7, -6);
  ctx.strokeStyle = '#796b5b'; ctx.lineWidth = 1.7; ctx.stroke();
  ctx.restore();
  // 左手：长针
  const needleSwing = Math.sin(t * 2.7) * 0.09;
  ctx.save(); ctx.translate(-44, -6); ctx.rotate(-0.34 + needleSwing);
  line(ctx, 0, 0, -13, 25, INK, 9); line(ctx, 0, 0, -13, 25, '#c58a72', 4.7);
  ctx.beginPath(); ctx.moveTo(0, -95); ctx.lineTo(7, -7); ctx.lineTo(0, 12); ctx.lineTo(-7, -7); ctx.closePath();
  fillStroke(ctx, '#d9d3c4', 3.2);
  ellipse(ctx, 0, -72, 3, 9, '#27342f', 1.8);
  ctx.beginPath(); ctx.moveTo(0, -72); ctx.bezierCurveTo(42, -72, 24, -19, 55, -9);
  ctx.strokeStyle = p2 ? '#f08d73' : '#e7c487'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.restore();
  // 右手：剪刀
  ctx.save(); ctx.translate(43, -3); ctx.rotate(0.28 - needleSwing);
  line(ctx, 0, 0, 16, 24, INK, 9); line(ctx, 0, 0, 16, 24, '#c58a72', 4.7);
  ctx.beginPath(); ctx.ellipse(-5, -18, 7, 17, -0.4, 0, TAU); fillStroke(ctx, '#b7b3a6', 2.7);
  ctx.beginPath(); ctx.ellipse(10, -18, 7, 17, 0.35, 0, TAU); fillStroke(ctx, '#d1cbbd', 2.7);
  ellipse(ctx, -11, 4, 7, 7, '#5e302d', 2.7); ellipse(ctx, 11, 4, 7, 7, '#5e302d', 2.7);
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(45, 4); ctx.bezierCurveTo(72, 23, 22, 46, 46, 66 + Math.sin(t * 2) * 5);
  ctx.strokeStyle = '#e7c487'; ctx.lineWidth = 2; ctx.stroke();
}

function drawLamplighter(ctx, b, t, p2) {
  const bob = Math.sin(t * 1.8) * 3;
  ctx.translate(0, bob);
  glowDot(ctx, 36, -34, 112, p2 ? 'rgba(255,100,80,.32)' : 'rgba(245,186,95,.3)', 1);
  // 背后的光环
  ctx.save(); ctx.translate(0, -26); ctx.rotate(t * 0.12);
  ctx.strokeStyle = p2 ? 'rgba(255,120,102,.42)' : 'rgba(241,190,110,.38)'; ctx.lineWidth = 2.2;
  ctx.setLineDash([4, 12]); ctx.beginPath(); ctx.arc(0, 0, 78, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; star(ctx, Math.cos(a) * 78, Math.sin(a) * 78, 4.5, p2 ? '#f08c75' : '#f1c67e', 4, a); }
  ctx.restore();
  // 灰烬长袍
  ctx.beginPath(); ctx.moveTo(-26, -22); ctx.quadraticCurveTo(-49, 18, -69, 67);
  ctx.quadraticCurveTo(-44, 78, -24, 57); ctx.quadraticCurveTo(0, 82, 24, 57);
  ctx.quadraticCurveTo(45, 78, 69, 67); ctx.quadraticCurveTo(48, 16, 27, -23); ctx.closePath();
  fillStroke(ctx, p2 ? '#2d2336' : '#242036', 4.2);
  ctx.save(); ctx.clip();
  ctx.fillStyle = '#3b3152'; ctx.beginPath(); ctx.ellipse(-21, 29, 22, 45, -0.2, 0, TAU); ctx.fill();
  ctx.fillStyle = '#171321'; ctx.beginPath(); ctx.ellipse(30, 45, 34, 28, 0.1, 0, TAU); ctx.fill();
  for (let i = 0; i < 4; i++) {
    const yy = 11 + i * 12;
    ctx.beginPath(); ctx.moveTo(-60 + i * 5, yy); ctx.quadraticCurveTo(0, yy + 14, 59 - i * 4, yy - 2);
    ctx.strokeStyle = 'rgba(232,207,165,.42)'; ctx.lineWidth = 1.8; ctx.stroke();
    for (let k = -3; k <= 3; k++) line(ctx, k * 11, yy + 3, k * 11 + 5, yy + 10, 'rgba(232,207,165,.25)', 1.2);
  }
  ctx.restore();
  // 高领
  ctx.beginPath(); ctx.moveTo(-31, -20); ctx.quadraticCurveTo(-26, -55, 0, -55);
  ctx.quadraticCurveTo(27, -55, 31, -22); ctx.quadraticCurveTo(0, -8, -31, -20); ctx.closePath();
  fillStroke(ctx, p2 ? '#603442' : '#473552', 3.5);
  // 兜帽与无面的脸
  ctx.beginPath(); ctx.moveTo(-25, -33); ctx.quadraticCurveTo(-37, -74, -3, -88);
  ctx.quadraticCurveTo(31, -92, 37, -58); ctx.quadraticCurveTo(40, -37, 23, -27);
  ctx.quadraticCurveTo(0, -15, -25, -33); ctx.closePath(); fillStroke(ctx, '#242037', 3.8);
  ctx.beginPath(); ctx.moveTo(-18, -40); ctx.quadraticCurveTo(-21, -68, 0, -75);
  ctx.quadraticCurveTo(21, -72, 23, -45); ctx.quadraticCurveTo(6, -27, -18, -40); ctx.closePath();
  fillStroke(ctx, '#06070d', 3);
  ctx.save(); ctx.shadowColor = p2 ? '#ff8e7e' : '#f2e5c9'; ctx.shadowBlur = 10;
  ellipse(ctx, -6, -55, 2.3, 3.7, p2 ? '#ff9986' : '#efe5d0', 0);
  ellipse(ctx, 9, -56, 2.3, 3.7, p2 ? '#ff9986' : '#efe5d0', 0);
  ctx.restore();
  // 左侧的手
  line(ctx, -29, -8, -53, 22, INK, 9); line(ctx, -29, -8, -53, 22, '#4c3c57', 4.5);
  ellipse(ctx, -55, 25, 7.5, 9, '#d8cdb9', 2.7);
  // 右手提灯杖
  const sway = Math.sin(t * 1.9) * 0.035;
  ctx.save(); ctx.rotate(sway);
  line(ctx, 33, -12, 59, 42, '#4f3725', 7); line(ctx, 33, -12, 59, 42, '#bd8e51', 3.2);
  line(ctx, 59, -45, 59, 43, '#4f3725', 7); line(ctx, 59, -45, 59, 43, '#bd8e51', 3.2);
  line(ctx, 59, -45, 54, -75, '#4f3725', 6);
  // 巨灯
  ctx.save(); ctx.translate(59, -100); ctx.rotate(Math.sin(t * 2.2) * 0.05);
  ctx.beginPath(); ctx.arc(0, -22, 16, Math.PI, 0); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
  glowDot(ctx, 0, 4, 64, p2 ? 'rgba(255,112,88,.48)' : 'rgba(255,192,92,.48)', 1);
  rr(ctx, -19, -25, 38, 7, 3); fillStroke(ctx, '#272532', 3);
  ctx.beginPath(); ctx.moveTo(-16, -19); ctx.lineTo(16, -19); ctx.lineTo(21, 25); ctx.quadraticCurveTo(0, 36, -21, 25); ctx.closePath();
  fillStroke(ctx, p2 ? '#ffac86' : '#f5d280', 3.3);
  for (const x of [-9, 0, 9]) line(ctx, x, -18, x * 1.12, 30, '#4a3521', 2.4);
  line(ctx, -18, 3, 19, 3, '#4a3521', 2.2);
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.quadraticCurveTo(13, 6, 0, 19); ctx.quadraticCurveTo(-13, 6, 0, -11); ctx.closePath();
  fillStroke(ctx, '#fff5d3', 1.8);
  ctx.fillStyle = p2 ? '#de584e' : '#e57e3f'; ctx.beginPath(); ctx.ellipse(0, 10, 4.3, 7, 0, 0, TAU); ctx.fill();
  rr(ctx, -22, 25, 44, 8, 3); fillStroke(ctx, '#272532', 3);
  ctx.restore();
  ctx.restore();
  if (p2) {
    ctx.save(); ctx.strokeStyle = 'rgba(255,130,108,.45)'; ctx.lineWidth = 2.2; ctx.setLineDash([3, 9]);
    ctx.beginPath(); ctx.arc(0, -28, 92, 0, TAU); ctx.stroke(); ctx.restore();
  }
}
