// 画面总调度：标题场景、房间世界、特效层、光照与 HUD。
import { W, H, ACTS, ARENA, CX, CY } from './data.js';
import { clamp } from './art-core.js';
import { drawTitleScene } from './art-title.js';
import { drawPlayer } from './art-core.js';
import { drawEnemy } from './art-enemies.js';
import { drawBoss } from './art-bosses.js';
import { getRoomBackground, drawDoors, drawObstacle } from './render-bg.js';
import * as fx from './render-fx.js';
import { drawBanners } from './render-banner.js';

const STORY_IN_RUN = (game) => game.state === 'story' && game.story && game.story.inRun;
const BACKDROP_FROM_RUN = (game) => {
  if (['playing', 'paused', 'dead'].includes(game.state)) return true;
  if (STORY_IN_RUN(game)) return true;
  if ((game.state === 'archive' || game.state === 'help')
    && ['playing', 'paused', 'dead', 'ending'].includes(game.overlayReturn)) return true;
  return false;
};

export function drawGame(ctx, game, time) {
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  if (!BACKDROP_FROM_RUN(game)) {
    drawTitleScene(ctx, time);
    if (game.state === 'ending') {
      // 天亮后的暖光
      const g = ctx.createRadialGradient(W * .72, H * .12, 20, W * .72, H * .12, 760);
      g.addColorStop(0, 'rgba(255,218,151,.30)'); g.addColorStop(.35, 'rgba(255,192,112,.09)'); g.addColorStop(1, 'rgba(255,192,112,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    vignette(ctx, 0.42);
    ctx.restore();
    return;
  }
  drawWorld(ctx, game, time);
  ctx.restore();
}

function drawWorld(ctx, game, time) {
  const room = game.room, act = ACTS[game.floor];
  if (!room) return;
  let ox = 0, oy = 0;
  if (game.shake > 0.1) {
    ox = Math.sin(time * 87.3) * game.shake;
    oy = Math.cos(time * 73.7 + 1.3) * game.shake * 0.8;
  }
  ctx.save();
  ctx.translate(ox, oy);

  const bg = getRoomBackground(game, room);
  if (bg) ctx.drawImage(bg, 0, 0, W, H);
  else { ctx.fillStyle = act.bg; ctx.fillRect(0, 0, W, H); }
  drawDoors(ctx, game, time);

  // 地面上的提示与预警（在人物之下）
  fx.drawLanes(ctx, game, time);
  fx.drawShockwaves(ctx, game);
  fx.drawTelegraphs(ctx, game, time);
  fx.drawPickups(ctx, game, time);

  // 按脚底 y 排序的所有立体物
  const list = [];
  for (const o of room.obstacles) {
    list.push({ y: o.y + (o.kind === 'pillar' ? 22 : 12), draw: () => drawObstacle(ctx, o, act, time) });
  }
  for (const ped of room.pedestals || []) {
    list.push({ y: ped.y + 36, draw: () => fx.drawPedestal(ctx, ped, game, time) });
  }
  for (const chest of room.chests || []) {
    list.push({ y: chest.y + 20, draw: () => fx.drawChest(ctx, chest, game, time) });
  }
  if (room.stairs) list.push({ y: room.stairs.y + 28, draw: () => fx.drawStairs(ctx, room.stairs, game, time) });
  for (const e of game.enemies) {
    if (e.dead) continue;
    list.push({ y: e.y + (e.r || 14) * 0.7, draw: () => drawEnemy(ctx, e, time) });
  }
  if (game.boss && !game.boss.dead) list.push({ y: game.boss.y + 36, draw: () => drawBoss(ctx, game.boss, time) });
  if (game.player) list.push({ y: game.player.y + 20, draw: () => drawPlayer(ctx, game.player, time) });
  list.sort((a, b) => a.y - b.y);
  for (const d of list) d.draw();

  fx.drawBeams(ctx, game, time);
  fx.drawShots(ctx, game, time);
  fx.drawEnemyShots(ctx, game, time);
  fx.drawOrbits(ctx, game);
  fx.drawFuses(ctx, game, time);
  fx.drawParticles(ctx, game);
  ctx.restore();

  // 屏幕空间：暗角、低血警示、闪屏、转场与 HUD
  vignette(ctx, 0.44);
  if (game.player && game.state === 'playing' && game.player.hp <= 1 && game.player.hp > 0) {
    const a = 0.16 + 0.06 * Math.sin(time * 4.4);
    const g = ctx.createRadialGradient(CX, CY, 250, CX, CY, 790);
    g.addColorStop(0, 'rgba(160,30,24,0)'); g.addColorStop(.7, `rgba(160,30,24,${a * .55})`); g.addColorStop(1, `rgba(160,30,24,${a})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (game.flash > 0.01) {
    ctx.fillStyle = `rgba(255,238,205,${clamp(game.flash, 0, 1) * 0.58})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (['playing', 'paused', 'dead'].includes(game.state)) {
    fx.drawHUD(ctx, game, time);
    if (game.state === 'playing') {
      fx.drawPrompt(ctx, game);
      fx.drawReticle(ctx, game, time);
    }
  }
  if (game.state !== 'story') drawBanners(ctx, game, time);
  if (game.roomFade > 0.01) {
    ctx.fillStyle = `rgba(3,8,7,${clamp(game.roomFade, 0, 1)})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function vignette(ctx, strength) {
  const g = ctx.createRadialGradient(CX, CY - 12, 260, CX, CY, 780);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(.64, 'rgba(0,0,0,.06)');
  g.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
