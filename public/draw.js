/* © seoyuha. All rights reserved. 무단 복제·배포·수정 금지
   60초 수집 화면(집 안) 그리기 — 학생 화면과 교사 관전 화면이 함께 씀 */
(function () {
  'use strict';
  const E = window.E60, T = E.TILE;

  /* ---------- 그림 불러오기 (img/ 폴더의 파일을 바꾸면 게임 그림이 바뀜) ---------- */
  const IMG = {};
  function img(src) { if (!IMG[src]) { const i = new Image(); i.src = src; IMG[src] = i; } return IMG[src]; }
  E.ITEMS.forEach(it => { if (it.icon === 'img') img('img/items/' + it.id + '.png'); });
  E.CHARS.forEach(c => { img('img/chars/' + c.id + '.png'); img('img/chars/' + c.id + '_full.png'); img('img/chars/' + c.id + '_suit.png'); });
  const ready = i => i && i.complete && i.naturalWidth > 0;

  const FLOOR = {
    tile: ['#e9e2d0', '#ddd4bd'], tile2: ['#dfe9ee', '#cfdde4'], wood: ['#c99a64', '#bd8d58'], wood2: ['#b88956', '#ab7d4b'],
    carpet: ['#b8c7e8', '#adbde0'], carpet2: ['#f0c2c8', '#e8b5bc'], concrete: ['#9aa0a3', '#8f9598']
  };
  const FURN = {
    k: ['#7c8a96', '🍽️'], f: ['#dfe6ea', '🧊'], o: ['#555c63', '🍳'], t: ['#8a5a32', ''], s: ['#4f6fa8', '🛋️'], v: ['#2b2f36', '📺'],
    b: ['#f4f1ea', '🛏️'], w: ['#7a4e2d', '🚪'], h: ['#6e4524', '📚'], p: ['#3f7a3a', '🪴'], d: ['#9b6a3f', '💻'], x: ['#b08a55', '📦']
  };

  // 바닥·벽·가구는 한 번만 그려 두고 다시 씀
  const cache = new Map();
  function background(house) {
    const key = house.seed;
    if (cache.has(key)) return cache.get(key);
    const cv = document.createElement('canvas'); cv.width = E.W; cv.height = E.H;
    const g = cv.getContext('2d');
    g.fillStyle = '#20262b'; g.fillRect(0, 0, E.W, E.H);
    const grid = house.grid;
    for (let y = 0; y < E.ROWS; y++) for (let x = 0; x < E.COLS; x++) {
      const c = grid[y][x]; if (c === '#') continue;
      const r = house.roomOf[y][x], st = r >= 0 ? house.rooms[r].style : 'wood';
      const pal = FLOOR[st] || FLOOR.wood;
      g.fillStyle = pal[(x + y) % 2]; g.fillRect(x * T, y * T, T, T);
      if (c === 'D') { g.fillStyle = '#a77a48'; g.fillRect(x * T, y * T, T, T); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x * T + 4, y * T + 4, T - 8, T - 8); }
    }
    // 벽
    for (let y = 0; y < E.ROWS; y++) for (let x = 0; x < E.COLS; x++) {
      if (grid[y][x] !== '#') continue;
      g.fillStyle = '#4a3a2e'; g.fillRect(x * T, y * T, T, T);
      g.fillStyle = '#6b5442'; g.fillRect(x * T, y * T, T, T * 0.35);
    }
    // 가구 (이어진 같은 글자는 하나로 그림)
    const done = new Set();
    for (let y = 0; y < E.ROWS; y++) for (let x = 0; x < E.COLS; x++) {
      const c = grid[y][x]; if (!FURN[c] || done.has(x + ',' + y)) continue;
      let w = 1, h = 1; while (grid[y][x + w] === c) w++; while (grid[y + h] && grid[y + h][x] === c) h++;
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) done.add((x + xx) + ',' + (y + yy));
      const [col, emo] = FURN[c], px = x * T + 3, py = y * T + 3, pw = w * T - 6, ph = h * T - 6;
      g.fillStyle = 'rgba(0,0,0,.25)'; round(g, px + 3, py + 5, pw, ph, 7); g.fill();
      g.fillStyle = col; round(g, px, py, pw, ph, 7); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.stroke();
      if (c === 'b') { g.fillStyle = '#7fa6d9'; round(g, px + 3, py + ph * 0.35, pw - 6, ph * 0.62, 5); g.fill(); g.fillStyle = '#fff'; round(g, px + 5, py + 4, pw - 10, ph * 0.22, 4); g.fill(); }
      if (c === 't') { g.fillStyle = '#a7754a'; round(g, px + 4, py + 4, pw - 8, ph - 8, 5); g.fill(); }
      if (emo) { g.font = Math.min(26, Math.min(pw, ph) * 0.7) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(emo, px + pw / 2, py + ph / 2 + 1); }
    }
    // 방 이름
    g.textAlign = 'center'; g.textBaseline = 'middle';
    house.rooms.forEach(r => {
      const x = (r.lx + 0.5) * T; let y = (r.ly + 0.5) * T - 26;
      if (Math.abs(x - house.hx) < T * 2.2 && Math.abs(y - house.hy) < T * 2) y = house.hy - T * 1.7; // 벙커 입구에 가리지 않게
      g.font = 'bold 15px "Noto Sans KR",sans-serif'; const w = Math.max(g.measureText(r.ko).width, 60) + 16;
      g.fillStyle = 'rgba(255,255,255,.55)'; round(g, x - w / 2, y - 12, w, 34, 8); g.fill();
      g.fillStyle = '#3b2c22'; g.fillText(r.ko, x, y - 1);
      g.font = '11px sans-serif'; g.fillStyle = '#5b4a3c'; g.fillText(r.en, x, y + 13);
    });
    // 벙커 입구
    const bx = house.hx - T, by = house.hy - T;
    g.fillStyle = '#2a2a2a'; g.fillRect(bx, by, 2 * T, 2 * T);
    for (let i = -2 * T; i < 2 * T; i += 14) { g.save(); g.beginPath(); g.rect(bx, by, 2 * T, 2 * T); g.clip(); g.fillStyle = '#f2c230'; g.beginPath(); g.moveTo(bx + i, by); g.lineTo(bx + i + 7, by); g.lineTo(bx + i + 7 + 2 * T, by + 2 * T); g.lineTo(bx + i + 2 * T, by + 2 * T); g.fill(); g.restore(); }
    g.fillStyle = '#111'; g.fillRect(bx + 10, by + 10, 2 * T - 20, 2 * T - 20);
    g.strokeStyle = '#c9a25a'; g.lineWidth = 3;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(bx + 24, by + 18 + i * 13); g.lineTo(bx + 2 * T - 24, by + 18 + i * 13); g.stroke(); }
    g.beginPath(); g.moveTo(bx + 24, by + 12); g.lineTo(bx + 24, by + 2 * T - 12); g.moveTo(bx + 2 * T - 24, by + 12); g.lineTo(bx + 2 * T - 24, by + 2 * T - 12); g.stroke();
    cache.set(key, cv); if (cache.size > 40) cache.delete(cache.keys().next().value);
    return cv;
  }
  function round(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  function drawItem(g, it, x, y, s, t) {
    const pulse = 1 + Math.sin(t * 4 + x) * 0.05;
    g.save(); g.translate(x, y); g.scale(pulse, pulse);
    g.fillStyle = 'rgba(255,230,90,.35)'; g.beginPath(); g.arc(0, 0, s * 0.62, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255,220,60,.9)'; g.lineWidth = 2; g.stroke();
    const im = it.icon === 'img' ? IMG['img/items/' + it.id + '.png'] : null;
    if (ready(im)) { const r = im.naturalWidth / im.naturalHeight; const w = r >= 1 ? s : s * r, h = r >= 1 ? s / r : s; g.drawImage(im, -w / 2, -h / 2, w, h); }
    else { g.font = (s * 0.72) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(it.icon === 'img' ? '📦' : it.icon, 0, 2); }
    if (it.slots === 2) { g.fillStyle = '#ff7a2f'; g.beginPath(); g.arc(s * 0.42, -s * 0.42, 9, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('2', s * 0.42, -s * 0.42 + 1); }
    g.restore();
  }

  // 전신 그림(발이 x,y). 그림이 없으면 동그라미 얼굴로 대신 그림
  function drawSprite(g, charId, kind, x, y, h, opt) {
    const im = IMG['img/chars/' + charId + '_' + kind + '.png'];
    if (!ready(im)) return false;
    const w = h * im.naturalWidth / im.naturalHeight;
    g.save();
    g.fillStyle = 'rgba(0,0,0,.32)'; g.beginPath(); g.ellipse(x, y, Math.max(12, w * 0.42), 6, 0, 0, Math.PI * 2); g.fill();
    if (opt && opt.me) { g.strokeStyle = '#ffe14d'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, Math.max(14, w * 0.5), 8, 0, 0, Math.PI * 2); g.stroke(); }
    g.drawImage(im, x - w / 2, y - h, w, h);
    if (opt && opt.label) {
      g.font = 'bold 13px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const lw = g.measureText(opt.label).width + 14; g.fillStyle = opt.me ? 'rgba(255,214,0,.95)' : 'rgba(255,255,255,.92)';
      round(g, x - lw / 2, y - h - 22, lw, 20, 9); g.fill(); g.fillStyle = '#222'; g.fillText(opt.label, x, y - h - 12);
    }
    g.restore();
    return true;
  }
  function drawPerson(g, charId, x, y, r, opt) {
    const im = IMG['img/chars/' + charId + '.png'], c = E.CHARS.find(c => c.id === charId) || E.CHARS[0];
    g.save();
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, y + r * 0.9, r * 0.9, r * 0.35, 0, 0, Math.PI * 2); g.fill();
    if (opt && opt.bag) { g.fillStyle = '#7a5a2a'; round(g, x - r * 0.75, y - r * 0.2, r * 1.5, r * 1.15, 6); g.fill(); }
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = c.color; g.fill();
    g.save(); g.beginPath(); g.arc(x, y, r - 3, 0, Math.PI * 2); g.clip();
    if (ready(im)) g.drawImage(im, x - r, y - r * 1.05, r * 2, r * 2.5); else { g.fillStyle = '#ffe0bd'; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.restore();
    g.lineWidth = 3; g.strokeStyle = opt && opt.me ? '#ffe14d' : '#fff'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
    if (opt && opt.label) {
      g.font = 'bold 13px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const w = g.measureText(opt.label).width + 14; g.fillStyle = opt.me ? 'rgba(255,214,0,.95)' : 'rgba(255,255,255,.92)';
      round(g, x - w / 2, y - r - 26, w, 20, 9); g.fill(); g.fillStyle = '#222'; g.fillText(opt.label, x, y - r - 16);
    }
    g.restore();
  }

  /* 상태(st): {px,py, taken:Set|array 물품 id, fam:[id 구조됨], carry:[{item|fam}], t:남은초, me:bool, labels:bool} */
  function drawHouse(g, house, st, time) {
    g.drawImage(background(house), 0, 0);
    const taken = st.taken instanceof Set ? st.taken : new Set(st.taken || []);
    const t = time || 0;
    // 물품
    house.items.forEach(o => {
      if (taken.has(o.id)) return;
      const it = E.ITEM[o.item]; drawItem(g, it, o.x, o.y, 30, t);
      if (st.labels !== false) { g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(20,20,20,.75)'; const w = g.measureText(it.en).width + 8; round(g, o.x - w / 2, o.y + 17, w, 15, 6); g.fill(); g.fillStyle = '#fff'; g.fillText(it.en, o.x, o.y + 25); }
    });
    // 가족
    house.family.forEach(f => {
      if (taken.has(f.id)) return;
      const bob = Math.sin(t * 5 + f.x) * 2;
      const sp = drawSprite(g, f.char, 'full', f.x, f.y + 16, 50 + bob, {});
      if (!sp) drawPerson(g, f.char, f.x, f.y + bob, 17, {});
      const hy = sp ? f.y - 40 - bob : f.y - 27 + bob;
      g.font = 'bold 12px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = '#c62828'; g.lineWidth = 4;
      g.strokeText('Help!', f.x, hy); g.fillStyle = '#ffeb3b'; g.fillText('Help!', f.x, hy);
    });
    // 벙커 화살표
    if (st.carry && st.carry.length) {
      const a = Math.sin(t * 6) * 6;
      g.fillStyle = '#ffeb3b'; g.strokeStyle = '#000'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(house.hx, house.hy - 6 + a); g.lineTo(house.hx - 14, house.hy - 26 + a); g.lineTo(house.hx - 6, house.hy - 26 + a); g.lineTo(house.hx - 6, house.hy - 42 + a); g.lineTo(house.hx + 6, house.hy - 42 + a); g.lineTo(house.hx + 6, house.hy - 26 + a); g.lineTo(house.hx + 14, house.hy - 26 + a); g.closePath(); g.fill(); g.stroke();
    }
    // 따라오는 가족
    const carryFam = (st.carry || []).filter(c => c.fam);
    carryFam.forEach((c, i) => { const f = house.family.find(f => f.id === c.fam); if (f && !drawSprite(g, f.char, 'full', st.px - 24 - i * 12, st.py + 16, 40, {})) drawPerson(g, f.char, st.px - 26 - i * 10, st.py + 8, 14, {}); });
    // 나
    if (!drawSprite(g, st.char || 'minu', 'suit', st.px, st.py + 18, 58, { me: true, label: st.name || '나' })) drawPerson(g, st.char || 'minu', st.px, st.py, 18, { me: true, bag: true, label: st.name || '나' });
    // 남은 시간이 적으면 유독가스
    if (st.t != null && st.t < 20) {
      const k = (20 - Math.max(0, st.t)) / 20;
      const gr = g.createRadialGradient(E.W / 2, E.H / 2, E.H * (0.75 - k * 0.35), E.W / 2, E.H / 2, E.W * 0.75);
      gr.addColorStop(0, 'rgba(120,180,40,0)'); gr.addColorStop(1, 'rgba(120,170,30,' + (0.25 + k * 0.4) + ')');
      g.fillStyle = gr; g.fillRect(0, 0, E.W, E.H);
    }
  }
  E.draw = { drawHouse, drawItem, drawPerson, drawSprite, img, IMG, ready, background };
})();
