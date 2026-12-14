// 房间静态背景（按房间缓存）、门、障碍物。
import { W, H, ARENA, CX, CY, ACTS, DOOR_HALF } from './data.js';
import { RNG } from './rng.js';
import { INK, PAPER, GOLD, TAU, rr, ellipse, line, fillStroke, shadow, glowDot, blob } from './art-core.js';

const OUTER = { x: 46, y: 48, w: 1188, h: 630, r: 34 };
const DOOR_ROT = { n: 0, e: Math.PI / 2, s: Math.PI, w: -Math.PI / 2 };

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(Math.min(255, Math.max(0, ((n >> 16) & 255) * f)));
  const g = Math.round(Math.min(255, Math.max(0, ((n >> 8) & 255) * f)));
  const b = Math.round(Math.min(255, Math.max(0, (n & 255) * f)));
  return `rgb(${r},${g},${b})`;
}

function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export function getRoomBackground(game, room) {
  if (!room.staticCanvas) room.staticCanvas = buildRoomBackground(game, room);
  return room.staticCanvas;
}

function buildRoomBackground(game, room) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  const act = ACTS[game.floor];
  const rng = new RNG(`${game.seed}:bg:${game.floor}:${room.key}`);
  x.lineJoin = 'round'; x.lineCap = 'round';

  // 最外层：比墙更深的墨色
  const bgGrad = x.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, act.wallLo); bgGrad.addColorStop(1, '#030808');
  x.fillStyle = bgGrad; x.fillRect(0, 0, W, H);

  // 外框墙
  x.save();
  rr(x, OUTER.x, OUTER.y, OUTER.w, OUTER.h, OUTER.r);
  x.fillStyle = act.wall; x.fill();
  x.strokeStyle = INK; x.lineWidth = 10; x.stroke();
  x.save(); x.clip();
  drawWallBand(x, act, game.floor, rng);
  x.restore();
  x.restore();

  // 地板
  x.save();
  rr(x, ARENA.x, ARENA.y, ARENA.w, ARENA.h, 14);
  x.fillStyle = act.floor; x.fill();
  x.save(); x.clip();
  if (game.floor === 0) drawTidemillFloor(x, act, rng, room, game);
  else if (game.floor === 1) drawConservatoryFloor(x, act, rng, room, game);
  else drawBurntHallFloor(x, act, rng, room, game);
  drawRoomMarkings(x, act, rng, room, game);
  // 地板的颗粒感
  for (let i = 0; i < 110; i++) {
    x.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.06)';
    x.beginPath(); x.arc(rng.range(ARENA.x, ARENA.x + ARENA.w), rng.range(ARENA.y, ARENA.y + ARENA.h), rng.range(0.6, 1.8), 0, TAU); x.fill();
  }
  // 内缘投影
  let g = x.createLinearGradient(0, ARENA.y, 0, ARENA.y + 64);
  g.addColorStop(0, 'rgba(2,7,7,.5)'); g.addColorStop(1, 'rgba(2,7,7,0)');
  x.fillStyle = g; x.fillRect(ARENA.x, ARENA.y, ARENA.w, 64);
  g = x.createLinearGradient(0, ARENA.y + ARENA.h, 0, ARENA.y + ARENA.h - 38);
  g.addColorStop(0, 'rgba(2,7,7,.32)'); g.addColorStop(1, 'rgba(2,7,7,0)');
  x.fillStyle = g; x.fillRect(ARENA.x, ARENA.y + ARENA.h - 38, ARENA.w, 38);
  g = x.createLinearGradient(ARENA.x, 0, ARENA.x + 56, 0);
  g.addColorStop(0, 'rgba(2,7,7,.42)'); g.addColorStop(1, 'rgba(2,7,7,0)');
  x.fillStyle = g; x.fillRect(ARENA.x, ARENA.y, 56, ARENA.h);
  g = x.createLinearGradient(ARENA.x + ARENA.w, 0, ARENA.x + ARENA.w - 56, 0);
  g.addColorStop(0, 'rgba(2,7,7,.42)'); g.addColorStop(1, 'rgba(2,7,7,0)');
  x.fillStyle = g; x.fillRect(ARENA.x + ARENA.w - 56, ARENA.y, 56, ARENA.h);
  x.restore();
  rr(x, ARENA.x, ARENA.y, ARENA.w, ARENA.h, 14);
  x.strokeStyle = INK; x.lineWidth = 5; x.stroke();
  rr(x, ARENA.x + 3, ARENA.y + 3, ARENA.w - 6, ARENA.h - 6, 12);
  x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 1.6; x.stroke();
  x.restore();

  // 墙带上的灯、管道、枯花等装饰
  x.save();
  x.beginPath(); x.roundRect(OUTER.x, OUTER.y, OUTER.w, OUTER.h, OUTER.r);
  x.roundRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h, 14);
  x.clip('evenodd');
  drawWallOrnaments(x, act, game.floor, rng);
  x.restore();

  // 外框内金线（被 HUD 渐变压住一部分，但仍是画面的一部分）
  rr(x, OUTER.x + 8, OUTER.y + 8, OUTER.w - 16, OUTER.h - 16, OUTER.r - 6);
  x.strokeStyle = 'rgba(232,190,120,.18)'; x.lineWidth = 1.5; x.stroke();
  return c;
}

function drawWallBand(x, act, fi, rng) {
  // 先铺一层竖向明暗，再画不同材质的墙带
  const g = x.createLinearGradient(0, OUTER.y, 0, OUTER.y + OUTER.h);
  g.addColorStop(0, 'rgba(255,255,255,.08)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.35)');
  x.fillStyle = g; x.fillRect(OUTER.x, OUTER.y, OUTER.w, OUTER.h);
  if (fi === 0) {
    // 井壁：大块湿砖
    for (let y = OUTER.y + 4, row = 0; y < OUTER.y + OUTER.h; y += 38, row++) {
      x.strokeStyle = 'rgba(5,18,17,.62)'; x.lineWidth = 3;
      x.beginPath(); x.moveTo(OUTER.x, y); x.lineTo(OUTER.x + OUTER.w, y); x.stroke();
      for (let xx = OUTER.x + (row % 2 ? 0 : 46) + rng.range(-12, 12); xx < OUTER.x + OUTER.w; xx += rng.range(84, 120)) {
        x.beginPath(); x.moveTo(xx, y); x.lineTo(xx, y + 38); x.stroke();
        if (rng.chance(0.25)) { x.fillStyle = rng.chance(.5) ? 'rgba(85,121,101,.26)' : 'rgba(0,0,0,.14)'; x.fillRect(xx + 4, y + 6, rng.range(18, 52), rng.range(8, 20)); }
      }
    }
    // 渍水向下流
    for (let i = 0; i < 18; i++) {
      const xx = rng.range(OUTER.x, OUTER.x + OUTER.w), yy = OUTER.y + rng.range(140, 620), len = rng.range(18, 70);
      x.strokeStyle = 'rgba(72,118,104,.22)'; x.lineWidth = rng.range(1, 3);
      x.beginPath(); x.moveTo(xx, yy); x.quadraticCurveTo(xx + rng.range(-5, 5), yy + len * .5, xx, yy + len); x.stroke();
    }
  } else if (fi === 1) {
    // 花房：暗红丝绒帷幔与木格
    for (let xx = OUTER.x, i = 0; xx < OUTER.x + OUTER.w; xx += 54, i++) {
      x.fillStyle = i % 2 ? 'rgba(84,42,44,.22)' : 'rgba(0,0,0,.12)'; x.fillRect(xx, OUTER.y, 54, OUTER.h);
      x.strokeStyle = 'rgba(12,6,8,.55)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(xx, OUTER.y); x.lineTo(xx, OUTER.y + OUTER.h); x.stroke();
      if (i % 3 === 0) { x.fillStyle = 'rgba(219,164,110,.28)'; x.beginPath(); x.arc(xx + 27, OUTER.y + 18, 2.4, 0, TAU); x.fill(); }
    }
    x.strokeStyle = 'rgba(214,158,121,.22)'; x.lineWidth = 2;
    for (let yy = OUTER.y + 152; yy < OUTER.y + OUTER.h; yy += 160) { x.beginPath(); x.moveTo(OUTER.x, yy); x.lineTo(OUTER.x + OUTER.w, yy); x.stroke(); }
  } else {
    // 燃尽之厅：灰砖与旧金箔
    for (let y = OUTER.y + 2, row = 0; y < OUTER.y + OUTER.h; y += 44, row++) {
      x.strokeStyle = 'rgba(4,3,10,.62)'; x.lineWidth = 3;
      x.beginPath(); x.moveTo(OUTER.x, y); x.lineTo(OUTER.x + OUTER.w, y); x.stroke();
      for (let xx = OUTER.x + (row % 2 ? 18 : 66) + rng.range(-20, 20); xx < OUTER.x + OUTER.w; xx += rng.range(110, 168)) {
        x.beginPath(); x.moveTo(xx, y); x.lineTo(xx, y + 44); x.stroke();
        if (rng.chance(.28)) {
          x.strokeStyle = 'rgba(228,177,100,.3)'; x.lineWidth = 1.6;
          x.beginPath(); x.moveTo(xx + 12, y + 9); x.lineTo(xx + 24, y + 20); x.lineTo(xx + 18, y + 31); x.stroke();
        }
      }
    }
    for (let i = 0; i < 12; i++) {
      x.fillStyle = 'rgba(5,4,12,.27)';
      x.beginPath(); x.ellipse(rng.range(OUTER.x, OUTER.x + OUTER.w), rng.range(OUTER.y, OUTER.y + OUTER.h), rng.range(20, 70), rng.range(8, 26), rng.range(-.6, .6), 0, TAU); x.fill();
    }
  }
  x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = 6;
  x.beginPath(); x.roundRect(OUTER.x, OUTER.y, OUTER.w, OUTER.h, OUTER.r); x.stroke();
}

function drawWallOrnaments(x, act, fi, rng) {
  if (fi === 0) {
    // 生锈管道沿墙顶爬行，垂着几盏不亮的灯
    for (let lane = 0; lane < 2; lane++) {
      const yy = OUTER.y + 24 + lane * 13;
      x.strokeStyle = lane ? 'rgba(117,159,140,.3)' : 'rgba(5,18,17,.8)'; x.lineWidth = lane ? 2 : 6;
      x.beginPath(); x.moveTo(OUTER.x + 70, yy);
      for (let xx = OUTER.x + 70; xx < OUTER.x + OUTER.w - 60; xx += 110) x.quadraticCurveTo(xx + 55, yy + (lane ? -8 : 7), xx + 110, yy);
      x.stroke();
    }
    for (let i = 0; i < 14; i++) {
      const xx = rng.range(OUTER.x + 106, OUTER.x + OUTER.w - 106);
      if (Math.abs(xx - CX) < 70) continue;
      const top = OUTER.y + 18;
      x.strokeStyle = 'rgba(9,22,20,.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(xx, top); x.lineTo(xx, top + rng.range(10, 24)); x.stroke();
    }
    // 墙脚的小水洼与水草
    for (let i = 0; i < 20; i++) {
      const xx = i % 2 ? ARENA.x + rng.range(8, 40) : ARENA.x + ARENA.w - rng.range(8, 40);
      const yy = ARENA.y + rng.range(26, ARENA.h - 26);
      x.strokeStyle = 'rgba(100,144,121,.25)'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(xx, yy); x.quadraticCurveTo(xx + rng.range(-9, 9), yy - 9, xx + rng.range(-12, 12), yy - 17); x.stroke();
    }
  } else if (fi === 1) {
    // 缠在墙的帷杆上的枯藤与线轴
    x.strokeStyle = 'rgba(16,10,12,.85)'; x.lineWidth = 5;
    for (const yy of [OUTER.y + 22, OUTER.y + OUTER.h - 20]) {
      x.beginPath(); x.moveTo(OUTER.x + 40, yy); x.lineTo(OUTER.x + OUTER.w - 40, yy); x.stroke();
    }
    for (let i = 0; i < 16; i++) {
      const yy = i % 2 ? OUTER.y + 30 : OUTER.y + OUTER.h - 28;
      const xx = OUTER.x + 150 + (i * 71) % 980;
      if (Math.abs(xx - CX) < 66) continue;
      x.strokeStyle = 'rgba(66,83,51,.7)'; x.lineWidth = rng.range(1.5, 3.3);
      x.beginPath(); x.moveTo(xx, yy); x.bezierCurveTo(xx + 20, yy + 22, xx + 5, yy + 38, xx + 24, yy + 56); x.stroke();
      x.fillStyle = i % 3 ? 'rgba(179,105,91,.5)' : 'rgba(222,161,104,.48)';
      x.beginPath(); x.ellipse(xx + 22, yy + 48, 5, 8, 0.5, 0, TAU); x.fill();
    }
  } else {
    // 金线星图、焦黑的告示、垂下来的纸页
    x.strokeStyle = 'rgba(225,177,102,.24)'; x.lineWidth = 1.5;
    for (let i = 0; i < 12; i++) {
      const xx = OUTER.x + 150 + (i * 83) % 950, yy = i % 2 ? OUTER.y + 16 : OUTER.y + OUTER.h - 17;
      x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx + 12, yy + (i % 2 ? 5 : -5)); x.lineTo(xx + 27, yy - (i % 2 ? 2 : 5)); x.stroke();
      if (i % 2 === 0) { x.beginPath(); x.arc(xx, yy, 2.4, 0, TAU); x.stroke(); }
    }
    for (let i = 0; i < 11; i++) {
      const xx = OUTER.x + 140 + (i * 97) % 960, yy = i % 2 ? OUTER.y + 12 : OUTER.y + 60;
      if (Math.abs(xx - CX) < 60) continue;
      x.save(); x.translate(xx, yy); x.rotate(rng.range(-0.25, 0.25));
      x.fillStyle = 'rgba(213,192,154,.33)'; x.fillRect(-10, 0, 20, 26);
      x.fillStyle = 'rgba(44,32,32,.55)'; x.fillRect(-7, 5, 14, 1.5); x.fillRect(-7, 10, 10, 1.5); x.fillRect(-7, 15, 12, 1.5);
      x.restore();
    }
  }
}

function drawTidemillFloor(x, act, rng, room, game) {
  // 湿漉漉的石板
  const cols = [act.floor, act.floorHi, act.floorLo, '#3e5c53', '#345049'];
  let y = ARENA.y - 12, row = 0;
  while (y < ARENA.y + ARENA.h) {
    const h = rng.range(52, 72);
    let xx = ARENA.x - rng.range(0, 88), col = 0;
    while (xx < ARENA.x + ARENA.w) {
      const w = rng.range(76, 126);
      x.beginPath(); x.roundRect(xx + 2.5, y + 2.5, w - 5, h - 5, 4);
      x.fillStyle = cols[rng.int(0, cols.length - 1)]; x.globalAlpha = rng.range(0.3, 0.72); x.fill(); x.globalAlpha = 1;
      x.strokeStyle = 'rgba(5,20,18,.38)'; x.lineWidth = 2.6; x.stroke();
      x.strokeStyle = 'rgba(176,212,190,.07)'; x.lineWidth = 1.2;
      x.beginPath(); x.moveTo(xx + 8, y + 8); x.lineTo(xx + w - 8, y + 8); x.stroke();
      if (rng.chance(0.28)) {
        const cx0 = xx + rng.range(18, w - 20), cy0 = y + rng.range(14, h - 14);
        x.strokeStyle = 'rgba(8,19,17,.35)'; x.lineWidth = 1.6;
        x.beginPath(); x.moveTo(cx0, cy0); x.lineTo(cx0 + rng.range(8, 18), cy0 + rng.range(-2, 8)); x.lineTo(cx0 + rng.range(16, 28), cy0 + rng.range(-7, 3)); x.stroke();
      }
      xx += w; col++;
    }
    y += h; row++;
  }
  // 积水
  for (let i = 0; i < 7; i++) {
    const px = rng.range(ARENA.x + 70, ARENA.x + ARENA.w - 70), py = rng.range(ARENA.y + 60, ARENA.y + ARENA.h - 60);
    const rx = rng.range(34, 84), ry = rx * rng.range(0.25, 0.42);
    if (Math.abs(px - CX) < 150 && Math.abs(py - CY) < 100) continue;
    x.fillStyle = 'rgba(83,134,124,.24)'; x.beginPath(); x.ellipse(px, py, rx, ry, rng.range(-.2, .2), 0, TAU); x.fill();
    x.strokeStyle = 'rgba(166,210,190,.25)'; x.lineWidth = 1.6; x.stroke();
    x.beginPath(); x.ellipse(px - rx * .15, py - ry * .1, rx * .55, ry * .46, 0, Math.PI * 1.05, Math.PI * 1.75); x.stroke();
    x.fillStyle = 'rgba(224,238,209,.35)'; x.beginPath(); x.arc(px + rx * .3, py - ry * .2, 1.8, 0, TAU); x.fill();
  }
  // 苔藓与碎石子
  for (let i = 0; i < 24; i++) {
    const px = rng.range(ARENA.x + 14, ARENA.x + ARENA.w - 14), py = rng.range(ARENA.y + 12, ARENA.y + ARENA.h - 12);
    x.fillStyle = 'rgba(92,126,78,.22)'; x.beginPath(); x.ellipse(px, py, rng.range(3, 9), rng.range(2, 5), rng.range(0, 3), 0, TAU); x.fill();
  }
  if (room.type === 'start') {
    // 井口的铁栅
    x.save(); x.translate(CX, CY + 12);
    x.fillStyle = 'rgba(8,19,18,.50)'; x.beginPath(); x.ellipse(0, 0, 108, 55, 0, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(149,177,152,.42)'; x.lineWidth = 3; x.stroke();
    x.beginPath(); x.ellipse(0, 0, 92, 44, 0, 0, TAU); x.stroke();
    x.strokeStyle = 'rgba(6,17,16,.70)'; x.lineWidth = 4;
    for (let i = -4; i <= 4; i++) { x.beginPath(); x.moveTo(i * 17, -Math.sqrt(1 - (i * 17 / 95) ** 2) * 42); x.lineTo(i * 17, Math.sqrt(1 - (i * 17 / 95) ** 2) * 42); x.stroke(); }
    x.beginPath(); x.moveTo(-88, 0); x.lineTo(88, 0); x.stroke();
    x.restore();
  }
}

function drawConservatoryFloor(x, act, rng, room, game) {
  // 长木板
  for (let y = ARENA.y, row = 0; y < ARENA.y + ARENA.h; y += 46, row++) {
    x.fillStyle = row % 2 ? 'rgba(20,10,9,.09)' : 'rgba(250,200,150,.035)'; x.fillRect(ARENA.x, y, ARENA.w, 46);
    x.strokeStyle = 'rgba(20,10,9,.36)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(ARENA.x, y); x.lineTo(ARENA.x + ARENA.w, y); x.stroke();
    x.strokeStyle = 'rgba(232,185,140,.08)'; x.lineWidth = 1; x.beginPath(); x.moveTo(ARENA.x, y + 3); x.lineTo(ARENA.x + ARENA.w, y + 3); x.stroke();
    for (let xx = ARENA.x + rng.range(30, 160); xx < ARENA.x + ARENA.w; xx += rng.range(120, 230)) {
      x.strokeStyle = 'rgba(18,9,8,.32)'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(xx, y); x.lineTo(xx, y + 46); x.stroke();
      x.fillStyle = 'rgba(16,9,8,.38)'; x.beginPath(); x.arc(xx + 10, y + 22, 2, 0, TAU); x.fill();
      if (rng.chance(.3)) { x.strokeStyle = 'rgba(15,8,7,.22)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(xx - 40, y + 22); x.quadraticCurveTo(xx - 15, y + 8, xx, y + 23); x.stroke(); }
    }
  }
  // 中央缝合圆毯
  x.save(); x.translate(CX, CY);
  x.fillStyle = 'rgba(88,38,39,.30)'; x.beginPath(); x.ellipse(0, 0, 252, 178, 0, 0, TAU); x.fill();
  x.strokeStyle = 'rgba(228,176,106,.30)'; x.lineWidth = 2.4; x.setLineDash([11, 9]); x.beginPath(); x.ellipse(0, 0, 252, 178, 0, 0, TAU); x.stroke();
  x.setLineDash([]); x.strokeStyle = 'rgba(34,16,17,.34)'; x.lineWidth = 2; x.beginPath(); x.ellipse(0, 0, 216, 152, 0, 0, TAU); x.stroke();
  for (let i = 0; i < 24; i++) {
    const a = i * TAU / 24;
    x.strokeStyle = 'rgba(228,176,106,.22)'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(Math.cos(a) * 230, Math.sin(a) * 162); x.lineTo(Math.cos(a) * 248, Math.sin(a) * 175); x.stroke();
  }
  // 一朵大花的刺绣
  for (let i = 0; i < 8; i++) {
    x.save(); x.rotate(i * TAU / 8);
    x.strokeStyle = 'rgba(222,160,113,.22)'; x.lineWidth = 2.2; x.beginPath(); x.ellipse(0, -83, 30, 65, 0, 0, TAU); x.stroke();
    x.restore();
  }
  x.strokeStyle = 'rgba(235,196,136,.32)'; x.lineWidth = 2.3; x.beginPath(); x.arc(0, 0, 27, 0, TAU); x.stroke();
  x.restore();
  // 散落的花瓣与线头
  const petalCols = ['rgba(184,103,89,.5)', 'rgba(217,144,92,.45)', 'rgba(120,69,76,.46)', 'rgba(230,188,138,.34)'];
  for (let i = 0; i < 34; i++) {
    const px = rng.range(ARENA.x + 20, ARENA.x + ARENA.w - 20), py = rng.range(ARENA.y + 20, ARENA.y + ARENA.h - 20);
    const rot = rng.range(0, TAU), sz = rng.range(3.5, 8);
    x.fillStyle = petalCols[rng.int(0, petalCols.length - 1)];
    x.beginPath(); x.ellipse(px, py, sz, sz * 0.46, rot, 0, TAU); x.fill();
    if (i % 4 === 0) { x.strokeStyle = 'rgba(38,23,24,.38)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 18, py - 8, px + 30, py + 6); x.stroke(); }
  }
  for (let i = 0; i < 5; i++) {
    const px = rng.range(ARENA.x + 80, ARENA.x + ARENA.w - 80), py = rng.range(ARENA.y + 80, ARENA.y + ARENA.h - 80);
    x.fillStyle = 'rgba(18,10,11,.35)'; x.beginPath(); x.ellipse(px, py, rng.range(14, 30), rng.range(6, 12), rng.range(0, 3), 0, TAU); x.fill();
  }
}

function drawBurntHallFloor(x, act, rng, room, game) {
  // 大块暗紫石板
  const cols = [act.floor, act.floorHi, act.floorLo, '#2b2540', '#38314f'];
  let y = ARENA.y - 20, row = 0;
  while (y < ARENA.y + ARENA.h) {
    const h = rng.range(60, 86);
    let xx = ARENA.x - rng.range(0, 120);
    while (xx < ARENA.x + ARENA.w) {
      const w = rng.range(96, 166);
      x.beginPath(); x.roundRect(xx + 2, y + 2, w - 4, h - 4, 3);
      x.fillStyle = cols[rng.int(0, cols.length - 1)]; x.globalAlpha = rng.range(.28, .68); x.fill(); x.globalAlpha = 1;
      x.strokeStyle = 'rgba(4,3,12,.42)'; x.lineWidth = 2.5; x.stroke();
      xx += w;
    }
    y += h; row++;
  }
  // 金红色的裂纹
  for (let i = 0; i < 9; i++) {
    let px = rng.range(ARENA.x + 40, ARENA.x + ARENA.w - 40), py = rng.range(ARENA.y + 40, ARENA.y + ARENA.h - 40);
    if (Math.abs(px - CX) < 130 && Math.abs(py - CY) < 80) continue;
    x.strokeStyle = 'rgba(226,170,100,.28)'; x.lineWidth = rng.range(1.4, 2.6);
    x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < 5; k++) { px += rng.range(-28, 28); py += rng.range(8, 26); x.lineTo(px, py); }
    x.stroke();
    x.fillStyle = 'rgba(255,210,140,.32)'; x.beginPath(); x.arc(px, py, 2.2, 0, TAU); x.fill();
  }
  // 中央大星盘刻痕
  x.save(); x.translate(CX, CY);
  x.strokeStyle = 'rgba(229,178,112,.16)'; x.lineWidth = 2;
  x.beginPath(); x.ellipse(0, 0, 240, 174, 0, 0, TAU); x.stroke();
  x.beginPath(); x.ellipse(0, 0, 186, 134, 0, 0, TAU); x.stroke();
  for (let i = 0; i < 24; i++) {
    const a = i * TAU / 24;
    x.beginPath(); x.moveTo(Math.cos(a) * 192, Math.sin(a) * 138); x.lineTo(Math.cos(a) * (i % 6 === 0 ? 234 : 216), Math.sin(a) * (i % 6 === 0 ? 171 : 156)); x.stroke();
  }
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; x.beginPath(); x.moveTo(Math.cos(a) * 36, Math.sin(a) * 26); x.lineTo(Math.cos(a) * 184, Math.sin(a) * 132); x.stroke(); }
  x.restore();
  // 灰烬堆与烧焦的纸片
  for (let i = 0; i < 14; i++) {
    const px = rng.range(ARENA.x + 30, ARENA.x + ARENA.w - 30), py = rng.range(ARENA.y + 30, ARENA.y + ARENA.h - 30);
    x.fillStyle = 'rgba(7,6,15,.33)'; x.beginPath(); x.ellipse(px, py, rng.range(12, 40), rng.range(4, 13), rng.range(-.4, .4), 0, TAU); x.fill();
    if (i % 3 === 0) {
      x.save(); x.translate(px + rng.range(-10, 10), py + rng.range(-10, 10)); x.rotate(rng.range(-1, 1));
      x.fillStyle = 'rgba(203,183,148,.27)'; x.fillRect(-12, -8, 24, 16);
      x.fillStyle = 'rgba(33,26,27,.42)'; x.fillRect(-8, -4, 16, 1.5); x.fillRect(-8, 0, 11, 1.5); x.fillRect(-8, 4, 14, 1.5);
      x.restore();
    }
  }
}

function drawRoomMarkings(x, act, rng, room, game) {
  if (room.type === 'boss') {
    // 守夜人的领地印记
    x.save(); x.translate(CX, CY);
    x.fillStyle = 'rgba(4,5,10,.22)'; x.beginPath(); x.ellipse(0, 0, 300, 206, 0, 0, TAU); x.fill();
    x.strokeStyle = rgba(act.accent, .28); x.lineWidth = 3;
    x.beginPath(); x.ellipse(0, 0, 268, 188, 0, 0, TAU); x.stroke();
    x.strokeStyle = rgba(act.accent, .16); x.lineWidth = 1.6;
    x.beginPath(); x.ellipse(0, 0, 238, 166, 0, 0, TAU); x.stroke();
    for (let i = 0; i < 28; i++) {
      const a = i * TAU / 28;
      const r1 = i % 7 === 0 ? 236 : 250;
      x.beginPath(); x.moveTo(Math.cos(a) * r1, Math.sin(a) * r1 * 0.7); x.lineTo(Math.cos(a) * 268, Math.sin(a) * 188); x.lineWidth = i % 7 === 0 ? 3 : 1.7; x.stroke();
    }
    for (let i = 0; i < 7; i++) {
      const a = i * TAU / 7; x.save(); x.translate(Math.cos(a) * 118, Math.sin(a) * 82); x.rotate(a);
      x.strokeStyle = rgba(act.accent, .22); x.lineWidth = 2.2; x.beginPath(); x.moveTo(0, -12); x.lineTo(9, 8); x.lineTo(-9, 8); x.closePath(); x.stroke(); x.restore();
    }
    x.restore();
  } else if (room.type === 'treasure') {
    x.save(); x.translate(CX, CY);
    x.strokeStyle = rgba(act.accent, .25); x.lineWidth = 2; x.setLineDash([5, 9]);
    x.beginPath(); x.ellipse(0, 0, 190, 116, 0, 0, TAU); x.stroke(); x.setLineDash([]);
    for (const sx of [-1, 1]) { x.save(); x.translate(sx * 72, 0); x.rotate(Math.PI / 4); x.strokeRect(-23, -23, 46, 46); x.restore(); }
    x.restore();
  } else if (room.type === 'shop') {
    x.save(); x.translate(CX, CY + 12);
    x.fillStyle = 'rgba(214,161,94,.07)'; x.beginPath(); x.ellipse(0, 0, 300, 150, 0, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(238,193,119,.28)'; x.lineWidth = 3; x.setLineDash([10, 8]); x.beginPath(); x.ellipse(0, 0, 300, 150, 0, 0, TAU); x.stroke(); x.setLineDash([]);
    x.strokeStyle = 'rgba(238,193,119,.14)'; x.lineWidth = 1.6; x.beginPath(); x.ellipse(0, 0, 272, 128, 0, 0, TAU); x.stroke();
    // 小摊的价签
    for (const px of [-150, 0, 150]) { x.save(); x.translate(px, -30); x.rotate(px < 0 ? -0.04 : px > 0 ? 0.05 : 0); x.strokeStyle = 'rgba(228,186,123,.26)'; x.lineWidth = 2; x.beginPath(); x.moveTo(-22, 10); x.lineTo(-27, -34); x.lineTo(27, -34); x.lineTo(22, 10); x.stroke(); x.restore(); }
    x.restore();
  }
  if (room.type === 'start') {
    x.save(); x.globalAlpha = 0.5; x.fillStyle = rgba(act.paper, .55);
    x.font = '600 20px "Songti SC", "STSong", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('提灯，别回头。', CX, ARENA.y + 44);
    x.strokeStyle = rgba(act.paper, .3); x.lineWidth = 1.5; x.beginPath(); x.moveTo(CX - 92, ARENA.y + 58); x.lineTo(CX + 92, ARENA.y + 58); x.stroke();
    x.restore();
  }
}

export function drawDoors(ctx, game, time) {
  const room = game.room, act = ACTS[game.floor], open = room.cleared;
  for (const d of ['n', 'e', 's', 'w']) {
    if (!room.neighbors[d]) continue;
    const pos = d === 'n' ? [CX, ARENA.y] : d === 'e' ? [ARENA.x + ARENA.w, CY] : d === 's' ? [CX, ARENA.y + ARENA.h] : [ARENA.x, CY];
    ctx.save();
    ctx.translate(pos[0], pos[1]); ctx.rotate(DOOR_ROT[d]);
    // 门洞外框
    rr(ctx, -40, -46, 80, 60, 16);
    ctx.fillStyle = act.wallLo; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
    ctx.save();
    rr(ctx, -38, -44, 76, 56, 14); ctx.clip();
    if (open) {
      const g = ctx.createLinearGradient(0, -44, 0, 12);
      g.addColorStop(0, '#030707'); g.addColorStop(0.55, '#0d1a18'); g.addColorStop(1, shade(act.floor, 0.72));
      ctx.fillStyle = g; ctx.fillRect(-40, -46, 80, 62);
      // 下行的阶
      for (let i = 0; i < 5; i++) {
        const yy = -37 + i * 10;
        ctx.strokeStyle = `rgba(162,192,165,${0.10 + i * 0.035})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-30 + i * 2, yy); ctx.lineTo(30 - i * 2, yy); ctx.stroke();
      }
      // 门槛的暖光
      glowDot(ctx, 0, 8, 36, rgba(act.accent, .35), 0.9);
      ctx.fillStyle = rgba(act.accent, .72); ctx.fillRect(-30, 8, 60, 3.5);
      ctx.fillStyle = 'rgba(5,10,10,.9)'; ctx.fillRect(-34, -46, 6, 61); ctx.fillRect(28, -46, 6, 61);
      // 门框两角的金线
      ctx.strokeStyle = rgba(act.accent, .55); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-34, -20); ctx.lineTo(-34, -34); ctx.quadraticCurveTo(-34, -40, -27, -40); ctx.lineTo(-14, -40); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(34, -20); ctx.lineTo(34, -34); ctx.quadraticCurveTo(34, -40, 27, -40); ctx.lineTo(14, -40); ctx.stroke();
    } else {
      const g = ctx.createLinearGradient(0, -44, 0, 12);
      g.addColorStop(0, act.wallLo); g.addColorStop(1, act.wall);
      ctx.fillStyle = g; ctx.fillRect(-40, -46, 80, 62);
      // 铁栅
      for (const bx of [-22, -8, 8, 22]) {
        ctx.strokeStyle = '#070c0b'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(bx, -47); ctx.lineTo(bx, 12); ctx.stroke();
        ctx.strokeStyle = 'rgba(106,136,124,.37)'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(bx - 1.5, -46); ctx.lineTo(bx - 1.5, 8); ctx.stroke();
      }
      ctx.strokeStyle = '#070c0b'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-36, -16); ctx.lineTo(36, -16); ctx.stroke();
      ctx.strokeStyle = 'rgba(129,155,133,.35)'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-34, -19); ctx.lineTo(34, -19); ctx.stroke();
      // 铜锁
      ctx.lineWidth = 4; ctx.strokeStyle = '#b98c54'; ctx.beginPath(); ctx.arc(0, 0, 8.5, Math.PI, 0); ctx.stroke();
      rr(ctx, -11, -1, 22, 23, 4); fillStroke(ctx, '#3a3228', 3, '#c99a5c');
      ctx.fillStyle = '#f0b860'; ctx.beginPath(); ctx.arc(0, 8, 3.1, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f0b860'; ctx.fillRect(-1.2, 9, 2.4, 6);
      glowDot(ctx, 0, 8, 16, 'rgba(240,162,84,.5)', 0.75);
      ctx.fillStyle = 'rgba(231,199,142,.4)'; ctx.font = '11px "Songti SC", serif'; ctx.textAlign = 'center'; ctx.fillText('未 清', 0, 40);
    }
    ctx.restore();
    rr(ctx, -38, -44, 76, 56, 14); ctx.strokeStyle = open ? rgba(act.accent, .55) : 'rgba(5,10,9,.9)'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.restore();
  }
  // 开着的门的呼吸光（用较轻的叠加，不覆盖 HUD）
  if (open) {
    glowDot(ctx, CX, ARENA.y - 8, 60, rgba(act.accent, .09), 0.8);
    glowDot(ctx, CX, ARENA.y + ARENA.h + 8, 60, rgba(act.accent, .09), 0.8);
    glowDot(ctx, ARENA.x - 8, CY, 60, rgba(act.accent, .09), 0.8);
    glowDot(ctx, ARENA.x + ARENA.w + 8, CY, 60, rgba(act.accent, .09), 0.8);
  }
}

export function drawObstacle(ctx, o, act, time) {
  if (!o.alive) { drawRubble(ctx, o, act); return; }
  ctx.save(); ctx.translate(o.x, o.y);
  if (o.kind === 'pillar') drawPillar(ctx, o, act);
  else if (o.kind === 'urn') drawUrn(ctx, o, act);
  else drawThorns(ctx, o, act, time);
  ctx.restore();
}

function drawPillar(ctx, o, act) {
  shadow(ctx, 2, 22, 34, 11, 0.36);
  // 柱础
  rr(ctx, -30, 7, 60, 17, 6); fillStroke(ctx, shade(act.floorLo, 0.9), 3.4);
  rr(ctx, -25, 12, 50, 10, 4); fillStroke(ctx, shade(act.wallHi, 0.86), 2.4);
  // 柱身
  rr(ctx, -21, -62, 42, 74, 5); fillStroke(ctx, act.wallHi, 3.5);
  ctx.save(); rr(ctx, -21, -62, 42, 74, 5); ctx.clip();
  const g = ctx.createLinearGradient(-21, 0, 21, 0);
  g.addColorStop(0, 'rgba(0,0,0,.3)'); g.addColorStop(0.3, 'rgba(255,255,255,.11)'); g.addColorStop(0.55, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.34)');
  ctx.fillStyle = g; ctx.fillRect(-21, -62, 42, 74);
  // 砖缝
  ctx.strokeStyle = 'rgba(5,10,9,.38)'; ctx.lineWidth = 1.8;
  for (let i = 0; i < 4; i++) { const yy = -52 + i * 15; ctx.beginPath(); ctx.moveTo(-21, yy); ctx.lineTo(21, yy); ctx.stroke(); ctx.beginPath(); ctx.moveTo(i % 2 ? 5 : -6, yy); ctx.lineTo(i % 2 ? 5 : -6, yy + 15); ctx.stroke(); }
  ctx.restore();
  // 金铜箍与刻痕
  rr(ctx, -24, -55, 48, 9, 3); fillStroke(ctx, shade(act.accent, 0.82), 2.6);
  rr(ctx, -24, 0, 48, 11, 3); fillStroke(ctx, shade(act.accent, 0.68), 2.6);
  ctx.fillStyle = 'rgba(8,15,13,.54)';
  for (const dx of [-12, 0, 12]) ctx.fillRect(dx - 1.2, -52.5, 2.4, 5);
  // 柱头
  rr(ctx, -27, -81, 54, 17, 5); fillStroke(ctx, act.wallHi, 3.4);
  rr(ctx, -22, -88, 44, 10, 4); fillStroke(ctx, shade(act.wallHi, 1.2), 3.2);
  ctx.strokeStyle = 'rgba(4,8,8,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, -82); ctx.lineTo(10, -82); ctx.moveTo(0, -87); ctx.lineTo(0, -82); ctx.stroke();
  // 青苔与裂痕
  if (o.seed % 3 !== 0) {
    ctx.fillStyle = 'rgba(104,134,101,.36)';
    ctx.beginPath(); ctx.ellipse(-15, 12 + (o.seed % 7), 8, 4, -.4, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-19, -22, 4, 10, .1, 0, TAU); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(5,9,9,.6)'; ctx.lineWidth = 1.7;
  ctx.beginPath(); ctx.moveTo(9, -67); ctx.lineTo(6, -58); ctx.lineTo(12, -50); ctx.lineTo(9, -41); ctx.stroke();
  if (o.seed % 2 === 0) {
    ctx.fillStyle = rgba(act.accent, .65); ctx.beginPath();
    ctx.moveTo(0, -38); ctx.lineTo(5, -33); ctx.lineTo(0, -28); ctx.lineTo(-5, -33); ctx.closePath(); ctx.fill();
  }
}

function drawUrn(ctx, o, act) {
  shadow(ctx, 0, 19, 22, 7, 0.32);
  const palettes = [['#4e7167', '#89b1a0', '#2d4743'], ['#8b5444', '#c88e6c', '#553127'], ['#514961', '#897993', '#2a2436']];
  const [fill, hi, lo] = palettes[Math.min(2, Math.max(0, (o.urnAct ?? 0)))];
  ctx.beginPath();
  ctx.moveTo(-14, -22);
  ctx.bezierCurveTo(-25, -11, -23, 8, -12, 18);
  ctx.quadraticCurveTo(0, 25, 12, 18);
  ctx.bezierCurveTo(23, 8, 25, -11, 14, -22);
  ctx.closePath(); fillStroke(ctx, fill, 3.2);
  ctx.save(); ctx.clip();
  ctx.fillStyle = hi; ctx.globalAlpha = .35; ctx.beginPath(); ctx.ellipse(-9, -5, 6, 19, 0.08, 0, TAU); ctx.fill();
  ctx.fillStyle = lo; ctx.globalAlpha = .55; ctx.beginPath(); ctx.ellipse(13, 8, 12, 19, .2, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  // 彩绘环带
  ctx.strokeStyle = 'rgba(238,208,160,.42)'; ctx.lineWidth = 2.3;
  ctx.beginPath(); ctx.moveTo(-20, -11); ctx.quadraticCurveTo(0, -5, 20, -11); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-21, 5); ctx.quadraticCurveTo(0, 11, 21, 5); ctx.stroke();
  ctx.strokeStyle = 'rgba(235,199,140,.37)'; ctx.lineWidth = 1.8;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 7 - 3, -4); ctx.lineTo(i * 7 + 2, 0); ctx.lineTo(i * 7 - 2, 4); ctx.stroke(); }
  ctx.restore();
  ellipse(ctx, 0, -22, 14, 5.8, shade(fill, 1.3), 2.8);
  ellipse(ctx, 0, -23, 9.5, 3.4, '#0d1413', 1.8);
  // 裂纹
  ctx.beginPath(); ctx.moveTo(6, -19); ctx.lineTo(3, -10); ctx.lineTo(8, -4); ctx.lineTo(5, 5);
  ctx.strokeStyle = 'rgba(6,12,11,.6)'; ctx.lineWidth = 1.8; ctx.stroke();
  // 小把手
  ctx.beginPath(); ctx.arc(-22, -6, 7, Math.PI * .5, Math.PI * 1.5); ctx.strokeStyle = shade(fill, 1.3); ctx.lineWidth = 3.2; ctx.stroke();
  ctx.beginPath(); ctx.arc(22, -6, 7, -Math.PI * .5, Math.PI * .5); ctx.stroke();
}

function drawThorns(ctx, o, act, time) {
  ctx.save(); ctx.rotate(Math.sin(time * 1.2 + o.seed) * 0.035);
  shadow(ctx, 0, 12, 30, 9, 0.3);
  const dark = gameActDark(act);
  for (let i = 0; i < 14; i++) {
    const a = i * TAU / 14 + 0.15;
    const r0 = 12, r1 = 26 + (i % 3) * 5;
    ctx.save(); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(r0, -5); ctx.quadraticCurveTo(r0 + 9, -7, r1, 0); ctx.quadraticCurveTo(r0 + 8, 5, r0, 6); ctx.closePath();
    fillStroke(ctx, i % 3 === 0 ? '#704143' : dark, 2.2);
    ctx.restore();
  }
  for (let k = 0; k < 3; k++) {
    ctx.beginPath(); ctx.arc(0, 0, 9 + k * 5, k * 1.9, k * 1.9 + 4.2);
    ctx.strokeStyle = k % 2 ? '#7d9a7c' : '#172520'; ctx.lineWidth = 3; ctx.stroke();
  }
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + o.seed, px = Math.cos(a) * 9, py = Math.sin(a) * 8;
    ctx.fillStyle = '#b66c5e'; ctx.beginPath(); ctx.ellipse(px, py, 4.5, 3.2, a, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(30,12,13,.6)'; ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.restore();
}
function gameActDark(act) {
  return act === ACTS[0] ? '#1e352f' : act === ACTS[1] ? '#3b2528' : '#272339';
}

function drawRubble(ctx, o, act) {
  const rng = new RNG(o.seed || 3);
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const a = rng.range(0, TAU), r = rng.range(5, 24);
    ctx.save(); ctx.translate(Math.cos(a) * r, Math.sin(a) * r * .55 + 8); ctx.rotate(rng.range(0, TAU));
    ctx.fillStyle = act.floorHi; ctx.globalAlpha = .6; ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(7, -2); ctx.lineTo(3, 4); ctx.lineTo(-5, 3); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(5,13,12,.45)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
