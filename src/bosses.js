// 三位守夜人：长脚更夫、锈帷绣娘、无面守夜人。所有招式均有先兆。
import { BOSSES, ARENA, CX, CY } from './data.js';
import { TAU, clamp } from './art-core.js';
import { eshot, fan, ring, freeSpotNear } from './enemies.js';

const PA = 11;
function distB(b, p) { return Math.hypot(p.x - b.x, p.y - b.y); }
function aimBoss(b, p) {
  const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1;
  b.aimX = dx / d; b.aimY = dy / d;
  return Math.atan2(dy, dx);
}
function enterIdle(b, t = .6) {
  b.state = 'idle'; b.thinkT = t; b.stateT = 0; b.windupTotal = 0; b.attackKind = '';
}
function beginWindup(b, kind, time) {
  b.state = 'windup'; b.stateT = time; b.windupTotal = time; b.attackKind = kind;
}
function drift(g, b, tx, ty, dt, speed, stop = 8) {
  const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1;
  if (d > stop) g.moveEntity(b, dx / d * speed * dt, dy / d * speed * dt, b.r * 0.75);
}
function orbitDrift(g, b, p, dt, speed, radiusX, radiusY) {
  b.orbitAngle += b.orbitDir * dt * (b.phase === 2 ? .52 : .33);
  const tx = p.x + Math.cos(b.orbitAngle) * radiusX, ty = p.y + Math.sin(b.orbitAngle) * radiusY;
  drift(g, b, tx, ty, dt, speed, 6);
}

function startRoar(g, b, message) {
  b.nextPhase = b.phase + 1;
  b.state = 'roar'; b.attackKind = 'roar';
  const t = b.type === 'bellman' ? 1.0 : b.type === 'stitcher' ? 1.05 : 1.2;
  b.stateT = t; b.windupTotal = t; b.flash = .45;
  g.eshots.length = 0; g.beams.length = 0; g.lanes.length = 0; g.shockwaves.length = 0;
  g.shake = Math.max(g.shake, 12); g.flash = Math.max(g.flash, .55);
  g.fx.ring(b.x, b.y, '#f4c179', b.r + 22, 130, 7);
  g.fx.burst(b.x, b.y - 10, '#f4cd8c', 30, 260, 4.5);
  g.audio.play('roar');
  g.toast(message, 2.9);
}
function endRoar(g, b) {
  b.phase = b.nextPhase || b.phase + 1;
  b.queueIdx = 0;
  enterIdle(b, .6);
  g.fx.ring(b.x, b.y, '#ffd289', b.r + 16, 80, 4.5);
  g.shake = Math.max(g.shake, 7);
}

// ───────────── 长脚更夫 ─────────────
function startBellmanAttack(g, b, toP) {
  const queue = b.phase === 2 ? ['charge', 'bells', 'charge', 'bells'] : ['charge', 'bells', 'bells'];
  const kind = queue[b.queueIdx % queue.length]; b.queueIdx++;
  b.aimAngle = toP;
  if (kind === 'charge') {
    b.chargeAngle = toP;
    beginWindup(b, 'charge', b.phase === 2 ? .8 : .95);
  } else {
    beginWindup(b, 'bells', b.phase === 2 ? .68 : .86);
  }
}
function releaseBellman(g, b, toP) {
  if (b.attackKind === 'charge') {
    b.state = 'charge'; b.stateT = b.phase === 2 ? .67 : .76;
    const sp = b.phase === 2 ? 640 : 540;
    b.vx = Math.cos(b.chargeAngle) * sp; b.vy = Math.sin(b.chargeAngle) * sp;
    g.audio.play('charge');
  } else {
    b.state = 'bells'; b.stateT = b.phase === 2 ? 1.55 : 1.2;
    b.waveCount = b.phase === 2 ? 4 : 3; b.waveGap = .32; b.nextWave = .02;
    b.waveAng = g.rng.range(0, TAU);
  }
}
function updateBellman(g, b, dt, toP) {
  b.thinkT = (b.thinkT || 0);
  if (b.state === 'idle') {
    b.thinkT -= dt;
    if (distB(b, g.player) > 155) drift(g, b, g.player.x, g.player.y, dt, b.phase === 2 ? 82 : 64, 140);
    if (b.thinkT <= 0) startBellmanAttack(g, b, toP);
    return;
  }
  if (b.state === 'windup') {
    b.stateT -= dt;
    if (b.stateT <= 0) releaseBellman(g, b, toP);
    return;
  }
  if (b.state === 'charge') {
    b.stateT -= dt;
    const want = Math.hypot(b.vx, b.vy) * dt;
    const bx = b.x, by = b.y;
    g.moveEntity(b, b.vx * dt, b.vy * dt, b.r * .72);
    const moved = Math.hypot(b.x - bx, b.y - by);
    if (g.rng.chance(dt * 58)) g.fx.spawn(b.x + g.rng.range(-12, 12), b.y + b.r * .55, { type: 'dash', vx: -b.vx * .4, vy: -b.vy * .4, color: 'rgba(240,196,126,.5)', size: 2.2, life: .26 });
    if (b.stateT <= 0 || moved < want * .36) {
      if (moved < want * .36) { g.shake = Math.max(g.shake, 8); g.fx.burst(b.x, b.y + 16, '#c8ad80', 12, 160, 3.2); }
      g.fx.ring(b.x, b.y + 10, '#e5bd7e', b.r + 6, 55, 3);
      enterIdle(b, .64);
    }
    return;
  }
  if (b.state === 'bells') {
    b.stateT -= dt; b.nextWave -= dt;
    if (b.waveCount > 0 && b.nextWave <= 0) {
      const count = b.phase === 2 ? 14 : 12, sp = b.phase === 2 ? 192 : 174;
      ring(g, b.x, b.y - 8, count, sp, { shape: 'blob', color: '#ffbf70', r: 7, life: 4.2, spin: 2.2 }, b.waveAng);
      g.fx.ring(b.x, b.y, '#ffcf8a', 38, 70, 4.5);
      g.audio.play('bell');
      b.waveAng += .25; b.waveCount--; b.nextWave = b.waveGap;
    }
    if (b.stateT <= 0) enterIdle(b, .58);
  }
}

// ───────────── 锈帷绣娘 ─────────────
function addLane(g, orientation, coord, width, strike) {
  const x0 = ARENA.x + 4, x1 = ARENA.x + ARENA.w - 4, y0 = ARENA.y + 4, y1 = ARENA.y + ARENA.h - 4;
  if (orientation === 'h') {
    const y = clamp(coord, y0 + 42, y1 - 42);
    g.lanes.push({ id: g.nextId++, x1: x0, y1: y, x2: x1, y2: y, width, phase: 'warn', timer: strike, strike });
  } else {
    const x = clamp(coord, x0 + 42, x1 - 42);
    g.lanes.push({ id: g.nextId++, x1: x, y1: y0, x2: x, y2: y1, width, phase: 'warn', timer: strike, strike });
  }
}
function addStitchLanes(g, b, toP) {
  const p = g.player;
  const y1 = p.y;
  addLane(g, 'h', y1, 54, 1.25);
  let y2 = y1 + (y1 < CY ? 146 : -146);
  addLane(g, 'h', y2, 54, 1.44);
  addLane(g, 'v', p.x, 54, 1.58);
  if (b.phase === 2) {
    let x2 = p.x + (p.x < CX ? 150 : -150);
    addLane(g, 'v', x2, 54, 1.78);
  }
  g.audio.play('thread');
  g.fx.ring(b.x, b.y, '#e9b98b', 32, 60, 3.5);
}
function startStitcherAttack(g, b, toP) {
  const queue = b.phase === 2 ? ['fan', 'lanes', 'rings', 'homing', 'lanes', 'fan', 'rings'] : ['fan', 'lanes', 'rings'];
  const kind = queue[b.queueIdx % queue.length]; b.queueIdx++;
  if (kind === 'lanes') {
    addStitchLanes(g, b, toP);
    beginWindup(b, 'lanes', .34);
    g.audio.play('windup');
  } else if (kind === 'fan') {
    b.aimAngle = toP;
    beginWindup(b, 'fan', b.phase === 2 ? .7 : .85);
    g.audio.play('windup');
  } else if (kind === 'rings') {
    beginWindup(b, 'rings', b.phase === 2 ? .56 : .68);
    g.audio.play('windup');
  } else {
    beginWindup(b, 'homing', .72);
    g.audio.play('windup');
  }
}
function releaseStitcher(g, b, toP) {
  const kind = b.attackKind;
  if (kind === 'fan') {
    const count = b.phase === 2 ? 7 : 5, spread = b.phase === 2 ? .68 : .56;
    fan(g, b.x, b.y - 8, b.aimAngle, count, spread, b.phase === 2 ? 272 : 242, { shape: 'needle', color: '#efd0ac', r: 6, life: 3.7, spin: 0 });
    g.fx.burst(b.x + Math.cos(b.aimAngle) * 28, b.y - 6 + Math.sin(b.aimAngle) * 28, '#f0d1ac', 9, 140, 3);
    g.audio.play('thread');
  } else if (kind === 'rings') {
    const c = '#eac7a5';
    ring(g, b.x, b.y - 4, 12, 172, { shape: 'needle', color: c, r: 6, life: 4.3, spin: 0 }, g.rng.range(0, TAU));
    ring(g, b.x, b.y - 4, 12, 214, { shape: 'needle', color: '#f2d7b9', r: 6, life: 4.2, spin: 0 }, .26);
    if (b.phase === 2) ring(g, b.x, b.y - 4, 10, 248, { shape: 'needle', color: c, r: 6, life: 4, spin: 0 }, .12);
    g.fx.ring(b.x, b.y, '#efca9e', 46, 70, 4);
    g.audio.play('thread');
  } else if (kind === 'homing') {
    for (const off of [-.36, 0, .36]) eshot(g, b.x, b.y - 8, toP + off, 165, { shape: 'needle', color: '#ffd0aa', r: 7, life: 4.8, spin: 0, home: 1.55 });
    g.fx.burst(b.x, b.y - 12, '#ffd6b0', 12, 120, 3.5);
    g.audio.play('thread');
  } else if (kind === 'lanes') {
    g.fx.ring(b.x, b.y, '#f0bc84', b.r + 8, 54, 3.5);
  }
  enterIdle(b, b.phase === 2 ? .58 : .7);
}
function updateStitcher(g, b, dt, toP) {
  if (b.state === 'idle') {
    b.thinkT -= dt;
    orbitDrift(g, b, g.player, dt, b.phase === 2 ? 82 : 64, 225, 165);
    if (b.thinkT <= 0) startStitcherAttack(g, b, toP);
    return;
  }
  if (b.state === 'windup') {
    b.stateT -= dt;
    if (b.attackKind === 'fan') b.aimAngle = toP;
    if (b.stateT <= 0) releaseStitcher(g, b, toP);
  }
}

// ───────────── 无面守夜人 ─────────────
function spawnLamplighterBeams(g, b) {
  const p = g.player;
  const base = Math.atan2(p.y - b.y, p.x - b.x);
  const n = b.phase === 2 ? 4 : 2;
  const offs = n === 2 ? [-.46, .46] : [-.76, -.25, .25, .76];
  for (let i = 0; i < n; i++) {
    g.beams.push({
      id: g.nextId++, x: b.x, y: b.y - 8, ang: base + offs[i],
      width: b.phase === 2 ? 48 : 44, warn: .95, warnTotal: .95,
      age: 0, life: 0, lifeTotal: b.phase === 2 ? .62 : .52,
      color: '#ffd182', follow: 'boss', spin: (i % 2 ? -1 : 1) * (b.phase === 2 ? .56 : .42),
      hit: false,
    });
  }
  g.fx.ring(b.x, b.y, '#ffd08a', 36, 80, 5);
  g.audio.play('windup');
}
function startLamplighterAttack(g, b, toP) {
  const queue = b.phase === 2 ? ['spiral', 'beams', 'blink', 'rings', 'fan', 'beams', 'spiral'] : ['beams', 'rings', 'blink', 'fan'];
  const kind = queue[b.queueIdx % queue.length]; b.queueIdx++;
  if (kind === 'beams') {
    spawnLamplighterBeams(g, b);
    beginWindup(b, 'beams', .32);
  } else if (kind === 'rings') {
    beginWindup(b, 'rings', b.phase === 2 ? .6 : .74);
    g.audio.play('windup');
  } else if (kind === 'blink') {
    b.state = 'blink'; b.stateT = .5; b.windupTotal = .5; b.attackKind = 'blink';
    g.fx.ring(b.x, b.y, '#b7c5e8', 34, 55, 3.5);
    g.audio.play('blink');
  } else if (kind === 'fan') {
    b.aimAngle = toP;
    beginWindup(b, 'fan', b.phase === 2 ? .56 : .66);
    g.audio.play('windup');
  } else {
    b.spiralAng = toP; b.spiralTick = 0;
    b.state = 'spiral'; b.stateT = b.phase === 2 ? 2.4 : 1.9; b.attackKind = 'spiral'; b.windupTotal = 0;
    g.audio.play('spiral');
  }
}
function updateLamplighter(g, b, dt, toP) {
  if (b.state === 'idle') {
    b.thinkT -= dt;
    orbitDrift(g, b, g.player, dt, b.phase === 2 ? 76 : 58, 185, 150);
    if (b.thinkT <= 0) startLamplighterAttack(g, b, toP);
    return;
  }
  if (b.state === 'blink') {
    b.stateT -= dt; b.aimAngle = toP;
    if (b.stateT <= 0) {
      const spot = freeSpotNear(g, g.player.x, g.player.y, 270, b.r * .85);
      b.x = spot.x; b.y = spot.y;
      g.fx.ring(b.x, b.y, '#b7c5e8', 30, 70, 4);
      g.fx.burst(b.x, b.y - 8, '#a9bbdf', 16, 155, 4);
      b.aimAngle = Math.atan2(g.player.y - b.y, g.player.x - b.x);
      beginWindup(b, 'fan', b.phase === 2 ? .56 : .66);
      g.audio.play('windup');
    }
    return;
  }
  if (b.state === 'windup') {
    b.stateT -= dt;
    if (b.attackKind === 'fan') b.aimAngle = toP;
    if (b.stateT <= 0) {
      if (b.attackKind === 'fan') {
        const count = b.phase === 2 ? 7 : 5, spread = b.phase === 2 ? .56 : .43;
        fan(g, b.x, b.y - 8, b.aimAngle, count, spread, b.phase === 2 ? 290 : 255, { shape: 'flame', color: '#ffb061', r: 7, life: 4.2, spin: 2.2 });
        g.fx.burst(b.x + Math.cos(b.aimAngle) * 30, b.y - 8 + Math.sin(b.aimAngle) * 30, '#ffbd70', 10, 150, 3.4);
        g.audio.play('flame');
      } else if (b.attackKind === 'rings') {
        ring(g, b.x, b.y - 8, 14, b.phase === 2 ? 200 : 180, { shape: 'flame', color: '#ffb061', r: 7, life: 4.5, spin: 2.2 }, g.rng.range(0, TAU));
        ring(g, b.x, b.y - 8, 14, 140, { shape: 'flame', color: '#ffc27e', r: 7, life: 4.5, spin: 2.2 }, .22);
        if (b.phase === 2) ring(g, b.x, b.y - 8, 16, 228, { shape: 'flame', color: '#ffb061', r: 7, life: 4.4, spin: 2.2 }, .11);
        g.fx.ring(b.x, b.y, '#ffcf8a', 48, 75, 4.5);
        g.audio.play('flame');
      }
      enterIdle(b, b.phase === 2 ? .62 : .74);
    }
    return;
  }
  if (b.state === 'spiral') {
    b.stateT -= dt; b.spiralTick -= dt;
    while (b.spiralTick <= 0) {
      for (let i = 0; i < 3; i++) eshot(g, b.x, b.y - 8, b.spiralAng + i * TAU / 3, b.phase === 2 ? 202 : 188, { shape: 'flame', color: '#ffb061', r: 7, life: 4.6, spin: 2.2 });
      b.spiralAng += b.phase === 2 ? .185 : .17;
      b.spiralTick += b.phase === 2 ? .082 : .1;
      g.audio.play('tick');
    }
    if (b.stateT <= 0) enterIdle(b, .82);
  }
}

// ───────────── 公共入口 ─────────────
export function makeBoss(g) {
  const def = BOSSES[g.floor];
  const b = {
    id: 'boss', type: def.id, name: def.name, title: def.title,
    x: CX, y: CY - 8, r: def.r, hp: def.hp, maxHp: def.hp, phase: 1,
    state: 'intro', stateT: 2.4, windupTotal: 2.4, attackKind: '', thinkT: 0, queueIdx: 0,
    aimX: 0, aimY: 1, aimAngle: 0, chargeAngle: 0, flash: 0, dead: false,
    orbitAngle: g.rng.range(0, TAU), orbitDir: g.rng.chance(.5) ? 1 : -1,
    nextPhase: 2, vx: 0, vy: 0, waveCount: 0, waveAng: 0, waveGap: .32, nextWave: 0, spiralAng: 0, spiralTick: 0,
  };
  if (def.id === 'bellman') b.stateT = 2.3;
  if (def.id === 'stitcher') b.stateT = 2.2;
  if (def.id === 'lamplighter') b.stateT = 2.4;
  b.windupTotal = b.stateT;
  return b;
}

export function updateBoss(g, dt) {
  const b = g.boss;
  if (!b || b.dead) return;
  const p = g.player;
  b.flash = Math.max(0, b.flash - dt * 6.5);
  const toP = aimBoss(b, p);

  if (b.state === 'intro') {
    b.stateT -= dt;
    if (b.stateT <= 0) enterIdle(b, b.type === 'lamplighter' ? .85 : .65);
    return;
  }
  if (b.state === 'roar') {
    b.stateT -= dt;
    if (b.stateT <= 0) endRoar(g, b);
    return;
  }
  // 半血转阶段
  if (b.phase === 1 && b.hp <= b.maxHp * .5) {
    const msg = b.type === 'bellman' ? '梆子裂了。更夫的脚步快得像一场雨。'
      : b.type === 'stitcher' ? '最后一根红线绷紧，花房开始缝天。'
        : '它摘下了兜帽。兜帽里，是一盏更亮的灯。';
    startRoar(g, b, msg);
    return;
  }

  if (b.type === 'bellman') updateBellman(g, b, dt, toP);
  else if (b.type === 'stitcher') updateStitcher(g, b, dt, toP);
  else updateLamplighter(g, b, dt, toP);

  if (g.state === 'playing' && distB(b, p) < b.r * .58 + PA) g.damagePlayer(1, { source: 'boss', x: b.x, y: b.y });
}

export function damageBoss(g, b, dmg, src = {}) {
  if (!b || b.dead || g.boss !== b) return 0;
  dmg = Math.max(1, dmg);
  b.hp -= dmg; b.flash = .14;
  g.fx.text(b.x + g.rng.range(-16, 16), b.y - b.r - 6, String(Math.round(dmg)), '#ffe3b1', 19);
  if (g.rng.chance(.6)) g.fx.burst(b.x + g.rng.range(-20, 20), b.y + g.rng.range(-25, 10), '#e8c48b', 3, 90, 2.4);
  g.audio.play('hit');
  if (b.hp <= 0) { b.hp = 0; g.defeatBoss(b); }
  return dmg;
}
