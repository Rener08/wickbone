import { ARENA, CX, CY, DIRS, DELTA, OPP, ACT_POOLS, pickItemIds } from './data.js';
import { RNG } from './rng.js';

export const GRID = 7;
export const ROOM_TARGETS = [9, 10, 11];
export const keyOf = (x, y) => `${x},${y}`;

const ENTRY_POINTS = [
  [ARENA.x + 88, CY],
  [ARENA.x + ARENA.w - 88, CY],
  [CX, ARENA.y + 88],
  [CX, ARENA.y + ARENA.h - 88],
  [CX, CY],
];
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

function obstacleTemplates() {
  const p = (kind, dx, dy) => ({
    kind, dx, dy, r: kind === 'pillar' ? 23 : kind === 'urn' ? 15 : 25,
  });
  return [
    () => [p('pillar', -235, -122), p('pillar', 235, -122), p('pillar', -235, 122), p('pillar', 235, 122)],
    () => [p('pillar', -172, 0), p('pillar', 172, 0), p('pillar', 0, -128), p('pillar', 0, 128)],
    () => [p('urn', -310, -130), p('urn', 310, -130), p('urn', -310, 130), p('urn', 310, 130), p('pillar', -148, 0), p('pillar', 148, 0)],
    () => [p('thorn', -212, -118), p('thorn', 212, -118), p('thorn', -212, 118), p('thorn', 212, 118), p('urn', -90, -152), p('urn', 90, -152)],
    () => [p('pillar', -284, -120), p('pillar', -284, 0), p('pillar', -284, 120), p('pillar', 284, -120), p('pillar', 284, 0), p('pillar', 284, 120)],
    () => [p('pillar', -245, -112), p('pillar', 245, 112), p('urn', -245, 112), p('urn', 245, -112)],
    () => [p('urn', -110, -94), p('urn', 110, -94), p('urn', -110, 94), p('urn', 110, 94), p('pillar', -308, 0), p('pillar', 308, 0)],
    () => [p('thorn', -132, -96), p('thorn', 132, 96), p('pillar', -300, -116), p('pillar', 300, 116)],
  ];
}

function validObstacles(list) {
  for (const o of list) {
    const x = CX + o.dx, y = CY + o.dy;
    if (x < ARENA.x + 64 || x > ARENA.x + ARENA.w - 64 || y < ARENA.y + 60 || y > ARENA.y + ARENA.h - 60) return false;
    for (const [ex, ey] of ENTRY_POINTS) {
      if (dist(x, y, ex, ey) < (o.kind === 'thorn' ? 78 : 92)) return false;
    }
  }
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      if (dist(CX + list[i].dx, CY + list[i].dy, CX + list[j].dx, CY + list[j].dy) < list[i].r + list[j].r + 42) return false;
    }
  }
  return true;
}

function makeObstacles(rng) {
  const templ = obstacleTemplates();
  for (let attempt = 0; attempt < 12; attempt++) {
    let raw;
    if (attempt < 9) {
      raw = rng.pick(templ)();
    } else {
      raw = [];
      const kinds = ['pillar', 'pillar', 'urn', 'urn', 'thorn'];
      for (let i = 0; i < 5; i++) {
        raw.push({ kind: rng.pick(kinds), dx: rng.range(-350, 350), dy: rng.range(-155, 155), r: rng.pick(kinds) === 'pillar' ? 23 : 15 });
      }
      raw.forEach(o => { o.r = o.kind === 'pillar' ? 23 : o.kind === 'urn' ? 15 : 25; });
    }
    if (!validObstacles(raw)) continue;
    return raw.map((o, i) => ({
      id: i, kind: o.kind, x: CX + o.dx, y: CY + o.dy, r: o.r,
      alive: true, solid: o.kind !== 'thorn', seed: rng.int(1, 9999),
    }));
  }
  return [];
}

function weightedEnemy(rng, pool) {
  const total = pool.reduce((s, p) => s + p[1], 0);
  let r = rng.next() * total;
  for (const [type, w] of pool) {
    r -= w;
    if (r <= 0) return type;
  }
  return pool[0][0];
}

function freeSpot(rng, obstacles, placed, margin = 104, entryClear = 120) {
  for (let attempt = 0; attempt < 220; attempt++) {
    const x = rng.range(ARENA.x + margin, ARENA.x + ARENA.w - margin);
    const y = rng.range(ARENA.y + margin * 0.85, ARENA.y + ARENA.h - margin * 0.85);
    let ok = true;
    for (const [ex, ey] of ENTRY_POINTS) {
      const need = (ex === CX && ey === CY) ? 155 : entryClear;
      if (dist(x, y, ex, ey) < need) { ok = false; break; }
    }
    if (!ok) continue;
    for (const ob of obstacles) {
      if (!ob.alive) continue;
      if (dist(x, y, ob.x, ob.y) < ob.r + 44) { ok = false; break; }
    }
    if (!ok) continue;
    for (const p of placed) {
      if (dist(x, y, p.x, p.y) < 88) { ok = false; break; }
    }
    if (ok) return { x, y };
  }
  // 极端保底：四个方向走廊中点，避开障碍物后再试一次。
  const fallback = [
    [CX - 320, CY - 150], [CX + 320, CY - 150], [CX - 320, CY + 150], [CX + 320, CY + 150],
    [CX, CY - 170], [CX, CY + 170],
  ];
  for (const [x, y] of fallback) {
    if (placed.every(p => dist(p.x, p.y, x, y) > 50)) return { x, y };
  }
  return { x: CX + rng.range(-250, 250), y: ARENA.y + 130 };
}

function addNeighbors(rooms) {
  for (const room of rooms.values()) {
    room.neighbors = {};
    for (const d of DIRS) {
      const [dx, dy] = DELTA[d];
      const n = rooms.get(keyOf(room.gx + dx, room.gy + dy));
      if (n) room.neighbors[d] = n.key;
    }
  }
}

function bfs(rooms, startKey) {
  const depths = new Map([[startKey, 0]]);
  const order = [startKey];
  for (let i = 0; i < order.length; i++) {
    const r = rooms.get(order[i]);
    for (const d of DIRS) {
      const k = r.neighbors[d];
      if (k && !depths.has(k)) {
        depths.set(k, depths.get(order[i]) + 1);
        order.push(k);
      }
    }
  }
  return { depths, order };
}

export function generateFloor(floorIndex, seed, ownedIds = new Set()) {
  const rng = new RNG(`${seed}:floor:${floorIndex}`);
  const target = ROOM_TARGETS[Math.min(floorIndex, 2)];
  const cells = new Map();
  const startKey = keyOf(3, 3);
  cells.set(startKey, { key: startKey, gx: 3, gy: 3 });
  let guard = 0;
  while (cells.size < target && guard++ < 4000) {
    const frontier = new Map();
    for (const room of cells.values()) {
      for (const d of DIRS) {
        const [dx, dy] = DELTA[d];
        const gx = room.gx + dx, gy = room.gy + dy;
        if (gx < 0 || gy < 0 || gx >= GRID || gy >= GRID) continue;
        const key = keyOf(gx, gy);
        if (cells.has(key) || frontier.has(key)) continue;
        let adj = 0;
        for (const dd of DIRS) {
          if (cells.has(keyOf(gx + DELTA[dd][0], gy + DELTA[dd][1]))) adj++;
        }
        frontier.set(key, { gx, gy, adj });
      }
    }
    if (!frontier.size) break;
    const all = [...frontier.values()];
    const leaves = all.filter(c => c.adj === 1);
    const pool = (leaves.length && rng.chance(0.82)) ? leaves : all;
    const pick = rng.pick(pool);
    cells.set(keyOf(pick.gx, pick.gy), { key: keyOf(pick.gx, pick.gy), gx: pick.gx, gy: pick.gy });
  }
  addNeighbors(cells);
  const { depths, order } = bfs(cells, startKey);

  const rooms = new Map();
  for (const key of order) {
    const c = cells.get(key);
    rooms.set(key, {
      key, gx: c.gx, gy: c.gy, type: 'combat', neighbors: {},
      visited: false, discovered: false, cleared: false, entered: false,
      depth: depths.get(key) || 0, obstacles: [], spawns: [], ground: [],
      pedestals: [], chests: [], hasLore: false, loreTaken: false,
      loreDropped: false, clearLooted: false, staticCanvas: null,
      minionsSpawned: 0,
    });
  }
  addNeighbors(rooms);

  const list = order.map(k => rooms.get(k));
  const degree = r => Object.keys(r.neighbors).length;
  const start = rooms.get(startKey);
  start.type = 'start';
  start.cleared = true;
  start.visited = true;
  start.discovered = true;

  const sortedByDepth = [...list].sort((a, b) => b.depth - a.depth || degree(a) - degree(b));
  const boss = sortedByDepth.find(r => r.type === 'combat' && r.depth >= 3)
    || sortedByDepth.find(r => r.type === 'combat');
  if (!boss) throw new Error('地牢生成失败：找不到守夜人房间');
  boss.type = 'boss';
  boss.discovered = true; // 地图上从一开始就标出守夜人所在的方向。

  const specials = list.filter(r => r.type === 'combat')
    .sort((a, b) => (degree(b) - degree(a)) || (b.depth - a.depth));
  const deadEnds = specials.filter(r => degree(r) === 1);
  const candidates = deadEnds.length >= 2 ? deadEnds : specials;
  const treasure = candidates[0];
  if (!treasure) throw new Error('地牢生成失败：找不到宝箱房');
  treasure.type = 'treasure';
  const shop = candidates[1];
  if (!shop) throw new Error('地牢生成失败：找不到商店');
  shop.type = 'shop';

  const owned = new Set(ownedIds);
  const take = (n) => {
    const ids = pickItemIds(owned, n, rng);
    ids.forEach(id => owned.add(id));
    return ids;
  };

  for (const room of list) {
    if (room.type === 'start') {
      room.cleared = true;
      continue;
    }
    if (room.type === 'treasure') {
      room.cleared = true;
      const ids = take(2);
      room.pedestals = ids.map((itemId, i) => ({
        id: `${room.key}:p${i}`, x: CX + (i === 0 ? -72 : 72), y: CY - 4,
        itemId, price: 0, active: true, kind: 'treasure',
      }));
      continue;
    }
    if (room.type === 'shop') {
      room.cleared = true;
      const ids = take(3);
      const prices = [5 + floorIndex, 7 + floorIndex, 8 + floorIndex];
      room.pedestals = ids.map((itemId, i) => ({
        id: `${room.key}:p${i}`, x: CX - 150 + i * 150, y: CY - 26,
        itemId, price: prices[i], active: true, kind: 'shop',
      }));
      room.chests = [{
        id: `${room.key}:c0`, x: CX, y: CY + 112, keyCost: 1, opened: false, claimed: false, kind: 'shop',
      }];
      continue;
    }
    if (room.type === 'boss') {
      room.hasLore = false;
      continue;
    }
    // 普通战斗房
    room.obstacles = rng.chance(0.82) ? makeObstacles(rng) : [];
    const act = Math.min(floorIndex, 2);
    let count = 2 + act + (rng.chance(room.depth >= 2 ? 0.64 : 0.28) ? 1 : 0);
    if (room.depth <= 1 && act === 0) count = Math.min(count, 2);
    count = Math.max(2, Math.min(count, 5));
    for (let i = 0; i < count; i++) {
      const pos = freeSpot(rng, room.obstacles, room.spawns);
      room.spawns.push({ type: weightedEnemy(rng, ACT_POOLS[act]), x: pos.x, y: pos.y, champion: false });
    }
    if (act >= 1 && rng.chance(act === 1 ? 0.28 : 0.42)) {
      const idx = rng.int(0, room.spawns.length - 1);
      room.spawns[idx].champion = true;
    }
  }

  // 每层一张残页，藏在普通战斗房的深处。
  const loreCandidates = list.filter(r => r.type === 'combat' && r.depth >= 2);
  const loreRoom = loreCandidates.length ? rng.pick(loreCandidates) : list.find(r => r.type === 'combat');
  if (loreRoom) loreRoom.hasLore = true;

  return {
    index: floorIndex, seed, startKey, bossKey: boss.key, rooms,
    order, roomCount: rooms.size,
    treasureKey: treasure.key, shopKey: shop.key, loreKey: loreRoom?.key || null,
  };
}

export function discoverAround(room) {
  for (const d of DIRS) {
    const key = room.neighbors[d];
    if (key) room.discoveredKeys = room.discoveredKeys || [];
  }
}
