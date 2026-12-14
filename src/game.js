// 《残灯 WICKBONE》规则核心：一局游戏的状态、移动、弹幕、残物、资源与流程。
import {
  W, H, ARENA, CX, CY, DIRS, OPP, DOOR_HALF, ACTS,
  BASE_STATS, ITEM_BY_ID, BOSSES, LORE, STORY, DEATH_LINES,
} from './data.js';
import { generateFloor } from './world.js';
import { RNG, cleanSeed } from './rng.js';
import { spawnEnemy, updateEnemies, damageEnemy } from './enemies.js';
import { makeBoss, updateBoss, damageBoss } from './bosses.js';

const PLAYER_R = 11;
const TAU = Math.PI * 2;
const ADDITIVE = new Set(['shotCount', 'pierce', 'maxHp', 'shield', 'orbits', 'oilBonus', 'lifesteal', 'lowHpRage']);
const NO_AUDIO = { play() {}, unlock() {}, toggleMute() { return false; }, isMuted() { return false; } };

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
function wrapAngle(a) {
  while (a > Math.PI) a -= TAU;
  while (a < -Math.PI) a += TAU;
  return a;
}
function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy || 1;
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / len2, 0, 1);
  return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
}

export class Game {
  constructor(opts = {}) {
    this.audio = opts.audio || NO_AUDIO;
    this.storageKey = opts.storageKey || 'wickbone.meta.v1';
    this.state = 'title';
    this.overlayReturn = 'title';
    this.story = null;
    this.archive = null;
    this.pendingSeed = '';
    this.run = null;
    this.player = null;
    this.room = null;
    this.floorData = null;
    this.floor = 0;
    this.time = 0;
    this.kills = 0;
    this.nextId = 1;
    this.orbitAngle = 0;
    this.items = [];
    this.stats = { ...BASE_STATS };
    this.pointer = { x: CX + 140, y: CY - 40 };
    this.mouseDown = false;
    this.moveInput = { x: 0, y: 0 };
    this.shake = 0;
    this.flash = 0;
    this.roomFade = 0;
    this.doorCooldown = 0;
    this.banner = null;
    this.toastMsg = null;
    this.toastQueue = [];
    this.enemies = [];
    this.boss = null;
    this.shots = [];
    this.eshots = [];
    this.beams = [];
    this.lanes = [];
    this.shockwaves = [];
    this.matchSticks = [];
    this.particles = [];
    this.pickups = [];
    this.death = null;
    this.foundLore = new Set();
    this._orbitCd = new Map();
    this._makeFx();
    this._loadMeta();
  }

  // ───────────────────────────── 特效与随机数 ─────────────────────────────
  _rand(a = 0, b = 1) {
    if (this.rng) return this.rng.range(a, b);
    return a + Math.random() * (b - a);
  }

  _makeFx() {
    this.fx = {
      spawn: (x, y, o = {}) => {
        const life = o.life ?? 0.42;
        const p = {
          type: 'ember', vx: 0, vy: 0, size: 3, color: '#ffd48a', rot: 0, ...o,
          life, maxLife: o.maxLife ?? life, x, y,
        };
        this.particles.push(p);
        if (this.particles.length > 800) this.particles.splice(0, this.particles.length - 800);
        return p;
      },
      burst: (x, y, color = '#ffd48a', n = 8, speed = 130, size = 3.2) => {
        for (let i = 0; i < n; i++) {
          const a = (i / Math.max(1, n)) * TAU + this._rand(-0.4, 0.4);
          const sp = speed * this._rand(0.35, 1.05);
          this.fx.spawn(x, y, {
            type: i % 5 === 0 ? 'shard' : 'ember', vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 22,
            color, size: size * this._rand(0.55, 1.15), life: this._rand(0.28, 0.52),
            gravity: 90, drag: 2.6, rot: this._rand(0, TAU), spin: this._rand(-5, 5),
          });
        }
      },
      ring: (x, y, color = '#ffe1a8', size = 10, grow = 44, width = 3) => {
        this.fx.spawn(x, y, { type: 'ring', color, size, grow, width, life: 0.38 });
      },
      text: (x, y, text, color = '#ffe9c5', size = 18) => {
        this.fx.spawn(x, y, { type: 'text', color, size, text, life: 0.62, vy: -28, gravity: 20, drag: 2.4 });
      },
    };
  }

  _addShockwave(x, y, maxR, color = '#f1b264', life = 0.45) {
    this.shockwaves.push({ x, y, r: 0, maxR, color, life, maxLife: life });
  }

  toast(text, duration = 1.9) {
    if (!text) return;
    const item = { text: String(text), t: duration, total: duration };
    if (this.toastMsg) {
      if (this.toastQueue.length < 6) this.toastQueue.push(item);
    } else {
      this.toastMsg = item;
    }
  }

  _updateToast(dt) {
    if (this.toastMsg) {
      this.toastMsg.t -= dt;
      if (this.toastMsg.t <= 0) this.toastMsg = this.toastQueue.shift() || null;
    } else if (this.toastQueue.length) {
      this.toastMsg = this.toastQueue.shift();
    }
  }

  _updateBanner(dt) {
    if (this.banner) {
      this.banner.t -= dt;
      if (this.banner.t <= 0) this.banner = null;
    }
  }

  // ───────────────────────────── 本地残页收藏 ─────────────────────────────
  _loadMeta() {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return;
      const m = JSON.parse(raw);
      if (Array.isArray(m.foundLore)) {
        const valid = new Set(LORE.map(l => l.id));
        this.foundLore = new Set(m.foundLore.filter(id => valid.has(id)));
      }
    } catch { /* file:// 或隐私模式：只是不记收藏，不影响游戏 */ }
  }

  _saveMeta() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(this.storageKey, JSON.stringify({ foundLore: [...this.foundLore] }));
      }
    } catch { /* 同上 */ }
  }

  // ───────────────────────────── 清理与生命周期 ─────────────────────────────
  _clearTransient() {
    this.enemies = [];
    this.boss = null;
    this.shots = [];
    this.eshots = [];
    this.beams = [];
    this.lanes = [];
    this.shockwaves = [];
    this.matchSticks = [];
    this.particles = [];
    this.pickups = [];
    this._orbitCd.clear();
  }

  _clearWorld() {
    this._clearTransient();
    this.run = null;
    this.player = null;
    this.room = null;
    this.floorData = null;
    this.story = null;
    this.archive = null;
    this.floor = 0;
    this.time = 0;
    this.kills = 0;
    this.nextId = 1;
    this.orbitAngle = 0;
    this.items = [];
    this.stats = { ...BASE_STATS };
    this.shake = 0;
    this.flash = 0;
    this.roomFade = 0;
    this.doorCooldown = 0;
    this.banner = null;
    this.toastMsg = null;
    this.toastQueue = [];
    this.death = null;
    this.mouseDown = false;
  }

  beginNewRun(seedInput = '') {
    this._clearWorld();
    this.pendingSeed = cleanSeed(seedInput);
    this.overlayReturn = 'title';
    this.story = { pages: STORY.opening, index: 0, mode: 'opening', inRun: false, nextFloor: 0 };
    this.state = 'story';
    this.audio.play('ui');
  }

  _startRunNow(seed) {
    this._clearWorld();
    this.run = {
      seed: cleanSeed(seed), floor: 0, oil: 0, keys: 1, matches: 2,
      roomsCleared: 0, time: 0, won: false,
    };
    this.items = [];
    this.stats = { ...BASE_STATS };
    this.player = this._makePlayer();
    this.player.hp = this.stats.maxHp;
    this.nextId = 1;
    this.kills = 0;
    this.time = 0;
    this.orbitAngle = 0;
    this._beginFloor(0);
  }

  _beginFloor(index) {
    this.floor = index;
    this.run.floor = index;
    this.floorData = generateFloor(index, this.run.seed, new Set(this.items));
    this.rng = new RNG(`${this.run.seed}:run:${index}`);
    this._clearTransient();
    this.banner = null;
    this.toastMsg = null;
    this.toastQueue = [];
    this.player.x = CX;
    this.player.y = CY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.hp = Math.min(this.player.hp, this.stats.maxHp);
    this.player.invuln = 1.2;
    this.player.dash.active = false;
    this.player.dash.t = 0;
    this.player.dash.cd = 0;
    this.player.shootT = 0;
    this.player.shieldCharges = Math.max(0, Math.floor(this.stats.shield));
    this.player.shield = this.player.shieldCharges;
    this.enterRoom(this.floorData.startKey, null);
    this.state = 'playing';
    const act = ACTS[index];
    this.toast(`${act.no} · ${act.name} — ${act.epigraph}`, 3.2);
  }

  _makePlayer() {
    return {
      x: CX, y: CY, vx: 0, vy: 0, r: PLAYER_R, hp: BASE_STATS.maxHp, invuln: 1.2,
      aimAngle: -Math.PI / 2, fireAnim: 0, shield: 0, shieldCharges: 0,
      dash: { active: false, t: 0, cd: 0, dx: 0, dy: -1 }, shootT: 0,
    };
  }

  toTitle() {
    this._clearWorld();
    this.overlayReturn = 'title';
    this.state = 'title';
    this.audio.play('ui');
  }

  retryRun() {
    if (!this.run || !this.run.seed) return;
    const seed = this.run.seed;
    this.audio.play('ui');
    this._startRunNow(seed);
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.overlayReturn = 'paused';
    this.mouseDown = false;
    this.moveInput.x = 0;
    this.moveInput.y = 0;
    this.audio.play('ui');
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.overlayReturn = 'playing';
    this.mouseDown = false;
    this.audio.play('ui');
  }

  // ───────────────────────────── 故事与残页档案 ─────────────────────────────
  storyNext() {
    const s = this.story;
    if (this.state !== 'story' || !s) return;
    if (s.index < s.pages.length - 1) {
      s.index++;
      this.audio.play('page');
    } else {
      this._finishStory();
    }
  }

  storyPrev() {
    const s = this.story;
    if (this.state !== 'story' || !s || s.index <= 0) return;
    s.index--;
    this.audio.play('page');
  }

  // 只允许跳过序章；楼层过渡与结局必须亲手翻完。
  skipStory() {
    if (this.state !== 'story' || !this.story || this.story.mode !== 'opening') return;
    this.audio.play('page');
    this._finishStory();
  }

  _finishStory() {
    const s = this.story;
    if (!s) return;
    this.story = null;
    if (s.mode === 'opening') {
      this._startRunNow(this.pendingSeed);
    } else if (s.mode === 'floor') {
      if (this.player) this.player.hp = Math.min(this.stats.maxHp, this.player.hp + 1);
      this._beginFloor(s.nextFloor);
    } else if (s.mode === 'ending') {
      this.state = 'ending';
      this.overlayReturn = 'ending';
      this.mouseDown = false;
      if (this.run) this.run.won = true;
      this.audio.play('victory');
    }
  }

  _loreFoundList() { return LORE.filter(l => this.foundLore.has(l.id)); }

  openArchive(loreId = null) {
    if (this.state === 'archive') {
      if (loreId) this.setArchiveLore(loreId);
      return;
    }
    if (!['title', 'playing', 'paused', 'dead', 'ending'].includes(this.state)) return;
    const prev = this.state;
    this.overlayReturn = prev;
    this.state = 'archive';
    this.mouseDown = false;
    let sel = (loreId && this.foundLore.has(loreId)) ? loreId : null;
    if (!sel) {
      const hit = this._loreFoundList()[0];
      sel = hit ? hit.id : null;
    }
    this.archive = { loreId: sel, from: prev };
    this.audio.play('page');
  }

  setArchiveLore(id) {
    if (this.state !== 'archive' || !this.archive) return;
    if (!this.foundLore.has(id) || !LORE.some(l => l.id === id)) {
      this.audio.play('deny');
      return;
    }
    this.archive.loreId = id;
    this.audio.play('page');
  }

  openHelp() {
    if (!['title', 'paused', 'dead', 'ending'].includes(this.state)) return;
    this.overlayReturn = this.state;
    this.state = 'help';
    this.mouseDown = false;
    this.audio.play('ui');
  }

  closeOverlay() {
    if (this.state !== 'archive' && this.state !== 'help') return;
    const back = this.overlayReturn || 'title';
    this.state = back;
    this.overlayReturn = back;
    this.archive = null;
    this.mouseDown = false;
    this.audio.play('ui');
  }

  // ───────────────────────────── 残物与属性 ─────────────────────────────
  recalcStats() {
    const s = { ...BASE_STATS };
    for (const id of this.items) {
      const it = ITEM_BY_ID[id];
      if (!it) continue;
      for (const [k, v] of Object.entries(it.mods || {})) {
        if (ADDITIVE.has(k)) s[k] = (s[k] || 0) + v;
        else s[k] = (s[k] ?? 0) * (1 + v);
      }
    }
    s.shotCount = Math.max(1, Math.round(s.shotCount));
    s.pierce = Math.max(0, Math.floor(s.pierce));
    s.maxHp = Math.max(1, Math.round(s.maxHp));
    s.shield = Math.max(0, Math.floor(s.shield));
    s.orbits = Math.max(0, Math.floor(s.orbits));
    s.oilBonus = Math.max(0, Math.floor(s.oilBonus));
    s.lifesteal = Math.max(0, s.lifesteal);
    s.lowHpRage = Math.max(0, s.lowHpRage);
    s.damage = Math.max(3, s.damage);
    s.fireRate = Math.max(0.45, s.fireRate);
    s.projSpeed = Math.max(180, s.projSpeed);
    s.range = Math.max(160, s.range);
    s.shotSize = Math.max(2.5, s.shotSize);
    s.moveSpeed = Math.max(120, s.moveSpeed);
    s.dashCooldown = Math.max(0.25, s.dashCooldown);
    this.stats = s;
    if (this.player) {
      this.player.hp = Math.min(this.player.hp, s.maxHp);
      this.player.shieldCharges = Math.min(this.player.shieldCharges, s.shield);
      this.player.shield = this.player.shieldCharges;
    }
    return s;
  }

  addItem(id) {
    const it = ITEM_BY_ID[id];
    if (!it || this.items.includes(id)) return false;
    const oldMax = this.stats.maxHp;
    const oldShield = this.stats.shield;
    this.items.push(id);
    this.recalcStats();
    if (this.player) {
      if (this.stats.maxHp > oldMax) {
        const gain = Math.max(1, Math.floor(it.mods?.maxHp || 0));
        this.player.hp = Math.min(this.stats.maxHp, this.player.hp + gain);
      }
      if (this.stats.shield > oldShield) this.player.shieldCharges = this.stats.shield;
      this.player.shield = this.player.shieldCharges;
    }
    this.audio.play('item');
    if (this.player) {
      this.fx.ring(this.player.x, this.player.y - 8, '#ffd28a', 18, 62, 3.5);
      this.fx.burst(this.player.x, this.player.y - 8, '#f3c273', 14, 150, 3.5);
    }
    this.toast(`残物 · ${it.name} — ${it.effect}`, 2.8);
    return true;
  }

  // ───────────────────────────── 楼层房间 ─────────────────────────────
  _markNeighborsDiscovered(room) {
    for (const d of DIRS) {
      const k = room.neighbors[d];
      if (!k) continue;
      const n = this.floorData.rooms.get(k);
      if (n) n.discovered = true;
    }
  }

  enterRoom(key, travelDir = null) {
    if (!this.floorData) return;
    const room = this.floorData.rooms.get(key);
    if (!room) return;
    this.room = room;
    room.visited = true;
    room.discovered = true;
    this._markNeighborsDiscovered(room);
    if (!room.pickups) room.pickups = [];
    this._clearTransient();
    this.pickups = room.pickups;
    this.roomFade = 1;
    this.doorCooldown = 0.4;
    const p = this.player;
    p.invuln = Math.max(p.invuln, 0.75);
    p.dash.active = false;
    p.dash.t = 0;
    p.vx = 0;
    p.vy = 0;
    p.shieldCharges = Math.max(0, Math.floor(this.stats.shield));
    p.shield = p.shieldCharges;
    p.x = CX;
    p.y = CY;
    if (travelDir) {
      const from = OPP[travelDir];
      if (from === 'n') { p.x = CX; p.y = ARENA.y + 74; }
      else if (from === 'e') { p.x = ARENA.x + ARENA.w - 74; p.y = CY; }
      else if (from === 's') { p.x = CX; p.y = ARENA.y + ARENA.h - 74; }
      else if (from === 'w') { p.x = ARENA.x + 74; p.y = CY; }
    }
    if (!room.entered) room.entered = true;
    if (room.type === 'combat' && !room.cleared && !room.spawned) {
      room.spawned = true;
      for (const sp of room.spawns) spawnEnemy(this, sp.type, sp.x, sp.y, { champion: !!sp.champion });
    }
    if (room.type === 'boss' && !room.cleared) {
      if (!room.spawned) {
        room.spawned = true;
        this.boss = makeBoss(this);
        const def = BOSSES[this.floor];
        this.banner = { kicker: '守夜人的门', name: def.name, sub: def.intro, t: 2.9, total: 2.9 };
        this.audio.play('bossIntro');
        this.shake = Math.max(this.shake, 5);
      }
    }
  }

  defeatBoss(b) {
    if (!b || b.dead) return;
    b.dead = true;
    this.boss = null;
    this.kills += 1;
    this.audio.play('bossDown');
    this.shake = Math.max(this.shake, 18);
    this.flash = Math.max(this.flash, 0.85);
    this.eshots = [];
    this.beams = [];
    this.lanes = [];
    this.shockwaves = [];
    this.fx.burst(b.x, b.y, '#f6cc86', 42, 280, 5.5);
    this.fx.ring(b.x, b.y, '#ffd698', b.r + 10, 180, 5);
    this._addShockwave(b.x, b.y, 190, '#f1b264', 0.7);
    const room = this.room;
    if (room) {
      room.cleared = true;
      this.run.roomsCleared += 1;
      room.stairs = room.stairs || { x: CX, y: CY + 86, final: this.floor >= 2 };
      if (!room.bossLooted) {
        room.bossLooted = true;
        this._dropBossLoot(room);
      }
    }
    const def = BOSSES[this.floor];
    this.banner = { kicker: '守夜人倒下了', name: b.name, sub: def?.defeat || '', t: 3.8, total: 3.8 };
    if (this.player) this.player.invuln = Math.max(this.player.invuln, 1.6);
  }

  // ───────────────────────────── 掉落、拾取与交互 ─────────────────────────────
  _blockedSpot(x, y, r = 15) {
    for (const o of (this.room?.obstacles || [])) {
      if (o.alive && o.solid && dist(x, y, o.x, o.y) < o.r + r + 4) return true;
    }
    return false;
  }

  _safeDropSpot(x, y) {
    const m = 36;
    const loX = ARENA.x + m, hiX = ARENA.x + ARENA.w - m;
    const loY = ARENA.y + m, hiY = ARENA.y + ARENA.h - m;
    const bx = clamp(x, loX, hiX), by = clamp(y, loY, hiY);
    if (!this._blockedSpot(bx, by)) return { x: bx, y: by };
    for (let i = 0; i < 18; i++) {
      const a = i * 2.39996;
      const rad = 26 + i * 4;
      const nx = clamp(bx + Math.cos(a) * rad, loX, hiX);
      const ny = clamp(by + Math.sin(a) * rad, loY, hiY);
      if (!this._blockedSpot(nx, ny)) return { x: nx, y: ny };
    }
    return { x: bx, y: by };
  }

  _addPickup(type, x, y, extra = {}) {
    if (!this.room) return null;
    const pos = this._safeDropSpot(x, y);
    if (!this.room.pickups) this.room.pickups = [];
    const pu = { id: this.nextId++, type, x: pos.x, y: pos.y, ...extra };
    this.room.pickups.push(pu);
    if (this.pickups !== this.room.pickups) this.pickups = this.room.pickups;
    return pu;
  }

  _dropRoomRewards(room) {
    const oilN = 1 + Math.max(0, Math.floor(this.stats.oilBonus || 0));
    const spots = [[-58, 10], [58, 10], [0, 48], [-116, -18], [116, -18], [0, -44], [-42, 64], [42, 64]];
    for (let i = 0; i < oilN; i++) {
      const s = spots[i % spots.length];
      this._addPickup('oil', CX + s[0], CY + s[1]);
    }
    const r = this.rng;
    if (r.chance(0.30)) this._addPickup('key', CX - 28, CY + 66);
    if (r.chance(0.34)) this._addPickup('match', CX + 28, CY + 66);
    if (r.chance(0.08)) this._addPickup('heal', CX, CY - 68);
    if (room.hasLore && !room.loreDropped) {
      room.loreDropped = true;
      const lore = LORE[this.floor] || LORE[0];
      this._addPickup('lore', CX + 92, CY + 36, { loreId: lore.id });
    }
  }

  _dropBossLoot(room) {
    const oilN = 2 + Math.max(0, Math.floor(this.stats.oilBonus || 0));
    const spots = [[-84, -8], [84, -8], [0, 30], [-146, -28], [146, -28], [0, -44]];
    for (let i = 0; i < oilN; i++) {
      const s = spots[i % spots.length];
      this._addPickup('oil', CX + s[0], CY + s[1]);
    }
    this._addPickup('heal', CX - 30, CY + 62);
    this._addPickup('key', CX + 36, CY + 60);
    this._addPickup('match', CX + 2, CY + 54);
  }

  dropFromEnemy(e) {
    if (!e || !this.rng || !this.room) return;
    const rng = this.rng;
    const rx = () => e.x + rng.range(-18, 18), ry = () => e.y + rng.range(-10, 10);
    if (e.champion) {
      if (rng.chance(0.95)) this._addPickup('oil', rx(), ry());
      if (rng.chance(0.50)) this._addPickup('heal', rx(), ry());
      if (rng.chance(0.30)) this._addPickup('key', rx(), ry());
      if (rng.chance(0.45)) this._addPickup('match', rx(), ry());
    } else {
      if (rng.chance(0.24)) this._addPickup('oil', rx(), ry());
      if (rng.chance(0.06)) this._addPickup('key', rx(), ry());
      if (rng.chance(0.08)) this._addPickup('heal', rx(), ry());
      if (rng.chance(0.075)) this._addPickup('match', rx(), ry());
    }
  }

  collectPickup(pu) {
    if (!pu || pu.gone) return;
    if (pu.type === 'lore') return;
    if (pu.type === 'oil') {
      const n = pu.value || 1;
      this.run.oil += n;
      this.fx.text(pu.x, pu.y - 22, `+${n} 灯油`, '#f2c476', 15);
      this.audio.play('pickup');
    } else if (pu.type === 'heal') {
      this.player.hp = Math.min(this.stats.maxHp, this.player.hp + 1);
      this.fx.text(pu.x, pu.y - 22, '+1 灯焰', '#b7e3c4', 16);
      this.audio.play('heal');
    } else if (pu.type === 'key') {
      this.run.keys += 1;
      this.fx.text(pu.x, pu.y - 22, '+1 铜钥', '#e6cfa0', 15);
      this.audio.play('pickup');
    } else if (pu.type === 'match') {
      this.run.matches += 1;
      this.fx.text(pu.x, pu.y - 22, '+1 火柴', '#f0b98a', 15);
      this.audio.play('pickup');
    } else {
      return;
    }
    pu.gone = true;
    this.fx.ring(pu.x, pu.y, '#f5d08a', 8, 26, 2.2);
  }

  _prunePickups() {
    if (!this.room || !this.room.pickups) return;
    if (this.room.pickups.some(p => p.gone)) {
      this.room.pickups = this.room.pickups.filter(p => !p.gone);
      this.pickups = this.room.pickups;
    }
  }

  updatePickups() {
    if (!this.player || !this.room) return;
    const p = this.player;
    for (const pu of this.room.pickups) {
      if (pu.gone || pu.type === 'lore') continue;
      if (dist(p.x, p.y, pu.x, pu.y) < 27) this.collectPickup(pu);
    }
    this._prunePickups();
  }

  readLore(pu) {
    if (!pu || pu.gone || !pu.loreId) return;
    pu.gone = true;
    this._prunePickups();
    this.foundLore.add(pu.loreId);
    this._saveMeta();
    this.audio.play('page');
    this.openArchive(pu.loreId);
  }

  useStairs() {
    if (this.state !== 'playing' || !this.room?.stairs) return;
    this.mouseDown = false;
    this.audio.play('stairs');
    const next = this.floor + 1;
    if (next < 3) {
      const pages = STORY.floors[next] || [];
      if (!pages.length) {
        if (this.player) this.player.hp = Math.min(this.stats.maxHp, this.player.hp + 1);
        this._beginFloor(next);
        return;
      }
      this.story = { pages, index: 0, mode: 'floor', inRun: true, nextFloor: next };
      this.overlayReturn = 'playing';
      this.state = 'story';
    } else {
      this.story = { pages: STORY.ending, index: 0, mode: 'ending', inRun: true, nextFloor: 3 };
      this.overlayReturn = 'playing';
      this.state = 'story';
    }
  }

  buyPedestal(ped) {
    if (!ped || !ped.active) return;
    const it = ITEM_BY_ID[ped.itemId];
    if (!it) return;
    if (ped.price > 0 && this.run.oil < ped.price) {
      this.audio.play('deny');
      this.toast(`灯油不够。还差 ${ped.price - this.run.oil} 壶。`, 1.6);
      return;
    }
    if (ped.price > 0) this.run.oil -= ped.price;
    ped.active = false;
    if (ped.kind === 'treasure') {
      for (const q of this.room.pedestals || []) {
        if (q !== ped && q.kind === 'treasure' && q.active) q.active = false;
      }
      this.toast('两件残物只能带走一件。另一座石台慢慢暗了下去。', 2.6);
    }
    this.audio.play(ped.price > 0 ? 'buy' : 'item');
    this.fx.ring(ped.x, ped.y - 22, '#ffd596', 18, 72, 3.8);
    this.fx.burst(ped.x, ped.y - 22, '#f5c37c', 18, 150, 3.8);
    this.addItem(ped.itemId);
  }

  openChest(chest) {
    if (!chest || chest.opened) return;
    const need = chest.keyCost || 1;
    if (this.run.keys < need) {
      this.audio.play('deny');
      this.toast(`铜锁纹丝不动。还需要 ${need - this.run.keys} 把铜钥。`, 1.6);
      return;
    }
    this.run.keys -= need;
    chest.opened = true;
    chest.claimed = true;
    this.run.oil += 3;
    this.run.matches += 2;
    this.player.hp = Math.min(this.stats.maxHp, this.player.hp + 1);
    this.audio.play('item');
    this.fx.burst(chest.x, chest.y - 20, '#f4c576', 22, 180, 4);
    this.fx.ring(chest.x, chest.y - 16, '#ffd69d', 16, 70, 3.5);
    this.toast('铜匣里躺着三壶灯油、两盒火柴，还有一颗温热的灯芯。灯焰回复 1。', 2.8);
  }

  findInteract() {
    if (this.state !== 'playing' || !this.room || !this.player) return null;
    const p = this.player;
    let best = null, bestD = Infinity;
    const consider = (d, obj) => { if (d < bestD) { bestD = d; best = obj; } };
    for (const ped of (this.room.pedestals || [])) {
      if (!ped.active) continue;
      const it = ITEM_BY_ID[ped.itemId];
      if (!it) continue;
      const d = dist(p.x, p.y, ped.x, ped.y - 8);
      if (d > 88) continue;
      let label;
      if (ped.price > 0) {
        label = this.run.oil >= ped.price
          ? `买下「${it.name}」 · ${ped.price} 灯油`
          : `「${it.name}」 · 还差 ${ped.price - this.run.oil} 灯油`;
      } else {
        label = `取走「${it.name}」`;
      }
      consider(d, { kind: 'pedestal', ref: ped, label });
    }
    for (const chest of (this.room.chests || [])) {
      if (chest.opened) continue;
      const d = dist(p.x, p.y, chest.x, chest.y);
      if (d > 82) continue;
      const need = chest.keyCost || 1;
      const label = this.run.keys >= need
        ? `用 ${need} 把铜钥打开铜匣`
        : `铜匣 · 还差 ${need - this.run.keys} 把铜钥`;
      consider(d, { kind: 'chest', ref: chest, label });
    }
    if (this.room.stairs) {
      const s = this.room.stairs;
      const d = dist(p.x, p.y, s.x, s.y);
      if (d < 86) {
        consider(d, { kind: 'stairs', ref: s, label: s.final ? '吹灭最后的长明灯' : '走下阶梯' });
      }
    }
    for (const pu of this.room.pickups) {
      if (pu.gone || pu.type !== 'lore') continue;
      const d = dist(p.x, p.y, pu.x, pu.y);
      if (d > 64) continue;
      const lore = LORE.find(l => l.id === pu.loreId);
      const short = (lore?.title || '残页').replace(/^残页\s*·\s*/, '');
      consider(d, { kind: 'lore', ref: pu, label: `阅读残页 · ${short}` });
    }
    return best;
  }

  interact() {
    if (this.state !== 'playing') return;
    const it = this.findInteract();
    if (!it) return;
    if (it.kind === 'pedestal') this.buyPedestal(it.ref);
    else if (it.kind === 'chest') this.openChest(it.ref);
    else if (it.kind === 'stairs') this.useStairs();
    else if (it.kind === 'lore') this.readLore(it.ref);
  }

  // ───────────────────────────── 移动、受击与闪避 ─────────────────────────────
  moveEntity(ent, dx, dy, r) {
    const minX = ARENA.x + 16 + r, maxX = ARENA.x + ARENA.w - 16 - r;
    const minY = ARENA.y + 16 + r, maxY = ARENA.y + ARENA.h - 16 - r;
    let nx = clamp(ent.x + dx, minX, maxX);
    let ny = clamp(ent.y + dy, minY, maxY);
    const obs = this.room?.obstacles;
    if (obs) {
      for (let pass = 0; pass < 2; pass++) {
        for (const o of obs) {
          if (!o.alive || !o.solid) continue;
          const ox = nx - o.x, oy = ny - o.y;
          const min = o.r + r;
          const d = Math.hypot(ox, oy);
          if (d < min) {
            if (d < 0.0001) { nx = o.x + min; }
            else { nx = o.x + (ox / d) * min; ny = o.y + (oy / d) * min; }
          }
        }
        nx = clamp(nx, minX, maxX);
        ny = clamp(ny, minY, maxY);
      }
    }
    ent.x = nx;
    ent.y = ny;
  }

  damagePlayer(amount = 1, info = {}) {
    if (this.state !== 'playing' || !this.player) return false;
    const p = this.player;
    if (p.invuln > 0 || p.dash.active) return false;
    if (p.shieldCharges > 0) {
      p.shieldCharges -= 1;
      p.shield = p.shieldCharges;
      p.invuln = Math.max(p.invuln, 0.8);
      this.audio.play('shield');
      this.fx.ring(p.x, p.y - 6, '#f2cf90', 20, 64, 4);
      this.fx.burst(p.x, p.y - 6, '#f4d79d', 10, 110, 3);
      this.fx.text(p.x, p.y - 42, '蜡护', '#f3d79f', 15);
      return false;
    }
    p.hp = Math.max(0, p.hp - amount);
    p.invuln = 1.05;
    this.audio.play('hurt');
    this.shake = Math.max(this.shake, 9);
    this.flash = Math.max(this.flash, 0.32);
    this.fx.burst(p.x, p.y - 4, '#ff9870', 12, 160, 3.4);
    this.fx.text(p.x, p.y - 46, `-${amount}`, '#ffb090', 20);
    if (p.hp <= 0) this.die(info);
    return true;
  }

  die(info = {}) {
    if (this.state === 'dead') return;
    this.state = 'dead';
    this.overlayReturn = 'dead';
    this.mouseDown = false;
    if (this.player) this.player.hp = 0;
    const seedPart = this.run?.seed || '';
    let h = 0;
    for (let i = 0; i < seedPart.length; i++) h = (h * 31 + seedPart.charCodeAt(i)) >>> 0;
    const line = DEATH_LINES[(h + this.kills + this.floor * 3) % DEATH_LINES.length];
    this.death = {
      line, floor: this.floor, actName: ACTS[this.floor]?.name || '', seed: seedPart,
      rooms: this.run?.roomsCleared || 0, kills: this.kills, time: this.run?.time || 0,
      source: info.source || 'unknown',
    };
    if (this.run) this.run.won = false;
    this.audio.play('death');
    this.shake = Math.max(this.shake, 14);
    this.flash = Math.max(this.flash, 0.5);
    this.fx.burst(this.player?.x || CX, this.player?.y || CY, '#f4b072', 24, 190, 4);
  }

  tryDash() {
    if (this.state !== 'playing' || !this.player) return false;
    const p = this.player;
    if (p.dash.cd > 0 || p.dash.active) return false;
    let dx = this.moveInput.x || 0, dy = this.moveInput.y || 0;
    let l = Math.hypot(dx, dy);
    if (l < 0.1) { dx = Math.cos(p.aimAngle); dy = Math.sin(p.aimAngle); l = 1; }
    dx /= l; dy /= l;
    p.dash.active = true;
    p.dash.t = 0.16;
    p.dash.dx = dx;
    p.dash.dy = dy;
    p.dash.cd = this.stats.dashCooldown;
    p.invuln = Math.max(p.invuln, 0.2);
    this.audio.play('dash');
    this.fx.ring(p.x, p.y - 2, '#f0c67c', 12, 34, 2.6);
    for (let i = 0; i < 4; i++) {
      this.fx.spawn(p.x - dx * (6 + i * 6), p.y + 4 - dy * (6 + i * 6), {
        type: 'dash', color: '#e8ba6f', size: 11 - i * 1.4, life: 0.24, vx: -dx * 25, vy: -dy * 25,
      });
    }
    return true;
  }

  // ───────────────────────────── 主更新 ─────────────────────────────
  update(dt) {
    if (this.state !== 'playing') return;
    dt = clamp(dt, 0, 0.05);
    this.time += dt;
    this.run.time += dt;
    this.shake = Math.max(0, this.shake - dt * 24);
    this.flash = Math.max(0, this.flash - dt * 2.4);
    this.roomFade = Math.max(0, this.roomFade - dt * 3.2);
    this.doorCooldown = Math.max(0, this.doorCooldown - dt);
    this._updateToast(dt);
    this._updateBanner(dt);
    if (this.updatePlayer(dt)) return;
    this._updateShooting(dt);
    updateEnemies(this, dt);
    if (this.state !== 'playing') return;
    if (this.boss) updateBoss(this, dt);
    if (this.state !== 'playing') return;
    this._updateEnemyShots(dt);
    this._updateBeams(dt);
    this._updateLanes(dt);
    this._updateShockwaves(dt);
    this._updateMatchSticks(dt);
    if (this.state !== 'playing') return;
    this._updateParticles(dt);
    this._updateOrbits(dt);
    this.updatePickups();
    if (this.state !== 'playing') return;
    this._cleanupDead();
    this._checkCombatCleared();
  }

  updatePlayer(dt) {
    const p = this.player;
    if (!p) return false;
    p.invuln = Math.max(0, p.invuln - dt);
    p.fireAnim = Math.max(0, p.fireAnim - dt);
    p.dash.cd = Math.max(0, p.dash.cd - dt);
    let mx = this.moveInput.x || 0, my = this.moveInput.y || 0;
    const ml = Math.hypot(mx, my);
    if (ml > 0) { mx /= ml; my /= ml; }
    if (p.dash.active) {
      p.dash.t -= dt;
      const sp = 690;
      p.vx = p.dash.dx * sp;
      p.vy = p.dash.dy * sp;
      this.moveEntity(p, p.vx * dt, p.vy * dt, p.r);
      if (p.dash.t <= 0) {
        p.dash.active = false;
        p.invuln = Math.max(p.invuln, 0.18);
      }
    } else {
      const sp = this.stats.moveSpeed;
      const k = 1 - Math.exp(-18 * dt);
      p.vx += (mx * sp - p.vx) * k;
      p.vy += (my * sp - p.vy) * k;
      this.moveEntity(p, p.vx * dt, p.vy * dt, p.r);
    }
    const ax = this.pointer.x - p.x, ay = this.pointer.y - (p.y - 4);
    if (Math.hypot(ax, ay) > 5) p.aimAngle = Math.atan2(ay, ax);
    if (this.doorCooldown <= 0 && this.room.cleared) {
      let dir = null;
      if (p.y < ARENA.y + 48 && Math.abs(p.x - CX) < DOOR_HALF - 6) dir = 'n';
      else if (p.x > ARENA.x + ARENA.w - 48 && Math.abs(p.y - CY) < DOOR_HALF - 6) dir = 'e';
      else if (p.y > ARENA.y + ARENA.h - 48 && Math.abs(p.x - CX) < DOOR_HALF - 6) dir = 's';
      else if (p.x < ARENA.x + 48 && Math.abs(p.y - CY) < DOOR_HALF - 6) dir = 'w';
      if (dir) {
        const key = this.room.neighbors[dir];
        if (key) { this.enterRoom(key, dir); return true; }
      }
    }
    return false;
  }

  // ───────────────────────────── 光屑与碰撞 ─────────────────────────────
  fireShot() {
    const p = this.player;
    const n = Math.max(1, Math.round(this.stats.shotCount));
    const half = (n - 1) / 2;
    const spread = (this.stats.spreadDeg || 0) * Math.PI / 180;
    const speed = this.stats.projSpeed;
    const range = this.stats.range;
    const dmg = this.stats.damage * (p.hp <= 1 ? 1 + this.stats.lowHpRage : 1);
    for (let i = 0; i < n; i++) {
      const a = p.aimAngle + (i - half) * spread;
      const sx = p.x + Math.cos(a) * 16, sy = p.y - 2 + Math.sin(a) * 16;
      this.shots.push({
        x: sx, y: sy, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
        r: this.stats.shotSize, dmg, life: range / speed, maxLife: range / speed,
        pierce: this.stats.pierce, homing: this.stats.homing, hits: 0,
        hitIds: new Set(), trail: [], dead: false,
      });
    }
    if (n > 1 || this.stats.spreadDeg) {
      for (let i = 0; i < 2; i++) {
        this.fx.spawn(p.x + Math.cos(p.aimAngle) * 19, p.y - 3 + Math.sin(p.aimAngle) * 19, {
          type: 'ember', color: '#ffe6a8', size: 6, life: 0.12,
          vx: Math.cos(p.aimAngle + (i ? 0.25 : -0.25)) * 60, vy: Math.sin(p.aimAngle) * 60, drag: 8,
        });
      }
    }
    p.fireAnim = 0.13;
    this.audio.play('shoot');
  }

  _nearestTarget(x, y, maxDist = Infinity) {
    let best = null, bestD = maxDist;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = dist(x, y, e.x, e.y);
      if (d < bestD) { bestD = d; best = e; }
    }
    if (this.boss && !this.boss.dead) {
      const d = dist(x, y, this.boss.x, this.boss.y - 4);
      if (d < bestD) { bestD = d; best = this.boss; }
    }
    return best;
  }

  _shotHitsWorld(s) {
    if (s.x < ARENA.x + 2 || s.x > ARENA.x + ARENA.w - 2 || s.y < ARENA.y + 2 || s.y > ARENA.y + ARENA.h - 2) {
      s.dead = true;
      return true;
    }
    for (const o of this.room.obstacles) {
      if (!o.alive || !o.solid) continue;
      if (dist(s.x, s.y, o.x, o.y) < o.r * 0.86 + s.r * 0.35) {
        if (o.kind === 'urn') this.shatterUrn(o);
        else this.fx.burst(s.x, s.y, '#d5b689', 4, 70, 2.2);
        s.dead = true;
        return true;
      }
    }
    return false;
  }

  shatterUrn(o) {
    if (!o || !o.alive) return;
    o.alive = false;
    this.audio.play('break');
    this.fx.burst(o.x, o.y - 4, '#c49a72', 14, 150, 3.8);
    this.fx.ring(o.x, o.y, '#ccb18d', 9, 36, 2.4);
    const r = this.rng ? this.rng.next() : Math.random();
    let type = null;
    if (r < 0.22) type = 'match';
    else if (r < 0.37) type = 'oil';
    else if (r < 0.42) type = 'heal';
    else if (r < 0.45) type = 'key';
    if (type) this._addPickup(type, o.x, o.y + 2);
  }

  _updateShooting(dt) {
    const p = this.player;
    if (!p) return;
    if (!this.mouseDown) p.shootT = Math.max(0, p.shootT - dt);
    else p.shootT -= dt;
    if (this.mouseDown && p.shootT <= 0) {
      this.fireShot();
      p.shootT = Math.max(0.06, 1 / this.stats.fireRate);
    }
    for (const s of this.shots) {
      if (s.dead) continue;
      s.life -= dt;
      if (s.life <= 0) { s.dead = true; continue; }
      if (s.homing > 0) {
        const target = this._nearestTarget(s.x, s.y, 420);
        if (target) {
          const cur = Math.atan2(s.vy, s.vx);
          const want = Math.atan2(target.y - s.y, target.x - s.x);
          const diff = wrapAngle(want - cur);
          const turn = clamp(diff, -5.0 * dt, 5.0 * dt);
          const sp = Math.hypot(s.vx, s.vy) || 1;
          s.vx = Math.cos(cur + turn) * sp;
          s.vy = Math.sin(cur + turn) * sp;
        }
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.trail.push({ x: s.x, y: s.y });
      if (s.trail.length > 9) s.trail.shift();
      if (this._shotHitsWorld(s)) continue;
      for (const e of this.enemies) {
        if (e.dead || s.hitIds.has(e.id)) continue;
        if (dist(s.x, s.y, e.x, e.y) < e.r * 0.86 + s.r * 0.6) {
          s.hitIds.add(e.id);
          s.hits++;
          damageEnemy(this, e, s.dmg, { player: true, x: s.x, y: s.y });
          this.fx.burst(s.x, s.y, '#ffe8af', 4, 85, 2.4);
          if (s.hits > s.pierce) { s.dead = true; break; }
        }
      }
      if (s.dead) continue;
      if (this.boss && !this.boss.dead && !s.hitIds.has('boss')
        && dist(s.x, s.y, this.boss.x, this.boss.y - 4) < this.boss.r * 0.76 + s.r * 0.5) {
        s.hitIds.add('boss');
        s.hits++;
        damageBoss(this, this.boss, s.dmg, { player: true, x: s.x, y: s.y });
        this.fx.burst(s.x, s.y, '#ffe8af', 5, 95, 2.6);
        if (s.hits > s.pierce) s.dead = true;
      }
    }
    this.shots = this.shots.filter(s => !s.dead && s.life > 0);
  }

  _updateEnemyShots(dt) {
    const p = this.player;
    for (const s of this.eshots) {
      if (s.dead) continue;
      s.life -= dt;
      if (s.life <= 0) { s.dead = true; continue; }
      if (s.home && p) {
        const cur = Math.atan2(s.vy, s.vx);
        const want = Math.atan2(p.y - s.y, p.x - s.x);
        const diff = wrapAngle(want - cur);
        const turn = clamp(diff, -s.home * dt, s.home * dt);
        const sp = Math.hypot(s.vx, s.vy) || 1;
        s.vx = Math.cos(cur + turn) * sp;
        s.vy = Math.sin(cur + turn) * sp;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.rot = (s.rot || 0) + (s.spin || 0) * dt;
      if (s.x < ARENA.x - 24 || s.x > ARENA.x + ARENA.w + 24 || s.y < ARENA.y - 24 || s.y > ARENA.y + ARENA.h + 24) {
        s.dead = true;
        continue;
      }
      let blocked = false;
      for (const o of this.room.obstacles) {
        if (o.alive && o.solid && dist(s.x, s.y, o.x, o.y) < o.r * 0.82 + s.r * 0.5) { blocked = true; break; }
      }
      if (blocked) { s.dead = true; continue; }
      if (p && dist(s.x, s.y, p.x, p.y - 2) < s.r * 0.72 + PLAYER_R) {
        this.damagePlayer(s.dmg || 1, { source: 'shot', x: s.x, y: s.y });
        s.dead = true;
      }
    }
    this.eshots = this.eshots.filter(s => !s.dead && s.life > 0);
  }

  _updateBeams(dt) {
    if (!this.beams.length) return;
    const p = this.player;
    const out = [];
    for (const b of this.beams) {
      if (b.follow === 'boss' && this.boss) { b.x = this.boss.x; b.y = this.boss.y - 8; }
      b.age += dt;
      if (b.warn > 0) {
        b.warn -= dt;
        if (b.warn <= 0) {
          b.warn = 0;
          b.life = b.lifeTotal;
          b.age = 0;
          this.audio.play('flame');
          this.shake = Math.max(this.shake, 4);
        }
        out.push(b);
        continue;
      }
      b.life -= dt;
      b.ang += (b.spin || 0) * dt;
      if (b.life > 0) {
        if (p && !b.hit) {
          const dx = p.x - b.x, dy = (p.y - 2) - b.y;
          const along = dx * Math.cos(b.ang) + dy * Math.sin(b.ang);
          const perp = Math.abs(-dx * Math.sin(b.ang) + dy * Math.cos(b.ang));
          if (along > -b.width * 0.5 && along < 1450 && perp < b.width * 0.5 + 7) {
            b.hit = true;
            this.damagePlayer(1, { source: 'beam', x: b.x, y: b.y });
          }
        }
        out.push(b);
      }
    }
    this.beams = out;
  }

  _updateLanes(dt) {
    if (!this.lanes.length) return;
    const p = this.player;
    const out = [];
    for (const l of this.lanes) {
      if (l.phase === 'warn') {
        l.timer -= dt;
        if (l.timer <= 0) {
          l.phase = 'active';
          l.timer = 0.24;
          l.strike = 0.24;
          l.hit = false;
          this.audio.play('lane');
          this.shake = Math.max(this.shake, 5);
          this.flash = Math.max(this.flash, 0.08);
        }
        out.push(l);
        continue;
      }
      l.timer -= dt;
      if (p && !l.hit && l.timer > 0) {
        const d = distToSegment(p.x, p.y - 2, l.x1, l.y1, l.x2, l.y2);
        if (d < l.width * 0.5 + 6) {
          l.hit = true;
          this.damagePlayer(1, { source: 'lane', x: (l.x1 + l.x2) / 2, y: (l.y1 + l.y2) / 2 });
        }
      }
      if (l.timer > 0) out.push(l);
    }
    this.lanes = out;
  }

  _updateShockwaves(dt) {
    if (!this.shockwaves.length) return;
    const out = [];
    for (const w of this.shockwaves) {
      w.life = (w.life ?? 0.45) - dt;
      if (w.life <= 0) continue;
      w.maxLife = w.maxLife ?? 0.45;
      const p = 1 - w.life / w.maxLife;
      w.r = w.maxR * (1 - Math.pow(1 - clamp(p, 0, 1), 2));
      out.push(w);
    }
    this.shockwaves = out;
  }

  useMatch() {
    if (this.state !== 'playing' || !this.player) return false;
    if (this.run.matches <= 0) {
      this.audio.play('deny');
      this.toast('火柴盒是空的。', 1.5);
      return false;
    }
    this.run.matches -= 1;
    this.matchSticks.push({
      x: this.player.x, y: this.player.y, timer: 1.15, fuse: 1.15, radius: 92,
    });
    this.audio.play('match');
    this.fx.ring(this.player.x, this.player.y, '#ffc67d', 12, 34, 2.5);
    return true;
  }

  _updateMatchSticks(dt) {
    if (!this.matchSticks.length) return;
    const remain = [];
    for (const s of this.matchSticks) {
      s.timer -= dt;
      if (s.timer <= 0) this._explodeMatch(s);
      else remain.push(s);
    }
    this.matchSticks = remain;
  }

  _explodeMatch(s) {
    this.audio.play('boom');
    this.shake = Math.max(this.shake, 12);
    this.flash = Math.max(this.flash, 0.42);
    this.fx.ring(s.x, s.y, '#ffd187', 22, s.radius, 6);
    this.fx.burst(s.x, s.y, '#ffba69', 30, 240, 5);
    this._addShockwave(s.x, s.y, s.radius + 20, '#f1b264', 0.5);
    for (const e of [...this.enemies]) {
      if (e.dead) continue;
      if (dist(e.x, e.y, s.x, s.y) < s.radius + e.r * 0.4) {
        damageEnemy(this, e, 72, { player: true, by: 'match', x: s.x, y: s.y });
      }
    }
    if (this.boss && !this.boss.dead && dist(this.boss.x, this.boss.y, s.x, s.y) < s.radius + this.boss.r * 0.35) {
      damageBoss(this, this.boss, 58, { player: true, by: 'match', x: s.x, y: s.y });
    }
    for (const o of this.room.obstacles) {
      if (o.alive && o.kind === 'urn' && dist(o.x, o.y, s.x, s.y) < s.radius) this.shatterUrn(o);
    }
    if (this.state === 'playing' && this.player && dist(this.player.x, this.player.y, s.x, s.y) < s.radius) {
      this.damagePlayer(1, { source: 'match', x: s.x, y: s.y });
    }
  }

  _updateParticles(dt) {
    if (!this.particles.length) return;
    const out = [];
    for (const p of this.particles) {
      p.life -= dt;
      if (p.life <= 0) continue;
      p.x += (p.vx || 0) * dt;
      p.y += (p.vy || 0) * dt;
      if (p.gravity) p.vy = (p.vy || 0) + p.gravity * dt;
      if (p.drag) {
        const f = Math.exp(-p.drag * dt);
        p.vx = (p.vx || 0) * f;
        p.vy = (p.vy || 0) * f;
      }
      if (p.spin) p.rot = (p.rot || 0) + p.spin * dt;
      out.push(p);
    }
    this.particles = out;
  }

  _updateOrbits(dt) {
    const n = Math.round(this.stats.orbits);
    if (!n || !this.player) return;
    this.orbitAngle += dt * 2.35;
    const p = this.player;
    for (const [k, t] of this._orbitCd) if (t <= this.time) this._orbitCd.delete(k);
    for (let i = 0; i < n; i++) {
      const a = this.orbitAngle + (i / n) * TAU;
      const ox = p.x + Math.cos(a) * 46, oy = p.y - 4 + Math.sin(a) * 35;
      for (const e of this.enemies) {
        if (e.dead) continue;
        const key = `e${e.id}:${i}`;
        if (this._orbitCd.has(key)) continue;
        if (dist(ox, oy, e.x, e.y - 2) < e.r * 0.85 + 10) {
          this._orbitCd.set(key, this.time + 0.5);
          damageEnemy(this, e, Math.max(5, this.stats.damage * 0.55), { player: true, x: ox, y: oy });
          this.fx.burst(ox, oy, '#ffe3a6', 3, 70, 2.2);
        }
      }
      if (this.boss && !this.boss.dead) {
        const key = `b${i}`;
        if (!this._orbitCd.has(key) && dist(ox, oy, this.boss.x, this.boss.y - 4) < this.boss.r * 0.72 + 10) {
          this._orbitCd.set(key, this.time + 0.55);
          damageBoss(this, this.boss, Math.max(5, this.stats.damage * 0.48), { player: true, x: ox, y: oy });
          this.fx.burst(ox, oy, '#ffe3a6', 4, 80, 2.4);
        }
      }
    }
  }

  _cleanupDead() {
    if (this.enemies.some(e => e.dead)) this.enemies = this.enemies.filter(e => !e.dead);
  }

  _checkCombatCleared() {
    const room = this.room;
    if (!room || room.cleared || this.state !== 'playing') return;
    if (room.type === 'combat' && room.spawned && this.enemies.length === 0) this._clearCombatRoom();
  }

  _clearCombatRoom() {
    const room = this.room;
    if (!room || room.cleared) return;
    room.cleared = true;
    this.run.roomsCleared += 1;
    if (!room.clearLooted) {
      room.clearLooted = true;
      this._dropRoomRewards(room);
    }
    this.audio.play('clear');
    this.flash = Math.max(this.flash, 0.14);
    this.shake = Math.max(this.shake, 3);
    this.fx.ring(CX, CY, '#f2cc8e', 22, 170, 3.2);
    this.toast('门闩松开了。', 1.9);
  }
}

