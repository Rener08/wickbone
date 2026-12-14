// 场景交互物、粒子、弹幕、预警与 HUD。
import { W, H, ARENA, CX, CY, ACTS, ITEM_BY_ID } from './data.js';
import {
  INK, PAPER, GOLD, TAU, rr, ellipse, blob, fillStroke, line, shadow, glowDot, star, clamp,
  drawItemIcon, drawLantern,
} from './art-core.js';

const SERIF = '"Songti SC", "STSong", "Noto Serif SC", "SimSun", serif';
const SANS = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif';

function hexA(hex, a) {
  if (!hex || hex[0] !== '#') return hex;
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

// ───────────── 地面上的东西：拾取物、祭台、铜匣、阶梯 ─────────────
export function drawPickups(ctx, game, time) {
  for (const pu of game.pickups) {
    if (pu.gone) continue;
    const bob = Math.sin(time * 2.8 + (pu.id || 0) * 1.7) * 2.4;
    ctx.save(); ctx.translate(pu.x, pu.y + bob);
    glowDot(ctx, 0, 0, 30, pu.type === 'lore' ? 'rgba(242,202,126,.35)' : 'rgba(240,188,110,.3)', 0.85);
    shadow(ctx, 0, 14 - bob, 13, 4.5, 0.28);
    if (pu.type === 'oil') drawItemIcon(ctx, 'long_oil', 0, 0, 0.58);
    else if (pu.type === 'heal') drawLantern(ctx, 0, 2, time, 0.7, 0.62);
    else if (pu.type === 'key') {
      ctx.save(); ctx.rotate(-0.5);
      ctx.beginPath(); ctx.arc(-10, 0, 7, 0, TAU); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
      ctx.strokeStyle = '#edbe6a'; ctx.lineWidth = 2.7; ctx.stroke();
      line(ctx, -4, 0, 14, 0, INK, 5.5); line(ctx, -4, 0, 14, 0, '#edbe6a', 2.7);
      line(ctx, 8, 0, 8, 7, INK, 4.5); line(ctx, 8, 0, 8, 7, '#edbe6a', 2);
      line(ctx, 14, 0, 14, 6, INK, 4.5); line(ctx, 14, 0, 14, 6, '#edbe6a', 2);
      ctx.restore();
    } else if (pu.type === 'match') {
      ctx.save(); ctx.rotate(0.6);
      rr(ctx, -3, -13, 6, 24, 2); fillStroke(ctx, '#e4c58d', 2.2);
      ellipse(ctx, 0, -15, 4.5, 5.8, '#d85f48', 2);
      ctx.restore();
    } else if (pu.type === 'lore') {
      ctx.save(); ctx.rotate(-0.14);
      ctx.beginPath(); ctx.moveTo(-12, -14); ctx.lineTo(11, -14); ctx.lineTo(14, 11); ctx.lineTo(-10, 14); ctx.closePath();
      fillStroke(ctx, '#e6d7b8', 2.4);
      ctx.fillStyle = 'rgba(62,43,33,.55)'; for (let i = 0; i < 3; i++) ctx.fillRect(-7, -7 + i * 5, 13 - i * 3, 1.6);
      line(ctx, -12, -14, 11, -14, '#a7564b', 2.2);
      ctx.restore();
    }
    ctx.restore();
  }
}

export function drawPedestal(ctx, ped, game, time) {
  if (!ped.active) {
    ctx.save(); ctx.translate(ped.x, ped.y);
    shadow(ctx, 0, 30, 34, 10, 0.25);
    rr(ctx, -25, 24, 50, 8, 4); fillStroke(ctx, 'rgba(20,28,25,.75)', 2.4, 'rgba(9,15,13,.8)');
    rr(ctx, -20, 8, 40, 18, 4); fillStroke(ctx, 'rgba(32,44,39,.6)', 2, 'rgba(9,15,13,.8)');
    ctx.restore(); return;
  }
  const item = ITEM_BY_ID[ped.itemId];
  const rare = item.rarity === 'rare';
  ctx.save(); ctx.translate(ped.x, ped.y);
  glowDot(ctx, 0, -24, rare ? 86 : 66, rare ? 'rgba(244,194,108,.48)' : 'rgba(155,205,185,.34)', 0.9);
  shadow(ctx, 0, 31, 36, 11, 0.34);
  // 石台
  ctx.beginPath(); ctx.moveTo(-31, 28); ctx.lineTo(-24, 3); ctx.lineTo(24, 3); ctx.lineTo(31, 28); ctx.closePath();
  fillStroke(ctx, '#334741', 3.2);
  rr(ctx, -33, 22, 66, 12, 5); fillStroke(ctx, '#40564e', 3);
  ellipse(ctx, 0, 3, 27, 9, '#587167', 3);
  ellipse(ctx, 0, 2, 18, 5.4, rare ? '#b78d54' : '#83a698', 2.1);
  ctx.strokeStyle = 'rgba(236,202,137,.35)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-19, 13); ctx.lineTo(-13, 17); ctx.lineTo(-16, 22); ctx.stroke();
  // 光束
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const beam = ctx.createLinearGradient(0, -85, 0, 5);
  beam.addColorStop(0, 'rgba(255,222,164,0)'); beam.addColorStop(0.6, rare ? 'rgba(255,206,128,.11)' : 'rgba(164,216,196,.08)'); beam.addColorStop(1, 'rgba(255,222,164,0)');
  ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(-18, 4); ctx.lineTo(-36, -86); ctx.lineTo(36, -86); ctx.lineTo(18, 4); ctx.closePath(); ctx.fill(); ctx.restore();
  // 残物
  const bob = Math.sin(time * 2.2 + ped.x * 0.03) * 4;
  ctx.save(); ctx.translate(0, -42 + bob); ctx.rotate(Math.sin(time * 1.3 + ped.x) * 0.06);
  drawItemIcon(ctx, item, 0, 0, 1.22);
  ctx.restore();
  // 闪烁微光
  for (let i = 0; i < 5; i++) {
    const a = time * 0.5 + i * 1.7 + ped.x;
    star(ctx, Math.cos(a) * (27 + i * 4), -38 + Math.sin(a * 1.6 + i) * 26, 2.2 + (i % 2), rare ? 'rgba(255,224,158,.7)' : 'rgba(211,235,215,.55)', 4, a);
  }
  // 名字与价格
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `600 15px ${SERIF}`;
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(4,10,9,.8)'; ctx.strokeText(item.name, 0, 56);
  ctx.fillStyle = rare ? '#f4d493' : '#e5d9bd'; ctx.fillText(item.name, 0, 56);
  if (ped.price > 0) {
    rr(ctx, -30, 65, 60, 23, 10); fillStroke(ctx, 'rgba(6,13,12,.82)', 1.6, 'rgba(231,186,111,.4)');
    drawOilMini(ctx, -17, 76, 0.55);
    ctx.font = `600 14px ${SANS}`; ctx.fillStyle = game.run && game.run.oil >= ped.price ? '#f0c27d' : '#dd8f74'; ctx.fillText(String(ped.price), 6, 77);
  }
  ctx.restore();
}

export function drawChest(ctx, chest, game, time) {
  ctx.save(); ctx.translate(chest.x, chest.y);
  const bob = Math.sin(time * 2.1 + 1.4) * 1.2;
  if (!chest.opened) glowDot(ctx, 0, -4, 56, 'rgba(239,182,94,.28)', 0.85 + Math.sin(time * 3) * .08);
  shadow(ctx, 0, 20, 32, 9, 0.33);
  // 箱体
  rr(ctx, -27, -3, 54, 27, 5); fillStroke(ctx, '#573c2e', 3);
  rr(ctx, -27, 6, 54, 6, 1); fillStroke(ctx, '#a97d48', 2, '#2b1d16');
  rr(ctx, -22, -7, 44, 21, 4); fillStroke(ctx, '#8a6443', 2.6);
  if (chest.opened) {
    ctx.save(); ctx.translate(0, -8); ctx.rotate(-0.24);
    ctx.fillStyle = '#2b1a14'; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.quadraticCurveTo(-20, -26, 0, -27); ctx.quadraticCurveTo(20, -26, 26, 0); ctx.closePath(); fillStroke(ctx, '#6d4a35', 3);
    rr(ctx, -26, -4, 52, 8, 3); fillStroke(ctx, '#b3874f', 2.2);
    ctx.restore();
    glowDot(ctx, 0, -10, 34, 'rgba(255,216,143,.45)', .8);
  } else {
    ctx.save(); ctx.translate(0, -7);
    ctx.beginPath(); ctx.moveTo(-26, 0); ctx.quadraticCurveTo(-20, -27, 0, -28); ctx.quadraticCurveTo(20, -27, 26, 0); ctx.closePath(); fillStroke(ctx, '#6d4a35', 3);
    rr(ctx, -26, -5, 52, 8, 3); fillStroke(ctx, '#b3874f', 2.2);
    rr(ctx, -6, -7, 12, 17, 3); fillStroke(ctx, '#e1b15e', 2.2);
    ctx.fillStyle = '#2b2018'; ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.globalAlpha = .7 + Math.sin(time * 3) * .2; glowDot(ctx, 0, -3, 16, 'rgba(244,184,94,.7)', .9); ctx.restore();
  }
  ctx.restore();
}

export function drawStairs(ctx, s, game, time) {
  ctx.save(); ctx.translate(s.x, s.y);
  if (s.final) {
    glowDot(ctx, 0, -32, 150, 'rgba(255,187,93,.38)', 1);
    shadow(ctx, 0, 42, 54, 13, 0.35);
    for (let i = 0; i < 3; i++) { ctx.save(); ctx.rotate(time * .2 + i * TAU / 3); ctx.strokeStyle = 'rgba(244,204,139,.26)'; ctx.lineWidth = 2; ctx.setLineDash([4, 12]); ctx.beginPath(); ctx.ellipse(0, -12, 62 + i * 13, 36 + i * 8, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
    rr(ctx, -31, 28, 62, 13, 5); fillStroke(ctx, '#5d4a3e', 3);
    rr(ctx, -20, 13, 40, 17, 4); fillStroke(ctx, '#715949', 3);
    drawLantern(ctx, 0, -24 + Math.sin(time * 2) * 2, time, .85, 2.05);
    for (let i = 0; i < 8; i++) {
      const a = time * .3 + i * .8;
      star(ctx, Math.cos(a) * (44 + (i % 3) * 12), -28 + Math.sin(a * 1.7) * 36, 2.4 + (i % 2), 'rgba(255,227,168,.6)', 4, a * 2);
    }
  } else {
    glowDot(ctx, 0, 0, 92, 'rgba(240,190,108,.3)', .9);
    shadow(ctx, 0, 24, 76, 21, 0.3);
    ellipse(ctx, 0, 8, 73, 40, '#101b18', 3.4, '#e2b56b');
    ellipse(ctx, 0, 7, 59, 30, '#0a1312', 2.2, 'rgba(226,185,114,.45)');
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, 6, 60, 30, 0, 0, TAU); ctx.clip();
    for (let i = 0; i < 5; i++) {
      const yy = 19 - i * 8;
      ctx.fillStyle = `rgba(65,89,80,${.25 + i * .09})`;
      ctx.beginPath(); ctx.ellipse(0, yy, 57 - i * 6, 24 - i * 4, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(218,191,132,.3)'; ctx.lineWidth = 1.6; ctx.stroke();
    }
    ctx.restore();
    const bob = Math.sin(time * 3) * 3;
    ctx.strokeStyle = 'rgba(255,225,166,.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-14, -4 + bob); ctx.lineTo(0, -15 + bob); ctx.lineTo(14, -4 + bob); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-14, 5 + bob); ctx.lineTo(0, -6 + bob); ctx.lineTo(14, 5 + bob); ctx.stroke();
    ctx.fillStyle = 'rgba(234,206,154,.7)'; ctx.font = `600 14px ${SERIF}`; ctx.textAlign = 'center'; ctx.fillText('下行的阶梯', 0, 52);
  }
  ctx.restore();
}

// ───────────── 玩家光屑、敌方弹幕、震波、光柱 ─────────────
export function drawShots(ctx, game, time) {
  for (const s of game.shots) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (s.trail && s.trail.length > 1) {
      for (let i = 1; i < s.trail.length; i++) {
        const a = s.trail[i], b = s.trail[i - 1], alpha = (i / s.trail.length) * 0.5;
        ctx.strokeStyle = `rgba(255,192,104,${alpha})`; ctx.lineWidth = s.r * (i / s.trail.length) * 1.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(a.x, a.y); ctx.stroke();
      }
    }
    const g = ctx.createRadialGradient(s.x, s.y, 1, s.x, s.y, s.r * 3.2);
    g.addColorStop(0, 'rgba(255,235,180,.75)'); g.addColorStop(0.4, 'rgba(255,185,91,.32)'); g.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 3.2, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.fillStyle = '#fff1c7'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 0.86, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,196,112,.92)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(s.x - s.r * .25, s.y - s.r * .25, s.r * .32, 0, TAU); ctx.fill();
    if (s.homing > 0) {
      ctx.strokeStyle = 'rgba(161,216,193,.6)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 1.3, time * 5, time * 5 + 2.1); ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawEnemyShots(ctx, game, time) {
  for (const s of game.eshots) {
    ctx.save(); ctx.translate(s.x, s.y);
    const col = s.color || '#ff8e66';
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = hexA(col, 0.18); ctx.beginPath(); ctx.arc(0, 0, s.r * 2.3, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    if (s.shape === 'needle' || s.shape === 'shard') {
      ctx.rotate(Math.atan2(s.vy, s.vx));
      ctx.beginPath(); ctx.moveTo(s.r * 2.5, 0); ctx.lineTo(-s.r * 1.3, -s.r * .62); ctx.lineTo(-s.r * 1.8, 0); ctx.lineTo(-s.r * 1.3, s.r * .62); ctx.closePath();
      fillStroke(ctx, s.shape === 'needle' ? '#f0d7b2' : col, 2);
      line(ctx, -s.r * .7, 0, s.r * 1.5, 0, 'rgba(255,244,220,.85)', 1.3);
    } else if (s.shape === 'seed') {
      ctx.rotate(s.rot || time * 2);
      ellipse(ctx, 0, 0, s.r * 1.05, s.r * .7, '#e1ca9f', 2, '#2f211c');
      ctx.fillStyle = '#985249'; ctx.beginPath(); ctx.ellipse(s.r * .2, 0, s.r * .35, s.r * .32, 0, 0, TAU); ctx.fill();
    } else if (s.shape === 'flame') {
      ctx.beginPath(); ctx.moveTo(0, -s.r * 1.45); ctx.quadraticCurveTo(s.r * 1.2, -s.r * .1, s.r * .62, s.r * .8);
      ctx.quadraticCurveTo(0, s.r * 1.35, -s.r * .68, s.r * .72); ctx.quadraticCurveTo(-s.r * 1.15, -s.r * .2, 0, -s.r * 1.45); ctx.closePath();
      fillStroke(ctx, col, 2.2);
      ellipse(ctx, 0, s.r * .2, s.r * .42, s.r * .52, '#ffe9b5', 0);
    } else {
      blob(ctx, 0, 0, s.r, s.r, 7, 0.05, 3 + s.seed % 5);
      fillStroke(ctx, col, 2.2);
      ctx.fillStyle = 'rgba(255,243,218,.55)'; ctx.beginPath(); ctx.arc(-s.r * .28, -s.r * .3, s.r * .3, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
}

export function drawShockwaves(ctx, game) {
  for (const w of game.shockwaves) {
    const p = clamp(w.r / w.maxR, 0, 1);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = hexA(w.color || '#f1b264', (1 - p) * .28 + .1); ctx.lineWidth = 12;
    ctx.beginPath(); ctx.ellipse(w.x, w.y + 12, w.r, w.r * .74, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = hexA(w.color || '#f1b264', (1 - p) * .85 + .1); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(w.x, w.y + 12, w.r, w.r * .74, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
}

export function drawLanes(ctx, game, time) {
  for (const l of game.lanes) {
    ctx.save(); ctx.lineCap = 'round';
    if (l.phase === 'warn') {
      const a = l.timer / l.strike;
      const pulse = .35 + .3 * Math.sin(time * 16 + l.x1 * .01);
      ctx.strokeStyle = `rgba(232,120,97,${.10 + pulse * .25})`; ctx.lineWidth = l.width * .78;
      ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
      ctx.save(); ctx.setLineDash([11, 9]); ctx.lineDashOffset = time * 70;
      ctx.strokeStyle = `rgba(255,192,158,${.62 + pulse * .35})`; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke(); ctx.restore();
      // 小剪口
      const dx = l.x2 - l.x1, dy = l.y2 - l.y1, len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      for (let d = 48; d < len; d += 62) {
        const px = l.x1 + dx * d / len, py = l.y1 + dy * d / len;
        line(ctx, px - nx * 7 - dx / len * 5, py - ny * 7 - dy / len * 5, px + nx * 7 + dx / len * 5, py + ny * 7 + dy / len * 5, `rgba(255,210,178,${.3 + pulse * .3})`, 1.5);
      }
    } else {
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(255,110,80,.18)'; ctx.lineWidth = l.width * 1.3;
      ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,158,116,.42)'; ctx.lineWidth = l.width * .72; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,236,207,.92)'; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 1.4;
      const dx = l.x2 - l.x1, dy = l.y2 - l.y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
      for (let d = 30; d < len; d += 44) { const px = l.x1 + dx * d / len, py = l.y1 + dy * d / len; ctx.beginPath(); ctx.moveTo(px - nx * 10, py - ny * 10); ctx.lineTo(px + nx * 10, py + ny * 10); ctx.stroke(); }
    }
    ctx.restore();
  }
}

export function drawBeams(ctx, game, time) {
  const LEN = 1450;
  for (const b of game.beams) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.ang);
    if (b.warn > 0) {
      const p = 1 - b.warn / b.warnTotal;
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255,196,112,${.035 + p * .07})`; ctx.fillRect(0, -b.width * .55, LEN, b.width * 1.1);
      ctx.setLineDash([14, 12]); ctx.lineDashOffset = -time * 80;
      ctx.strokeStyle = `rgba(255,217,157,${.42 + p * .3})`; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(LEN, 0); ctx.stroke(); ctx.setLineDash([]);
    } else {
      ctx.globalCompositeOperation = 'lighter';
      const a = clamp(b.life / .35, 0, 1) * clamp(b.age / .15, 0, 1);
      const g = ctx.createLinearGradient(0, 0, LEN, 0); g.addColorStop(0, hexA(b.color || '#ffd182', .7 * a)); g.addColorStop(.7, hexA(b.color || '#ffd182', .45 * a)); g.addColorStop(1, hexA(b.color || '#ffd182', 0));
      ctx.fillStyle = g; ctx.fillRect(0, -b.width * 1.3, LEN, b.width * 2.6);
      ctx.fillStyle = hexA(b.color || '#ffd182', .22 * a); ctx.fillRect(0, -b.width * .56, LEN, b.width * 1.12);
      ctx.fillStyle = `rgba(255,247,222,${.82 * a})`; ctx.fillRect(0, -2.4, LEN, 4.8);
      ctx.fillStyle = `rgba(255,255,255,${.55 * a})`; ctx.fillRect(0, -0.9, LEN, 1.8);
    }
    ctx.restore();
  }
}

// ───────────── 预警：冲刺射线、发光弧、抽针前的停顿 ─────────────
export function drawTelegraphs(ctx, game, time) {
  const col = '#ff9a73';
  // 普通敌人
  for (const e of game.enemies) {
    if (e.dead) continue;
    if (e.state === 'windup') {
      const prog = 1 - e.stateT / Math.max(0.05, e.windupTotal || e.stateT + 0.001);
      if ((e.type === 'moth' || e.type === 'glove') && (e.shotAng !== undefined || e.ang !== undefined)) {
        const a = e.ang || 0;
        const len = e.type === 'moth' ? 170 : 250;
        const ex = e.x + Math.cos(a) * len, ey = e.y + Math.sin(a) * len;
        ctx.save(); ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255,132,95,.14)'; ctx.lineWidth = e.type === 'moth' ? 22 : 34;
        ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.setLineDash([10, 8]); ctx.lineDashOffset = -time * 90;
        ctx.strokeStyle = `rgba(255,192,150,${.45 + prog * .4})`; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = `rgba(255,194,149,${.5 + prog * .35})`; ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-5, -7); ctx.lineTo(-5, 7); ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.restore();
      } else if (e.type === 'bell') {
        const rr2 = e.r + 28 + prog * 20;
        ctx.strokeStyle = `rgba(255,196,138,${.3 + prog * .4})`; ctx.lineWidth = 3; ctx.setLineDash([6, 9]);
        ctx.beginPath(); ctx.arc(e.x, e.y, rr2, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(255,220,169,.2)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(e.x, e.y, rr2 + 12, 0, TAU); ctx.stroke();
      } else {
        ctx.strokeStyle = `rgba(255,195,140,${.24 + prog * .35})`; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 10 + prog * 6, 0, TAU); ctx.stroke();
        if (e.type === 'bloom') for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + time * .2; line(ctx, e.x + Math.cos(a) * (e.r + 8), e.y + Math.sin(a) * (e.r + 8), e.x + Math.cos(a) * (e.r + 24), e.y + Math.sin(a) * (e.r + 24), `rgba(255,190,140,${.3 + prog * .3})`, 2); }
      }
    }
    if (e.type === 'shade' && e.teleporting) {
      ctx.strokeStyle = 'rgba(164,194,232,.3)'; ctx.lineWidth = 2; ctx.setLineDash([4, 7]);
      ctx.beginPath(); ctx.arc(e.x, e.y, 22 + Math.sin(time * 20) * 4, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  // BOSS
  const b = game.boss;
  if (b && !b.dead) {
    if (b.state === 'windup' || b.state === 'roar') {
      const prog = 1 - b.stateT / Math.max(0.05, b.windupTotal || b.stateT + .001);
      if (b.attackKind === 'charge') {
        const a = b.chargeAngle || 0, dx = Math.cos(a), dy = Math.sin(a);
        let len = 0;
        while (len < 1500) { const nx = b.x + dx * (len + 20), ny = b.y + dy * (len + 20); if (nx < ARENA.x + 20 || nx > ARENA.x + ARENA.w - 20 || ny < ARENA.y + 20 || ny > ARENA.y + ARENA.h - 20) break; len += 20; }
        ctx.save(); ctx.lineCap = 'round';
        ctx.strokeStyle = `rgba(255,139,98,${.10 + prog * .12})`; ctx.lineWidth = 64; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + dx * len, b.y + dy * len); ctx.stroke();
        ctx.setLineDash([14, 10]); ctx.lineDashOffset = -time * 120;
        ctx.strokeStyle = `rgba(255,200,154,${.5 + prog * .35})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + dx * len, b.y + dy * len); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = `rgba(255,213,170,${.6 + prog * .3})`; ctx.save(); ctx.translate(b.x + dx * len, b.y + dy * len); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-8, -14); ctx.lineTo(-3, 0); ctx.lineTo(-8, 14); ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.restore();
      } else if (b.attackKind === 'fan') {
        const a = b.aimAngle || 0;
        ctx.save(); for (const off of [-.36, 0, .36]) { ctx.setLineDash([7, 10]); ctx.strokeStyle = 'rgba(255,160,118,.26)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b.x + Math.cos(a + off) * 55, b.y + Math.sin(a + off) * 55); ctx.lineTo(b.x + Math.cos(a + off) * 330, b.y + Math.sin(a + off) * 330); ctx.stroke(); } ctx.restore();
      }
      if (b.attackKind !== 'beams' && b.state === 'windup') {
        ctx.strokeStyle = `rgba(255,182,118,${.24 + prog * .3})`; ctx.lineWidth = 3; ctx.setLineDash([8, 9]);
        ctx.beginPath(); ctx.arc(b.x, b.y + 26, 54 + prog * 20, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      }
      if (b.attackKind === 'bells') {
        ctx.strokeStyle = `rgba(255,199,128,${.28 + prog * .35})`; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(b.x, b.y + 28, 72 + Math.sin(time * 12) * 4, 0, TAU); ctx.stroke();
      }
    }
  }
  // 火柴的临爆范围
  for (const s of game.matchSticks) {
    const prog = 1 - s.timer / s.fuse;
    ctx.strokeStyle = `rgba(255,170,92,${.2 + prog * .5})`; ctx.lineWidth = 2; ctx.setLineDash([4, 7]);
    ctx.beginPath(); ctx.arc(s.x, s.y, s.radius, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < 3; i++) star(ctx, s.x + Math.cos(time * 4 + i * 2.1) * 12, s.y - 8 + Math.sin(time * 5 + i) * 7, 2.2, 'rgba(255,222,154,.85)', 4, time + i);
  }
}

export function drawFuses(ctx, game, time) {
  for (const s of game.matchSticks) {
    ctx.save(); ctx.translate(s.x, s.y);
    ctx.rotate(.55);
    rr(ctx, -2.5, -9, 5, 22, 1.5); fillStroke(ctx, '#e1c18b', 2.2);
    ellipse(ctx, 0, -10, 4, 5, '#d35a42', 2);
    ctx.restore();
    glowDot(ctx, s.x, s.y - 7, 30, 'rgba(255,170,82,.45)', .85);
    const prog = 1 - s.timer / s.fuse;
    ctx.strokeStyle = 'rgba(255,220,161,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s.x, s.y, 22, -Math.PI / 2, -Math.PI / 2 + TAU * prog); ctx.stroke();
  }
}

// ───────────── 粒子 ─────────────
export function drawParticles(ctx, game) {
  for (const p of game.particles) {
    const a = clamp(p.life / Math.max(.01, p.maxLife), 0, 1);
    ctx.save();
    if (p.type === 'text') {
      ctx.globalAlpha = Math.min(1, a * 2.4);
      ctx.font = `700 ${p.size || 16}px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(4,8,8,.8)'; ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color || '#ffe4b0'; ctx.fillText(p.text, p.x, p.y);
    } else if (p.type === 'ring') {
      const t = 1 - a;
      ctx.globalAlpha = a; ctx.strokeStyle = p.color; ctx.lineWidth = (p.width || 3) * a;
      ctx.beginPath(); ctx.arc(p.x, p.y, (p.size || 8) + t * (p.grow || 40), 0, TAU); ctx.stroke();
    } else if (p.type === 'smoke') {
      const t = 1 - a;
      ctx.globalAlpha = a * .55; ctx.fillStyle = p.color || '#1d1c22';
      ctx.beginPath(); ctx.arc(p.x, p.y, (p.size || 8) * (1 + t * 1.8), 0, TAU); ctx.fill();
    } else if (p.type === 'dash') {
      ctx.globalAlpha = a * .8; ctx.strokeStyle = p.color || 'rgba(255,206,132,.8)'; ctx.lineWidth = p.size || 2.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + (p.vx || 0) * .045, p.y + (p.vy || 0) * .045); ctx.stroke();
    } else if (p.type === 'shard') {
      ctx.globalAlpha = Math.min(1, a * 2.5); ctx.translate(p.x, p.y); ctx.rotate(p.rot || 0); ctx.fillStyle = p.color || '#d1b991';
      ctx.beginPath(); ctx.moveTo(-p.size, -p.size * .5); ctx.lineTo(p.size, 0); ctx.lineTo(-p.size * .6, p.size * .7); ctx.closePath(); ctx.fill();
    } else {
      ctx.globalAlpha = Math.min(1, a * 1.8);
      if (p.type === 'ember') { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = hexA(p.color || '#ffb45d', .45); ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 2.4, 0, TAU); ctx.fill(); }
      ctx.fillStyle = p.color || '#ffd48a'; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
}

export function drawOrbits(ctx, game) {
  const n = Math.round(game.stats.orbits);
  if (n <= 0 || !game.player) return;
  for (let i = 0; i < n; i++) {
    const a = game.orbitAngle + (i / n) * TAU;
    const x = game.player.x + Math.cos(a) * 46, y = game.player.y - 4 + Math.sin(a) * 35;
    glowDot(ctx, x, y, 24, 'rgba(255,176,104,.22)', .8);
    ctx.save(); ctx.translate(x, y); ctx.rotate(game.orbitAngle * 2.1 + i);
    drawItemIcon(ctx, 'hedgehog_yarn', 0, 0, 0.55);
    ctx.restore();
  }
}

// ───────────── 交互提示与 HUD ─────────────
export function drawPrompt(ctx, game) {
  const it = game.findInteract();
  if (!it) return;
  ctx.save();
  ctx.font = `600 17px ${SERIF}`;
  const tw = ctx.measureText(it.label).width;
  const w = Math.max(218, tw + 70), h = 38, x = W / 2 - w / 2, y = 599;
  rr(ctx, x, y, w, h, 19); fillStroke(ctx, 'rgba(5,12,11,.9)', 2, 'rgba(237,188,108,.6)');
  rr(ctx, x + 10, y + 7, 25, 24, 6); fillStroke(ctx, '#e5b260', 1.8, '#1d1b14');
  ctx.fillStyle = '#1b180f'; ctx.font = `700 ${game.touchMode ? '13px' : '15px'} ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(game.touchMode ? '点' : 'E', x + 22.5, y + 19.8);
  ctx.textAlign = 'left'; ctx.fillStyle = '#f2e3c5'; ctx.font = `600 17px ${SERIF}`; ctx.fillText(it.label, x + 44, y + 20);
  ctx.restore();
}

export function drawReticle(ctx, game, time) {
  if (game.touchMode && !game.touchAiming) return;
  const { x, y } = game.pointer;
  const pulse = game.mouseDown ? 1 + Math.sin(time * 20) * .08 : 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(pulse, pulse);
  ctx.lineCap = 'round';
  for (const [col, lw] of [['rgba(6,12,11,.7)', 5], ['rgba(255,225,172,.95)', 2]]) {
    ctx.strokeStyle = col; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.stroke();
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 13, Math.sin(a) * 13); ctx.lineTo(Math.cos(a) * 18, Math.sin(a) * 18); ctx.stroke(); }
  }
  ctx.fillStyle = 'rgba(255,230,181,.95)'; ctx.beginPath(); ctx.arc(0, 0, 1.6, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawResIcon(ctx, kind, x, y) {
  ctx.save(); ctx.translate(x, y);
  if (kind === 'oil') {
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.quadraticCurveTo(11, 1, 9, 8); ctx.quadraticCurveTo(0, 15, -9, 8); ctx.quadraticCurveTo(-11, 1, 0, -12); ctx.closePath(); fillStroke(ctx, '#e6a958', 2, '#2a2017');
    fillStroke(ctx, '#2e241c', 4.5, '#2e241c'); rr(ctx, -4, -15, 8, 5, 2); fillStroke(ctx, '#c59d69', 1.5, '#2a2017');
    ctx.beginPath(); ctx.moveTo(-3, 3); ctx.quadraticCurveTo(-6, 8, -1, 10); ctx.strokeStyle = 'rgba(255,239,197,.75)'; ctx.lineWidth = 1.6; ctx.stroke();
  } else if (kind === 'key') {
    ctx.rotate(-.55); ctx.beginPath(); ctx.arc(-7, 0, 5, 0, TAU); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = '#e8b963'; ctx.lineWidth = 2.1; ctx.stroke();
    line(ctx, -2, 0, 11, 0, INK, 4); line(ctx, -2, 0, 11, 0, '#e8b963', 2.1); line(ctx, 5, 0, 5, 5, '#e8b963', 2.2); line(ctx, 10, 0, 10, 5, '#e8b963', 2.2);
  } else if (kind === 'match') {
    ctx.rotate(.55); rr(ctx, -2.2, -8, 4.4, 20, 1.5); fillStroke(ctx, '#ddc18b', 1.8, '#2a2017'); ellipse(ctx, 0, -8, 3.5, 4.5, '#d36048', 1.8, '#2a2017');
  }
  ctx.restore();
}
function drawOilMini(ctx, x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); drawResIcon(ctx, 'oil', 0, 0); ctx.restore(); }

export function drawHUD(ctx, game, time) {
  const act = ACTS[game.floor];
  ctx.save();
  // 上下遮罩
  let g = ctx.createLinearGradient(0, 0, 0, 92);
  g.addColorStop(0, 'rgba(3,8,7,.95)'); g.addColorStop(.66, 'rgba(3,8,7,.7)'); g.addColorStop(1, 'rgba(3,8,7,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 92);
  g = ctx.createLinearGradient(0, 640, 0, 720);
  g.addColorStop(0, 'rgba(3,8,7,0)'); g.addColorStop(.36, 'rgba(3,8,7,.84)'); g.addColorStop(1, 'rgba(3,8,7,.95)');
  ctx.fillStyle = g; ctx.fillRect(0, 640, W, 80);
  ctx.textBaseline = 'alphabetic';

  // 左：幕名
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(236,207,158,.64)'; ctx.font = `600 12px ${SANS}`;
  ctx.fillText(`${act.no} · ${act.en}`, 28, 22);
  ctx.fillStyle = '#f1e1c6'; ctx.font = `700 31px ${SERIF}`;
  ctx.fillText(act.name, 27, 56);
  const nw = ctx.measureText(act.name).width;
  const roomLabel = { start: '塔基', combat: '灯巷', treasure: '残物龛', shop: '夜摊', boss: '守夜人的门' }[game.room.type] || '';
  ctx.font = `500 15px ${SERIF}`; ctx.fillStyle = 'rgba(237,211,172,.72)';
  ctx.fillText(`· ${roomLabel}`, 27 + nw + 12, 54);
  ctx.font = `500 11.5px ${SANS}`; ctx.fillStyle = 'rgba(229,213,185,.44)';
  ctx.fillText(`第 ${game.floor + 1} / 3 夜    种子 ${game.run.seed}    已清 ${game.run.roomsCleared} 间`, 29, 76);

  // 中：守夜人血条
  const b = game.boss;
  if (b && !b.dead) {
    ctx.textAlign = 'center';
    ctx.font = `600 12px ${SANS}`; ctx.fillStyle = act.sub;
    ctx.fillText(b.title, 610, 17);
    ctx.font = `700 23px ${SERIF}`; ctx.fillStyle = '#f3e3c7'; ctx.fillText(b.name, 610, 41);
    const bx = 430, by = 51, bw = 362, bh = 12;
    rr(ctx, bx, by, bw, bh, 5.5); ctx.fillStyle = 'rgba(5,11,10,.8)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,229,191,.2)'; ctx.lineWidth = 1.3; ctx.stroke();
    const ratio = clamp(b.hp / b.maxHp, 0, 1);
    if (ratio > 0) {
      const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      grad.addColorStop(0, b.phase === 2 ? '#d45845' : '#bf5d4f'); grad.addColorStop(1, '#f2ad62');
      ctx.save(); rr(ctx, bx, by, bw, bh, 5.5); ctx.clip(); ctx.fillStyle = grad; ctx.fillRect(bx, by, bw * ratio, bh); ctx.restore();
      ctx.fillStyle = 'rgba(255,241,209,.5)'; ctx.fillRect(bx + 4, by + 2, Math.max(0, bw * ratio - 8), 1.6);
    }
    ctx.strokeStyle = 'rgba(6,10,9,.85)'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(bx + bw / 2, by - 2); ctx.lineTo(bx + bw / 2, by + bh + 2); ctx.stroke();
    // 阶段标记放在血条右上方，给右侧资源栏留出完整的空间。
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,226,183,.62)'; ctx.font = `500 10px ${SANS}`;
    ctx.fillText(b.phase === 2 ? '第二阶段' : '守夜人', bx + bw - 4, by - 9);
    ctx.fillStyle = 'rgba(255,226,183,.75)'; ctx.font = `500 11px ${SANS}`;
    ctx.fillText(`${Math.max(0, Math.ceil(b.hp))} / ${b.maxHp}`, bx - 10, by + 10);
  }

  // 右上：资源
  const res = [['oil', game.run.oil, '灯油'], ['key', game.run.keys, '铜钥'], ['match', game.run.matches, '火柴']];
  let rx = 814;
  for (const [kind, val, lab] of res) {
    drawResIcon(ctx, kind, rx + 12, 33);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = `700 26px ${SERIF}`; ctx.fillStyle = '#f0dfc1'; ctx.fillText(String(val), rx + 31, 41);
    ctx.font = `500 11px ${SANS}`; ctx.fillStyle = 'rgba(228,209,177,.55)'; ctx.fillText(lab, rx + 32, 57);
    rx += 88;
  }

  // 右上角小地图
  const cw = 9, cg = 2, mx = W - 22 - (7 * cw + 6 * cg), my = 14;
  const typeCol = { start: '#8ebca6', combat: '#687e73', treasure: '#e5b15d', shop: '#b183af', boss: '#ed8263' };
  for (const r of game.floorData.rooms.values()) {
    const visible = r.visited || r.discovered;
    if (!visible) continue;
    const cx = mx + r.gx * (cw + cg), cy = my + r.gy * (cw + cg);
    rr(ctx, cx, cy, cw, cw, 2.5);
    ctx.globalAlpha = r.visited ? .95 : .4; ctx.fillStyle = typeCol[r.type] || '#5a6c65'; ctx.fill();
    if (r.visited) { ctx.strokeStyle = 'rgba(5,11,10,.6)'; ctx.lineWidth = 1.2; ctx.stroke(); }
    ctx.globalAlpha = 1;
    if (r.key === game.room.key) {
      ctx.strokeStyle = '#ffe6b4'; ctx.lineWidth = 2;
      const pad = 3 + Math.sin(time * 3.5) * 1.1;
      rr(ctx, cx - pad, cy - pad, cw + pad * 2, cw + pad * 2, 4); ctx.stroke();
    }
    if (r.type === 'boss' && !r.visited) { ctx.fillStyle = 'rgba(255,226,187,.7)'; ctx.beginPath(); ctx.arc(cx + cw / 2, cy + cw / 2, 1.5, 0, TAU); ctx.fill(); }
  }

  // 左下：灯焰
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.font = `500 11px ${SANS}`; ctx.fillStyle = 'rgba(230,210,174,.53)'; ctx.fillText('灯焰', 30, 658);
  const maxHp = game.stats.maxHp, hx0 = 34, hxStep = 28, hy = 688;
  for (let i = 0; i < maxHp; i++) {
    if (i < game.player.hp) drawLantern(ctx, hx0 + i * hxStep, hy, time, .25, .66);
    else {
      ctx.save(); ctx.globalAlpha = .28; ctx.strokeStyle = '#d9c297'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(hx0 + i * hxStep, hy + 1, 7.5, 9.5, 0, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hx0 + i * hxStep, hy - 12); ctx.quadraticCurveTo(hx0 + i * hxStep + 6, hy - 5, hx0 + i * hxStep, hy - 1); ctx.stroke(); ctx.restore();
    }
  }
  // 闪避冷却
  const dx0 = hx0 + maxHp * hxStep + 16;
  ctx.font = `500 11px ${SANS}`; ctx.fillStyle = 'rgba(230,210,174,.53)'; ctx.fillText(game.touchMode ? '闪避' : '闪避 · 空格', dx0, 658);
  rr(ctx, dx0, 681, 108, 7, 3.5); ctx.fillStyle = 'rgba(5,11,10,.7)'; ctx.fill();
  const cdRatio = game.stats.dashCooldown > 0 ? clamp(1 - game.player.dash.cd / game.stats.dashCooldown, 0, 1) : 1;
  rr(ctx, dx0, 681, Math.max(2, 108 * cdRatio), 7, 3.5);
  ctx.fillStyle = cdRatio >= 1 ? '#e8b563' : '#7fa898'; ctx.fill();
  if (game.player.shieldCharges > 0) {
    ctx.beginPath(); ctx.arc(dx0 + 118, 685, 5, 0, TAU); ctx.fillStyle = '#e3c38e'; ctx.fill();
    ctx.fillStyle = 'rgba(230,210,174,.53)'; ctx.font = `500 11px ${SANS}`; ctx.fillText('护', dx0 + 128, 689);
  }

  // 残物
  const itemsX = Math.max(330, dx0 + 164);
  ctx.font = `500 11px ${SANS}`; ctx.fillStyle = 'rgba(230,210,174,.53)'; ctx.fillText('残物', itemsX, 658);
  if (game.items.length === 0) {
    ctx.font = `500 13px ${SERIF}`; ctx.fillStyle = 'rgba(227,214,189,.34)'; ctx.fillText('还空着手', itemsX, 688);
  } else {
    for (let i = 0; i < game.items.length; i++) {
      const it = ITEM_BY_ID[game.items[i]];
      const cx = itemsX + 15 + i * 31, cy = 688;
      ctx.beginPath(); ctx.arc(cx, cy, 15, 0, TAU); ctx.fillStyle = 'rgba(5,11,10,.58)'; ctx.fill();
      ctx.strokeStyle = it.rarity === 'rare' ? 'rgba(242,191,106,.55)' : 'rgba(215,224,199,.18)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, 14, 0, TAU); ctx.clip(); drawItemIcon(ctx, it, cx, cy, 0.56); ctx.restore();
    }
  }
  // 操作提示
  if (!game.touchMode) {
    ctx.textAlign = 'right'; ctx.font = `500 12px ${SANS}`; ctx.fillStyle = 'rgba(233,218,186,.48)';
    ctx.fillText('WASD 移动 · 鼠标 光屑 · 空格 闪避', W - 24, 669);
    ctx.fillText('E 拾取 · F 火柴 · Esc 暂停', W - 24, 689);
  }
  ctx.restore();
}
