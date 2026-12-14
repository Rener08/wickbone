// 残灯 WICKBONE · 无浏览器冒烟测试
// 运行：npm test
// 只依赖 Node 内置模块；不需要 --experimental 标志或额外的测试框架。

import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { generateFloor, ROOM_TARGETS } from '../src/world.js';
import { RNG, cleanSeed, makeSeed, hashString } from '../src/rng.js';
import { damageBoss } from '../src/bosses.js';
import {
  ARENA, CX, CY, DIRS, OPP, ITEMS, ITEM_BY_ID, BASE_STATS, LORE, STORY,
  pickItemIds,
} from '../src/data.js';

// ───────────────────────────── 测试环境 ─────────────────────────────
// Game._loadMeta/_saveMeta 会用这个最小 localStorage；测试安装后不再依赖浏览器。
const memory = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: k => (memory.has(k) ? memory.get(k) : null),
    setItem: (k, v) => { memory.set(k, String(v)); },
    removeItem: k => { memory.delete(k); },
    clear: () => memory.clear(),
  },
});

class FakeAudio {
  constructor() { this.events = []; }
  play(name) { this.events.push(String(name)); }
  unlock() {}
  isMuted() { return false; }
  toggleMute() { return false; }
}

let seq = 0;
function newGame(extra = {}) {
  seq++;
  return new Game({ audio: new FakeAudio(), storageKey: `wickbone.smoke.${seq}`, ...extra });
}

/** 新开一局，跳过开场故事，保证回到可操作的 playing 状态。 */
function fresh(seed = 'SMOKE') {
  const g = newGame();
  g.beginNewRun(seed);
  assert.equal(g.state, 'story', 'beginNewRun 应该进入开场故事');
  g.skipStory();
  assert.equal(g.state, 'playing', 'skipStory 应该进入第一层');
  return g;
}

function roomAt(g, type) {
  return [...g.floorData.rooms.values()].find(r => r.type === type);
}

function near(actual, expected, epsilon = 1e-6, message = '') {
  assert.ok(Math.abs(actual - expected) <= epsilon, `${message} 期望 ${expected}，实际 ${actual}`);
}

let checks = 0;
function test(name, fn) {
  try {
    fn();
    checks++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    console.error(`  ✗ ${name}`);
    throw err;
  }
}

// ───────────────────────────── 1. 种子与随机数 ─────────────────────────────
console.log('\n种子、随机数');

test('cleanSeed 清理、规范大小写，makeSeed 非空', () => {
  assert.equal(cleanSeed('  abc-123!! '), 'ABC123');
  assert.equal(cleanSeed('Test_Seed-01'), 'TESTSEED01');
  assert.ok(cleanSeed('').length >= 4);
  assert.ok(cleanSeed('???').length >= 4);
  assert.match(makeSeed(), /^[A-Z0-9]+$/);
  assert.equal(hashString('same'), hashString('same'));
  assert.notEqual(hashString('a'), hashString('b'));
});

test('RNG 对同一种子可复现，不同种子不同', () => {
  const a = new RNG('SEED:one');
  const b = new RNG('SEED:one');
  const c = new RNG('SEED:two');
  const xa = Array.from({ length: 12 }, () => a.next());
  const xb = Array.from({ length: 12 }, () => b.next());
  const xc = Array.from({ length: 12 }, () => c.next());
  assert.deepEqual(xa, xb);
  assert.notDeepEqual(xa, xc);
  for (const n of xa) assert.ok(n >= 0 && n < 1);
  const r = new RNG('TEST:ranges');
  for (let i = 0; i < 50; i++) {
    const v = r.range(-4, 7);
    assert.ok(v >= -4 && v < 7);
    const k = r.int(2, 5);
    assert.ok(Number.isInteger(k) && k >= 2 && k <= 5);
  }
  assert.deepEqual([...r.shuffle([1, 2, 3, 4])].sort(), [1, 2, 3, 4]);
});

// ───────────────────────────── 2. 程序化楼层 ─────────────────────────────
console.log('\n程序化楼层');

function floorShape(fd) {
  return JSON.stringify({
    index: fd.index, startKey: fd.startKey, bossKey: fd.bossKey,
    treasureKey: fd.treasureKey, shopKey: fd.shopKey, loreKey: fd.loreKey,
    order: fd.order, roomCount: fd.roomCount,
    rooms: [...fd.rooms.values()].map(r => ({
      key: r.key, gx: r.gx, gy: r.gy, type: r.type, depth: r.depth,
      neighbors: DIRS.map(d => r.neighbors[d] || ''),
      obstacles: r.obstacles.map(o => [o.kind, o.x, o.y, o.r, o.alive, o.solid]),
      spawns: r.spawns.map(s => [s.type, s.x, s.y, s.champion]),
      pedestals: r.pedestals.map(p => [p.itemId, p.x, p.y, p.price, p.active, p.kind]),
      chests: r.chests.map(c => [c.x, c.y, c.keyCost, c.opened]),
      hasLore: r.hasLore,
    })).sort((a, b) => a.key.localeCompare(b.key)),
  });
}

test('同种子同层确定性、不同种子不同', () => {
  for (const floor of [0, 1, 2]) {
    const a = floorShape(generateFloor(floor, 'SMOKESEED', new Set()));
    const b = floorShape(generateFloor(floor, 'SMOKESEED', new Set()));
    const c = floorShape(generateFloor(floor, 'OTHERSEED', new Set()));
    assert.equal(a, b, `第 ${floor} 层应可复现`);
    assert.notEqual(a, c, `不同种子在第 ${floor} 层应有不同地牢`);
  }
});

test('三层布局不变量：房间数、连通性、特殊房、敌人和障碍物', () => {
  for (const seed of ['SMOKESEED', 'ABC123', 'NIGHTWATCH']) {
    for (const floor of [0, 1, 2]) {
      const fd = generateFloor(floor, seed, new Set());
      assert.equal(fd.roomCount, ROOM_TARGETS[floor]);
      assert.equal(fd.rooms.size, fd.roomCount);
      assert.equal(fd.startKey, '3,3');
      assert.ok(fd.rooms.has(fd.startKey));
      assert.match(fd.loreKey || '', /^\d+,\d+$/);
      assert.ok(fd.rooms.has(fd.loreKey));
      assert.ok(fd.rooms.has(fd.bossKey));
      assert.ok(fd.rooms.has(fd.treasureKey));
      assert.ok(fd.rooms.has(fd.shopKey));

      const start = fd.rooms.get(fd.startKey);
      assert.equal(start.type, 'start');
      assert.equal(start.cleared, true);

      // 邻接对称、所有房间从起点可达、深度等于最短步数。
      const seen = new Map([[fd.startKey, 0]]);
      const queue = [fd.startKey];
      for (let i = 0; i < queue.length; i++) {
        const r = fd.rooms.get(queue[i]);
        for (const d of DIRS) {
          const k = r.neighbors[d];
          if (!k) continue;
          const n = fd.rooms.get(k);
          assert.ok(n, `${seed}/${floor}/${r.key}/${d} 指向不存在的房间`);
          const [dx, dy] = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] }[d];
          assert.equal(n.gx, r.gx + dx);
          assert.equal(n.gy, r.gy + dy);
          assert.equal(n.neighbors[OPP[d]], r.key);
          if (!seen.has(k)) { seen.set(k, seen.get(queue[i]) + 1); queue.push(k); }
        }
      }
      assert.equal(queue.length, fd.roomCount, '所有房间必须连通');
      for (const r of fd.rooms.values()) {
        assert.equal(r.depth, seen.get(r.key), `${r.key} 深度错`);
        for (const o of r.obstacles) {
          assert.ok(o.x > ARENA.x && o.x < ARENA.x + ARENA.w);
          assert.ok(o.y > ARENA.y && o.y < ARENA.y + ARENA.h);
        }
      }

      const types = [...fd.rooms.values()].reduce((acc, r) => {
        acc[r.type] = (acc[r.type] || 0) + 1; return acc;
      }, {});
      assert.equal(types.boss, 1);
      assert.equal(types.treasure, 1);
      assert.equal(types.shop, 1);

      const bossRoom = fd.rooms.get(fd.bossKey);
      assert.equal(bossRoom.type, 'boss');
      assert.equal(bossRoom.hasLore, false);
      const treasure = fd.rooms.get(fd.treasureKey);
      assert.equal(treasure.type, 'treasure');
      assert.equal(treasure.cleared, true);
      assert.equal(treasure.pedestals.length, 2);
      assert.ok(treasure.pedestals.every(p => p.active && p.price === 0 && p.kind === 'treasure'));
      assert.equal(new Set(treasure.pedestals.map(p => p.itemId)).size, 2);
      const shop = fd.rooms.get(fd.shopKey);
      assert.equal(shop.type, 'shop');
      assert.equal(shop.cleared, true);
      assert.equal(shop.pedestals.length, 3);
      assert.ok(shop.pedestals.every(p => p.active && p.price > 0 && p.kind === 'shop'));
      assert.equal(shop.chests.length, 1);
      assert.equal(shop.chests[0].keyCost, 1);

      const loreRooms = [...fd.rooms.values()].filter(r => r.hasLore);
      assert.equal(loreRooms.length, 1);
      assert.equal(loreRooms[0].key, fd.loreKey);
      assert.equal(loreRooms[0].type, 'combat');

      let combatCount = 0;
      for (const r of fd.rooms.values()) {
        if (r.type !== 'combat') continue;
        combatCount++;
        assert.equal(r.cleared, false);
        assert.ok(r.spawns.length >= 2 && r.spawns.length <= 5, `${r.key} 敌人数异常`);
        for (const sp of r.spawns) assert.ok(sp.type && sp.x > ARENA.x && sp.x < ARENA.x + ARENA.w);
      }
      assert.ok(combatCount >= 1);
      assert.equal(types.combat, combatCount);
    }
  }
});

test('pickItemIds 不重复、不抽已有残物', () => {
  const owned = new Set(ITEMS.slice(0, 10).map(i => i.id));
  const ids = pickItemIds(owned, 4, new RNG('TEST:picks'));
  assert.equal(ids.length, 4);
  assert.equal(new Set(ids).size, 4);
  for (const id of ids) {
    assert.ok(ITEM_BY_ID[id]);
    assert.ok(!owned.has(id));
  }
  const all = pickItemIds(new Set(ITEMS.map(i => i.id)), 3, new RNG('x'));
  assert.deepEqual(all, []);
});

// ───────────────────────────── 3. 故事与状态循环 ─────────────────────────────
console.log('\n故事与状态循环');

test('开场可前进、后退；最后一页进入第一层；skipStory 跳过序章', () => {
  const g = newGame();
  g.beginNewRun('Story-Test!');
  assert.equal(g.state, 'story');
  assert.equal(g.story.mode, 'opening');
  assert.equal(g.story.index, 0);
  assert.equal(g.story.pages, STORY.opening);
  g.storyPrev();
  assert.equal(g.story.index, 0, '第一页再后退应留在原页');
  g.storyNext();
  assert.equal(g.story.index, 1);
  g.storyPrev();
  assert.equal(g.story.index, 0);
  let guard = 0;
  while (g.state === 'story' && guard++ < 30) g.storyNext();
  assert.equal(g.state, 'playing');
  assert.equal(g.run.seed, 'STORYTEST');
  assert.equal(g.floor, 0);
  assert.equal(g.room.key, g.floorData.startKey);
  assert.equal(g.story, null);

  const skip = newGame();
  skip.beginNewRun('skip');
  skip.skipStory();
  assert.equal(skip.state, 'playing');
  assert.equal(skip.run.seed, 'SKIP');
  skip.skipStory();
  assert.equal(skip.state, 'playing', '非序章状态调用 skipStory 不应改变状态');
});

test('故事未结束时状态机冻结；skipStory 在楼层过渡时无效', () => {
  const g = newGame();
  g.beginNewRun('FREEZE');
  const t0 = g.run;
  g.update(0.05);
  assert.equal(g.state, 'story');
  assert.equal(g.run, null, '故事中不应创建一局 run');
  assert.equal(t0, null);
  g.skipStory();
  assert.equal(g.state, 'playing');
  // 在非 playing 状态直接调用 update 不应推进时间。
  g.pause();
  const t = g.run.time;
  g.update(0.05);
  assert.equal(g.run.time, t);
  g.resume();

  // 手工构造楼层过渡故事，确认 skipStory 被拒绝。
  g.story = { pages: STORY.floors[1] || [{ title: '过渡' }], index: 0, mode: 'floor', inRun: true, nextFloor: 1 };
  g.state = 'story';
  g.skipStory();
  assert.equal(g.state, 'story', 'skipStory 只能在开场故事使用');
});

test('从结局可打开帮助和档案并正确返回；toTitle 清空世界', () => {
  const g = fresh('ENDTEST');
  g.useStairs = undefined; // 此处不依赖楼层流程；直接构造结局态
  g.state = 'ending';
  g.overlayReturn = 'ending';
  g.run.won = true;
  g.openHelp();
  assert.equal(g.state, 'help');
  g.closeOverlay();
  assert.equal(g.state, 'ending');
  g.openArchive(null);
  assert.equal(g.state, 'archive');
  g.closeOverlay();
  assert.equal(g.state, 'ending');
  g.openHelp();
  g.openArchive(null);
  assert.equal(g.state, 'help', '已打开的浮层不应被另一个浮层覆盖');
  g.closeOverlay();
  assert.equal(g.state, 'ending');
  g.toTitle();
  assert.equal(g.state, 'title');
  assert.equal(g.run, null);
  assert.equal(g.room, null);
});

// ───────────────────────────── 4. 门与房间切换 ─────────────────────────────
console.log('\n门与房间');

test('在清空房间里走到门口会进入对应邻房', () => {
  let tested = 0;
  for (const dir of DIRS) {
    const g = fresh(`DOOR${dir}`);
    const targetKey = g.floorData.startKey && g.room.neighbors[dir];
    if (!targetKey) continue;
    g.doorCooldown = 0;
    g.moveInput.x = 0; g.moveInput.y = 0;
    const p = g.player;
    if (dir === 'n') { p.x = CX; p.y = ARENA.y + 40; }
    if (dir === 's') { p.x = CX; p.y = ARENA.y + ARENA.h - 40; }
    if (dir === 'e') { p.x = ARENA.x + ARENA.w - 40; p.y = CY; }
    if (dir === 'w') { p.x = ARENA.x + 40; p.y = CY; }
    const beforeKey = g.room.key;
    g.update(0.016);
    assert.equal(g.room.key, targetKey, `${dir} 方向门应进入 ${targetKey}`);
    assert.notEqual(g.room.key, beforeKey);
    assert.equal(g.room.visited, true);
    assert.ok(g.player.invuln > 0, '穿门后应获得短暂保护');
    tested++;
  }
  assert.ok(tested >= 1, '起点至少应有一个邻房');
});

test('进入战斗房会生成敌人，清空后给奖励且不重复计数', () => {
  const g = fresh('CLEARROOM');
  const combatRooms = [...g.floorData.rooms.values()].filter(r => r.type === 'combat');
  assert.ok(combatRooms.length >= 1);
  for (const room of combatRooms) {
    g.enterRoom(room.key);
    assert.equal(g.room, room);
    assert.equal(room.spawned, true);
    assert.equal(g.enemies.length, room.spawns.length);
    assert.ok(g.enemies.length >= 2, '战斗房至少有两个敌人');
    for (const e of g.enemies) e.dead = true;
    const clearedBefore = g.run.roomsCleared;
    g.update(0.016);
    assert.equal(room.cleared, true, `${room.key} 清空后应标记 cleared`);
    assert.equal(g.run.roomsCleared, clearedBefore + 1);
    assert.equal(g.enemies.length, 0);
    assert.equal(room.clearLooted, true);
    assert.ok(room.pickups.filter(p => p.type === 'oil').length >= 1, '清房后应有灯油');
    if (room.hasLore) {
      assert.equal(room.loreDropped, true);
      assert.ok(room.pickups.some(p => p.type === 'lore' && p.loreId), '故事房应产出残页');
    }
    g._checkCombatCleared();
    assert.equal(g.run.roomsCleared, clearedBefore + 1, '不应重复累计清房数');
  }
});

// ───────────────────────────── 5. 拾取、残页与持久化 ─────────────────────────────
console.log('\n拾取、残页与收藏');

function startLoreRoom(g) {
  const room = [...g.floorData.rooms.values()].find(r => r.hasLore);
  assert.ok(room, '应有带残页的战斗房');
  g.enterRoom(room.key);
  for (const e of g.enemies) e.dead = true;
  g.update(0.016);
  const pu = room.pickups.find(p => p.type === 'lore');
  assert.ok(pu && pu.loreId, '清空故事房应掉出残页');
  return { room, pu };
}

test('灯油、火柴、钥匙、治疗拾取正确并标记 gone；残页需主动阅读', () => {
  const g = fresh('PICKUP');
  g.player.invuln = 0;
  g.player.hp = 2;
  const run = g.run;
  const base = { oil: run.oil, keys: run.keys, matches: run.matches };
  for (const [type, field] of [['oil', 'oil'], ['key', 'keys'], ['match', 'matches']]) {
    const pu = { type, x: g.player.x, y: g.player.y };
    g.collectPickup(pu);
    assert.equal(pu.gone, true);
    assert.equal(run[field], base[field] + 1);
  }
  const heal = { type: 'heal', x: g.player.x, y: g.player.y };
  g.collectPickup(heal);
  assert.equal(heal.gone, true);
  assert.equal(g.player.hp, 3);
  g.player.hp = 1;
  g.player.hp = Math.min(g.stats.maxHp, g.player.hp + 1);
  assert.equal(g.player.hp, 2);

  const lore = { type: 'lore', loreId: LORE[0].id, x: g.player.x, y: g.player.y };
  g.collectPickup(lore);
  assert.equal(!!lore.gone, false, '走到残页上不应自动拾取，必须按 E 阅读');
  assert.equal(g.state, 'playing');

  // 更新时靠近可自动拾取的物品。
  g.room.obstacles = [];
  const before = g.run.oil;
  const drop = g._addPickup('oil', g.player.x, g.player.y);
  g.updatePickups();
  assert.equal(g.run.oil, before + 1);
  assert.equal(drop.gone, true);
  assert.ok(!g.room.pickups.includes(drop));
});

test('阅读残页进入档案、写入收藏，重开 Game 后仍能读到', () => {
  const g = fresh('LORE');
  const { pu } = startLoreRoom(g);
  const loreId = pu.loreId;
  g.player.x = pu.x;
  g.player.y = pu.y;
  const inter = g.findInteract();
  assert.ok(inter, '站在残页旁应有关键提示');
  assert.equal(inter.kind, 'lore');
  g.interact();
  assert.equal(g.state, 'archive');
  assert.equal(g.archive.loreId, loreId);
  assert.equal(g.foundLore.has(loreId), true);
  assert.equal(pu.gone, true);
  assert.equal(g.audio.events.includes('page'), true);
  const raw = globalThis.localStorage.getItem(g.storageKey);
  assert.ok(raw, '应写入 localStorage');
  assert.ok(JSON.parse(raw).foundLore.includes(loreId));

  g.closeOverlay();
  assert.equal(g.state, 'playing', '档案应回到阅读前的状态');
  const g2 = newGame({ storageKey: g.storageKey });
  assert.equal(g2.foundLore.has(loreId), true, '新实例应恢复已找到的残页');
  g2.openArchive(null);
  assert.equal(g2.state, 'archive');
  assert.equal(g2.archive.loreId, loreId);
  g2.setArchiveLore('not-a-real-lore');
  assert.equal(g2.archive.loreId, loreId, '无效档案 id 不应改变选择');
  g2.closeOverlay();
  assert.equal(g2.state, 'title');
});

// ───────────────────────────── 6. 残物与属性 ─────────────────────────────
console.log('\n残物与属性');

test('残物叠加、上限、重复拾取与无效 id', () => {
  const g = fresh('ITEMTEST');
  const d0 = g.stats.damage;
  assert.equal(g.addItem('forked_wick'), true);
  assert.equal(g.addItem('forked_wick'), false);
  assert.equal(g.addItem('__nope__'), false);
  assert.equal(g.stats.shotCount, 3);
  near(g.stats.damage, d0 * (1 - 0.12));
  near(g.stats.spreadDeg, BASE_STATS.spreadDeg * (1 + 5.5));
  g.fireShot();
  assert.equal(g.shots.length, 3, '三叉烛芯应一次发出三枚光屑');
  g.shots = [];

  assert.equal(g.addItem('moon_shard'), true);
  assert.equal(g.stats.pierce, 1);
  near(g.stats.projSpeed, BASE_STATS.projSpeed * 0.92);
  assert.equal(g.addItem('wax_guard'), true);
  assert.equal(g.stats.shield, 1);
  assert.equal(g.player.shieldCharges, 1);

  g.player.invuln = 0;
  const hpBefore = g.player.hp;
  assert.equal(g.damagePlayer(1, { source: 'test' }), false, '一层蜡护应吞掉本次伤害');
  assert.equal(g.player.hp, hpBefore);
  assert.equal(g.player.shieldCharges, 0);

  g.player.invuln = 0;
  assert.equal(g.damagePlayer(1, { source: 'test' }), true);
  assert.equal(g.player.hp, hpBefore - 1);

  assert.equal(g.addItem('palm_brazier'), true);
  assert.equal(g.stats.maxHp, BASE_STATS.maxHp + 1);
  assert.equal(g.player.hp, hpBefore, '上限提升时额外回复 1 点温度');
  assert.equal(g.addItem('hedgehog_yarn'), true);
  assert.equal(g.stats.orbits, 1);
  near(g.stats.moveSpeed, BASE_STATS.moveSpeed * 1.05);
  assert.equal(g.items.length, 5);
});

test('全部 17 件残物组合后数值为有限值并满足下限', () => {
  const g = fresh('ALLITEMS');
  for (const it of ITEMS) {
    const ok = g.addItem(it.id);
    if (!ok) assert.ok(g.items.includes(it.id), `${it.id} 应该可被拾取`);
  }
  assert.equal(g.items.length, ITEMS.length);
  const s = g.stats;
  for (const k of ['damage', 'fireRate', 'projSpeed', 'range', 'shotSize', 'moveSpeed', 'dashCooldown', 'maxHp']) {
    assert.ok(Number.isFinite(s[k]) && s[k] > 0, `${k} 应为正的有限值`);
  }
  assert.ok(s.damage >= 3 && s.fireRate >= 0.45 && s.projSpeed >= 180);
  assert.ok(s.shotCount >= 1 && Number.isInteger(s.shotCount));
  assert.ok(s.maxHp >= 1 && g.player.hp <= s.maxHp);
  g.fireShot();
  assert.equal(g.shots.length, s.shotCount);
  for (const shot of g.shots) assert.ok(Number.isFinite(shot.dmg));
});

test('残物低血量加成在 fireShot 中生效', () => {
  const g = fresh('RAGE');
  assert.equal(g.addItem('porcelain_heart'), true);
  g.player.hp = 1;
  g.shots = [];
  g.fireShot();
  near(g.shots[0].dmg, g.stats.damage * 1.35);
});

// ───────────────────────────── 7. 闪避、受击、死亡与暂停 ─────────────────────────────
console.log('\n闪避、受击与死亡');

test('闪避无敌、受击无敌、护盾下的死亡与重试流程', () => {
  const g = fresh('DASHTEST');
  g.doorCooldown = 99;
  g.moveInput.x = 1; g.moveInput.y = 0;
  g.player.invuln = 0;
  const x0 = g.player.x;
  assert.equal(g.tryDash(), true);
  assert.equal(g.tryDash(), false, '闪避冷却中不能再闪避');
  g.update(0.03);
  assert.ok(g.player.x > x0, '闪避应位移');
  assert.equal(g.player.dash.active, true);
  assert.equal(g.damagePlayer(1, { source: 'smoke' }), false, '闪避帧内无敌');
  g.moveInput.x = 0; g.moveInput.y = 0;
  for (let i = 0; i < 10; i++) g.update(0.03);
  assert.equal(g.player.dash.active, false);

  g.player.invuln = 0;
  const hpBefore = g.player.hp;
  assert.equal(g.damagePlayer(1, { source: 'smoke' }), true);
  assert.equal(g.player.hp, hpBefore - 1);
  assert.equal(g.damagePlayer(1, { source: 'smoke' }), false, '受击后应有无敌时间');

  g.player.invuln = 0;
  assert.equal(g.damagePlayer(1, { source: 'smoke' }), true);
  assert.equal(g.state, 'playing');
  g.player.invuln = 0;
  assert.equal(g.damagePlayer(1, { source: 'smoke-final' }), true);
  assert.equal(g.state, 'dead');
  assert.equal(g.player.hp, 0);
  assert.ok(g.death && g.death.source === 'smoke-final');
  assert.equal(g.death.seed, g.run.seed);
  assert.equal(g.run.won, false);

  // 死亡状态冻结时间。
  const t = g.run.time;
  g.update(0.05);
  assert.equal(g.run.time, t);
  g.openHelp();
  assert.equal(g.state, 'help');
  g.closeOverlay();
  assert.equal(g.state, 'dead');
  const oldSeed = g.run.seed;
  g.retryRun();
  assert.equal(g.state, 'playing');
  assert.equal(g.run.seed, oldSeed);
  assert.equal(g.floor, 0);
  assert.equal(g.player.hp, g.stats.maxHp);
  assert.equal(g.items.length, 0);

  g.pause();
  assert.equal(g.state, 'paused');
  const t2 = g.run.time;
  g.update(0.05);
  assert.equal(g.run.time, t2);
  g.resume();
  assert.equal(g.state, 'playing');
});

// ───────────────────────────── 8. 火柴 ─────────────────────────────
console.log('\n火柴');

test('火柴消耗、倒计时自伤与延迟爆炸', () => {
  const g = fresh('MATCHTEST');
  g.doorCooldown = 99;
  g.player.invuln = 0;
  const beforeMatches = g.run.matches;
  const beforeHp = g.player.hp;
  assert.ok(beforeMatches >= 1);
  assert.equal(g.useMatch(), true);
  assert.equal(g.run.matches, beforeMatches - 1);
  assert.equal(g.matchSticks.length, 1);
  assert.equal(g.player.hp, beforeHp, '放置后先点燃 1.15 秒');
  let guard = 0;
  while (g.matchSticks.length && guard++ < 120) g.update(0.02);
  assert.equal(g.matchSticks.length, 0);
  assert.equal(g.state, 'playing');
  assert.equal(g.player.hp, beforeHp - 1, '爆炸会伤到没有离开范围的自己');
  g.run.matches = 0;
  assert.equal(g.useMatch(), false);
  const countBefore = g.matchSticks.length;
  assert.equal(g.matchSticks.length, countBefore);
});

test('火柴爆炸会对范围内敌人造成伤害', () => {
  const g = fresh('MATCHHIT');
  const room = roomAt(g, 'combat');
  g.enterRoom(room.key);
  assert.ok(g.enemies.length >= 1);
  const e = g.enemies[0];
  g.player.invuln = 0;
  e.x = CX + 70; e.y = CY;
  g.player.x = CX - 70; g.player.y = CY;
  const hp0 = e.hp;
  assert.ok(Number.isFinite(hp0));
  g._explodeMatch({ x: e.x, y: e.y, radius: 92 });
  assert.ok(e.dead || e.hp < hp0, '敌人应受到爆炸伤害');
  assert.equal(g.player.hp, 3, '玩家距爆点 140，不应被 92 半径炸到');
});

// ───────────────────────────── 9. Boss、楼梯与结局 ─────────────────────────────
console.log('\nBoss、楼梯与结局');

test('击败守夜人掉奖励与楼梯；三层后可走到结局', () => {
  const g = fresh('NIGHTWALK');
  for (let f = 0; f < 3; f++) {
    assert.equal(g.state, 'playing');
    assert.equal(g.floor, f);
    g.enterRoom(g.floorData.bossKey);
    assert.equal(g.room.type, 'boss');
    assert.ok(g.boss, `第 ${f} 层应出现守夜人`);
    assert.equal(g.boss.dead, false);
    const before = g.run.roomsCleared;
    const result = damageBoss(g, g.boss, 999999, { player: true });
    assert.ok(result > 0);
    assert.equal(g.boss, null);
    assert.equal(g.room.cleared, true);
    assert.equal(g.run.roomsCleared, before + 1);
    const stairs = g.room.stairs;
    assert.ok(stairs, 'Boss 死后应出现楼梯');
    assert.equal(stairs.final, f === 2);
    const loot = g.room.pickups;
    for (const type of ['oil', 'heal', 'key', 'match']) {
      assert.ok(loot.some(p => p.type === type), `Boss 奖励应包含 ${type}`);
    }
    assert.ok(g.banner, 'Boss 击败后应有横幅');

    g.player.x = stairs.x;
    g.player.y = stairs.y;
    const inter = g.findInteract();
    assert.ok(inter);
    assert.equal(inter.kind, 'stairs');
    g.interact();
    assert.equal(g.state, 'story');
    let guard = 0;
    while (g.state === 'story' && guard++ < 40) g.storyNext();
    if (f < 2) {
      assert.equal(g.state, 'playing');
      assert.equal(g.floor, f + 1);
      assert.equal(g.run.floor, f + 1);
      assert.notEqual(g.floorData.startKey, null);
    } else {
      assert.equal(g.state, 'ending');
      assert.equal(g.run.won, true);
      assert.equal(g.floor, 2);
    }
  }

  // 结局下可以打开帮助和档案，随后回到结局。
  g.openHelp();
  assert.equal(g.state, 'help');
  g.closeOverlay();
  assert.equal(g.state, 'ending');
  g.openArchive(null);
  assert.equal(g.state, 'archive');
  g.closeOverlay();
  assert.equal(g.state, 'ending');
  g.toTitle();
  assert.equal(g.state, 'title');
});

// ───────────────────────────── 汇总 ─────────────────────────────
console.log(`\n全部通过：${checks} 项冒烟测试。`);
console.log('残灯仍亮着。');
