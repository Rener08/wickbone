// 残灯 WICKBONE — 启动、输入与主循环。
import { W, H } from './data.js';
import { Game } from './game.js';
import { AudioEngine } from './audio.js';
import { drawGame } from './render.js';
import { createUI } from './ui.js';
import { createTouchControls } from './touch.js';

const canvas = document.getElementById('game');
const stage = document.getElementById('stage');
const uiRoot = document.getElementById('ui');
const ctx = canvas.getContext('2d', { alpha: false });

const audio = new AudioEngine();
const game = new Game({ audio });
let touchMode = false;
try {
  // 带触屏的设备一打开就用触屏布局（含混合输入设备）；之后若检测到鼠标/触控笔，
  // window 的 pointermove 会切回桌面布局，再触摸又切回触屏。
  touchMode = window.matchMedia('(pointer: coarse)').matches
    || window.matchMedia('(any-pointer: coarse)').matches
    || navigator.maxTouchPoints > 0;
} catch (_) { /* 老浏览器按桌面输入处理 */ }
if (touchMode) document.documentElement.classList.add('touch-mode');
game.touchMode = touchMode;

// 画布与 DOM 界面共用一个 1280×720 的固定舞台，再整体等比缩放到窗口里。
function viewportSize() {
  const vv = window.visualViewport;
  return {
    w: (vv && vv.width > 0 ? vv.width : 0) || document.documentElement.clientWidth || window.innerWidth,
    h: (vv && vv.height > 0 ? vv.height : 0) || document.documentElement.clientHeight || window.innerHeight,
  };
}

function fitStage() {
  const view = viewportSize();
  const scale = Math.min(view.w / W, view.h / H);
  stage.style.setProperty('--fit', String(Math.max(0.15, scale)));
  // 触屏菜单按 CSS 像素排字，需要抵消舞台缩放后的字高（见 styles.css 末尾）。
  document.documentElement.style.setProperty('--ui-inv', String(1 / Math.max(0.15, scale)));
}
fitStage();
window.addEventListener('resize', () => { fitStage(); refreshOrientation(); });
window.addEventListener('orientationchange', () => { fitStage(); refreshOrientation(); });

// 键盘状态：移动用按住，动作只在按下那一下触发。
const pressed = new Set();
let ui = null;
let touch = null;
const touchVec = { x: 0, y: 0 };
let lastMouseMove = null;

function clearInputs() {
  pressed.clear();
  touch?.reset();
  touchVec.x = 0;
  touchVec.y = 0;
  if (game.moveInput) { game.moveInput.x = 0; game.moveInput.y = 0; }
  game.mouseDown = false;
}

function applyMoveInput() {
  let x = 0;
  let y = 0;
  if (pressed.has('KeyA') || pressed.has('ArrowLeft')) x -= 1;
  if (pressed.has('KeyD') || pressed.has('ArrowRight')) x += 1;
  if (pressed.has('KeyW') || pressed.has('ArrowUp')) y -= 1;
  if (pressed.has('KeyS') || pressed.has('ArrowDown')) y += 1;
  x += touchVec.x;
  y += touchVec.y;
  const len = Math.hypot(x, y);
  if (len > 0) { x /= len; y /= len; }
  game.moveInput.x = x;
  game.moveInput.y = y;
}

function setPointerFromEvent(e) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width < 1 || rect.height < 1) return;
  const x = (e.clientX - rect.left) * (W / rect.width);
  const y = (e.clientY - rect.top) * (H / rect.height);
  game.pointer.x = Math.max(-200, Math.min(W + 200, x));
  game.pointer.y = Math.max(-200, Math.min(H + 200, y));
}

function toggleSound() {
  audio.unlock();
  audio.toggleMute();
  if (ui) ui.sync(true);
}

function setTouchMode(value) {
  if (touchMode === value) return;
  touchMode = value;
  document.documentElement.classList.toggle('touch-mode', value);
  game.touchMode = value;
  touch?.setEnabled(value);
  if (!value) {
    touchVec.x = 0;
    touchVec.y = 0;
    game.touchAiming = false;
    applyMoveInput();
  }
  refreshOrientation();
  // 触屏模式可能让帮助页的操作说明换一套文案；下一次 ui.sync 会重新渲染。
  if (ui && game.state === 'help') ui.sync(true);
}
function enableTouchMode() { setTouchMode(true); }
function disableTouchMode() { setTouchMode(false); }

function refreshOrientation() {
  const view = viewportSize();
  const portrait = touchMode && view.h > view.w;
  document.documentElement.classList.toggle('portrait', portrait);
  if (portrait && game.state === 'playing') {
    clearInputs();
    game.pause();
    if (ui) ui.sync(true);
  }
}

function onKeyDown(e) {
  const t = e.target;
  const typing = !!(t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]'));
  if (typing) return;

  // 按钮获得焦点时，Enter/Space 交给浏览器原生 click，避免翻两页或双重触发。
  const onControl = !!(t && t.closest && t.closest('button, a, [role="button"]'));

  pressed.add(e.code);

  if (!onControl && (e.code === 'Space' || e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'ArrowUp' || e.code === 'ArrowDown')) {
    e.preventDefault();
  }
  applyMoveInput();
  if (e.repeat || onControl) return;

  switch (e.code) {
    case 'Escape':
      if (game.state === 'playing') game.pause();
      else if (game.state === 'paused') game.resume();
      else if (game.state === 'archive' || game.state === 'help') game.closeOverlay();
      break;
    case 'KeyP':
      if (game.state === 'playing') game.pause();
      else if (game.state === 'paused') game.resume();
      break;
    case 'KeyM':
      toggleSound();
      break;
    case 'Space': {
      if (game.state === 'playing') game.tryDash();
      else if (game.state === 'story') game.storyNext();
      break;
    }
    case 'Enter': {
      if (game.state === 'story') game.storyNext();
      else if (game.state === 'title') ui?.startRunFromInput();
      else if (game.state === 'dead') game.retryRun();
      break;
    }
    case 'ArrowRight':
    case 'KeyL':
      if (game.state === 'story') game.storyNext();
      break;
    case 'ArrowLeft':
    case 'Backspace':
      if (game.state === 'story') game.storyPrev();
      break;
    case 'KeyE':
      if (game.state === 'playing') game.interact();
      break;
    case 'KeyF':
      if (game.state === 'playing') game.useMatch();
      break;
    default:
      break;
  }
  if (ui) ui.sync();
}

function onKeyUp(e) {
  pressed.delete(e.code);
  applyMoveInput();
}

window.addEventListener('keydown', onKeyDown);
window.addEventListener('keyup', onKeyUp);
window.addEventListener('blur', clearInputs);

// 第一个手势里唤醒 AudioContext（浏览器要求用户授权后才能出声）。
window.addEventListener('pointerdown', () => audio.unlock(), { capture: true, passive: true });
window.addEventListener('keydown', () => audio.unlock(), { capture: true });

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return; // 触屏交给虚拟摇杆
  setPointerFromEvent(e);
});
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') return;
  setPointerFromEvent(e);
  if (e.button !== 0 || game.state !== 'playing') return;
  game.mouseDown = true;
  if (canvas.setPointerCapture && e.pointerId != null) {
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* 忽略无法捕获的指针 */ }
  }
  e.preventDefault();
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('pointerup', (e) => {
  if (e.pointerType !== 'touch' && e.button === 0) game.mouseDown = false;
});
window.addEventListener('pointercancel', (e) => {
  if (e.pointerType !== 'touch') game.mouseDown = false;
});
window.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') enableTouchMode();
  else if (e.pointerType) disableTouchMode();
}, { capture: true, passive: true });
// 混合设备（触屏笔记本、带触控板的平板）按最近一次输入切换：一动鼠标就回到鼠标瞄准。
window.addEventListener('pointermove', (e) => {
  if (!e.pointerType || e.pointerType === 'touch') return;
  const previous = lastMouseMove;
  lastMouseMove = { x: e.clientX, y: e.clientY };
  // 只认真实的指针位移。页面布局变化时，浏览器有时会在鼠标静止的情况下补发
  // pointermove；如果只凭 pointerType 就切回桌面模式，触屏界面会被莫名关掉。
  if (!touchMode || !previous) return;
  if (Math.hypot(e.clientX - previous.x, e.clientY - previous.y) >= 3) disableTouchMode();
}, { capture: true, passive: true });

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  clearInputs();
  if (game.state === 'playing') {
    game.pause();
    if (ui) ui.sync(true);
  }
});

ui = createUI(uiRoot, game, {
  toggleMute: toggleSound,
  afterChange() {
    if (!audio.isMuted()) audio.play('ui');
  },
});
touch = createTouchControls(document.getElementById('touch'), game, {
  onMove(x, y) {
    touchVec.x = x;
    touchVec.y = y;
    applyMoveInput();
  },
  onDash() { if (game.state === 'playing') game.tryDash(); },
  onInteract() {
    if (game.state === 'playing') game.interact();
    if (ui) ui.sync(true);
  },
  onMatch() { if (game.state === 'playing') game.useMatch(); },
  onPause() {
    if (game.state === 'playing') game.pause();
    if (ui) ui.sync(true);
  },
});
if (touchMode) touch.setEnabled(true);
refreshOrientation();

// 初始标题先同步一次，避免第一帧出现空白 Flash。
ui.sync(true);
stage.dataset.state = game.state;

let last = performance.now();
let clock = 0;
let firstFrame = true;

function frame(now) {
  let raw = (now - last) / 1000;
  last = now;
  if (!Number.isFinite(raw) || raw < 0) raw = 0;
  // 切到后台再回来时不要一口气补算十分钟的怪物。
  const dt = Math.min(raw, 0.05);
  clock += Math.min(raw, 0.25);

  if (game.state !== 'playing' && game.mouseDown) game.mouseDown = false;
  if (game.state !== 'playing' && touch?.isEngaged()) touch.reset();
  if (touch) touch.update();
  game.update(dt);
  ui.sync();
  if (stage.dataset.state !== game.state) stage.dataset.state = game.state;

  // 切到后台再回来时 canvas 可能丢失内容，重画一帧即可；这里不用额外处理。
  drawGame(ctx, game, clock);
  firstFrame = false;
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// 便于调试和自动化测试读取；不参与正式规则。
window.__wickbone = { game, audio, get ui() { return ui; }, canvas };
