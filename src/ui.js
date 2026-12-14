// DOM 界面：标题、手记、暂停、死亡、天亮、残页档案与守夜须知。
// 玩法与弹幕全部画在 canvas 上，这里只负责需要排版和可点击的部分。
import { ACTS, ITEMS, ITEM_BY_ID, LORE, TIPS, BOSSES } from './data.js';

const SERIF = '"Songti SC", "STSong", "Noto Serif SC", "SimSun", serif';

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function fmtTime(sec) {
  const n = Math.max(0, Math.floor(Number(sec) || 0));
  return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
}

function isTouchUI() {
  return typeof document !== 'undefined' && document.documentElement.classList.contains('touch-mode');
}

function richText(text) {
  return esc(text).split(/\n\n+/).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
}

function chipLine(ids, label = '残物') {
  if (!ids || !ids.length) {
    return `<div class="item-strip"><span class="item-strip-label">${esc(label)}</span><span class="item-empty">还没有带上任何残物。</span></div>`;
  }
  const chips = ids.map(id => {
    const it = ITEM_BY_ID[id];
    if (!it) return '';
    return `<span class="item-chip" title="${esc(it.effect)}"><i class="chip-gem"></i>${esc(it.name)}</span>`;
  }).join('');
  return `<div class="item-strip"><span class="item-strip-label">${esc(label)}</span><div class="item-chips">${chips}</div></div>`;
}

function statCell(label, value, unit = '', big = false) {
  return `<div class="stat-cell${big ? ' big' : ''}"><span class="stat-label">${esc(label)}</span><span class="stat-value">${esc(value)}${unit ? `<small>${esc(unit)}</small>` : ''}</span></div>`;
}

function titleScreen(game) {
  const found = game.foundLore.size;
  const muted = game.audio?.isMuted?.();
  return `
  <div class="screen title-screen">
    <div class="title-wrap">
      <p class="eyebrow title-eyebrow"><span class="eyebrow-line"></span>晦港 · 第七个七年</p>
      <h1 class="logo" aria-label="残灯 WICKBONE">
        <span class="logo-cn">残灯</span>
        <span class="logo-en">WICKBONE</span>
      </h1>
      <p class="title-tagline">灯要亮着，<br>名字才算活着。</p>
      <p class="title-copy">长明灯又饿了。今年记名官念到“小烬”时，整条街忽然都不认识这个孩子。<br>只有雨披上的补丁还记得——于是，小烬提起一盏将熄的灯，走进了井底那座倒着生长的城。</p>
      <div class="title-go">
        <button class="btn btn-primary btn-big" data-action="newrun">
          <span class="btn-flame" aria-hidden="true"></span><span>提起灯 · 开始守夜</span>
        </button>
        <label class="seed-field">
          <span class="seed-label">种子</span>
          <input id="seed-input" class="seed-input" type="text" maxlength="10" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="留空 · 交给命运" aria-label="这一夜的种子，可留空">
        </label>
      </div>
      <div class="title-nav">
        <button class="link-btn" data-action="archive">残页档案<span class="count">${found}/${LORE.length}</span></button>
        <span class="nav-sep">◆</span>
        <button class="link-btn" data-action="help">守夜须知</button>
        <span class="nav-sep">◆</span>
        <button class="link-btn" data-action="mute">声音：${muted ? '关' : '开'}</button>
      </div>
    </div>
    <div class="title-foot">
      <span><kbd>WASD</kbd> 移动</span>
      <span><kbd>鼠标</kbd> 瞄准 · 按住开火</span>
      <span><kbd>空格</kbd> 闪避</span>
      <span><kbd>E</kbd> 交互</span>
      <span><kbd>F</kbd> 火柴</span>
      <span><kbd>Esc</kbd> 暂停</span>
    </div>
    <div class="title-touch-foot">
      <span><kbd>左摇杆</kbd> 移动</span>
      <span><kbd>右摇杆</kbd> 瞄准 · 按住开火</span>
      <span><kbd>闪避</kbd> · <kbd>交互</kbd> · <kbd>火柴</kbd></span>
      <span><kbd>暂停</kbd> 右上角</span>
    </div>
    <div class="title-credit">WICKBONE <span>·</span> 原创暗黑童话 Roguelike</div>
  </div>`;
}

function storyLabel(s) {
  if (s.mode === 'opening') return '守夜手记 · 序';
  if (s.mode === 'floor') {
    const act = ACTS[s.nextFloor];
    return `守夜手记 · ${act ? `${act.no} · ${act.name}` : '下一夜'}`;
  }
  return '守夜手记 · 终';
}

function nextStoryLabel(s) {
  const last = s.index >= s.pages.length - 1;
  if (s.mode === 'opening') return last ? '合上手记 · 提起灯' : '翻到下一页';
  if (s.mode === 'floor') return '推门 · 走下阶梯';
  return last ? '合上手记 · 迎接天亮' : '翻到下一页';
}

function storyScreen(game) {
  const s = game.story;
  if (!s) return '';
  const p = s.pages[s.index] || {};
  const last = s.index >= s.pages.length - 1;
  const dots = s.pages.map((_, i) => `<i class="story-dot${i === s.index ? ' on' : ''}"></i>`).join('');
  const skip = s.mode === 'opening'
    ? `<button class="link-btn story-skip" data-action="story-skip">跳过序章 →</button>` : '';
  return `
  <div class="screen story-screen${s.inRun ? ' in-run' : ''}" data-mode="${s.mode}">
    <div class="story-top">
      <span class="story-top-label">${esc(storyLabel(s))}</span>
      ${skip}
    </div>
    <article class="story-sheet">
      <div class="story-stamp" aria-hidden="true">${esc(p.mark || '')}</div>
      <p class="story-kicker">${esc(p.kicker || '')}</p>
      <h2 class="story-title">${esc(p.title || '')}</h2>
      <div class="story-rule"><span></span><i>◆</i><span></span></div>
      <div class="story-body">${richText(p.body || '')}</div>
      <div class="story-nav">
        <button class="paper-btn" data-action="story-prev" ${s.index <= 0 ? 'disabled' : ''}>← 上一页</button>
        <div class="story-meta">
          <span>${s.index + 1} / ${s.pages.length}</span>
          <span class="story-dots">${dots}</span>
        </div>
        <button class="paper-btn paper-btn-next${last ? ' is-last' : ''}" data-action="story-next">${esc(nextStoryLabel(s))} →</button>
      </div>
    </article>
    <p class="story-hint"><kbd>←</kbd> <kbd>→</kbd> 翻页　·　<kbd>Enter</kbd> 继续</p>
  </div>`;
}

function pauseScreen(game) {
  const act = ACTS[game.floor] || ACTS[0];
  const p = game.player || { hp: 0 };
  const r = game.run || {};
  const muted = game.audio?.isMuted?.();
  return `
  <div class="screen veil-screen pause-screen">
    <section class="card pause-card" aria-label="游戏已暂停">
      <div class="card-topline"><span></span><i>灯下暂歇</i><span></span></div>
      <p class="eyebrow pause-eyebrow">${esc(act.no)} · ${esc(act.name)}　／　种子 ${esc(r.seed || '')}</p>
      <h2 class="screen-title">停一停，听一听井水。</h2>
      <p class="screen-sub">${esc(act.epigraph)}</p>
      <div class="stat-row">
        ${statCell('灯焰', `${p.hp}`, `/ ${game.stats?.maxHp || '—'}`, true)}
        ${statCell('灯油', r.oil ?? 0)}
        ${statCell('铜钥', r.keys ?? 0)}
        ${statCell('火柴', r.matches ?? 0)}
        ${statCell('清空房间', r.roomsCleared ?? 0)}
        ${statCell('守夜时长', fmtTime(r.time))}
      </div>
      ${chipLine(game.items, '带在身上的残物')}
      <div class="btn-grid pause-grid">
        <button class="btn btn-primary" data-action="resume">继续守夜 <kbd>Esc</kbd></button>
        <button class="btn" data-action="help">守夜须知</button>
        <button class="btn" data-action="archive">残页档案</button>
        <button class="btn" data-action="retry">重走这一夜</button>
        <button class="btn" data-action="title">回到标题</button>
        <button class="btn btn-quiet" data-action="mute">声音：${muted ? '关' : '开'}</button>
      </div>
      <p class="pause-foot">重走这一夜会舍弃当前进度，使用同一枚种子从第一夜重新开始。</p>
    </section>
  </div>`;
}

function deathScreen(game) {
  const d = game.death || {};
  const act = ACTS[d.floor] || ACTS[0];
  const tip = TIPS[(Math.abs((d.kills || 0) * 3 + (d.rooms || 0) + (d.floor || 0) * 5 + String(d.seed || '').length)) % TIPS.length];
  return `
  <div class="screen veil-screen death-screen">
    <section class="card death-card" aria-label="守夜失败">
      <div class="death-glow" aria-hidden="true"></div>
      <p class="eyebrow death-eyebrow"><span class="eyebrow-line"></span>守夜记录 · ${esc(act.no)} ${esc(act.name)}</p>
      <h2 class="death-title">灯灭了。</h2>
      <p class="death-line">“${esc(d.line || '')}”</p>
      <div class="stat-row death-stats">
        ${statCell('止步', act.no, '', true)}
        ${statCell('清空房间', d.rooms ?? 0)}
        ${statCell('击退残响', d.kills ?? 0)}
        ${statCell('守夜时长', fmtTime(d.time))}
      </div>
      <p class="seed-line"><span>这一夜的种子</span><b>${esc(d.seed || '')}</b></p>
      ${chipLine(game.items, '留下的残物')}
      <div class="tip-line"><span>手记</span>${esc(tip)}</div>
      <div class="death-actions">
        <button class="btn btn-primary btn-big" data-action="retry">再点一盏灯<span class="btn-note">同一枚种子 · 同一座灯城</span></button>
        <button class="btn" data-action="title">回到标题</button>
      </div>
      <div class="minor-links">
        <button class="link-btn" data-action="archive">残页档案 <span class="count">${game.foundLore.size}/${LORE.length}</span></button>
        <span class="nav-sep">◆</span>
        <button class="link-btn" data-action="help">守夜须知</button>
      </div>
    </section>
  </div>`;
}

function endingScreen(game) {
  const r = game.run || {};
  const found = game.foundLore.size;
  return `
  <div class="screen ending-screen">
    <div class="ending-wrap">
      <p class="eyebrow ending-eyebrow"><span class="eyebrow-line"></span>终 · 守夜结束</p>
      <h2 class="ending-title">天亮了。</h2>
      <p class="ending-line">这一次，换整座城守夜。</p>
      <p class="ending-copy">长明灯晃了晃，像一个终于被允许打完哈欠的老人，灭了。黑暗里没有怪物，全是被叫错太久的名字。<br>第二天清早，记名官翻开名册，最后一页多了一行歪歪扭扭的字：<strong>“小烬，仍在。”</strong></p>
      <div class="stat-row ending-stats">
        ${statCell('清空房间', r.roomsCleared ?? 0, '', true)}
        ${statCell('击退残响', game.kills ?? 0)}
        ${statCell('守夜时长', fmtTime(r.time))}
        ${statCell('残页', `${found} / ${LORE.length}`)}
      </div>
      ${chipLine(game.items, '一路拾起的残物')}
      <div class="ending-actions">
        <button class="btn btn-primary" data-action="newrun">再守一夜</button>
        <button class="btn" data-action="archive">读读留下的残页</button>
        <button class="btn btn-quiet" data-action="title">回到标题</button>
      </div>
      <p class="ending-seed">种子 <b>${esc(r.seed || '')}</b>　·　这一夜会被记住吗？至少名册记得。</p>
    </div>
  </div>`;
}

function archiveScreen(game) {
  const selected = game.archive?.loreId || null;
  const lore = LORE.find(l => l.id === selected) || null;
  const roman = ['壹', '贰', '叁', '肆', '伍'];
  const tabs = LORE.map((l, i) => {
    const ok = game.foundLore.has(l.id);
    const active = l.id === selected;
    return `<button class="lore-tab${ok ? '' : ' locked'}${active ? ' active' : ''}" data-action="lore" data-id="${esc(l.id)}" ${ok ? '' : 'disabled aria-disabled="true"'}>
      <span class="lore-tab-index">${roman[i] || i + 1}</span>
      <span class="lore-tab-body">
        <span class="lore-tab-title">${ok ? esc(l.title) : '尚未拾得的一页'}</span>
        <span class="lore-tab-src">${ok ? esc(l.source) : '藏在某间被清空的房间里'}</span>
      </span>
    </button>`;
  }).join('');

  let detail;
  if (lore) {
    detail = `<article class="lore-paper">
      <p class="lore-source">${esc(lore.source)}</p>
      <h3>${esc(lore.title)}</h3>
      <div class="lore-body">${richText(lore.body)}</div>
      <div class="lore-note"><span>灯下批注</span><p>${esc(lore.note)}</p></div>
      <div class="paper-corner" aria-hidden="true">${roman[LORE.indexOf(lore)] || ''}</div>
    </article>`;
  } else {
    detail = `<div class="lore-empty">
      <span class="lore-empty-mark" aria-hidden="true">页</span>
      <h3>灯还没有照到那些纸页。</h3>
      <p>每一次清空房间，都可能有一页旧事掉在灯下。读它不会让你更强——只会让你更明白，这盏灯为什么非亮不可。</p>
      <p class="lore-empty-small">已有残页 ${game.foundLore.size} / ${LORE.length}　·　去井底看看吧。</p>
    </div>`;
  }

  return `<div class="screen archive-screen">
    <header class="archive-head">
      <div>
        <p class="eyebrow archive-eyebrow">残页档案</p>
        <h2 class="archive-title">被折起的旧事</h2>
      </div>
      <div class="archive-head-right">
        <span class="archive-count">已找到 <strong>${game.foundLore.size}</strong> / ${LORE.length}</span>
        <button class="btn btn-small" data-action="close">返回 <kbd>Esc</kbd></button>
      </div>
    </header>
    <div class="archive-body">
      <nav class="archive-list" aria-label="残页列表">
        ${tabs}
        <p class="archive-tip">残页不会提升战力。<br>但有些名字，得靠读的人替它活着。</p>
      </nav>
      <div class="archive-detail">${detail}</div>
    </div>
  </div>`;
}

function helpScreen(game) {
  const touchUI = isTouchUI();
  const keys = (touchUI ? [
    ['左摇杆', '移动 · 推住不放，松开就停'],
    ['右摇杆', '提灯瞄准 · 按住洒出光屑，松开停火'],
    ['闪避', '短暂无敌 · 可以穿过弹幕'],
    ['交互', '取走残物 / 开铜匣 / 下阶梯 / 读残页'],
    ['火柴', '放下一根火柴 · 片刻后爆炸，也会伤到自己'],
    ['暂停', '屏幕右上角的暂停键 · 在弹窗里返回'],
    ['横屏', '手机横过来玩；竖屏时会自动停手'],
  ] : [
    ['W A S D', '移动 · 方向键也可以'],
    ['鼠标', '提灯瞄准 · 按住左键洒出光屑'],
    ['空格', '闪避 · 短暂无敌，可以穿过弹幕'],
    ['E', '交互 · 取走残物 / 开铜匣 / 下阶梯 / 读残页'],
    ['F', '放下一根火柴 · 片刻后爆炸，也会伤到自己'],
    ['Esc / P', '暂停 · 在弹窗里返回'],
    ['M', '静音 / 取消静音'],
    ['Enter', '翻过手记的下一页'],
  ]).map(([k, t]) => `<li><kbd>${esc(k)}</kbd><span>${esc(t)}</span></li>`).join('');
  const nights = ACTS.map((a, i) => `<li><span class="night-no">${esc(a.no)}</span><span class="night-name">${esc(a.name)}</span><span class="night-boss">守夜人 · ${esc(BOSSES[i]?.name || '')}</span></li>`).join('');
  const resources = [
    ['oil', '灯油', '在祭台买下残物；清空房间也能得到。'],
    ['key', '铜钥', '打开铜锁匣；商店的匣子总需要一把。'],
    ['match', '火柴', '范围爆炸，也会伤到自己。放下就跑。'],
    ['flame', '灯焰', '你的生命。归零，这一夜就结束。'],
    ['lore', '残页', '阅读旧事，记入残页档案；找到三页，才更懂结局。'],
  ].map(([kind, name, text]) => `<li><i class="res-dot ${kind}"></i><b>${esc(name)}</b><span>${esc(text)}</span></li>`).join('');
  const tips = [TIPS[0], TIPS[3], TIPS[9], TIPS[11]].filter(Boolean)
    .map(t => `<li>${esc(touchUI ? t.replace('（空格）', '') : t)}</li>`).join('');

  return `<div class="screen veil-screen help-screen">
    <section class="help-card" aria-label="守夜须知">
      <header class="help-head">
        <div>
          <p class="eyebrow help-eyebrow">守夜须知</p>
          <h2 class="help-title">提着灯，别回头。</h2>
        </div>
        <button class="btn btn-small" data-action="close">返回${touchUI ? '' : ' <kbd>Esc</kbd>'}</button>
      </header>
      <div class="help-grid">
        <section class="help-section">
          <h3><span>01</span>怎么提灯</h3>
          <ul class="key-list">${keys}</ul>
          <h3 class="help-h3-gap"><span>02</span>灯下的三夜</h3>
          <ol class="night-list">${nights}</ol>
        </section>
        <section class="help-section">
          <h3><span>03</span>行囊里的东西</h3>
          <ul class="res-list">${resources}</ul>
          <h3 class="help-h3-gap"><span>04</span>守夜人的话</h3>
          <ul class="help-tips">${tips}</ul>
        </section>
      </div>
      <footer class="help-foot">
        <span>清空房间，门才会重新打开。击败每一夜的守夜人，阶梯才会出现。</span>
        <span class="help-motto">灯要亮着，名字才算活着。</span>
      </footer>
    </section>
  </div>`;
}

export function createUI(root, game, actions = {}) {
  let sig = '';

  function signature() {
    const m = game.audio?.isMuted?.() ? 1 : 0;
    const touchUI = isTouchUI() ? 1 : 0;
    switch (game.state) {
      case 'title': return `title|${game.foundLore.size}|${m}`;
      case 'story': {
        const s = game.story;
        return `story|${s?.mode}|${s?.index}|${s?.inRun ? 1 : 0}|${m}`;
      }
      case 'playing': return 'playing';
      case 'paused': return `paused|${game.floor}|${game.items.join(',')}|${game.player?.hp}|${game.run?.oil}|${game.run?.keys}|${game.run?.matches}|${m}`;
      case 'dead': return `dead|${game.death?.seed}|${game.death?.line}|${game.items.join(',')}|${game.foundLore.size}|${m}`;
      case 'ending': return `ending|${game.run?.seed}|${game.run?.time}|${game.foundLore.size}|${game.items.join(',')}|${m}`;
      case 'archive': return `archive|${game.archive?.loreId || '-'}|${game.foundLore.size}|${game.overlayReturn}|${m}`;
      case 'help': return `help|${m}|${touchUI}`;
      default: return `${game.state}|${m}`;
    }
  }

  function render() {
    switch (game.state) {
      case 'title': return titleScreen(game);
      case 'story': return storyScreen(game);
      case 'paused': return pauseScreen(game);
      case 'dead': return deathScreen(game);
      case 'ending': return endingScreen(game);
      case 'archive': return archiveScreen(game);
      case 'help': return helpScreen(game);
      default: return '';
    }
  }

  function sync(force = false) {
    const next = signature();
    if (!force && next === sig) return false;
    sig = next;
    const html = render();
    if (root.innerHTML !== html) root.innerHTML = html;
    return true;
  }

  function blurActive() {
    const a = document.activeElement;
    if (a && typeof a.blur === 'function') a.blur();
  }

  function startRunFromInput() {
    const input = root.querySelector('#seed-input');
    const seed = input ? input.value : '';
    blurActive();
    game.beginNewRun(seed);
    sync();
  }

  function onClick(e) {
    const el = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el || !root.contains(el) || el.disabled) return;
    const action = el.dataset.action;
    switch (action) {
      case 'newrun': startRunFromInput(); break;
      case 'archive': blurActive(); game.openArchive(); break;
      case 'help': blurActive(); game.openHelp(); break;
      case 'mute': actions.toggleMute?.(); break;
      case 'close': blurActive(); game.closeOverlay(); break;
      case 'resume': blurActive(); game.resume(); break;
      case 'retry': blurActive(); game.retryRun(); break;
      case 'title': blurActive(); game.toTitle(); break;
      case 'story-next': blurActive(); game.storyNext(); break;
      case 'story-prev': blurActive(); game.storyPrev(); break;
      case 'story-skip': blurActive(); game.skipStory(); break;
      case 'lore': game.setArchiveLore(el.dataset.id); break;
      default: return;
    }
    actions.afterChange?.();
    sync();
  }

  function onKeyDown(e) {
    if (e.target && e.target.id === 'seed-input' && e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      startRunFromInput();
    }
  }

  root.addEventListener('click', onClick);
  root.addEventListener('keydown', onKeyDown);

  return { sync, startRunFromInput };
}
