/* Starlight Path: a night-sky platformer where each beacon unlocks a part of the CV. */
(function () {
  'use strict';
  const W = 5700, H = 540, VW = 960, GY = 470, FRAME = 1000 / 60;
  const $ = id => document.getElementById(id);
  const cv = $('game'), g = cv.getContext('2d');
  const CV = window.CV, Snd = window.Sound;

  /* ---------- level data ---------- */
  const PLATFORMS = [
    [0, 470, 900], [980, 410, 120], [1150, 350, 120], [1300, 470, 500],
    [1900, 470, 200], [2150, 420, 110], [2320, 360, 110], [2480, 300, 110], [2650, 380, 100], [2820, 470, 520],
    [3450, 470, 250], [3780, 420, 120], [3980, 360, 120], [4180, 420, 120], [4380, 470, 450],
    [4930, 470, 770]
  ].map(([x, y, w]) => ({ x, y, w }));
  const BEACONS = [{ x: 1550 }, { x: 3000 }, { x: 4600 }, { x: 5250 }];
  const ENEMY_DEFS = [[400, 800], [1650, 1780], [3080, 3300], [4650, 4810], [5400, 5650]];

  const stars = [];
  PLATFORMS.forEach(p => {
    if (p.w <= 250) stars.push({ x: p.x + p.w / 2, y: p.y - 50 });
    else for (let x = p.x + 80; x < p.x + p.w - 40; x += 160) stars.push({ x, y: p.y - 50 });
  });
  for (let i = 0; i < PLATFORMS.length - 1; i++) {
    const a = PLATFORMS[i], b = PLATFORMS[i + 1], s = a.x + a.w;
    if (b.x - s >= 90) stars.push({ x: (s + b.x) / 2, y: Math.min(a.y, b.y) - 90 });
  }
  stars.forEach(s => (s.got = false));

  /* ---------- state ---------- */
  let state = 'title';                       // title | play | modal
  const p = { x: 60, y: GY - 32, w: 22, h: 32, vx: 0, vy: 0, on: false, face: 1 };
  let check = { x: 60, y: GY - 32 };
  const keys = { l: 0, r: 0, j: 0 };
  const lit = [false, false, false, false];
  let jumpBuf = 0, coyote = 0, flash = 0, deaths = 0, score = 0, frames = 0, near = -1, camX = 0, tick = 0;
  let enemies = ENEMY_DEFS.map(([a, b]) => ({ x: a, y: GY - 22, w: 26, h: 22, min: a, max: b, dir: 1, alive: true }));
  const parts = [];
  const bg = Array.from({ length: 140 }, () => ({
    x: Math.random() * VW, y: Math.random() * 330, r: Math.random() < 0.15 ? 3 : 2,
    d: 0.04 + Math.random() * 0.12, f: 0.5 + Math.random() * 2
  }));

  /* ---------- helpers ---------- */
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  const fmt = f => { const s = Math.floor(f / 60); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const litCount = () => lit.filter(Boolean).length;
  function burst(x, y, col, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, s = 1 + Math.random() * 3;
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: 30 + Math.random() * 20, col });
    }
  }
  function hud() {
    $('hudStars').textContent = '✦ ' + score + '/' + stars.length;
    $('hudBeacons').textContent = '☾ ' + litCount() + '/4 beacons';
    $('hudTime').textContent = fmt(frames);
  }
  function setMuteLabel() { $('mute').textContent = Snd.isMuted() ? '♪ off (M)' : '♪ on (M)'; }

  /* ---------- gameplay ---------- */
  function respawn() {
    p.x = check.x; p.y = check.y; p.vx = p.vy = 0; flash = 45; deaths++;
    Snd.sfx('hurt');
  }

  function update() {
    frames++;
    const dir = keys.r - keys.l;
    p.vx += (dir * 4.2 - p.vx) * 0.22;
    if (dir) p.face = dir;
    p.vy = Math.min(p.vy + 0.6, 14);
    if (!keys.j && p.vy < -4) p.vy *= 0.6;

    const prevBottom = p.y + p.h;
    p.x = Math.max(0, Math.min(W - p.w, p.x + p.vx));
    p.y += p.vy;
    p.on = false;
    if (p.vy >= 0) {
      for (const pl of PLATFORMS) {
        if (p.x + p.w > pl.x && p.x < pl.x + pl.w && prevBottom <= pl.y + 1 && p.y + p.h >= pl.y) {
          p.y = pl.y - p.h; p.vy = 0; p.on = true; break;
        }
      }
    }
    coyote = p.on ? 6 : coyote - 1;
    if (jumpBuf > 0) jumpBuf--;
    if (jumpBuf > 0 && coyote > 0) { p.vy = -12.2; jumpBuf = 0; coyote = 0; Snd.sfx('jump'); }
    if (p.y > H + 150) respawn();

    const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    for (const s of stars) {
      if (!s.got && Math.abs(s.x - cx) < 26 && Math.abs(s.y - cy) < 30) {
        s.got = true; score++; Snd.sfx('star'); burst(s.x, s.y, '#ffe9a0', 10); hud();
      }
    }
    for (const e of enemies) {
      if (!e.alive) continue;
      e.x += e.dir * 1.1;
      if (e.x < e.min) { e.x = e.min; e.dir = 1; }
      if (e.x + e.w > e.max) { e.x = e.max - e.w; e.dir = -1; }
      if (p.x + p.w > e.x && p.x < e.x + e.w && p.y + p.h > e.y && p.y < e.y + e.h) {
        if (p.vy > 0 && prevBottom <= e.y + 10) {
          e.alive = false; p.vy = -9; Snd.sfx('stomp'); burst(e.x + 13, e.y + 10, '#c9a6ff', 14);
        } else if (flash <= 0) respawn();
      }
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const q = parts[i]; q.x += q.vx; q.y += q.vy; q.vy += 0.08;
      if (--q.life <= 0) parts.splice(i, 1);
    }
    if (flash > 0) flash--;

    near = -1;
    if (p.on && Math.abs(p.y + p.h - GY) < 2) near = BEACONS.findIndex(b => Math.abs(cx - b.x) < 60);
    const pr = $('prompt');
    pr.classList.toggle('show', near >= 0);
    if (near >= 0) pr.textContent = (lit[near] ? 'Press E to read again: ' : 'Press E to light: ') + CV.zones[near].title;
    if (frames % 30 === 0) hud();
  }

  function interact() {
    if (state !== 'play' || near < 0) return;
    openZone(near);
  }

  function openZone(i) {
    const z = CV.zones[i];
    const locked = i === 3 && litCount() < 3;
    if (!locked && !lit[i]) {
      lit[i] = true; Snd.sfx('beacon'); burst(BEACONS[i].x, GY - 78, '#ffd36b', 30);
      if (i < 3) check = { x: BEACONS[i].x - 11, y: GY - p.h };
    }
    const c = $('card');
    c.replaceChildren();
    c.appendChild(el('h2', '', z.icon + ' ' + z.title));
    c.appendChild(el('p', 'sub', z.subtitle));
    if (locked) {
      c.appendChild(el('p', '', 'This beacon wakes up after you light the About, Skills and Projects beacons.'));
    } else {
      z.blocks.forEach(b => {
        c.appendChild(el('h3', '', (b.icon ? b.icon + ' ' : '') + b.h));
        if (b.items) {
          const list = el('ul', 'beacon-languages');
          b.items.forEach(item => list.appendChild(el('li', '', item)));
          c.appendChild(list);
        }
        if (b.p) c.appendChild(el('p', '', b.p));
        if (b.note) c.appendChild(el('p', 'beacon-note', b.note));
      });
      if (z.links) {
        const row = el('div', 'links');
        z.links.forEach(l => { const a = el('a', '', l.label); a.href = l.url; a.target = '_blank'; a.rel = 'noopener'; row.appendChild(a); });
        c.appendChild(row);
      }
    }
    if (i === 3 && !locked) {
      let best = frames;
      try {
        const old = parseInt(localStorage.getItem('bestTime'), 10);
        if (old && old < best) best = old; else localStorage.setItem('bestTime', String(best));
      } catch (e) {}
      c.appendChild(el('p', 'sum', 'Run complete: ' + score + '/' + stars.length + ' stars, ' + fmt(frames) +
        ', ' + deaths + ' respawns. Best time: ' + fmt(best) + '.'));
    }
    const btn = el('button', 'btn', 'Keep exploring');
    btn.addEventListener('click', closeModal);
    c.appendChild(btn);
    keys.l = keys.r = keys.j = 0;
    state = 'modal';
    $('modal').classList.remove('hidden');
    $('prompt').classList.remove('show');
    hud();
    btn.focus();
  }

  function closeModal() {
    if (state !== 'modal') return;
    state = 'play';
    $('modal').classList.add('hidden');
  }

  /* ---------- input ---------- */
  const MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'j', KeyW: 'j', Space: 'j' };
  addEventListener('keydown', e => {
    if (e.repeat) return;
    if (e.code === 'KeyM') { Snd.toggle(); setMuteLabel(); return; }
    if (state === 'modal') {
      if (['KeyE', 'Enter', 'Escape', 'Space'].includes(e.code)) { e.preventDefault(); closeModal(); }
      return;
    }
    if (state !== 'play') return;
    const k = MAP[e.code];
    if (k) { e.preventDefault(); if (k === 'j' && !keys.j) jumpBuf = 6; keys[k] = 1; }
    if (e.code === 'KeyE' || e.code === 'Enter') { e.preventDefault(); interact(); }
  });
  addEventListener('keyup', e => { const k = MAP[e.code]; if (k) keys[k] = 0; });
  addEventListener('blur', () => { keys.l = keys.r = keys.j = 0; });

  document.querySelectorAll('[data-k]').forEach(b => {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (state === 'modal') { closeModal(); return; }
      if (state !== 'play') return;
      if (k === 'a') interact();
      else { if (k === 'j' && !keys.j) jumpBuf = 6; keys[k] = 1; }
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => { if (k !== 'a') keys[k] = 0; }));
  });

  $('start').addEventListener('click', () => {
    Snd.init(); setMuteLabel();
    state = 'play';
    $('title').classList.add('hidden');
  });
  $('mute').addEventListener('click', () => { Snd.toggle(); setMuteLabel(); });

  /* ---------- drawing ---------- */
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#070b24'); sky.addColorStop(0.65, '#2a2560'); sky.addColorStop(1, '#7a3f6b');

  function ridge(par, col, base, amp, fr) {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= VW; x += 24) {
      const wx = x + camX * par;
      g.lineTo(x, base - Math.abs(Math.sin(wx * fr)) * amp - Math.sin(wx * fr * 2.7) * amp * 0.2);
    }
    g.lineTo(VW, H); g.fill();
  }

  function drawPlayer() {
    if (flash > 0 && Math.floor(flash / 3) % 2) return;
    const x = Math.round(p.x), y = Math.round(p.y), f = p.face;
    const lx = x + p.w / 2 + f * 15, ly = y + 18;
    const glow = g.createRadialGradient(lx, ly, 2, lx, ly, 70);
    glow.addColorStop(0, 'rgba(255,220,130,0.55)'); glow.addColorStop(1, 'rgba(255,220,130,0)');
    g.fillStyle = glow; g.fillRect(lx - 70, ly - 70, 140, 140);
    const sw = p.on && Math.abs(p.vx) > 0.6 ? Math.sin(tick * 0.4) * 4 : 0;
    g.fillStyle = '#2b2f66'; g.fillRect(x + 4 + sw, y + 24, 6, 8); g.fillRect(x + 12 - sw, y + 24, 6, 8);
    g.fillStyle = '#6f7cff'; g.fillRect(x + 3, y + 11, 16, 14);
    g.fillStyle = '#ff7a90'; g.fillRect(x + 2, y + 10, 18, 4);
    g.fillRect(f > 0 ? x - 7 : x + 21, y + 11 + Math.sin(tick * 0.2) * 2, 8, 3);
    g.fillStyle = '#ffe0c2'; g.fillRect(x + 4, y, 14, 11);
    g.fillStyle = '#1a1d44'; g.fillRect(x + (f > 0 ? 12 : 6), y + 4, 3, 3);
    g.fillStyle = '#8a8fd0'; g.fillRect(lx - 1, ly - 10, 2, 10);
    g.fillStyle = '#ffd36b'; g.fillRect(lx - 4, ly, 8, 9);
  }

  function draw(t) {
    camX = Math.max(0, Math.min(W - VW, p.x + p.w / 2 - VW * 0.4));
    g.fillStyle = sky; g.fillRect(0, 0, VW, H);
    g.fillStyle = '#fff';
    for (const s of bg) {
      const x = (((s.x - camX * s.d) % VW) + VW) % VW;
      g.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.001 * s.f + s.x));
      g.fillRect(x, s.y, s.r, s.r);
    }
    g.globalAlpha = 1;
    const mg = g.createRadialGradient(800, 110, 10, 800, 110, 120);
    mg.addColorStop(0, 'rgba(255,244,214,0.35)'); mg.addColorStop(1, 'rgba(255,244,214,0)');
    g.fillStyle = mg; g.fillRect(680, 0, 240, 240);
    g.fillStyle = '#fff4d6'; g.beginPath(); g.arc(800, 110, 34, 0, 6.283); g.fill();
    ridge(0.25, '#1d2358', 400, 70, 0.004);
    ridge(0.5, '#141a42', 470, 60, 0.007);

    g.save(); g.translate(-Math.round(camX), 0);
    for (const pl of PLATFORMS) {
      if (pl.x > camX + VW || pl.x + pl.w < camX) continue;
      g.fillStyle = '#352f6b'; g.fillRect(pl.x, pl.y + 6, pl.w, 16);
      g.beginPath(); g.moveTo(pl.x, pl.y + 22); g.lineTo(pl.x + pl.w, pl.y + 22);
      g.lineTo(pl.x + pl.w / 2, pl.y + 22 + Math.min(70, pl.w * 0.25)); g.closePath(); g.fill();
      g.fillStyle = '#6be3b1'; g.fillRect(pl.x, pl.y, pl.w, 7);
    }
    BEACONS.forEach((b, i) => {
      g.fillStyle = '#9aa3d8'; g.fillRect(b.x - 3, GY - 72, 6, 72);
      if (lit[i]) {
        g.fillStyle = 'rgba(255,211,107,0.12)'; g.fillRect(b.x - 14, 0, 28, GY - 80);
        g.shadowColor = '#ffd36b'; g.shadowBlur = 20 + Math.sin(t * 0.005) * 8;
      }
      g.fillStyle = lit[i] ? '#ffd36b' : '#4b5189';
      g.beginPath(); g.arc(b.x, GY - 80, 12, 0, 6.283); g.fill();
      g.shadowBlur = 0;
      g.fillStyle = '#d9dcff'; g.font = '600 14px system-ui, sans-serif'; g.textAlign = 'center';
      g.fillText(CV.zones[i].title, b.x, GY - 104);
    });
    for (const s of stars) {
      if (s.got) continue;
      const y = s.y + Math.sin(t * 0.004 + s.x) * 4;
      g.fillStyle = '#ffe9a0';
      g.beginPath(); g.moveTo(s.x, y - 10); g.lineTo(s.x + 4, y - 4); g.lineTo(s.x + 10, y);
      g.lineTo(s.x + 4, y + 4); g.lineTo(s.x, y + 10); g.lineTo(s.x - 4, y + 4);
      g.lineTo(s.x - 10, y); g.lineTo(s.x - 4, y - 4); g.closePath(); g.fill();
    }
    for (const e of enemies) {
      if (!e.alive) continue;
      const j = Math.sin(t * 0.03 + e.x) * 1.5;
      g.fillStyle = '#7a4fd1'; g.fillRect(e.x + j, e.y, e.w, e.h);
      g.fillStyle = '#c9a6ff'; g.fillRect(e.x - j, e.y + 4, e.w, 3);
      g.fillStyle = '#fff'; g.fillRect(e.x + 5, e.y + 9, 5, 5); g.fillRect(e.x + 16, e.y + 9, 5, 5);
    }
    drawPlayer();
    for (const q of parts) { g.globalAlpha = Math.min(1, q.life / 25); g.fillStyle = q.col; g.fillRect(q.x, q.y, 3, 3); }
    g.globalAlpha = 1;
    g.restore();
  }

  function frame(now) {
    acc += Math.min(100, now - last); last = now;
    while (acc >= FRAME) { if (state === 'play') update(); tick++; acc -= FRAME; }
    draw(now);
    requestAnimationFrame(frame);
  }
  let last = performance.now(), acc = 0;
  hud(); setMuteLabel();
  requestAnimationFrame(frame);
})();
