// 残灯 WICKBONE — 触屏双摇杆与动作按钮。
// 只在触屏模式的 playing 状态显示；左手移动，右手瞄准并自动洒出光屑。
const clampMag = (x, y) => {
  const m = Math.hypot(x, y);
  return m > 1 ? { x: x / m, y: y / m, m: 1 } : { x, y, m };
};

export function createTouchControls(root, game, actions = {}) {
  if (!root) {
    return { update() {}, reset() {}, setEnabled() {}, isEngaged: () => false };
  }

  const sticks = {
    move: root.querySelector('[data-stick="move"]'),
    aim: root.querySelector('[data-stick="aim"]'),
  };
  const live = { move: null, aim: null };
  const vec = { move: { x: 0, y: 0 }, aim: { x: 0, y: 0 } };
  const buttons = {};
  for (const el of root.querySelectorAll('[data-touch]')) buttons[el.dataset.touch] = el;
  const badge = root.querySelector('[data-badge="matches"]');
  let enabled = false;
  let readyShown = null;
  let dashShown = null;
  let countShown = null;

  function paint(kind) {
    const el = sticks[kind];
    if (!el) return;
    el.style.setProperty('--kx', `${vec[kind].x * 46}px`);
    el.style.setProperty('--ky', `${vec[kind].y * 46}px`);
  }

  function measure(kind, e) {
    const el = sticks[kind];
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const reach = rect.width * 0.25;
    const v = clampMag((e.clientX - cx) / reach, (e.clientY - cy) / reach);
    vec[kind].x = v.x;
    vec[kind].y = v.y;
    paint(kind);
    if (kind === 'move') actions.onMove?.(v.x, v.y);
    else game.mouseDown = v.m > 0.16;
  }

  function endStick(kind, pointerId) {
    if (pointerId !== undefined && live[kind] !== pointerId) return;
    if (live[kind] === null) return;
    live[kind] = null;
    vec[kind].x = 0;
    vec[kind].y = 0;
    sticks[kind]?.classList.remove('engaged');
    paint(kind);
    if (kind === 'move') {
      actions.onMove?.(0, 0);
    } else {
      game.mouseDown = false;
      game.touchAiming = false;
    }
  }

  function bindStick(kind) {
    const el = sticks[kind];
    if (!el) return;
    el.addEventListener('pointerdown', (e) => {
      if (!enabled || game.state !== 'playing') return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (live[kind] !== null) return;
      e.preventDefault();
      live[kind] = e.pointerId;
      el.classList.add('engaged');
      try { el.setPointerCapture(e.pointerId); } catch (_) { /* 某些浏览器不支持指针捕获 */ }
      measure(kind, e);
    });
    el.addEventListener('pointermove', (e) => {
      if (live[kind] !== e.pointerId) return;
      e.preventDefault();
      measure(kind, e);
    });
    const release = (e) => {
      if (live[kind] !== e.pointerId) return;
      e.preventDefault();
      endStick(kind, e.pointerId);
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('lostpointercapture', release);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  bindStick('move');
  bindStick('aim');

  const handlers = {
    dash: () => actions.onDash?.(),
    interact: () => actions.onInteract?.(),
    match: () => actions.onMatch?.(),
    pause: () => actions.onPause?.(),
  };
  for (const [name, el] of Object.entries(buttons)) {
    el.addEventListener('pointerdown', (e) => {
      if (!enabled || game.state !== 'playing') return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      handlers[name]?.();
    });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  function reset() {
    for (const kind of ['move', 'aim']) {
      if (live[kind] !== null) {
        try {
          const el = sticks[kind];
          if (el?.hasPointerCapture?.(live[kind])) el.releasePointerCapture(live[kind]);
        } catch (_) { /* 指针已经离开 */ }
      }
      live[kind] = null;
      vec[kind].x = 0;
      vec[kind].y = 0;
      sticks[kind]?.classList.remove('engaged');
      paint(kind);
    }
    actions.onMove?.(0, 0);
    game.mouseDown = false;
    game.touchAiming = false;
  }

  function update() {
    if (!enabled || game.state !== 'playing' || !game.player) return;
    const p = game.player;
    const aiming = live.aim !== null && Math.hypot(vec.aim.x, vec.aim.y) > 0.16;
    game.touchAiming = aiming;
    const a = vec.aim;
    const m = Math.hypot(a.x, a.y);
    let ux, uy;
    if (aiming && m > 0.16) {
      ux = a.x / m;
      uy = a.y / m;
    } else {
      ux = Math.cos(p.aimAngle);
      uy = Math.sin(p.aimAngle);
    }
    // 指针始终放在角色前方：瞄准角由这一根“看不见的线”驱动，准星只在瞄准时显示。
    game.pointer.x = p.x + ux * 150;
    game.pointer.y = (p.y - 4) + uy * 150;

    const canInteract = !!game.findInteract();
    if (readyShown !== canInteract) {
      readyShown = canInteract;
      buttons.interact?.classList.toggle('is-ready', canInteract);
    }
    const dashReady = (game.player?.dash?.cd || 0) <= 0;
    if (dashShown !== dashReady) {
      dashShown = dashReady;
      buttons.dash?.classList.toggle('is-ready', dashReady);
    }
    const count = game.run?.matches ?? 0;
    if (countShown !== count) {
      countShown = count;
      if (badge) badge.textContent = String(count);
      buttons.match?.classList.toggle('is-empty', count <= 0);
    }
  }

  function setEnabled(value) {
    enabled = !!value;
    if (!enabled) reset();
  }

  function isEngaged() {
    return live.move !== null || live.aim !== null;
  }

  return { update, reset, setEnabled, isEngaged };
}
