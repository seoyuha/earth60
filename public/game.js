/* © seoyuha. All rights reserved. 무단 복제·배포·수정 금지
   60초: 지구를 되살려라 — 학생 화면 */
(function () {
  'use strict';
  const E = window.E60, D = E.draw;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const IS_TEACHER = location.pathname.replace(/\/+$/, '') === '/teacher' || /[?&]teacher\b/.test(location.search);

  /* ---------- 공통 화면 도구 ---------- */
  function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); }
  function toast(t, ms) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('on'), ms || 2200); }
  function clearAchievement() { document.querySelector('.achievementFx')?.remove(); }
  function overlay(html) { if (html != null) clearAchievement(); $('#overlay').classList.remove('dead'); if (html == null) { $('#overlay').classList.add('hidden'); return; } $('#ovBody').innerHTML = html; $('#overlay').classList.remove('hidden'); }
  function itemIcon(id, cls) { const it = E.ITEM[id]; return it.icon === 'img' ? '<img class="' + (cls || '') + '" src="img/items/' + id + '.png" alt="' + esc(it.ko) + '">' : '<span class="e">' + it.icon + '</span>'; }
  const charImg = id => 'img/chars/' + id + '.png', fullImg = id => 'img/chars/' + id + '_full.png';
  // Endings use their own original illustrations; the character strip uses
  // only the existing family sprites, never regenerated faces or costumes.
  const castEndings = new Set(['true_hero','true_family','normal_empty','gray_alone','gray_family','space']);
  function endingArtwork(id, cast = []) {
    const en = E.ENDINGS[id] || E.ENDINGS.gray;
    const known = new Set(E.CHARS.map(c=>c.id));
    const roster = castEndings.has(id) ? [...new Set((Array.isArray(cast) ? cast : []).filter(c=>known.has(c)))].slice(0,4) : [];
    const sprites = roster.length ? '<div class="endingCast" aria-label="함께한 가족 캐릭터">' + roster.map(c=>'<img src="img/chars/'+c+(id==='space'?'_suit':'_full')+'.png" alt="'+esc(E.CHARS.find(x=>x.id===c).name)+'">').join('')+'</div>' : '';
    return '<div class="endingArt"><img class="endImg" src="img/scene/'+en.img+'.jpg" alt="'+esc(en.ko)+'">'+sprites+'</div>';
  }
  const endingTierBadge = (en) => en.img === 'end_v12_space' ? 'planet' : ({true:'medal_earth',normal:'medal_leaf',gray:'star',bad:'alert'}[en.tier] || 'star');
  window.E60UI = { show, toast, esc, itemIcon, charImg, endingArtwork, endingTierBadge };
  if ('ontouchstart' in window || navigator.maxTouchPoints > 0) document.body.classList.add('touch');
  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => show(b.dataset.go)));

  /* ---------- 소리 ---------- */
  let soundOn = localStorage.getItem('e60sound') !== 'off', AC = null;
  function beep(f, d, type, vol) {
    if (!soundOn) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(vol || 0.12, AC.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + (d || 0.15));
      o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + (d || 0.15));
    } catch (e) { }
  }
  const SFX = {
    pick: () => { beep(660, .08, 'square', .08); setTimeout(() => beep(990, .1, 'square', .08), 70); },
    drop: () => { beep(420, .1, 'triangle'); setTimeout(() => beep(620, .12, 'triangle'), 90); },
    ok: () => { beep(784, .12); setTimeout(() => beep(1047, .2), 110); },
    no: () => beep(200, .25, 'sawtooth', .08),
    tick: () => beep(1200, .05, 'square', .05),
    alarm: () => { beep(520, .3, 'sawtooth', .07); setTimeout(() => beep(390, .3, 'sawtooth', .07), 300); }
  };
  function say(text) { try { if (!text || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = 0.9; speechSynthesis.speak(u); } catch (e) { } }
  function syncSoundIcon() { $('#soundOff').classList.toggle('hidden', soundOn); }
  syncSoundIcon();
  $('#btnSound').onclick = () => { soundOn = !soundOn; localStorage.setItem('e60sound', soundOn ? 'on' : 'off'); syncSoundIcon(); toast(soundOn ? '🔊 소리 켬' : '🔇 소리 끔'); };
  $('#btnFull').onclick = () => { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch (e) { } };

  /* ---------- 게임 방법 ---------- */
  const HOW = [
    '<h2>① 60초 대피 🚨</h2><ul><li>유독가스가 오기 전 <b>60초</b> 안에 집 안 물건과 가족을 <b>벙커 입구</b>로 옮겨요.</li><li>가방은 <b>4칸</b>! 큰 물건은 2칸을 차지해요. 물건에 닿으면 저절로 주워요.</li><li>가족(Help!)은 가방이 비어 있을 때만 데려갈 수 있어요.</li><li>벙커 입구(노란 줄무늬)에 가면 물건이 들어가요. <b>시간이 끝날 때 입구 위에 서 있어야</b> 살아남아요!</li></ul><div class="ex">' + ['water', 'food', 'airfilter', 'waterfilter', 'solar', 'tools', 'seeds', 'meter'].map(id => '<span>' + itemIcon(id) + E.ITEM[id].en + '</span>').join('') + '</div>',
    '<h2>② 벙커 생활 📅</h2><ul><li>매일 <b>영어 미션 3문제</b>를 풀어 🌱 복원 에너지를 모아요. 한 번에 맞히면 2개, 다시 풀어 맞히면 1개!</li><li>틀리면 힌트를 보고 한 번 더 도전할 수 있어요.</li><li>그날의 <b>환경 사건</b>에서 알맞은 영어 행동을 골라요. (마지막 날은 영어 미션을 마치면 최종 결과가 나와요.)</li><li>🌱 에너지로 <b>복원 작업 · 탐사 · 치료</b>를 해요. 탐사에서 놓친 물건을 찾을 수 있어요.</li></ul>',
    '<h2>③ 지구를 되살려라 🌍</h2><ul><li>공기·물·전력·식량·가족 건강을 지켜요. 밤마다 조금씩 줄어들어요.</li><li><b>가족 건강이 0</b>이 되거나 <b>대피에 실패</b>하면 처음(60초 대피)부터 다시 시작해요.</li><li>4대 복원 프로젝트를 모두 끝내고 가족 건강이 30% 이상이면 <b>진엔딩: 다시 푸른 지구</b>! 진엔딩 조건이 아니면 2개 이상 완성 시 일반 엔딩, 0~1개 완성 시 불완전 엔딩이에요.</li><li>선생님이 ⏸ 멈추면 모두 잠시 멈춰요.</li></ul>'
  ];
  let howI = 0;
  function openHow() { howI = 0; renderHow(); $('#how').classList.remove('hidden'); }
  function renderHow() { $('#howBody').innerHTML = HOW[howI]; $('#howPage').textContent = (howI + 1) + ' / ' + HOW.length; $('#howPrev').disabled = howI === 0; $('#howNext').textContent = howI === HOW.length - 1 ? '닫기 ✔' : '다음 ▶'; }
  $('#howPrev').onclick = () => { if (howI > 0) { howI--; renderHow(); } };
  $('#howNext').onclick = () => { if (howI < HOW.length - 1) { howI++; renderHow(); } else $('#how').classList.add('hidden'); };
  $('#btnHow').onclick = openHow; $('#btnHow2').onclick = openHow;

  if (IS_TEACHER) { show('teacher'); return; }

  /* ---------- 입장 ---------- */
  const sock = io({ transports: ['websocket', 'polling'] });
  const S = { room: null, name: '', char: localStorage.getItem('e60char') || 'minu', resumeKey: '', run: null, paused: false, joined: false, linkReady: false };
  window.E60S = S; window.E60SOCK = sock; // 점검용
  function renderCharPick() {
    $('#charPick').innerHTML = E.CHARS.map(c => '<button data-c="' + c.id + '" class="' + (c.id === S.char ? 'on' : '') + '"><img src="' + fullImg(c.id) + '" alt="">' + c.name + '<small>' + c.role + '</small></button>').join('');
    $('#charPick').querySelectorAll('button').forEach(b => b.onclick = () => { S.char = b.dataset.c; localStorage.setItem('e60char', S.char); renderCharPick(); if (S.joined) { sock.emit('char', S.char); renderLobbyMe(); } });
  }
  $('#btnEnter').onclick = () => { renderCharPick(); $('#inCode').value = localStorage.getItem('e60code') || ''; $('#inName').value = localStorage.getItem('e60name') || ''; $('#joinErr').textContent = ''; show('join'); $('#inCode').focus(); };
  $('#btnTeacher').onclick = () => { show('teacher'); window.E60T && window.E60T.open(); };
  $('#btnContinue').onclick = () => {
    const c = localStorage.getItem('e60code'), n = localStorage.getItem('e60name');
    if (!c || !n) { toast('이어서 할 게임이 없어요. 학생 입장을 눌러 주세요.'); return; }
    doJoin(c, n, true);
  };
  $('#btnJoin').onclick = () => doJoin($('#inCode').value.trim(), $('#inName').value.trim(), false);
  $('#inName').addEventListener('keydown', e => { if (e.key === 'Enter') $('#btnJoin').click(); });
  let joinSerial=0;
  function doJoin(code, name, cont) {
    if (!/^\d{4}$/.test(code)) { $('#joinErr').textContent = '방 코드 4자리를 넣어 주세요.'; if (cont) toast('방 코드가 없어요.'); return; }
    if (!name) { $('#joinErr').textContent = '이름을 적어 주세요.'; return; }
    const resume = localStorage.getItem('e60resume:' + code + ':' + name) || '';
    const serial=++joinSerial,start=Date.now(),reconnecting=cont&&S.joined;
    S.linkReady=false;
    function showJoinError(m){$('#joinErr').textContent=m;toast(m);if(cont&&!S.joined){renderCharPick();show('join');}}
    function retry(){
      if(serial!==joinSerial)return;
      if(!reconnecting&&Date.now()-start>30000){showJoinError('연결 시간이 오래 걸려요. 다시 입장을 눌러 주세요.');return;}
      $('#joinErr').textContent='연결을 기다리고 있어요…';setTimeout(send,700);
    }
    function send(){
      if(serial!==joinSerial)return;
      if(!sock.connected){retry();return;}
      sock.timeout(6000).emit('join',{code,name,char:S.char,resume},(error,r)=>{
        if(serial!==joinSerial)return;
        if(error){retry();return;}
        if(!r||!r.ok){showJoinError((r&&r.err)||'들어갈 수 없어요.');return;}
        $('#joinErr').textContent='';
        S.joined=true;S.linkReady=true;S.room=r.room;S.name=r.name;S.char=r.char;S.resumeKey=r.resumeKey;
        localStorage.setItem('e60code',code);localStorage.setItem('e60name',r.name);localStorage.setItem('e60resume:'+code+':'+r.name,r.resumeKey);
        setPaused(r.room.paused);
        if(r.room.status==='play'){
          if(S.run&&S.run.phase){if(!((S.run.phase==='scav'&&SC)||S.run.phase==='dead'))resumeRun(S.run);return;}
          if(r.save&&r.save.phase)resumeRun(r.save);else newRun(true);
        }else enterLobby();
      });
    }
    $('#joinErr').textContent='서버에 연결하는 중…';send();
  }
  sock.on('connect', () => { if (S.joined) doJoin(localStorage.getItem('e60code'), S.name, true); });
  sock.on('disconnect',()=>{S.linkReady=false;});
  sock.on('room', r => { S.room = r; setPaused(r.paused); if (S.run && S.run.phase === 'bunker') renderBunker(); });
  sock.on('lobby', list => { if ($('#lobby').classList.contains('on')) renderLobbyList(list); });
  sock.on('start', () => { if (!S.run) newRun(true); });
  sock.on('ended', () => { joinSerial++; stopLoop(); S.run = null; S.joined = false; S.linkReady=false; setPaused(false); overlay('<h2>🏁 수업이 끝났어요</h2><p>오늘 지구를 지켜 줘서 고마워요!</p><button class="btn yellow" onclick="location.reload()">처음 화면으로</button>'); });
  sock.on('kicked', () => { joinSerial++; stopLoop(); S.run = null; S.joined = false; S.linkReady=false; overlay('<h2>방에서 나왔어요</h2><p>선생님께 여쭤보세요.</p><button class="btn" onclick="location.reload()">처음 화면으로</button>'); });

  function setPaused(p) {
    S.paused = !!p; $('#pause').classList.toggle('hidden', !S.paused);
    if (S.paused && window.speechSynthesis) speechSynthesis.cancel();
  }

  /* ---------- 대기실 ---------- */
  function unitLabel(r) { return r.unit === 0 ? '전체 복습 (1~12단원)' : r.unit + '단원 ' + ((r.titles && r.titles[r.unit]) || ''); }
  function enterLobby() {
    $('#lbCode').textContent = S.room.code; $('#lbUnit').textContent = '📘 ' + unitLabel(S.room); $('#lbDays').textContent = '📅 ' + S.room.days + '일 캠페인';
    renderLobbyMe(); renderLobbyList([]); show('lobby'); snap({ ph: 'lobby' });
    if (!localStorage.getItem('e60howSeen')) { localStorage.setItem('e60howSeen', '1'); openHow(); }
  }
  function renderLobbyMe() {
    const c = E.CHARS.find(x => x.id === S.char);
    $('#lbMe').innerHTML = '<img class="full" src="' + fullImg(S.char) + '" alt=""><div><b style="font-size:20px">' + esc(S.name) + '</b><br><span class="muted">나는 ' + c.name + ' (' + c.role + ')</span></div><div style="flex:1"></div><button class="btn small" id="lbChange">캐릭터 바꾸기</button>';
    $('#lbChange').onclick = () => { renderCharPick(); overlay('<h2>캐릭터 고르기</h2><div class="charPick" id="cp2"></div><div class="row"><span></span><button class="btn yellow" id="cpOk">확인</button></div>'); $('#cp2').innerHTML = $('#charPick').innerHTML; $('#cp2').querySelectorAll('button').forEach(b => b.onclick = () => { S.char = b.dataset.c; localStorage.setItem('e60char', S.char); sock.emit('char', S.char); $('#cp2').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); renderLobbyMe(); }); $('#cpOk').onclick = () => overlay(null); };
  }
  function renderLobbyList(list) { $('#lbList').innerHTML = list.length ? list.map(p => '<span><img src="' + charImg(p.char) + '" alt="">' + esc(p.name) + '</span>').join('') : '<span class="muted">친구들을 기다리는 중…</span>'; }

  /* ---------- 관전용 상태 보내기 ---------- */
  let lastSnap = 0;
  function snap(o) { o.char = S.char; sock.emit('snap', o); lastSnap = performance.now(); }
  function save() { if (S.run) sock.emit('save', S.run); }

  /* ================= 한 판 시작 ================= */
  function confirmRestart() {
    if (!S.joined || !S.run || S.room?.status !== 'play') return;
    if (S.paused) return toast('선생님이 멈춰 두었어요.');
    if (!sock.connected || !S.linkReady) return toast('연결을 확인한 후 다시 시작해 주세요.');
    if (!window.confirm('지금까지의 이번 판 진행을 지우고 60초 대피부터 다시 시작할까요?')) return;
    if (S.paused || !S.linkReady) return;
    if (window.speechSynthesis) speechSynthesis.cancel();
    newRun(true);
  }
  $('#restartScav').onclick = confirmRestart;
  $('#restartBunker').onclick = confirmRestart;
  function newRun(countdown) {
    qBusy=false; qSerial++;
    overlay(null);
    S.run = { phase: 'scav', seed: (Math.random() * 1e9) | 0, deaths: (S.run && S.run.deaths) || 0 };
    sock.emit('run', { type: 'start' });
    startScav(countdown);
  }
  function resumeRun(r) {
    S.run = r; overlay(null);
    if (r.phase === 'bunker') { show('bunker'); renderBunker(); snapBunker(); }
    else if (r.phase === 'ending') showEnding(true);
    else { S.run = { phase: 'scav', seed: (Math.random() * 1e9) | 0, deaths: r.deaths || 0 }; startScav(true); }
  }

  /* ================= 60초 수집 ================= */
  const cv = $('#cv'), g = cv.getContext('2d');
  let SC = null, raf = 0;
  const keys = {};
  window.addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; if (SC && ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault(); });
  window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  // 조이스틱
  const joy = { x: 0, y: 0, id: null };
  (function () {
    const el = $('#joy'), kn = el.querySelector('.knob');
    function setFrom(t) { const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = t.clientX - cx, dy = t.clientY - cy; const m = Math.hypot(dx, dy), max = r.width / 2 - 20; if (m > max) { dx *= max / m; dy *= max / m; } joy.x = dx / max; joy.y = dy / max; kn.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; }
    function end() { joy.x = joy.y = 0; joy.id = null; kn.style.transform = ''; }
    el.addEventListener('pointerdown', e => { joy.id = e.pointerId; el.setPointerCapture(e.pointerId); setFrom(e); });
    el.addEventListener('pointermove', e => { if (e.pointerId === joy.id) setFrom(e); });
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  })();
  // 화면을 누르면 그쪽으로 걸어감 (태블릿)
  let tapTarget = null;
  cv.addEventListener('pointerdown', e => { if (!SC) return; const r = cv.getBoundingClientRect(); tapTarget = { x: (e.clientX - r.left) * E.W / r.width, y: (e.clientY - r.top) * E.H / r.height }; });

  function startScav(countdown) {
    stopLoop();
    const house = E.genHouse(S.run.seed, S.char);
    SC = { house, px: house.start.x, py: house.start.y, carry: [], taken: new Set(), saved: [], famSaved: [], t: E.SCAV_TIME, started: !countdown, cd: countdown ? 3.99 : 0, last: performance.now(), msgT: 0, lastTick: 99, over: false };
    tapTarget = null;
    Object.keys(keys).forEach(k => keys[k] = false); joy.x = joy.y = 0; joy.id = null; $("#joy .knob").style.transform = "";
    renderGoal(); renderBag(); show('scav');
    $('#scav').classList.remove('urgent'); $('#scTimer').classList.remove('warn'); $('#scTimer').textContent = '01:00'; $('#scMsg').classList.remove('on');
    $('#btnEvac').classList.add('hidden');
    if (countdown) { $('#scCount').classList.remove('hidden'); } else $('#scCount').classList.add('hidden');
    raf = requestAnimationFrame(loop);
  }
  window.E60DBG = { sc: () => SC };
  function stopLoop() { cancelAnimationFrame(raf); raf = 0; SC = null; }
  function scMsg(t) { const el = $('#scMsg'); el.textContent = t; el.classList.add('on'); SC.msgT = 1.8; }
  function bagUsed() { return SC.carry.reduce((a, c) => a + (c.fam ? E.BAG : E.ITEM[c.item].slots), 0); }
  function renderBag() {
    const used = bagUsed(); $('#bagTxt').textContent = used + '/4칸';
    $('#bagSlots').classList.toggle('full', used >= E.BAG);
    let h = '';
    if (SC.carry.some(c => c.fam)) { const f = SC.house.family.find(f => f.id === SC.carry[0].fam); h = '<div class="fam" style="grid-column:span 4">👪 ' + E.CHARS.find(c => c.id === f.char).name + ' 함께 가는 중</div>'; }
    else { SC.carry.forEach(c => { const it = E.ITEM[c.item]; h += '<div style="grid-column:span ' + it.slots + '">' + itemIcon(it.id) + '</div>'; }); for (let i = used; i < E.BAG; i++) h += '<div></div>'; }
    $('#bagSlots').innerHTML = h;
  }
  function renderGoal() {
    $('#scGoal').innerHTML = SC.house.family.map(f => { const c = E.CHARS.find(x => x.id === f.char); return '<div class="fam ' + (SC.famSaved.includes(f.id) ? 'ok' : '') + '"><img src="' + charImg(c.id) + '" alt="">' + c.name + '</div>'; }).join('') + '<div class="fam" style="padding-left:8px">📦 ' + SC.saved.length + '개</div>';
  }
  function loop(now) {
    if (!SC) return;
    const dt = Math.min(0.05, (now - SC.last) / 1000); SC.last = now;
    if (!S.paused && !SC.over) {
      if (!SC.started) {
        SC.cd -= dt; const n = Math.ceil(SC.cd - 1);
        $('#scCount').innerHTML = (n > 0 ? n : '출발!') + '<small>물건과 가족을 벙커 입구로!</small>';
        if (SC.cd <= 0.2) { SC.started = true; $('#scCount').classList.add('hidden'); SFX.alarm(); }
      } else step(dt);
    }
    D.drawHouse(g, SC.house, { px: SC.px, py: SC.py, taken: SC.taken, carry: SC.carry, t: SC.t, char: S.char, name: S.name }, now / 1000);
    if (SC.msgT > 0) { SC.msgT -= dt; if (SC.msgT <= 0) $('#scMsg').classList.remove('on'); }
    if (now - lastSnap > 200) snap({ ph: 'scav', seed: S.run.seed, px: Math.round(SC.px), py: Math.round(SC.py), taken: [...SC.taken], carry: SC.carry, t: Math.max(0, Math.round(SC.t * 10) / 10), saved: SC.saved.length, fam: SC.famSaved.length, started: SC.started, name: S.name });
    raf = requestAnimationFrame(loop);
  }
  function step(dt) {
    SC.t -= dt;
    const sec = Math.ceil(SC.t); const tEl = $('#scTimer');
    tEl.textContent = String(Math.floor(Math.max(0, sec) / 60)).padStart(2, '0') + ':' + String(Math.max(0, sec) % 60).padStart(2, '0'); tEl.classList.toggle('warn', SC.t < 10); $('#scav').classList.toggle('urgent', SC.t < 10);
    if (SC.t < 10 && sec !== SC.lastTick) { SC.lastTick = sec; SFX.tick(); }
    // 이동
    let vx = 0, vy = 0;
    if (keys.arrowleft || keys.a) vx -= 1; if (keys.arrowright || keys.d) vx += 1; if (keys.arrowup || keys.w) vy -= 1; if (keys.arrowdown || keys.s) vy += 1;
    if (joy.x || joy.y) { vx = joy.x; vy = joy.y; tapTarget = null; }
    if (vx || vy) tapTarget = null;
    else if (tapTarget) { const dx = tapTarget.x - SC.px, dy = tapTarget.y - SC.py, m = Math.hypot(dx, dy); if (m < 6) tapTarget = null; else { vx = dx / m; vy = dy / m; } }
    const m = Math.hypot(vx, vy); if (m > 1) { vx /= m; vy /= m; }
    const used = bagUsed(), speed = (SC.carry.some(c => c.fam) ? 170 : 230 - used * 18);
    const r = 15, nx = SC.px + vx * speed * dt, ny = SC.py + vy * speed * dt;
    let moved = false;
    if (E.canStand(SC.house.grid, nx, SC.py, r)) { SC.px = nx; moved = true; }
    if (E.canStand(SC.house.grid, SC.px, ny, r)) { SC.py = ny; moved = true; }
    if (!moved && tapTarget) tapTarget = null;
    // 줍기
    for (const o of SC.house.items) {
      if (SC.taken.has(o.id) || Math.hypot(o.x - SC.px, o.y - SC.py) > 30) continue;
      const it = E.ITEM[o.item];
      if (SC.carry.some(c => c.fam)) { if (SC.msgT <= 0) scMsg('가족과 함께 가는 중이에요. 먼저 벙커로!'); continue; }
      if (bagUsed() + it.slots > E.BAG) { if (SC.msgT <= 0) scMsg('가방이 가득 찼어요! 벙커 입구에 넣고 오세요 (' + it.ko + ' ' + it.slots + '칸)'); continue; }
      SC.taken.add(o.id); SC.carry.push({ item: o.item, id: o.id }); renderBag(); SFX.pick(); scMsg(it.en + ' · ' + it.ko + ' (+' + it.slots + '칸)');
    }
    for (const f of SC.house.family) {
      if (SC.taken.has(f.id) || Math.hypot(f.x - SC.px, f.y - SC.py) > 34) continue;
      if (SC.carry.length) { if (SC.msgT <= 0) scMsg('가족을 데려가려면 가방을 비워야 해요!'); continue; }
      SC.taken.add(f.id); SC.carry.push({ fam: f.id }); renderBag(); SFX.pick(); scMsg(E.CHARS.find(c => c.id === f.char).name + ': "Thank you! Let\'s go!"');
    }
    // 벙커 입구
    const onH = E.onHatch(SC.house, SC.px, SC.py);
    if (onH && SC.carry.length) {
      SC.carry.forEach(c => { if (c.fam) SC.famSaved.push(c.fam); else SC.saved.push(c.item); });
      SC.carry = []; renderBag(); renderGoal(); SFX.drop(); scMsg('벙커에 넣었어요! 📦 ' + SC.saved.length + '개 · 👪 ' + SC.famSaved.length + '명');
    }
    $('#btnEvac').classList.toggle('hidden', !onH);
    if (SC.t <= 0) endScav(onH);
  }
  $('#btnEvac').onclick = () => { if (SC && !SC.over && SC.started && !S.paused && E.onHatch(SC.house, SC.px, SC.py)) endScav(true); };
  function endScav(ok) {
    SC.over = true; $('#btnEvac').classList.add('hidden');
    const items = SC.saved.slice(), fam = SC.famSaved.slice(), house = SC.house, active = SC;
    setTimeout(() => {
      if (SC !== active) return;
      stopLoop();
      if (!ok) { die('scav', '유독가스가 오기 전에 벙커로 대피하지 못했어요.'); return; }
      const people = 1 + fam.length;
      const famChars = fam.map(id => house.family.find(f => f.id === id).char);
      const missing = house.family.filter(f => !fam.includes(f.id)).map(f => f.char);
      S.run = Object.assign(S.run, { phase: 'bunker', items, famChars, missing, day: 1, step: 'brief', energy: 0, proj: { air: 0, water: 0, waste: 0, green: 0 }, stats: E.RULE.start(items, people), qi: 0, firstTry: 0, nbUsed: false, evDone: null, log: [], delta: null });
      delete S.run.stats.people; S.run.people = people;
      save(); sock.emit('run', { type: 'day', day: 1 });
      const counts = {}; items.forEach(i => counts[i] = (counts[i] || 0) + 1);
      overlay('<h2>🚪 대피 성공!</h2><p>벙커 문이 굳게 닫혔어요.</p><div class="chg">' + (Object.keys(counts).map(id => '<span>' + itemIcon(id, '') + ' ' + E.ITEM[id].ko + (counts[id] > 1 ? ' ×' + counts[id] : '') + '</span>').join('') || '<span>가져온 물건이 없어요…</span>') + '</div><p>👪 함께 대피한 가족: <b>' + people + '명</b>' + (missing.length ? ' <span class="muted">(놓친 가족은 라디오 무전으로 다시 찾을 수 있어요)</span>' : '') + '</p><button class="btn yellow big" id="goBunker">벙커 생활 시작 ▶</button>');
      $('#goBunker').onclick = () => { overlay(null); show('bunker'); renderBunker(); snapBunker(); };
    }, 350);
  }

  /* ================= 죽음 → 처음부터 ================= */
  function die(where, reason) {
    stopLoop();
    const deaths = ((S.run && S.run.deaths) || 0) + 1;
    S.run = { phase: 'dead', deaths, reason };
    sock.emit('run', { type: 'death', where }); save();
    snap({ ph: 'dead', reason });
    SFX.no();
    overlay('<div class="deadBox"><img class="deadHead" src="img/ui/retry_heading.png" alt="연구소가 멈췄어요"><div class="deadPanel"><p style="font-size:18px"><b>' + esc(reason) + '</b></p><p>처음 60초 대피부터 다시 시작해요. 이번엔 무엇을 먼저 챙길까요?</p></div><button class="imgBtn" id="again"><img src="img/ui/retry_button.png" alt="다시 도전"></button></div>');
    $('#overlay').classList.add('dead');
    $('#again').onclick = () => { if (S.paused) return toast('선생님이 멈춰 두었어요.'); newRun(true); };
  }

  /* ================= 벙커 ================= */
  const has = id => S.run.items.includes(id);
  const count = id => S.run.items.filter(x => x === id).length;
  function ev() { return E.eventFor(S.run.day, S.room.days); }
  function snapBunker(extra) {
    const R = S.run; if (!R || R.phase !== 'bunker') return;
    snap(Object.assign({ ph: 'bunker', day: R.day, days: S.room.days, step: R.step, stats: R.stats, energy: R.energy, proj: R.proj, people: R.people, ev: ev().t, items: R.items, name: S.name }, extra || {}));
  }
  function statBars(delta) {
    return E.STATS.map(([k, ko, ic, col]) => {
      const v = Math.round(S.run.stats[k]), low = k === 'pol' ? v >= 85 : v <= 20, d = delta && delta[k] ? Math.round(delta[k]) : 0;
      const good = k === 'pol' ? d < 0 : d > 0;
      return '<div class="stat ' + (low ? 'low' : '') + '"><div class="lab"><span class="statLabel"><img src="img/ui/hd/' + ({air:'air',water:'water',power:'battery',food:'food',health:'firstaid',pol:'hazard'}[k]) + '.png" alt=""> ' + ko + '</span><span>' + v + '%' + (d ? '<span class="d ' + (good ? 'up' : 'dn') + '">' + (d > 0 ? '+' : '') + d + '</span>' : '') + '</span></div><div class="bar"><i style="width:' + clamp(v, 0, 100) + '%;background:' + col + '"></i></div></div>';
    }).join('');
  }
  function renderBunker(finalView = false) {
    const R = S.run; if (!R || (R.phase !== 'bunker' && !(finalView && R.phase === 'ending'))) return;
    const endingView = R.phase === 'ending';
    const e = ev();
    $('#bkDay').textContent = R.day; $('#bkDays').textContent = '/' + S.room.days;
    $('#bkTitle').textContent = 'DAY ' + R.day + ' · ' + (endingView ? '최종 결과' : e.t);
    const main = $('.bkMain'); const finalDay = R.day >= S.room.days;
    if (main.dataset.step !== R.step) {
      main.dataset.step = R.step;
      const journey = $('#bkJourney');
      journey.classList.remove('phaseArrival'); void journey.offsetWidth; journey.classList.add('phaseArrival');
    }
    $('#bkEnergy').textContent = R.energy;
    const phases = ['brief','quiz','event','action']; const phase = endingView ? 2 : phases.indexOf(R.step);
    const journeyLabels = finalDay ? ['생존 일기','마지막 영어 미션','최종 결과'] : ['생존 일기','영어 미션','환경 사건','복원 작업'];
    $('#bkJourney').classList.toggle('finalDay', finalDay);
    $('#bkJourney').innerHTML = journeyLabels.map((label,i) => '<span class="'+(i===phase?'current':i<phase?'complete':'')+'">'+(i<phase?'✓ ':String(i+1)+'. ')+label+'</span>').join('');
    $('#bkPeople').innerHTML = '<img src="' + charImg(S.char) + '" title="나">' + R.famChars.map(c => '<img src="' + charImg(c) + '">').join('') + R.missing.map(c => '<img class="miss" src="' + charImg(c) + '" title="아직 못 찾은 가족">').join('') + (R.lost || []).map(c => '<img class="miss lost" src="' + charImg(c) + '" title="벙커를 떠난 가족">').join('');
    $('#bkStats').innerHTML = statBars(R.delta);
    $('#bkProj').innerHTML = E.PROJECTS.map(p => '<div class="proj '+(R.proj[p.id]>=3?'mastered':'')+'"><div class="nm"><span>' + (R.proj[p.id]>=3?medal(p):p.icon) + ' ' + p.ko + '</span><span>' + R.proj[p.id] + '/3</span></div><div class="st">' + [0, 1, 2].map(i => '<i class="' + (i < R.proj[p.id] ? 'on' : '') + '"></i>').join('') + '</div></div>').join('');
    $('#bkItems').innerHTML = E.ITEMS.filter(i => i.id !== 'water' && i.id !== 'food' && i.id !== 'battery').map(i => '<span class="inv ' + (has(i.id) ? '' : 'miss') + '" title="' + esc(i.use) + '">' + itemIcon(i.id) + esc(i.ko) + '</span>').join('') + (count('firstaid') > 1 ? '<span class="inv">구급상자 ×' + count('firstaid') + '</span>' : '');
    const stage = R.stats.pol > 75 ? 'stage1' : R.stats.pol > 50 ? 'stage2' : R.stats.pol > 25 ? 'stage3' : 'stage4';
    $('#bkScene').style.backgroundImage = 'url(img/scene/' + (endingView ? stage : R.step === 'event' ? '../events/day_' + String(E.EVENTS.indexOf(e) + 1).padStart(2, '0') : R.step === 'action' ? stage : 'bunker') + '.jpg)';
    if (endingView) { card('<span class="tag">최종 결과</span><h3>캠페인을 완료했어요!</h3>'); return; }
    renderCard();
  }
  // Presentation only: derive awards from existing project progress.
  function medal(p, cls) {
    const files = {air:'air',water:'water',waste:'recycle',green:'leaf'};
    return '<img class="'+(cls || 'projectMedal')+'" src="img/ui/medal_'+files[p.id]+'.png" alt="">';
  }
  function achievement(text, icon) {
    clearAchievement();
    const el = document.createElement('div'); el.className = 'achievementFx'; el.setAttribute('role','status');
    const img = document.createElement('img'); img.src = 'img/ui/'+icon+'.png'; img.alt = ''; el.append(img);
    const label = document.createElement('strong'); label.textContent = text; el.append(label);
    document.body.append(el); setTimeout(()=>el.remove(), 1800);
  }
  function card(html) { $('#bkCard').innerHTML = html; }
  // Reuse approved portraits and bunker artwork; never alter character identity or game state.
  function livingScene(R) {
    const lost = R.lost || [], ids = [S.char, ...R.famChars, ...R.missing, ...lost];
    return '<section class="livingScene" aria-label="벙커 가족 현황"><img class="livingBackdrop" src="img/scene/bunker.jpg" alt="벙커 내부"><div class="livingCaption"><strong>생존 연구 벙커</strong><span>함께 대피한 가족 ' + R.people + '명</span></div><div class="livingPeople">' + ids.map(id => {
      const c = E.CHARS.find(x => x.id === id); if (!c) return '';
      const missing = R.missing.includes(id), gone = lost.includes(id) && !R.famChars.includes(id);
      return '<div class="livingPerson ' + (missing || gone ? 'absent' : '') + '"><img src="' + charImg(id) + '" alt=""><b>' + esc(c.name) + '</b><small>' + (gone ? '떠남 · 소식 없음' : missing ? '구조 필요' : id === S.char ? '나 · 벙커' : '벙커') + '</small></div>';
    }).join('') + '</div></section>';
  }
  function renderCard() {
    const R = S.run, e = ev();
    if (R.step === 'brief') {
      const famBonus = R.people >= 4 ? 2 : R.people >= 3 ? 1 : 0;
      card('<span class="tag">DAY ' + R.day + '</span><h3>' + esc(e.t) + '</h3>' + livingScene(R) +
        '<section class="survivalJournal"><h4><img src="img/items/notebook.png" alt=""> 생존 일기</h4>' + (R.log.length ? '<p>' + esc(R.log[R.log.length - 1]) + '</p>' : '<p>벙커 생활 첫날이에요. 영어 미션으로 🌱 복원 에너지를 모아요!</p>') + (R.log.length>1?'<details><summary>이전 생존 기록</summary><ul>'+R.log.slice(0,-1).reverse().map(line=>'<li>'+esc(line)+'</li>').join('')+'</ul></details>':'') + '</section>' +
        (famBonus ? '<p>👪 가족이 함께 도와줘서 오늘 🌱 +' + famBonus + '</p>' : '') +
        '<div class="row"><span class="muted">' + (R.day >= S.room.days ? '마지막 영어 미션 ' + E.RULE.qPerDay + '문제 → 최종 결과' : '오늘 할 일: 영어 미션 ' + E.RULE.qPerDay + '문제 → 환경 사건 → 복원 작업') + '</span><button class="btn yellow big" id="goQuiz">' + (R.day >= S.room.days ? '마지막 영어 미션 시작 ▶' : '영어 미션 시작 ▶') + '</button></div>');
      $('#goQuiz').onclick = () => { if (S.paused) return; if (famBonus && !R.bonusGiven) { R.energy += famBonus; R.bonusGiven = true; } R.step = 'quiz'; R.qi = 0; R.nbUsed = false; R.q = null; save(); renderBunker(); };
    } else if (R.step === 'quiz') {
      if (!R.q) { card('<p>문제를 불러오는 중…</p>'); loadQ(); return; }
      drawQ();
    } else if (R.step === 'event') {
      drawEvent();
    } else if (R.step === 'action') {
      drawActions();
    }
  }

  /* ---- 영어 미션 ---- */
  let qBusy = false, qSerial=0;
  const questionRequestId = R => String(R.seed)+':'+R.day+':'+R.qi;
  // If Wi-Fi drops in the middle of a request, wait for the normal room
  // reconnect and send the same request ID. The server replays its reply.
  function requestQuestion(event,payload,R,done){
    const serial=++qSerial;let announced=false;
    const current=()=>serial===qSerial && S.run===R && R.phase==='bunker' && R.step==='quiz';
    const retry=()=>{
      if(!current()){if(serial===qSerial)qBusy=false;return;}
      if(!announced){announced=true;toast('연결이 느려요. 질문을 이어서 받는 중이에요.',2800);}
      setTimeout(send,600);
    };
    const send=()=>{
      if(!current()){if(serial===qSerial)qBusy=false;return;}
      if(!sock.connected||!S.linkReady){retry();return;}
      sock.timeout(6000).emit(event,payload,(error,r)=>{
        if(!current()){if(serial===qSerial)qBusy=false;return;}
        if(error||r?.retry){retry();return;}
        done(r);
      });
    };
    send();
  }
  function loadQ() {
    const R = S.run; if (qBusy) return; qBusy = true;
    const requestId=questionRequestId(R);
    requestQuestion('q:new',{requestId},R,r => {
      qBusy = false;
      if (!r || !r.ok) { card('<p>' + esc((r && r.err) || '문제를 불러오지 못했어요.') + '</p><button class="btn" id="retryQ">다시 불러오기</button>'); $('#retryQ').onclick = loadQ; return; }
      R.q = Object.assign(r.q, { picked: [], done: false, fb: null }); save(); drawQ(); snapBunker({ q: qView() });
    });
  }
  function qView() { const q = S.run.q; return q ? { prompt: q.prompt, choices: q.choices, picked: q.picked, done: q.done, ans: q.ans, i: S.run.qi } : null; }
  function drawQ() {
    const R = S.run, q = R.q, n = E.RULE.qPerDay;
    const prog = '<div class="missionProgressLabel"><img src="img/ui/mission_star.png" alt=""><b>오늘의 영어 미션</b><span>'+ (R.qi+1) +' / '+n+'</span></div><div class="qprog">' + Array.from({ length: n }, (_, i) => '<i class="' + (i < R.qi ? 'on' : i === R.qi ? 'cur' : '') + '"></i>').join('') + '</div>';
    const unit = q.unit ? '<span class="tag blue">' + q.unit + '단원 · ' + esc(q.title) + '</span> ' : '';
    card(prog + '<span class="tag">🌱 영어 미션 ' + (R.qi + 1) + '/' + n + '</span> ' + unit +
      '<div class="q">' + esc(q.prompt) + (q.say ? '<button class="say" id="sayQ" title="듣기">🔊</button>' : '') + '</div><div class="qsub">' + esc(q.sub) + '</div>' +
      '<div class="choices">' + q.choices.map((c, i) => {
        const cls = q.done && i === q.ans ? 'ok' : q.picked.includes(i) && i !== q.ans ? 'no' : '';
        return '<button class="choice ' + cls + '" data-i="' + i + '" ' + (q.done || q.picked.includes(i) ? 'disabled' : '') + '><span class="k">' + 'ABC'[i] + '</span>' + esc(c) + '</button>';
      }).join('') + '</div>' +
      (q.fb ? '<div class="fb ' + q.fb.cls + '">' + q.fb.html + '</div>' : '') +
      (q.done ? '<div class="row"><span></span><button class="btn yellow big" id="nextQ">' + (R.qi + 1 >= n ? (R.day >= S.room.days ? '최종 결과 보기 ▶' : '환경 사건 보기 ▶') : '다음 문제 ▶') + '</button></div>' : ''));
    if (q.say) $('#sayQ').onclick = () => say(q.say);
    $('#bkCard').querySelectorAll('.choice').forEach(b => b.onclick = () => answer(+b.dataset.i));
    if (q.done) $('#nextQ').onclick = () => { if (S.paused) return; clearAchievement(); R.qi++; R.q = null; if (R.qi >= n) { R.step = 'event'; R.evDone = null; save(); renderBunker(); snapBunker(); } else { save(); card('<p class="muted">다음 문제를 불러오는 중…</p>'); loadQ(); } };
  }
  function answer(i) {
    const R = S.run, q = R.q; if (!q || q.done || qBusy || S.paused) return;
    qBusy = true;
    requestQuestion('q:answer',{choice:i,requestId:questionRequestId(R),attempt:q.picked.length},R,r => {
      qBusy = false;
      if (!r || !r.ok) { if (r && r.paused) toast('선생님이 멈춰 두었어요.'); else toast(r?.err||'답안 응답이 지연됐어요. 다시 시도해 주세요.'); return; }
      // A repeated request after reconnect may replay the earlier clicked choice.
      if(Number.isInteger(r.choice))i=r.choice;
      q.picked.push(i);
      if (q.picked.length === 1) { R.qTot = (R.qTot || 0) + 1; if (r.correct) R.qOk = (R.qOk || 0) + 1; }
      if (r.correct) {
        const first = q.picked.length === 1 || q.nbSave;
        const gain = first ? 2 : 1; R.energy += gain; q.done = true; q.ans = i;
        q.fb = { cls: 'ok', html: '✅ 정답! 🌱 복원 에너지 +' + gain + (q.nbSave ? ' <small>(📓 연구 노트 덕분에 한 번 봐줬어요)</small>' : '') };
        SFX.ok(); bumpEnergy(); achievement('복원 에너지 +' + gain, 'mission_success');
        if (r.sayAfter) setTimeout(() => say(r.sayAfter), 250);
      } else if (r.ans >= 0) {
        q.done = true; q.ans = r.ans;
        q.fb = { cls: 'no', html: '❌ 아쉬워요. 정답은 <b>' + esc(q.choices[r.ans]) + '</b> 이에요. 다음엔 꼭 맞혀요!' };
        SFX.no(); if (r.sayAfter) setTimeout(() => say(r.sayAfter), 250);
      } else {
        if (has('notebook') && !R.nbUsed) { R.nbUsed = true; q.nbSave = true; }
        q.fb = { cls: 'no', html: '💡 힌트: ' + esc(r.hint) + '<br>한 번 더 골라 보세요!' + (q.nbSave ? ' <small>(📓 연구 노트: 이번에 맞히면 에너지 2개 그대로!)</small>' : '') };
        SFX.no();
      }
      $('#bkEnergy').textContent = R.energy; save(); drawQ(); snapBunker({ q: qView() });
    });
  }
  function bumpEnergy() { const el = $('.energy'); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

  /* ---- 환경 사건 ---- */
  function applyEff(eff, mult) {
    const R = S.run, d = {};
    Object.keys(eff || {}).forEach(k => {
      const v = eff[k] * (mult || 1);
      if (k === 'energy') { R.energy = Math.max(0, R.energy + v); d.energy = v; return; }
      if (R.stats[k] == null) return;
      const before = R.stats[k]; R.stats[k] = clamp(R.stats[k] + v, 0, 100); d[k] = R.stats[k] - before;
    });
    return d;
  }
  function chgHtml(d) {
    const names = { energy: ['🌱', '복원 에너지'] }; E.STATS.forEach(([k, ko, ic]) => names[k] = [ic, ko]);
    const parts = Object.keys(d).filter(k => d[k]).map(k => { const good = k === 'pol' ? d[k] < 0 : d[k] > 0; return '<span class="' + (good ? 'up' : 'dn') + '">' + names[k][0] + ' ' + names[k][1] + ' ' + (d[k] > 0 ? '+' : '') + Math.round(d[k]) + '</span>'; });
    return parts.length ? '<div class="chg">' + parts.join('') + '</div>' : '';
  }
  function drawEvent() {
    const R = S.run, e = ev();
    if (!e.c.length) { finishCampaign(); return; }
    const done = R.evDone;
    card('<div class="missionFinished"><img src="img/ui/mission_star.png" alt=""><span>오늘의 영어 미션 완료</span><b>' + E.RULE.qPerDay + '/' + E.RULE.qPerDay + '</b></div><span class="tag orange">📰 오늘의 사건 · DAY ' + R.day + '</span><h3>' + esc(e.t) + '</h3>' +
      '<img class="eventIllustration" src="img/events/day_' + String(E.EVENTS.indexOf(e) + 1).padStart(2, '0') + '.jpg" alt="오늘의 사건 삽화">' +
      '<div class="q" style="font-size:21px">' + esc(e.en) + ' <button class="say" id="sayE">🔊</button></div><div class="qsub">' + esc(e.ko) + '</div>' +
      '<div class="choices">' + e.c.map((c, i) => {
        const lack = (c.need && !has(c.need)) || (c.minPower && R.stats.power < c.minPower);
        const why = c.need && !has(c.need) ? '필요: ' + E.ITEM[c.need].ko : c.minPower && R.stats.power < c.minPower ? '전력 ' + c.minPower + '% 필요' : '';
        const cls = done ? (done.i === i ? 'ok' : '') : '';
        return '<button class="choice ' + cls + '" data-i="' + i + '" ' + (done || lack ? 'disabled' : '') + '><span class="k">' + 'ABC'[i] + '</span><span>' + esc(c.en) + '<small>' + esc(c.ko) + '</small></span>' + (why ? '<span class="need">🔒 ' + esc(why) + '</span>' : (c.need ? '<span class="need" style="color:#2e7d32">' + E.ITEM[c.need].ko + ' 사용</span>' : '')) + '</button>';
      }).join('') + '</div>' +
      (done ? '<div class="fb ok">' + esc(done.r) + chgHtml(done.d) + '</div><div class="row"><span></span><button class="btn yellow big" id="goAct">복원 작업하러 가기 ▶</button></div>' : ''));
    $('#sayE').onclick = () => say(e.en);
    $('#bkCard').querySelectorAll('.choice').forEach(b => b.onclick = () => {
      if (S.paused || R.evDone) return;
      const c = e.c[+b.dataset.i]; const d = applyEff(c.eff);
      let r = c.r;
      if (c.fam) { if (R.missing.length) { const ch = R.missing.shift(); R.famChars.push(ch); R.people++; r += ' 👪 ' + E.CHARS.find(x => x.id === ch).name + '이(가) 돌아왔어요!'; } else { const dd = applyEff({ food: 8 }); Object.assign(d, dd); r += ' (가족은 모두 있어서 이웃이 식량을 나눠 줬어요)'; } }
      R.evDone = { i: +b.dataset.i, r, d }; R.delta = d; say(c.en);
      // 선택 기록: 작은 선택이 결말을 바꿈
      const ef = c.eff || {}, sc = (ef.energy || 0) * 3 - (ef.pol || 0) * 2 + ((ef.health || 0) + (ef.air || 0)) / 4 + (c.fam ? 4 : 0);
      R.choices = R.choices || []; R.choices.push({ day: R.day, t: e.t, en: c.en, ko: c.ko, s: sc });
      if (c.flag) { R.flags = R.flags || []; if (!R.flags.includes(c.flag)) R.flags.push(c.flag); }
      save(); renderBunker(); snapBunker({ evPick: c.en });
      if (R.stats.health <= 0) setTimeout(() => die('event', '가족 건강이 0이 되었어요.'), 900);
    });
    if (done) $('#goAct').onclick = () => { if (S.paused) return; R.step = 'action'; R.delta = null; save(); renderBunker(); snapBunker(); };
  }

  /* ---- 복원 작업 · 탐사 · 치료 ---- */
  function drawActions(msg) {
    const R = S.run, cost = E.RULE.stepCost(S.room.days);
    const projBtns = E.PROJECTS.map(p => {
      const k = R.proj[p.id]; if (k >= 3) return '<button class="act mastered" disabled><b>' + medal(p) + ' ' + p.ko + '</b><small>✅ 완료!</small></button>';
      const st = p.steps[k], lack = st.need && !has(st.need), lackP = st.power && R.stats.power < st.power, lackW = st.water && R.stats.water < st.water;
      const needTxt = lack ? '🔒 필요: ' + E.ITEM[st.need].ko + ' (탐사로 찾을 수 있어요)' : lackP ? '🔒 전력 ' + st.power + '% 필요' : lackW ? '🔒 물 ' + st.water + '% 필요' : (st.need ? E.ITEM[st.need].ko + ' 사용' : st.power ? '전력 -' + st.power : st.water ? '물 -' + st.water : '');
      return '<button class="act ' + (lack || lackP || lackW ? 'need' : '') + '" data-p="' + p.id + '" ' + (lack || lackP || lackW || R.energy < cost ? 'disabled' : '') + '><span class="cost">🌱' + cost + '</span><b>' + p.icon + ' ' + p.ko + ' ' + (k + 1) + '단계</b>' + esc(st.ko) + ' · <i>' + esc(st.en) + '</i><br><small>' + esc(needTxt) + '</small></button>';
    }).join('');
    const gear = (has('suit') ? '🦺' : '') + (has('flashlight') ? '🔦' : '') + (has('map') ? '🗺️' : '');
    card('<span class="tag">🛠 복원 작업 · DAY ' + R.day + '</span><h3>🌱 에너지 ' + R.energy + '개로 무엇을 할까요?</h3>' + (msg ? '<div class="fb ok">' + msg + '</div>' : '') +
      '<div class="acts">' + projBtns +
      '<button class="act" id="aExplore" ' + (R.energy < E.RULE.exploreCost ? 'disabled' : '') + '><span class="cost">🌱' + E.RULE.exploreCost + '</span><b><img class="actionIcon" src="img/items/map.png" alt=""> 지상 탐사</b>놓친 물건·물·식량 찾기<br><small>' + (gear ? '장비 ' + gear + ' 덕분에 더 안전해요' : '⚠ 장비가 없으면 다칠 수 있어요') + '</small></button>' +
      '<button class="act" id="aHeal" ' + (R.energy < E.RULE.healCost ? 'disabled' : '') + '><span class="cost">🌱' + E.RULE.healCost + '</span><b><img class="actionIcon" src="img/items/firstaid.png" alt=""> 휴식·치료</b>가족 건강 +12' + (count('firstaid') ? ' (구급상자 +30)' : '') + '<br><small>구급상자 ' + count('firstaid') + '개</small></button>' +
      '</div><div class="row"><span class="muted small">남은 🌱 에너지는 내일로 넘어가요.</span><button class="btn blue big" id="aEnd">🌙 하루 마치기</button></div>');
    $('#bkCard').querySelectorAll('[data-p]').forEach(b => b.onclick = () => doProject(b.dataset.p));
    $('#aExplore').onclick = doExplore; $('#aHeal').onclick = doHeal; $('#aEnd').onclick = endDay;
  }
  function doProject(pid) {
    const R = S.run, cost = E.RULE.stepCost(S.room.days); if (S.paused || R.energy < cost) return;
    const p = E.PROJECTS.find(x => x.id === pid), k = R.proj[pid], st = p.steps[k];
    R.energy -= cost; R.proj[pid]++;
    const eff = { pol: -7 }; if (st.power) eff.power = -st.power; if (st.water) eff.water = -st.water;
    if (pid === 'air') eff.air = 6; if (pid === 'water') eff.water = (eff.water || 0) + 6; if (pid === 'green') eff.food = 4;
    const d = applyEff(eff); R.delta = d; SFX.ok();
    const msg = p.icon + ' <b>' + esc(p.ko) + ' ' + (k + 1) + '단계 완료!</b> ' + esc(st.ko) + (R.proj[pid] >= 3 ? ' 🎉 프로젝트 완성! 매일 도움이 돼요.' : '') + chgHtml(d);
    save(); renderBunker(); drawActions(msg); snapBunker();
    if (R.proj[pid] >= 3) achievement(p.ko + ' 완성!', 'medal_' + ({air:'air',water:'water',waste:'recycle',green:'leaf'}[pid]));
  }
  function exploreFind(id, text) {
    return '<div class="exploreFind"><img src="img/items/' + id + '.png" alt=""><span>' + esc(text) + '</span></div>';
  }
  function doExplore() {
    const R = S.run; if (S.paused || R.energy < E.RULE.exploreCost) return;
    R.energy -= E.RULE.exploreCost;
    let risk = R.stats.pol / 140; if (has('suit')) risk *= 0.4; if (has('flashlight')) risk -= 0.1; risk = clamp(risk, 0.05, 0.8);
    const lines = [], eff = {};
    // 놓친 물건 찾기 (필요한 것부터)
    const needed = [...new Set(E.PROJECTS.flatMap(p => p.steps.slice(R.proj[p.id]).map(s => s.need)).filter(n => n && !has(n)))];
    const missingAll = E.ITEMS.map(i => i.id).filter(id => !has(id) && !['water', 'food', 'battery', 'firstaid'].includes(id));
    const finds = has('map') ? 2 : 1;
    for (let i = 0; i < finds; i++) {
      const r = Math.random();
      if ((needed.length || missingAll.length) && r < 0.45) {
        const pool = needed.length && Math.random() < 0.7 ? needed : missingAll; const id = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
        if (id && !has(id)) { R.items.push(id); lines.push(exploreFind(id, E.ITEM[id].ko + ' (' + E.ITEM[id].en + ')을(를) 찾았어요!')); continue; }
      }
      const s = ['water', 'food', 'power', 'firstaid'][Math.floor(Math.random() * 4)];
      if (s === 'firstaid') { R.items.push('firstaid'); lines.push(exploreFind('firstaid', '구급상자를 찾았어요!')); }
      else { eff[s] = (eff[s] || 0) + 14; lines.push(exploreFind(s === 'power' ? 'battery' : s, { water: '깨끗한 물을 찾았어요.', food: '먹을 것을 찾았어요.', power: '배터리를 찾았어요.' }[s])); }
    }
    if (Math.random() < risk) { eff.health = (eff.health || 0) - (has('suit') ? 6 : 14); lines.push('<div class="exploreFind danger"><img src="img/ui/scav_warning.png" alt=""><span>오염된 공기 때문에 다쳤어요.</span></div>'); }
    const d = applyEff(eff); R.delta = d;
    save(); renderBunker(); drawActions('<div class="exploreReport"><img class="exploreLandscape" src="img/scene/explore.jpg" alt="탐사 지역"><strong>지상 탐사 결과</strong>' + lines.join('') + chgHtml(d) + '</div>'); snapBunker();
    if (R.stats.health <= 0) setTimeout(() => die('explore', '탐사 중 가족 건강이 0이 되었어요.'), 900);
  }
  function doHeal() {
    const R = S.run; if (S.paused || R.energy < E.RULE.healCost) return;
    R.energy -= E.RULE.healCost; let v = 12, used = false;
    if (count('firstaid') && R.stats.health < 75) { v = 30; R.items.splice(R.items.indexOf('firstaid'), 1); used = true; }
    const d = applyEff({ health: v }); R.delta = d; SFX.ok();
    save(); renderBunker(); drawActions('🩹 ' + (used ? '구급상자로 치료했어요.' : '푹 쉬었어요.') + chgHtml(d)); snapBunker();
  }

  /* ---- 밤: 하루 정산 ---- */
  function endDay() {
    const R = S.run; if (S.paused) return;
    const st = R.stats, p = R.proj, n = R.people, eff = {};
    eff.food = -(2 + 2 * n) + (p.green >= 3 ? 6 : p.green >= 2 ? 2 : 0);
    eff.water = -(2 + 2 * n) + (has('waterfilter') ? 4 : 0) + (p.water >= 3 ? 6 : p.water >= 2 ? 2 : 0);
    eff.power = -6 + (has('solar') ? 6 : 0) + (p.waste >= 3 ? 2 : 0);
    eff.air = -7 + (has('airfilter') ? 3 : 0) + p.air * 2 + (st.power <= 0 ? -5 : 0);
    eff.pol = 1 - p.waste;
    const d = applyEff(eff);
    let h = 3; const bad = [];
    if (st.air <= 10) { h -= 12; bad.push('공기'); } if (st.water <= 10) { h -= 12; bad.push('물'); } if (st.food <= 10) { h -= 12; bad.push('식량'); }
    if (st.pol > 85) h -= 2;
    Object.assign(d, applyEff({ health: h }));
    R.delta = d;
    let lowWarn = bad.length ? '⚠ ' + bad.join('·') + '이(가) 바닥났어요! 가족 건강이 크게 줄었어요.' : '';
    // 자원이 바닥난 밤에는 가족 한 명이 벙커를 떠나 돌아오지 않을 수 있음(원작처럼 '사라짐'으로만 표현)
    if (bad.length && R.famChars.length && st.health > 0 && Math.random() < (st.health < 30 ? 0.6 : 0.35)) {
      const ch = R.famChars.splice(Math.floor(Math.random() * R.famChars.length), 1)[0];
      R.lost = R.lost || []; R.lost.push(ch); R.people = Math.max(1, R.people - 1);
      const nm = (E.CHARS.find(x => x.id === ch) || {}).name || '가족';
      lowWarn += ' 🌫 그날 밤, ' + nm + '이(가) ' + bad[0] + '을(를) 찾으러 몰래 벙커 밖으로 나갔어요. 아침이 되어도 돌아오지 않았어요…';
    }
    R.log.push('지난밤: ' + Object.keys(d).filter(k => d[k]).map(k => (E.STATS.find(s => s[0] === k) || [k, k])[1] + ' ' + (d[k] > 0 ? '+' : '') + Math.round(d[k])).join(', ') + (lowWarn ? ' — ' + lowWarn : ''));
    if (R.log.length > 30) R.log.shift();
    if (st.health <= 0) { renderBunker(); setTimeout(() => die('night', '밤사이 ' + (bad.join('·') || '자원') + ' 부족으로 가족 건강이 0이 되었어요.'), 600); return; }
    R.day++; R.step = 'brief'; R.bonusGiven = false; R.evDone = null; R.q = null; R.qi = 0;
    sock.emit('run', { type: 'day', day: R.day });
    save(); renderBunker(); snapBunker();
    overlay('<div class="nightStamp"><img src="img/items/notebook.png" alt=""><span>생존 기록</span></div><h2>🌙 DAY ' + (R.day - 1) + ' 끝</h2><p>밤사이 벙커의 자원이 이렇게 바뀌었어요.</p>' + chgHtml(d) + (lowWarn ? '<p style="color:#c62828;font-weight:800">' + lowWarn + '</p>' : '') + '<button class="btn yellow big" id="ovOk">DAY ' + R.day + ' 시작 ☀</button>');
    $('#ovOk').onclick = () => overlay(null);
  }

  /* ---- 결말 ---- */
  function finishCampaign() {
    const R = S.run;
    const done = E.PROJECTS.filter(p => R.proj[p.id] >= 3).length;
    const pick = E.pickEnding(R), ending = pick.id;
    R.phase = 'ending'; R.ending = ending; R.done = done; R.endText = pick.text;
    sock.emit('run', { type: 'ending', ending, day: R.day, projects: done });
    save(); showEnding(false);
  }
  function seenEndings(id) { // 이 기기에서 본 결말 수
    let a = []; try { a = JSON.parse(localStorage.getItem('e60endings') || '[]'); } catch (e) { }
    if (id && !a.includes(id)) { a.push(id); try { localStorage.setItem('e60endings', JSON.stringify(a)); } catch (e) { } }
    return a.filter(k => k !== 'normal' && E.ENDINGS[k]).length;
  }
  function totalEndings() { return Object.keys(E.ENDINGS).filter(k => k !== 'normal').length;
  }
  function fateHtml(R) { // 미래를 바꾼 선택 + 만약에
    const ch = (R.choices || []).slice().filter(c => c.day < (S.room ? S.room.days : 99));
    const best = ch.slice().sort((a, b) => b.s - a.s)[0], worst = ch.slice().sort((a, b) => a.s - b.s)[0];
    const li = [];
    if (best && best.s > 0) li.push('<li>👍 DAY ' + best.day + ' ' + esc(best.t) + ' — <b>"' + esc(best.en) + '"</b> 이 선택이 미래를 밝게 했어요.</li>');
    if (worst && worst.s < 0 && worst !== best) li.push('<li>⚠ DAY ' + worst.day + ' ' + esc(worst.t) + ' — <b>"' + esc(worst.en) + '"</b> 이 선택이 미래를 어둡게 했어요.</li>');
    const lost = (R.lost || []).filter(c => !R.famChars.includes(c));
    if (lost.length) li.push('<li>🌫 물·식량·공기가 하루만 더 남아 있었다면 ' + esc(lost.map(c => (E.CHARS.find(x => x.id === c) || {}).name).join('·')) + '은(는) 벙커를 떠나지 않았을 거예요.</li>');
    // 만약에: 프로젝트 하나를 더 끝냈다면?
    const tierRank = { true: 4, normal: 3, gray: 2, bad: 1 }, cur = E.ENDINGS[R.ending] || {};
    const open = E.PROJECTS.filter(p => R.proj[p.id] < 3).sort((a, b) => R.proj[b.id] - R.proj[a.id])[0];
    if (open) {
      const alt = E.pickEnding(Object.assign({}, R, { proj: Object.assign({}, R.proj, { [open.id]: 3 }) }));
      if ((tierRank[alt.tier] || 0) > (tierRank[cur.tier] || 0) || (alt.id !== R.ending && alt.tier === cur.tier)) li.push('<li>🔮 만약 <b>' + esc(open.ko) + '</b>를 끝까지 해냈다면 <b>' + esc(E.ENDINGS[alt.id].ko) + '</b>이(가) 되었을 거예요.</li>');
    }
    return li.length ? '<div class="fateBox"><h4>🔀 나의 선택이 만든 미래</h4><ul>' + li.join('') + '</ul><p>작은 선택 하나가 미래를 크게 바꿔요. 지금의 선택이 중요해요!</p></div>' : '';
  }
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.E60DBG.end = (patch) => { Object.assign(S.run, patch); const pk = E.pickEnding(S.run); S.run.ending = pk.id; S.run.endText = pk.text; S.run.done = pk.done; S.run.phase = 'ending'; showEnding(true); return pk.id; };
  function showEnding(resumed) {
    const R = S.run, en = E.ENDINGS[R.ending] || E.ENDINGS.gray;
    clearAchievement();
    const cast = (R.ending === 'true_hero' || R.ending === 'gray_alone') ? [S.char] : [S.char, ...(R.famChars || [])];
    snap({ ph: 'ending', ending: R.ending, done: R.done, day: R.day, name: S.name, cast });
    if (!resumed) SFX.ok();
    show('bunker');
    renderBunker(true);
    overlay('<article class="endingLayout tier-'+esc(en.tier)+'" aria-label="결말"><header class="endingHeader"><img class="endingTierIcon" src="img/ui/hd/'+endingTierBadge(en)+'.png" alt=""><h2>'+esc(en.ko)+'</h2><span class="endingCollection">결말 도감 <b>'+seenEndings(R.ending)+' / '+totalEndings()+'</b></span></header><section class="endingVisual">'+endingArtwork(R.ending, cast)+'<div class="endingResult">완성한 프로젝트 <b>'+R.done+'/4</b> · '+R.day+'일 생존</div><div class="endingMedals" aria-label="복원 프로젝트 결과">'+E.PROJECTS.map(p=>'<div class="'+(R.proj[p.id]>=3?'earned':'pending')+'">'+medal(p)+'<span>'+esc(p.ko)+'</span><b>'+R.proj[p.id]+'/3</b></div>').join('')+'</div></section><section class="endingDetails"><p class="endingStory">'+esc(R.endText||en.text)+'</p>'+fateHtml(R)+'</section><footer class="endingFooter"><span>결말은 모두 '+totalEndings()+'가지! 다시 도전해서 다른 이야기를 만나 볼까요?</span><button class="btn yellow big" id="again2">처음부터 다시 도전 ▶</button></footer></article>');
    $('#again2').onclick = () => { if (S.paused) return toast('선생님이 멈춰 두었어요.'); newRun(true); };
  }
})();
