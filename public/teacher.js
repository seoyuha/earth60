/* © seoyuha. All rights reserved. 무단 복제·배포·수정 금지
   60초: 지구를 되살려라 — 교사 화면 (방 만들기·동시 시작·전체 멈춤·관전·결과) */
(function () {
  'use strict';
  const E = window.E60, D = E.draw, U = window.E60UI;
  const $ = s => document.querySelector(s), esc = U.esc;
  let sock = null, token = sessionStorage.getItem('e60t') || '', titles = {}, room = null, players = [], sel = null, rotT = 0;
  const live = {}; // name -> 최근 관전 정보(부드럽게 움직이기용)
  const kickPending = new Map(); // keep confirmation while live cards re-render

  function ensureSock() {
    if (sock) return sock;
    sock = io({ transports: ['websocket', 'polling'] });
    sock.on('connect', () => { if (token) auth(true); });
    sock.on('troom', r => { room = r; renderHead(); });
    sock.on('tplayers', list => { players = list; list.forEach(p => { if (p.snap) touchLive(p.name, p.snap); }); renderGrid(); if (!$('#tResult').classList.contains('hidden')) renderResult(); });
    sock.on('tsnap', d => { const p = players.find(x => x.name === d.name); if (p) p.snap = d.snap; touchLive(d.name, d.snap); updateCard(d.name); });
    return sock;
  }
  function touchLive(name, s) { const L = live[name] || (live[name] = {}); L.prev = L.cur || s; L.cur = s; L.at = performance.now(); }

  function open() { ensureSock(); if (token) auth(false); else showLogin(); }
  function showLogin() { $('#tLogin').classList.remove('hidden'); $('#tRooms').classList.add('hidden'); $('#tDash').classList.add('hidden'); setTimeout(() => $('#tPw').focus(), 50); }
  $('#btnTLogin').onclick = () => {
    ensureSock().emit('tlogin', { pw: $('#tPw').value }, r => {
      if (!r || !r.ok) { $('#tErr').textContent = (r && r.err) || '로그인하지 못했어요.'; return; }
      token = r.token; sessionStorage.setItem('e60t', token); $('#tPw').value = ''; $('#tErr').textContent = ''; auth(false);
    });
  };
  $('#tPw').addEventListener('keydown', e => { if (e.key === 'Enter') $('#btnTLogin').click(); });

  function auth(reconnect) {
    sock.emit('tauth', { token }, r => {
      if (!r || !r.ok) { token = ''; sessionStorage.removeItem('e60t'); showLogin(); return; }
      titles = r.titles || {};
      fillUnits();
      if (reconnect && room) { watch(room.code); return; }
      const last = sessionStorage.getItem('e60room');
      if (!reconnect && last && r.rooms.some(x => x.code === last)) { watch(last); return; }
      showRooms(r.rooms, r.qsrc);
    });
  }
  function unitName(u) { return u === 0 ? '전체 복습 (1~12단원)' : u + '단원 · ' + (titles[u] || ''); }
  function fillUnits() {
    const opts = [0].concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]).map(u => '<option value="' + u + '">' + esc(unitName(u)) + '</option>').join('');
    $('#tUnit').innerHTML = opts; $('#tUnit2').innerHTML = opts;
  }
  function showRooms(list, qsrc) {
    $('#tLogin').classList.add('hidden'); $('#tDash').classList.add('hidden'); $('#tRooms').classList.remove('hidden');
    $('#tRoomList').innerHTML = list.length ? list.sort((a, b) => b.createdAt - a.createdAt).map(r => '<div class="roomItem"><b>' + r.code + '</b><div class="grow">' + esc(unitName(r.unit)) + ' · ' + r.days + '일<br><span class="muted small">' + (r.status === 'lobby' ? '대기 중' : '진행 중') + ' · 학생 ' + r.n + '명</span></div><button class="btn blue" data-w="' + r.code + '">들어가기</button></div>').join('') : '<p class="muted">아직 만든 방이 없어요. 위에서 새 방을 만들어 주세요.</p>';
    $('#tRoomList').querySelectorAll('[data-w]').forEach(b => b.onclick = () => watch(b.dataset.w));
    $('#tQsrc').textContent = '문제 은행: ' + ({ online: '공통 문제 은행(인터넷)에서 불러옴', cache: '마지막으로 받은 저장본', seed: '함께 넣어 둔 기본 문제(1~12단원)' }[qsrc] || qsrc);
  }
  $('#btnCreate').onclick = () => {
    sock.emit('tcreate', { token, unit: +$('#tUnit').value, days: +$('#tDays').value }, r => { if (!r || !r.ok) return U.toast((r && r.err) || '방을 만들지 못했어요.'); watch(r.code); });
  };
  function watch(code) {
    sock.emit('twatch', { token, code }, r => {
      if (!r || !r.ok) { sessionStorage.removeItem('e60room'); U.toast((r && r.err) || '방에 들어가지 못했어요.'); auth(false); return; }
      if (!room || room.code !== r.room.code) { kickPending.clear(); sel = null; }
      room = r.room; players = r.players; sessionStorage.setItem('e60room', code);
      players.forEach(p => { if (p.snap) touchLive(p.name, p.snap); });
      $('#tLogin').classList.add('hidden'); $('#tRooms').classList.add('hidden'); $('#tDash').classList.remove('hidden');
      renderHead(); renderGrid(); renderSpecInfo();
    });
  }
  function cmd(c, arg) { sock.emit('tcmd', { token, code: room.code, cmd: c, arg }, r => { if (!r || !r.ok) U.toast((r && r.err) || '실패했어요.'); else { room = r.room; renderHead(); } }); }

  function renderHead() {
    if (!room) return;
    $('#tCode').textContent = room.code;
    const st = room.status === 'lobby' ? '⏳ 대기실 — 학생들이 들어오면 ‘게임 시작’을 눌러 주세요' : room.status === 'play' ? (room.paused ? '⏸ 전체 멈춤 중' : '▶ 게임 진행 중 — 늦게 온 학생은 바로 시작해요') : '🏁 끝난 게임';
    $('#tStatus').textContent = st + ' · ' + unitName(room.unit) + ' · ' + room.days + '일';
    $('#btnStart').classList.toggle('hidden', room.status !== 'lobby');
    $('#btnPause').textContent = room.paused ? '▶ 다시 시작' : '⏸ 전체 멈춤';
    $('#btnPause').className = 'btn big ' + (room.paused ? 'green' : 'red');
    $('#tUnit2').value = room.unit;
  }
  $('#btnStart').onclick = () => cmd('start');
  $('#btnPause').onclick = () => cmd(room.paused ? 'resume' : 'pause');
  $('#tUnit2').onchange = () => cmd('unit', +$('#tUnit2').value);
  $('#btnEnd').onclick = function () {
    if (!this.dataset.sure) { this.dataset.sure = '1'; this.textContent = '정말 끝낼까요? 한 번 더 누르기'; this.classList.add('red'); setTimeout(() => { delete this.dataset.sure; this.textContent = '게임 끝내기'; this.classList.remove('red'); }, 3000); return; }
    delete this.dataset.sure; this.textContent = '게임 끝내기'; this.classList.remove('red');
    renderResult(); cmd('end'); switchTab('result');
  };
  $('#btnBack').onclick = () => { sessionStorage.removeItem('e60room'); auth(false); };
  document.querySelectorAll('.tab').forEach(t => t.onclick = () => switchTab(t.dataset.tab));
  function switchTab(k) { document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.tab === k)); $('#tWatch').classList.toggle('hidden', k !== 'watch'); $('#tResult').classList.toggle('hidden', k !== 'result'); if (k === 'result') renderResult(); }

  /* ---------- 학생 카드 ---------- */
  const PH = { lobby: '대기실', scav: '60초 대피 중', bunker: '벙커 생활', dead: '쓰러짐 → 다시 시작', ending: '결말 도착' };
  const ENDK = {}; Object.keys(E.ENDINGS).forEach(k => ENDK[k] = E.ENDINGS[k].short);
  function phaseText(s) {
    if (!s) return ['lobby', '접속 대기'];
    if (s.ph === 'scav') return ['scav', (s.started ? '🚨 대피 ' + Math.ceil(s.t) + '초' : '🚨 출발 준비') + ' · 📦' + s.saved + ' 👪' + s.fam];
    if (s.ph === 'bunker') return ['bunker', '🏠 DAY ' + s.day + '/' + s.days + ' · ' + ({ brief: '아침', quiz: '영어 미션', event: '사건', action: '복원 작업' }[s.step] || '')];
    if (s.ph === 'dead') return ['dead', '☠ 다시 도전 중'];
    if (s.ph === 'ending') return ['ending', '🏁 ' + (ENDK[s.ending] || '결말')];
    return ['lobby', PH[s.ph] || s.ph];
  }
  function refreshRosterCount() {
    const parent = $('.tInfo'); let el = $('#tRosterCount');
    if (!el) { el = document.createElement('div'); el.id = 'tRosterCount'; el.className = 'tRosterCount'; parent.append(el); }
    const online = players.filter(p => p.online).length;
    const text = '학생 ' + players.length + '명 · 접속 ' + online + '명' + (online < players.length ? ' · 연결 끊김 ' + (players.length - online) + '명' : '');
    if (el.textContent !== text) el.textContent = text;
  }
  function isKickPending(name) { return (kickPending.get(name) || 0) > Date.now(); }
  function bindKick(button) {
    button.onclick = function (e) {
      e.stopPropagation(); const name = this.dataset.k;
      if (isKickPending(name)) { kickPending.delete(name); cmd('kick', name); return; }
      const until = Date.now() + 2500; kickPending.set(name, until); this.classList.add('sure'); this.textContent = '정말?';
      setTimeout(() => {
        if (kickPending.get(name) !== until) return; kickPending.delete(name);
        const b = [...document.querySelectorAll('.kick')].find(x => x.dataset.k === name);
        if (b) { b.classList.remove('sure'); b.textContent = '내보내기'; }
      }, 2500);
    };
  }
  function cardHtml(p) {
    const s = p.snap, [cls, txt] = phaseText(s), acc = p.total ? Math.round(p.correct / p.total * 100) + '%' : '-';
    const bars = s && s.ph === 'bunker' && s.stats ? '<div class="mini">' + E.STATS.slice(0, 5).map(([k, , , col]) => '<i title="' + k + '"><b style="width:' + Math.round(s.stats[k]) + '%;background:' + col + '"></b></i>').join('') + '</div>' : '';
    return '<button class="kick' + (isKickPending(p.name) ? ' sure' : '') + '" data-k="' + esc(p.name) + '">' + (isKickPending(p.name) ? '정말?' : '내보내기') + '</button><div class="top"><img src="' + U.charImg(p.char) + '" alt=""><b>' + esc(p.name) + '</b></div><div class="ph ' + cls + '">' + txt + '</div>' + bars + '<div class="meta"><span class="connection ' + (p.online ? 'online' : 'offline') + '">' + (p.online ? '접속 중' : '연결 끊김') + '</span><span>정답률 ' + acc + '</span><span>☠' + p.deaths + ' · 최고 D' + p.bestDay + '</span></div>';
  }
  function renderGrid() {
    if (!room) return;
    const el = $('#tGrid'), scrollTop = el.scrollTop;
    refreshRosterCount();
    const list = players.slice().sort((a, b) => (b.online - a.online) || a.name.localeCompare(b.name, 'ko'));
    el.innerHTML = list.length ? list.map(p => '<div class="pc ' + (p.online ? '' : 'off') + (sel === p.name ? ' sel' : '') + '" data-n="' + esc(p.name) + '">' + cardHtml(p) + '</div>').join('') : '<p class="muted">학생이 아직 없어요. 화면의 방 코드를 알려 주세요.</p>';
    el.querySelectorAll('.pc').forEach(c => c.onclick = e => { if (e.target.classList.contains('kick')) return; select(c.dataset.n); });
    el.querySelectorAll('.kick').forEach(bindKick);
    el.scrollTop = scrollTop;
  }
  function updateCard(name) {
    const p = players.find(x => x.name === name); if (!p) return;
    const c = [...document.querySelectorAll('.pc')].find(x => x.dataset.n === name);
    if (c) { const now = performance.now(); if (!c._t || now - c._t > 500) { c._t = now; c.innerHTML = cardHtml(p); bindKick(c.querySelector('.kick')); } }
    else renderGrid();
    if (sel === name) renderSpecInfo();
  }

  /* ---------- 크게 보기(관전) ---------- */
  const scv = $('#specCv'), sg = scv.getContext('2d');
  const specTimerArt = new Image(); specTimerArt.src = 'img/ui/hd/timer.png'; scv.style.visibility = 'hidden';
  let houseCache = { key: null, house: null };
  function select(name) { sel = name; document.querySelectorAll('.pc').forEach(c => c.classList.toggle('sel', c.dataset.n === name)); renderSpecInfo(); }
  $('#btnSpecFull').onclick = () => { $('#spec').classList.toggle('full'); $('#btnSpecFull').textContent = $('#spec').classList.contains('full') ? '✕ 닫기' : '⛶ 크게'; };
  $('#autoRot').onchange = () => { clearInterval(rotT); if ($('#autoRot').checked) { const go = () => { const on = players.filter(p => p.online && p.snap && p.snap.ph !== 'lobby'); if (!on.length) return; const i = on.findIndex(p => p.name === sel); select(on[(i + 1) % on.length].name); }; go(); rotT = setInterval(go, 10000); } };
  function renderSpecInfo() {
    const p = players.find(x => x.name === sel), info = $('#specInfo');
    $('#specEmpty').classList.toggle('hidden', !!p);
    if (!p) { $('#specName').textContent = '학생을 누르면 크게 볼 수 있어요'; info.classList.remove('on'); scv.style.visibility = 'hidden'; return; }
    const s = p.snap; $('#specName').textContent = '👀 ' + p.name + ' — ' + phaseText(s)[1];
    if (!s || s.ph === 'scav') { info.classList.remove('on'); scv.style.visibility = 'visible'; return; }
    info.classList.add('on'); scv.style.visibility = 'hidden';
    if (s.ph === 'bunker') {
      const st = s.stats || {};
      const statHtml = E.STATS.map(([k, ko, ic, col]) => '<div class="stat"><div class="lab"><span class="specStatLabel"><img src="img/ui/hd/' + ({air:'air',water:'water',power:'battery',food:'food',health:'firstaid',pol:'hazard'}[k]) + '.png" alt=""> ' + ko + '</span><span>' + Math.round(st[k] || 0) + '%</span></div><div class="bar"><i style="width:' + Math.round(st[k] || 0) + '%;background:' + col + '"></i></div></div>').join('');
      const proj = E.PROJECTS.map(pr => '<div class="proj"><div class="nm"><span><img class="specProjectIcon" src="img/ui/medal_' + ({air:'air',water:'water',waste:'recycle',green:'leaf'}[pr.id]) + '.png" alt=""> ' + pr.ko + '</span><span>' + ((s.proj || {})[pr.id] || 0) + '/3</span></div><div class="specSteps">' + [1,2,3].map(n => '<i class="' + (n <= ((s.proj || {})[pr.id] || 0) ? 'done' : '') + '"></i>').join('') + '</div></div>').join('');
      let main = '<h3 style="margin:0 0 6px">DAY ' + s.day + ' · ' + esc(s.ev || '') + '</h3><p>🌱 에너지 ' + s.energy + ' · 👪 ' + (s.people || 1) + '명</p>';
      if (s.step === 'quiz' && s.q) main += '<div class="qbox"><b>영어 미션 ' + ((s.q.i || 0) + 1) + '/3</b><div class="q" style="font-size:20px">' + esc(s.q.prompt) + '</div>' + s.q.choices.map((c, i) => '<div class="choice ' + (s.q.done && i === s.q.ans ? 'ok' : (s.q.picked || []).includes(i) ? 'no' : '') + '" style="margin:4px 0"><span class="k">' + 'ABC'[i] + '</span>' + esc(c) + '</div>').join('') + '</div>';
      else if (s.step === 'event') main += '<div class="qbox">📰 오늘의 사건을 고르는 중' + (s.evPick ? '<br>고른 행동: <b>' + esc(s.evPick) + '</b>' : '') + '</div>';
      else if (s.step === 'action') main += '<div class="qbox">🛠 복원 작업을 고르는 중</div>';
      else main += '<div class="qbox">☀ 아침 보고서를 읽는 중</div>';
      info.innerHTML = '<div class="sgrid"><div>' + statHtml + '<h4>🌍 프로젝트</h4>' + proj + '</div><div>' + main + '</div></div>';
    } else if (s.ph === 'dead') info.innerHTML = '<h2>☠ 쓰러졌어요</h2><p>' + esc(s.reason || '') + '</p><p>처음 60초 대피부터 다시 시작해요.</p>';
    else if (s.ph === 'ending') { const en=E.ENDINGS[s.ending]||E.ENDINGS.gray; info.innerHTML='<section class="teacherEnding tier-'+esc(en.tier)+'"><h2><img class="ui-icon" src="img/ui/hd/'+U.endingTierBadge(en)+'.png" alt=""> '+esc(en.ko)+'</h2>'+U.endingArtwork(s.ending, s.cast || [s.char])+'<div class="endingResult">프로젝트 <b>'+s.done+'/4</b> · '+s.day+'일 생존</div></section>'; }
    else info.innerHTML = '<h2>대기실에 있어요</h2>';
  }
  function specLoop(now) {
    requestAnimationFrame(specLoop);
    if (!sel || $('#tDash').classList.contains('hidden')) return;
    const L = live[sel]; if (!L || !L.cur || L.cur.ph !== 'scav') return;
    const s = L.cur, key = s.seed + ':' + s.char;
    if (houseCache.key !== key) houseCache = { key, house: E.genHouse(s.seed, s.char) };
    const k = Math.min(1, (now - L.at) / 200), pr = L.prev && L.prev.ph === 'scav' && L.prev.seed === s.seed ? L.prev : s;
    D.drawHouse(sg, houseCache.house, { px: pr.px + (s.px - pr.px) * k, py: pr.py + (s.py - pr.py) * k, taken: s.taken, carry: s.carry, t: s.t, char: s.char, name: sel }, now / 1000);
    if (specTimerArt.complete && specTimerArt.naturalWidth) sg.drawImage(specTimerArt, E.W - 155, 7, 148, 43); else { sg.fillStyle = 'rgba(0,0,0,.6)'; sg.fillRect(E.W - 150, 8, 140, 44); } sg.fillStyle = s.t < 10 ? '#ff7770' : '#ffeec9'; sg.font = 'bold 26px monospace'; sg.textAlign = 'center'; const sec = Math.max(0, Math.ceil(s.t));
    sg.fillText(String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'), E.W - 80, 41);
  }
  requestAnimationFrame(specLoop);

  /* ---------- 결과 ---------- */
  function rows() {
    return players.slice().sort((a, b) => a.name.localeCompare(b.name, 'ko')).map(p => ({
      name: p.name, char: (E.CHARS.find(c => c.id === p.char) || {}).name || '', runs: p.runs, deaths: p.deaths, bestDay: p.bestDay,
      ending: ENDK[p.bestEnding] || '-', projects: p.bestProjects, acc: p.total ? Math.round(p.correct / p.total * 100) : 0, correct: p.correct, total: p.total,
      wrong: (p.wrong || []).map(w => w.q + ' → ' + w.a)
    }));
  }
  function renderResult() {
    const pane = $('#tResult'), prevTop = pane.scrollTop, prevLeft = pane.querySelector('.resultTableWrap')?.scrollLeft || 0, prevTableTop = pane.querySelector('.resultTableWrap')?.scrollTop || 0;
    const R = rows(), total = R.reduce((a,r)=>a+(Number(r.total)||0),0), correct = R.reduce((a,r)=>a+(Number(r.correct)||0),0);
    const rate = total ? Math.round(correct/total*100) : 0;
    const best = Math.max(0,...R.map(r=>Number(r.bestDay)||0));
    const summary = [['학생 기록',R.length,'medal_earth'],['전체 정답률',total?rate+'%':'–','mission_star'],['최고 생존 일차',best+'일','medal_leaf'],['완성 프로젝트 합계',R.reduce((a,r)=>a+(Number(r.projects)||0),0),'medal_recycle']];
    $('#tResult').innerHTML = '<section class="resultSummary" aria-label="수업 결과 요약">'+summary.map(([label,value,icon])=>'<div><img src="img/ui/'+icon+'.png" alt=""><span>'+label+'<strong>'+value+'</strong></span></div>').join('')+'</section><div class="resultTableWrap"><table><thead><tr><th>이름</th><th>캐릭터</th><th>도전</th><th>쓰러짐</th><th>최고 일차</th><th>최고 결말</th><th>완성 프로젝트</th><th>정답률</th><th>틀린 문제(최근)</th></tr></thead><tbody>' +
      (R.length ? R.map(r => '<tr><td><b>' + esc(r.name) + '</b></td><td>' + esc(r.char) + '</td><td>' + r.runs + '</td><td>' + r.deaths + '</td><td>' + r.bestDay + '</td><td><span class="resultEnding">' + esc(r.ending) + '</span></td><td><div class="resultPips" aria-label="'+r.projects+'/4">'+Array.from({length:4},(_,i)=>'<i class="'+(i<r.projects?'done':'')+'"></i>').join('')+'</div>' + r.projects + '/4</td><td><div class="resultAccuracy"><i style="width:'+Math.max(0,Math.min(100,r.acc))+'%"></i></div>' + (r.total?r.acc+'%':'–') + ' (' + r.correct + '/' + r.total + ')</td><td class="wr">' + r.wrong.slice(-5).map(esc).join('<br>') + '</td></tr>').join('') : '<tr><td colspan="9">학생 기록이 없어요.</td></tr>') + '</tbody></table></div>';
    pane.scrollTop = prevTop; const wrap = pane.querySelector('.resultTableWrap'); if (wrap) { wrap.scrollLeft = prevLeft; wrap.scrollTop = prevTableTop; }
  }
  $('#btnCsv').onclick = () => {
    const R = rows(), q = v => '"' + String(v).replace(/"/g, '""') + '"';
    const csv = '﻿' + ['이름,캐릭터,도전,쓰러짐,최고 일차,최고 결말,완성 프로젝트,정답 수,푼 문제,정답률(%),틀린 문제'].concat(R.map(r => [r.name, r.char, r.runs, r.deaths, r.bestDay, r.ending, r.projects, r.correct, r.total, r.acc, r.wrong.join(' / ')].map(q).join(','))).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = '60초지구_결과_' + (room ? room.code : '') + '_' + new Date().toISOString().slice(0, 10) + '.csv'; a.click();
  };

  window.E60T = { open };
  if (document.getElementById('teacher').classList.contains('on')) open();
})();
