// 屏幕上的叙事层：守夜人登场/倒下横幅，以及拾取、残物、提示小条。
import { W, CX } from './data.js';
import { clamp, rr, TAU } from './art-core.js';

const SERIF = '"Songti SC", "STSong", "Noto Serif SC", "SimSun", serif';
const SANS = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif';

function hairline(ctx, x1, x2, y, alpha = 0.6) {
  const g = ctx.createLinearGradient(x1, 0, x2, 0);
  g.addColorStop(0, 'rgba(240,184,96,0)');
  g.addColorStop(0.2, `rgba(240,184,96,${alpha * 0.55})`);
  g.addColorStop(0.5, `rgba(255,217,158,${alpha})`);
  g.addColorStop(0.8, `rgba(240,184,96,${alpha * 0.55})`);
  g.addColorStop(1, 'rgba(240,184,96,0)');
  ctx.strokeStyle = g;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
}

function diamond(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.closePath();
  ctx.fill();
}

export function drawBanners(ctx, game, time) {
  const b = game.banner;
  if (b && b.t > 0) {
    const total = Math.max(0.1, b.total || 2.8);
    const age = total - b.t;
    const alpha = clamp(Math.min(age / 0.32, b.t / 0.55), 0, 1);
    const enter = 1 - Math.pow(1 - clamp(age / 0.45, 0, 1), 3);
    const cy = 352 - (1 - enter) * 14;
    const bandH = 172;
    const top = cy - bandH / 2;

    ctx.save();
    ctx.globalAlpha = alpha;

    // 中央柔光，左右让画面透气
    const glow = ctx.createRadialGradient(CX, cy, 10, CX, cy, 500);
    glow.addColorStop(0, 'rgba(240,176,92,0.12)');
    glow.addColorStop(0.55, 'rgba(240,176,92,0.04)');
    glow.addColorStop(1, 'rgba(240,176,92,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, top - 90, W, bandH + 180);

    let g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, 'rgba(3,8,7,0)');
    g.addColorStop(0.16, 'rgba(3,8,7,0.72)');
    g.addColorStop(0.42, 'rgba(3,8,7,0.9)');
    g.addColorStop(0.58, 'rgba(3,8,7,0.9)');
    g.addColorStop(0.84, 'rgba(3,8,7,0.72)');
    g.addColorStop(1, 'rgba(3,8,7,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, top, W, bandH);

    hairline(ctx, 290, W - 290, top + 12, 0.7);
    hairline(ctx, 390, W - 390, top + bandH - 12, 0.45);

    diamond(ctx, CX - 234, top + 12, 4, 'rgba(247,196,116,0.85)');
    diamond(ctx, CX + 234, top + 12, 4, 'rgba(247,196,116,0.85)');
    diamond(ctx, CX, top + 12, 5, 'rgba(255,224,170,0.95)');
    diamond(ctx, CX - 160, top + bandH - 12, 3, 'rgba(240,184,96,0.55)');
    diamond(ctx, CX + 160, top + bandH - 12, 3, 'rgba(240,184,96,0.55)');

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (b.kicker) {
      ctx.font = `600 14px ${SANS}`;
      ctx.fillStyle = 'rgba(242,196,131,0.85)';
      const kick = String(b.kicker).split('').join(' ');
      ctx.fillText(kick, CX, cy - 55);
    }

    ctx.font = `700 46px ${SERIF}`;
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = '#f5e6cc';
    ctx.fillText(String(b.name || ''), CX, cy - 3);
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    if (b.sub) {
      ctx.font = `italic 500 18px ${SERIF}`;
      ctx.fillStyle = 'rgba(234,212,178,0.82)';
      ctx.fillText(String(b.sub), CX, cy + 47);
    }

    // 脉动的小火点，让画面不是静止的
    const pulse = 0.65 + Math.sin(time * 3.6) * 0.25;
    ctx.globalAlpha = alpha * pulse;
    for (const sx of [-1, 1]) {
      ctx.fillStyle = '#ffce7f';
      ctx.beginPath();
      ctx.arc(CX + sx * 62, cy + 1 + Math.sin(time * 2.2 + sx) * 1.5, 1.7, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  const t = game.toastMsg;
  if (t && t.t > 0) {
    const total = Math.max(0.1, t.total || 1.9);
    const age = total - t.t;
    const a = clamp(Math.min(age / 0.2, t.t / 0.35), 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `500 15px ${SERIF}`;
    const tw = ctx.measureText(t.text).width;
    const w = clamp(tw + 62, 250, W - 180);
    const h = 36;
    const x = CX - w / 2, y = 102;
    const gg = ctx.createLinearGradient(0, 0, W, 0);
    gg.addColorStop(0, 'rgba(3,8,7,0)');
    gg.addColorStop(0.24, 'rgba(3,8,7,0.3)');
    gg.addColorStop(0.5, 'rgba(3,8,7,0.3)');
    gg.addColorStop(0.76, 'rgba(3,8,7,0.3)');
    gg.addColorStop(1, 'rgba(3,8,7,0)');
    ctx.fillStyle = gg;
    ctx.fillRect(0, y - 4, W, h + 8);
    rr(ctx, x, y, w, h, 18);
    ctx.fillStyle = 'rgba(4,11,10,0.86)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(236,190,116,0.34)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    diamond(ctx, x + 19, y + h / 2, 3.2, 'rgba(244,196,119,0.85)');
    diamond(ctx, x + w - 19, y + h / 2, 3.2, 'rgba(244,196,119,0.85)');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ecd9b6';
    ctx.font = `500 15px ${SERIF}`;
    ctx.fillText(t.text, CX, y + h / 2 + 0.5, w - 48);
    ctx.restore();
  }
}
