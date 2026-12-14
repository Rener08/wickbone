// 九种“残响”的 AI 与受击结算。敌人均由原创设定构成。
import { ENEMIES, ARENA, W, H } from './data.js';
import { TAU, clamp } from './art-core.js';

const PLAYER_R = 11;

function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
function aim(g, e) {
  const dx = g.player.x - e.x, dy = g.player.y - e.y, d = Math.hypot(dx, dy) || 1;
  e.aimX = dx / d; e.aimY = dy / d;
  return Math.atan2(dy, dx);
}
function beginWindup(e, total) {
  e.state = 'windup'; e.stateT = total; e.windupTotal = total; e.windup = total;
}
function eshot(g, x, y, angle, speed, opts = {}) {
  const life = opts.life || 4.2;
  g.eshots.push({
    id: g.nextId++, x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    r: opts.r || 6, shape: opts.shape || 'blob', color: opts.color || '#ff8f68',
    life, maxLife: life, dmg: opts.dmg || 1, rot: g.rng.range(0, TAU), spin: opts.spin ?? 2.4,
    seed: g.rng.int(1, 9999), dead: false,
  });
}
function fan(g, x, y, center, count, spread, speed, opts = {}) {
  for (let i = 0; i < count; i++) {
    const a = center + (count === 1 ? 0 : (i / (count - 1) - 0.5) * spread * 2);
    eshot(g, x, y, a, speed, opts);
  }
}
function ring(g, x, y, count, speed, opts = {}, offset = 0) {
  for (let i = 0; i < count; i++) eshot(g, x, y, offset + i * TAU / count, speed, opts);
}
function validSpot(g, x, y, r) {
  if (x < ARENA.x + 24 + r || x > ARENA.x + ARENA.w - 24 - r || y < ARENA.y + 24 + r || y > ARENA.y + ARENA.h - 24 - r) return false;
  for (const o of g.room.obstacles) if (o.alive && o.solid && Math.hypot(o.x - x, o.y - y) < o.r + r + 8) return false;
  return true;
}
function freeSpotNear(g, cx, cy, radius, r) {
  for (let i = 0; i < 22; i++) {
    const a = g.rng.range(0, TAU), d = radius + g.rng.range(-22, 28);
    const x = clamp(cx + Math.cos(a) * d, ARENA.x + 30 + r, ARENA.x + ARENA.w - 30 - r);
    const y = clamp(cy + Math.sin(a) * d, ARENA.y + 30 + r, ARENA.y + ARENA.h - 30 - r);
    if (validSpot(g, x, y, r)) return { x, y };
  }
  for (let i = 0; i < 18; i++) {
    const a = i * TAU / 18, x = cx + Math.cos(a) * radius, y = cy + Math.sin(a) * radius;
    if (validSpot(g, x, y, r)) return { x, y };
  }
  return { x: clamp(cx + radius, ARENA.x + 50, ARENA.x + ARENA.w - 50), y: clamp(cy, ARENA.y + 50, ARENA.y + ARENA.h - 50) };
}

export function makeEnemy(g, type, x, y, opts = {}) {
  const def = ENEMIES[type] || ENEMIES.inkling;
  const champion = !!opts.champion;
  const small = !!opts.small;
  const floor = g.floor || 0;
  const r = def.r * (champion ? 1.15 : 1) * (small ? 0.58 : 1);
  const hp = def.hp * (1 + floor * 0.36) * (champion ? 2.2 : 1) * (small ? 0.46 : 1);
  const e = {
    id: g.nextId++, type, name: def.name + (champion ? ' · 烛冠' : ''), champion, small,
    x, y, r, hp, maxHp: hp, speed: def.speed * (1 + floor * 0.055) * (champion ? 1.08 : 1),
    seed: g.rng.int(1, 99999), flash: 0, dead: false, state: 'idle', stateT: 0, windupTotal: 0,
    windup: 0, ang: 0, aimX: 0, aimY: 0, lunge: 0, roll: g.rng.range(0, TAU), teleporting: false, hidden: false,
    contactDmg: 1, atkCd: g.rng.range(0.9, 1.8), orbitDir: g.rng.chance(0.5) ? 1 : -1,
    orbitAngle: g.rng.range(0, TAU), orbitRadius: type === 'candle' ? 235 : type === 'glove' ? 215 : 170,
    atkAng: 0, vx: 0, vy: 0, hopCd: 0,
  };
  if (type === 'roller') {
    const a = Math.atan2(g.player.y - y, g.player.x - x);
    e.vx = Math.cos(a) * e.speed; e.vy = Math.sin(a) * e.speed; e.state = 'charge'; e.stateT = g.rng.range(1.0, 1.8);
  }
  if (type === 'bell') { e.contactDmg = 1; e.orbitRadius = 150; }
  return e;
}

export function spawnEnemy(g, type, x, y, opts = {}) {
  const e = makeEnemy(g, type, x, y, opts);
  g.enemies.push(e);
  g.fx.burst(e.x, e.y - e.r * 0.3, g.floor === 0 ? '#81b8a7' : g.floor === 1 ? '#d38b78' : '#ae9cd8', 9, 90, 3);
  return e;
}

export function updateEnemies(g, dt) {
  const p = g.player;
  if (!p) return;
  let deadCount = 0;
  for (const e of g.enemies) {
    if (e.dead) { deadCount++; continue; }
    e.flash = Math.max(0, e.flash - dt * 6.5);
    const toP = aim(g, e);
    if (e.state === 'windup') { e.stateT -= dt; e.windup = Math.max(0, e.stateT); }

    switch (e.type) {
      case 'inkling': updateInkling(g, e, dt, toP); break;
      case 'moth': updateMoth(g, e, dt, toP); break;
      case 'candle': updateCandle(g, e, dt, toP); break;
      case 'roller': updateRoller(g, e, dt, toP); break;
      case 'glove': updateGlove(g, e, dt, toP); break;
      case 'bloom': updateBloom(g, e, dt, toP); break;
      case 'wax': updateWax(g, e, dt, toP); break;
      case 'shade': updateShade(g, e, dt, toP); break;
      case 'bell': updateBell(g, e, dt, toP); break;
      default: walk(g, e, p.x, p.y, dt);
    }

    // 身体接触
    if (!e.dead && g.state === 'playing' && dist(e.x, e.y, p.x, p.y) < e.r * 0.72 + PLAYER_R) {
      g.damagePlayer(e.contactDmg || 1, { source: 'enemy', x: e.x, y: e.y });
    }
    if (e.windup > 0 && e.state !== 'windup') e.windup = 0;
    if (e.state !== 'vanish' && e.teleporting) e.teleporting = false;
  }
  if (deadCount) g.enemies = g.enemies.filter(e => !e.dead);
}

function walk(g, e, tx, ty, dt, mult = 1, stop = 0) {
  const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1;
  if (d > stop) g.moveEntity(e, dx / d * e.speed * mult * dt, dy / d * e.speed * mult * dt, e.r);
  return d;
}

function updateInkling(g, e, dt, toP) {
  if (e.state === 'windup') {
    if (e.stateT <= 0) {
      e.state = 'lunge'; e.stateT = 0.33; e.lunge = 0.33; e.windup = 0;
      e.vx = Math.cos(e.atkAng) * 430; e.vy = Math.sin(e.atkAng) * 430;
      g.fx.burst(e.x, e.y + e.r * 0.6, '#6d9891', 5, 60, 2.5);
    }
    return;
  }
  if (e.state === 'lunge') {
    e.stateT -= dt; e.lunge = Math.max(0, e.stateT);
    g.moveEntity(e, e.vx * dt, e.vy * dt, e.r);
    if (e.stateT <= 0) { e.state = 'idle'; e.lunge = 0; e.atkCd = g.rng.range(1.25, 2.0); }
    return;
  }
  e.atkCd -= dt;
  walk(g, e, g.player.x, g.player.y, dt, 1, 30);
  if (e.atkCd <= 0) {
    e.ang = toP; e.atkAng = toP; beginWindup(e, 0.43);
    g.fx.ring(e.x, e.y, '#8ab5ab', 12, 30, 3);
  }
}

function updateMoth(g, e, dt, toP) {
  if (e.state === 'windup') {
    if (e.stateT <= 0) {
      e.state = 'lunge'; e.stateT = 0.36; e.lunge = 0.36; e.windup = 0;
      e.vx = Math.cos(e.atkAng) * 540; e.vy = Math.sin(e.atkAng) * 540;
    }
    return;
  }
  if (e.state === 'lunge') {
    e.stateT -= dt; e.lunge = Math.max(0, e.stateT);
    g.moveEntity(e, e.vx * dt, e.vy * dt, e.r);
    if (e.stateT <= 0) { e.state = 'idle'; e.lunge = 0; e.atkCd = g.rng.range(1.5, 2.3); e.orbitAngle = Math.atan2(e.y - g.player.y, e.x - g.player.x); }
    return;
  }
  e.atkCd -= dt;
  e.orbitAngle += e.orbitDir * dt * 1.05;
  const tx = g.player.x + Math.cos(e.orbitAngle) * e.orbitRadius;
  const ty = g.player.y + Math.sin(e.orbitAngle) * e.orbitRadius * 0.8;
  walk(g, e, tx, ty, dt, 1, 4);
  e.ang = toP;
  if (e.atkCd <= 0) {
    e.ang = toP; e.atkAng = toP; beginWindup(e, 0.55);
  }
}

function updateCandle(g, e, dt, toP) {
  if (e.state === 'windup') {
    e.ang = toP;
    if (e.stateT <= 0) {
      e.state = 'idle'; e.windup = 0;
      fan(g, e.x, e.y - 5, toP, 3, 0.24, 235, { shape: 'flame', color: '#ffaf55', r: 7, life: 3.4 });
      g.fx.burst(e.x, e.y - 12, '#ffc06e', 6, 90, 3);
      e.atkCd = g.rng.range(2.0, 2.8);
    }
    return;
  }
  e.atkCd -= dt;
  e.orbitAngle += e.orbitDir * dt * 0.42;
  const tx = g.player.x + Math.cos(e.orbitAngle) * e.orbitRadius;
  const ty = g.player.y + Math.sin(e.orbitAngle) * e.orbitRadius * 0.8;
  walk(g, e, tx, ty, dt, 1, 6);
  e.ang = toP;
  if (e.atkCd <= 0) beginWindup(e, 0.68);
}

function updateRoller(g, e, dt) {
  if (e.state === 'windup') {
    if (e.stateT <= 0) {
      const a = Math.atan2(g.player.y - e.y, g.player.x - e.x);
      e.ang = a; e.state = 'charge'; e.stateT = g.rng.range(1.3, 2.1); e.windup = 0;
      e.vx = Math.cos(a) * e.speed * 1.08; e.vy = Math.sin(a) * e.speed * 1.08;
      g.fx.burst(e.x, e.y + e.r * 0.6, '#d99c8a', 6, 70, 2.5);
    }
    return;
  }
  // 滚线球：直线滚动，碰墙反弹，定时抬头再瞄准。
  e.stateT -= dt;
  let nx = e.x + e.vx * dt, ny = e.y + e.vy * dt;
  const left = ARENA.x + 22 + e.r, right = ARENA.x + ARENA.w - 22 - e.r, top = ARENA.y + 22 + e.r, bottom = ARENA.y + ARENA.h - 22 - e.r;
  if (nx < left || nx > right) { e.vx *= -1; nx = clamp(nx, left, right); g.fx.burst(nx, e.y, '#cfb18f', 4, 55, 2); }
  if (ny < top || ny > bottom) { e.vy *= -1; ny = clamp(ny, top, bottom); g.fx.burst(e.x, ny, '#cfb18f', 4, 55, 2); }
  e.x = nx; e.y = ny;
  e.roll += dt * 11 * (e.vx >= 0 ? 1 : -1);
  if (Math.random() < dt * 18) g.fx.spawn(e.x, e.y + e.r * .6, { type: 'dash', vx: -e.vx, vy: -e.vy, color: 'rgba(215,176,140,.5)', size: 1.5, life: .25, sizeStart: 1.5 });
  if (e.stateT <= 0) {
    beginWindup(e, 0.58); e.ang = Math.atan2(g.player.y - e.y, g.player.x - e.x);
    e.vx = 0; e.vy = 0;
  } else { e.ang = Math.atan2(e.vy, e.vx); }
}

function updateGlove(g, e, dt, toP) {
  if (e.state === 'windup') {
    if (e.stateT <= 0) {
      e.state = 'lunge'; e.stateT = 0.44; e.lunge = 0.44; e.windup = 0;
      e.vx = Math.cos(e.atkAng) * 500; e.vy = Math.sin(e.atkAng) * 500;
      g.fx.ring(e.x, e.y, '#e6b78c', 20, 40, 3);
    }
    return;
  }
  if (e.state === 'lunge') {
    e.stateT -= dt; e.lunge = Math.max(0, e.stateT);
    g.moveEntity(e, e.vx * dt, e.vy * dt, e.r);
    if (e.stateT <= 0) { e.state = 'idle'; e.lunge = 0; e.atkCd = g.rng.range(1.3, 2.0); e.orbitAngle = Math.atan2(e.y - g.player.y, e.x - g.player.x); }
    return;
  }
  e.atkCd -= dt;
  e.orbitAngle += e.orbitDir * dt * 0.64;
  const tx = g.player.x + Math.cos(e.orbitAngle) * e.orbitRadius;
  const ty = g.player.y + Math.sin(e.orbitAngle) * e.orbitRadius * 0.84;
  walk(g, e, tx, ty, dt, 1, 5);
  e.ang = toP;
  if (e.atkCd <= 0) { e.ang = toP; e.atkAng = toP; beginWindup(e, 0.55); }
}

function updateBloom(g, e, dt, toP) {
  e.ang = toP;
  if (e.state === 'windup') {
    if (e.stateT <= 0) {
      e.state = 'idle'; e.windup = 0;
      ring(g, e.x, e.y - 7, 8, 158, { shape: 'seed', color: '#e0d1a2', r: 6.5, life: 4.4, spin: 3.2 }, g.rng.range(0, TAU));
      g.fx.burst(e.x, e.y - 12, '#e6c572', 9, 85, 3);
      e.atkCd = g.rng.range(2.6, 3.4);
    }
    return;
  }
  e.atkCd -= dt;
  if (e.atkCd <= 0) beginWindup(e, 0.8);
}

function updateWax(g, e, dt, toP) {
  if (e.state === 'windup') {
    e.ang = toP;
    if (e.stateT <= 0) {
      e.state = 'idle'; e.windup = 0;
      fan(g, e.x, e.y - 4, toP, 4, 0.32, 192, { shape: 'blob', color: '#f0dfb4', r: 7, life: 4.2 });
      e.atkCd = g.rng.range(2.6, 3.5);
    }
    return;
  }
  e.atkCd -= dt;
  walk(g, e, g.player.x, g.player.y, dt, 1, e.small ? 24 : 150);
  e.ang = toP;
  if (!e.small && e.atkCd <= 0) beginWindup(e, 0.55);
}

function updateShade(g, e, dt, toP) {
  if (e.state === 'vanish') {
    e.teleporting = true; e.windup = Math.max(0, e.stateT);
    e.stateT -= dt;
    if (e.stateT <= 0) {
      const spot = freeSpotNear(g, g.player.x, g.player.y, 86, e.r);
      e.x = spot.x; e.y = spot.y; e.teleporting = false;
      e.ang = Math.atan2(g.player.y - e.y, g.player.x - e.x); e.atkAng = e.ang;
      beginWindup(e, 0.42);
      g.fx.ring(e.x, e.y, '#9fb6df', 16, 36, 3);
    }
    return;
  }
  if (e.state === 'windup') {
    e.ang = e.atkAng;
    if (e.stateT <= 0) {
      e.state = 'lunge'; e.stateT = 0.25; e.lunge = 0.25; e.windup = 0;
      e.vx = Math.cos(e.atkAng) * 455; e.vy = Math.sin(e.atkAng) * 455;
    }
    return;
  }
  if (e.state === 'lunge') {
    e.stateT -= dt; e.lunge = Math.max(0, e.stateT);
    g.moveEntity(e, e.vx * dt, e.vy * dt, e.r);
    if (e.stateT <= 0) { e.state = 'idle'; e.lunge = 0; e.atkCd = g.rng.range(1.6, 2.4); }
    return;
  }
  e.atkCd -= dt;
  walk(g, e, g.player.x, g.player.y, dt, 1, 150);
  e.ang = toP;
  if (e.atkCd <= 0) {
    e.state = 'vanish'; e.stateT = 0.68; e.windupTotal = 0.68; e.windup = 0.68; e.teleporting = true;
    g.fx.burst(e.x, e.y, '#55698d', 8, 70, 3);
  }
}

const BELL_ANGLES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
function updateBell(g, e, dt, toP) {
  if (e.state === 'windup') {
    if (e.stateT <= 0) {
      e.state = 'idle'; e.windup = 0;
      const base = g.rng.range(0, TAU);
      ring(g, e.x, e.y - 4, 12, 186, { shape: 'shard', color: '#e9cb86', r: 6.5, life: 4.6, spin: 4 }, base);
      g.fx.ring(e.x, e.y, '#efcf8a', 44, 110, 5);
      g.shake = Math.max(g.shake, 4);
      e.atkCd = g.rng.range(2.6, 3.3);
    }
    return;
  }
  e.atkCd -= dt;
  walk(g, e, g.player.x, g.player.y, dt, 1, 95);
  e.ang = toP;
  if (e.atkCd <= 0) beginWindup(e, 0.68);
}

// 受击 & 死亡：由子弹、环绕毛线和爆炸共同调用。
export function damageEnemy(g, e, dmg, src = {}) {
  if (!e || e.dead) return 0;
  dmg = Math.max(1, dmg);
  e.hp -= dmg; e.flash = 0.14;
  g.fx.text(e.x, e.y - e.r - 13, String(Math.round(dmg)), src.player ? '#ffe3b1' : '#ffd093', 17);
  if (g.stats.lifesteal > 0 && src.player && g.player) {
    // 守夜人的牙：击杀概率回血，在 killEnemy 中结算。
  }
  if (Math.random() < .7) g.fx.burst(src.x ?? e.x, src.y ?? e.y, e.champion ? '#f2c470' : '#d9b68d', 3, 90, 2.2);
  if (e.hp <= 0) { killEnemy(g, e, src); return dmg; }
  g.audio.play('hit');
  return dmg;
}

function killEnemy(g, e, src = {}) {
  if (e.dead) return;
  e.dead = true; e.hp = 0;
  g.kills++;
  g.audio.play('kill');
  g.fx.burst(e.x, e.y - 4, e.champion ? '#f4c574' : (e.type === 'shade' ? '#8fa3ca' : '#d6b38d'), e.champion ? 22 : 13, 190, 4.2);
  g.fx.ring(e.x, e.y, e.champion ? '#f3cb83' : '#d4c3a1', e.r + 8, 50, 3);
  if (e.champion) { g.shake = Math.max(g.shake, 7); g.flash = Math.max(g.flash, .22); }
  if (e.type === 'wax' && !e.small) {
    for (const sgn of [-1, 1]) {
      const a = g.rng.range(0, TAU), off = e.r * 0.75;
      const c = makeEnemy(g, 'wax', clamp(e.x + Math.cos(a) * off, ARENA.x + 30, ARENA.x + ARENA.w - 30), clamp(e.y + Math.sin(a) * off, ARENA.y + 30, ARENA.y + ARENA.h - 30), { small: true });
      c.state = 'idle'; c.atkCd = 99; c.small = true; c.r = e.r * 0.62; c.hp = c.maxHp = Math.max(8, e.maxHp * 0.26); c.speed = ENEMIES.wax.speed * 1.28; c.seed = e.seed + sgn;
      g.enemies.push(c);
    }
  }
  // 守夜人的牙：击杀时概率回 1 灯焰。
  if (g.stats.lifesteal > 0 && g.rng.chance(g.stats.lifesteal) && g.player.hp < g.stats.maxHp) {
    g.player.hp = Math.min(g.stats.maxHp, g.player.hp + 1);
    g.fx.text(g.player.x, g.player.y - 52, '+1 灯焰', '#b7e3c4', 16);
    g.fx.ring(g.player.x, g.player.y - 10, '#b7e3c4', 20, 50, 3);
  }
  if (src.by === 'match') {
    // 火柴击杀不给额外奖励，但也不会重复触发溢出异常。
  }
  g.dropFromEnemy(e);
}

// 供 Boss 小怪等外部调用：对全体残响造成伤害
export function damageAllEnemies(g, dmg, src = {}) {
  for (const e of g.enemies) if (!e.dead) damageEnemy(g, e, dmg, src);
}

export { eshot, fan, ring, freeSpotNear, validSpot };
