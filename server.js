// 60초: 지구를 되살려라 · 60 SECONDS: SAVE THE EARTH — 실시간 수업 서버
// © 2026 seoyuha · 무단 복제·재가공·재배포 금지
'use strict';
const path = require('path');
const crypto = require('crypto');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');
const QS = require('./qsource.js');

const PORT = process.env.PORT || 3000;
const TEACHER_PASSWORD = process.env.TEACHER_PASSWORD || process.env.TEACHER_PASS || crypto.randomBytes(24).toString('hex');
const sha = s => crypto.createHash('sha256').update(String(s)).digest();
function checkTeacher(pw) { try { return crypto.timingSafeEqual(sha(pw), sha(TEACHER_PASSWORD)); } catch (e) { return false; } }
const now = () => Date.now();

const app = express();
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h' }));
app.get('/healthz', (req, res) => res.send('ok'));
app.get('/teacher', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: false }, pingInterval: 10000, pingTimeout: 20000, maxHttpBufferSize: 2e5 });

/* ---------- 교사 로그인 ---------- */
const tokens = new Map(); // token -> 만료
const tOk = t => { const e = tokens.get(t); return !!(e && e > now()); };
const tries = new Map(); // ip -> {n, until}

/* ---------- 방 ---------- */
const rooms = new Map(); // code -> room
function newCode() { let c; do { c = String(1000 + Math.floor(Math.random() * 9000)); } while (rooms.has(c)); return c; }
function roomInfo(R) { return { code: R.code, unit: R.unit, days: R.days, status: R.status, paused: R.paused, startedAt: R.startedAt, titles: QS.unitTitles() }; }
function pubPlayer(P) {
  const s = P.stats;
  return {
    name: P.name, char: P.char, online: P.online, joinedAt: P.joinedAt, snap: P.snap || null,
    runs: s.runs, deaths: s.deaths, bestDay: s.bestDay, bestEnding: s.bestEnding, bestProjects: s.bestProjects, endings: s.endings,
    correct: s.correct, total: s.total, wrong: s.wrong.slice(-12)
  };
}
function sendRoom(R) { io.to('S:' + R.code).emit('room', roomInfo(R)); io.to('T:' + R.code).emit('troom', roomInfo(R)); }
function sendPlayers(R, force) {
  if (R._pt && !force) return;
  R._pt = setTimeout(() => { R._pt = null; io.to('T:' + R.code).emit('tplayers', [...R.players.values()].map(pubPlayer)); io.to('S:' + R.code).emit('lobby', [...R.players.values()].filter(p => p.online).map(p => ({ name: p.name, char: p.char }))); }, force ? 0 : 400);
}
// 아무도 없는 방은 12시간 뒤 정리
setInterval(() => { for (const [c, R] of rooms) if (now() - R.touched > 12 * 3600e3) rooms.delete(c); }, 3600e3).unref();

const cleanName = s => String(s || '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12);
const CHAR_IDS = ['minu', 'yuna', 'hana', 'doyun'];

io.on('connection', sock => {
  let me = null; // {R, P}

  /* ===== 학생 ===== */
  sock.on('join', (d, cb) => {
    cb = typeof cb === 'function' ? cb : () => { };
    const R = rooms.get(String((d && d.code) || '').trim());
    if (!R || R.status === 'ended') return cb({ ok: false, err: '방 코드를 다시 확인해 주세요.' });
    const name = cleanName(d.name);
    if (!name) return cb({ ok: false, err: '이름을 적어 주세요.' });
    if (R.kicked.has(name)) return cb({ ok: false, err: '선생님이 이 이름의 입장을 막았어요.' });
    let P = R.players.get(name);
    if (P && P.online && P.sid !== sock.id) {
      const old = io.sockets.sockets.get(P.sid);
      if (old && old.connected && !(d.resume && d.resume === P.resumeKey)) return cb({ ok: false, err: '같은 이름의 친구가 이미 있어요. 다른 이름(예: 번호+이름)으로 들어와 주세요.' });
      if (old) old.disconnect(true);
    }
    if (!P) {
      if (R.players.size >= 60) return cb({ ok: false, err: '방이 가득 찼어요.' });
      P = { name, char: CHAR_IDS.includes(d.char) ? d.char : 'minu', joinedAt: now(), resumeKey: crypto.randomBytes(8).toString('hex'), save: null, snap: null, q: null, recent: [],
        stats: { runs: 0, deaths: 0, bestDay: 0, bestEnding: '', bestProjects: 0, endings: [], correct: 0, total: 0, wrong: [] } };
      R.players.set(name, P);
    } else if (CHAR_IDS.includes(d.char) && (!P.save || R.status === 'lobby')) P.char = d.char;
    P.sid = sock.id; P.online = true; R.touched = now();
    me = { R, P };
    sock.join('S:' + R.code);
    cb({ ok: true, room: roomInfo(R), name: P.name, char: P.char, resumeKey: P.resumeKey, save: P.save });
    sendPlayers(R, true);
  });
  sock.on('char', c => { if (me && CHAR_IDS.includes(c) && !me.P.save) { me.P.char = c; sendPlayers(me.R); } });
  sock.on('snap', s => {
    if (!me || !s || typeof s !== 'object') return;
    me.P.snap = s; me.P.snapAt = now();
    io.to('T:' + me.R.code).volatile.emit('tsnap', { name: me.P.name, snap: s });
  });
  sock.on('save', s => { if (me && s && typeof s === 'object') me.P.save = s; });
  sock.on('run', d => {
    if (!me || !d) return; const P = me.P, s = P.stats;
    if (d.type === 'start') { s.runs++; P.save = null; P.q = null; }
    if (d.type === 'death') s.deaths++;
    if (d.type === 'day') s.bestDay = Math.max(s.bestDay, d.day | 0);
    if (d.type === 'ending') {
      const rank = k => ({ true: 4, normal: 3, gray: 2, space: 2, bad: 1 })[String(k || '').split('_')[0]] || 0;
      s.bestDay = Math.max(s.bestDay, d.day | 0); s.endings.push(String(d.ending).slice(0, 20));
      if (rank(d.ending) > rank(s.bestEnding)) s.bestEnding = String(d.ending).slice(0, 20);
      s.bestProjects = Math.max(s.bestProjects, d.projects | 0);
    }
    sendPlayers(me.R);
  });
  // Reconnect-safe question request: a retry for the same daily question returns
  // the same generated prompt and does not change the question history.
  const publicQuestion = q => ({ unit:q.unit,title:q.title,kind:q.kind,prompt:q.prompt,sub:q.sub,say:q.say,choices:q.choices });
  sock.on('q:new', (d, cb) => {
    cb = typeof cb === 'function' ? cb : () => { };
    if (!me) return cb({ ok: false, retry:true });
    const { R, P } = me;
    if (R.status !== 'play') return cb({ ok: false, err: '아직 게임이 시작되지 않았어요.' });
    const requestId = typeof d?.requestId === 'string' ? d.requestId.slice(0,80) : '';
    if(requestId && P.q?.requestId===requestId) return cb({ok:true,q:publicQuestion(P.q)});
    const q = QS.makeQuestion(R.unit, P.recent);
    if (!q) return cb({ ok: false, err: '문제를 불러오지 못했어요.' });
    P.recent.push(q.key); if (P.recent.length > 40) P.recent.shift();
    P.q = Object.assign({ tries: 0, done: false, requestId, replies: [] }, q);
    cb({ ok: true, q: publicQuestion(P.q) });
  });
  sock.on('q:answer', (d, cb) => {
    cb = typeof cb === 'function' ? cb : () => { };
    if (!me) return cb({ ok:false,retry:true });
    if (!me.P.q) return cb({ ok:false,err:'질문을 다시 불러와 주세요.' });
    const { R, P } = me, q = P.q, c = d && Number.isInteger(d.choice) ? d.choice : -1;
    const attempt = Number.isInteger(d?.attempt) && d.attempt>=0 && d.attempt<2 ? d.attempt : null;
    const requestId = typeof d?.requestId==='string' ? d.requestId : '';
    if(q.requestId && requestId && q.requestId!==requestId) return cb({ok:false,err:'질문이 변경됐어요. 다시 확인해 주세요.'});
    // A reply lost in transit is replayed without counting/awarding it again.
    if(attempt!==null && q.replies?.[attempt]) return cb(q.replies[attempt]);
    if(q.done || (attempt!==null && q.tries!==attempt)) return cb({ok:false,err:'이미 처리한 응답이에요.'});
    if (R.paused) return cb({ ok: false, paused: true });
    q.tries++;
    const correct = c === q.ans;
    if (q.tries === 1) { P.stats.total++; if (correct) P.stats.correct++; else { P.stats.wrong.push({ q: q.prompt, a: q.choices[q.ans], u: q.unit }); if (P.stats.wrong.length > 40) P.stats.wrong.shift(); } }
    if (correct || q.tries >= 2) q.done = true;
    const reply={ ok:true,correct,tries:q.tries,hint:correct?'':q.hint,ans:q.done?q.ans:-1,sayAfter:q.done?q.sayAfter:'',choice:c };
    if(attempt!==null){if(!q.replies)q.replies=[];q.replies[attempt]=reply;}
    cb(reply);
    sendPlayers(R);
  });

  /* ===== 교사 ===== */
  sock.on('tlogin', (d, cb) => {
    cb = typeof cb === 'function' ? cb : () => { };
    const ip = sock.handshake.headers['x-forwarded-for'] || sock.handshake.address || '';
    const t = tries.get(ip) || { n: 0, until: 0 };
    if (t.until > now()) return cb({ ok: false, err: '잠시 뒤에 다시 시도해 주세요.' });
    if (!checkTeacher(d && d.pw)) { t.n++; if (t.n >= 6) { t.until = now() + 60e3; t.n = 0; } tries.set(ip, t); return cb({ ok: false, err: '비밀번호가 맞지 않아요.' }); }
    tries.delete(ip);
    const token = crypto.randomBytes(16).toString('hex'); tokens.set(token, now() + 14 * 3600e3);
    cb({ ok: true, token });
  });
  sock.on('tauth', (d, cb) => {
    cb = typeof cb === 'function' ? cb : () => { };
    if (!tOk(d && d.token)) return cb({ ok: false });
    cb({ ok: true, rooms: [...rooms.values()].filter(R => R.status !== 'ended').map(R => Object.assign(roomInfo(R), { n: R.players.size, createdAt: R.createdAt })), titles: QS.unitTitles(), qsrc: QS.status.source });
  });
  sock.on('tcreate', (d, cb) => {
    cb = typeof cb === 'function' ? cb : () => { };
    if (!tOk(d && d.token)) return cb({ ok: false, err: '다시 로그인해 주세요.' });
    const unit = Math.max(0, Math.min(12, d.unit | 0)), days = d.days === 10 ? 10 : 20;
    const R = { code: newCode(), unit, days, status: 'lobby', paused: false, createdAt: now(), startedAt: 0, touched: now(), players: new Map(), kicked: new Set() };
    rooms.set(R.code, R);
    cb({ ok: true, code: R.code });
  });
  sock.on('twatch', (d, cb) => {
    cb = typeof cb === 'function' ? cb : () => { };
    if (!tOk(d && d.token)) return cb({ ok: false, err: '다시 로그인해 주세요.' });
    const R = rooms.get(String(d.code));
    if (!R) return cb({ ok: false, err: '방이 없어요.' });
    [...sock.rooms].filter(r => r.startsWith('T:')).forEach(r => sock.leave(r));
    sock.join('T:' + R.code); R.touched = now();
    cb({ ok: true, room: roomInfo(R), players: [...R.players.values()].map(pubPlayer) });
  });
  sock.on('tcmd', (d, cb) => {
    cb = typeof cb === 'function' ? cb : () => { };
    if (!tOk(d && d.token)) return cb({ ok: false, err: '다시 로그인해 주세요.' });
    const R = rooms.get(String(d.code)); if (!R) return cb({ ok: false, err: '방이 없어요.' });
    R.touched = now();
    switch (d.cmd) {
      case 'start': if (R.status === 'lobby') { R.status = 'play'; R.startedAt = now(); R.paused = false; io.to('S:' + R.code).emit('start', { at: now() }); } break;
      case 'pause': R.paused = true; break;
      case 'resume': R.paused = false; break;
      case 'unit': R.unit = Math.max(0, Math.min(12, d.arg | 0)); break;
      case 'end': R.status = 'ended'; io.to('S:' + R.code).emit('ended'); break;
      case 'kick': {
        const P = R.players.get(String(d.arg)); if (P) {
          R.kicked.add(P.name); R.players.delete(P.name);
          const s = io.sockets.sockets.get(P.sid); if (s) { s.emit('kicked'); s.disconnect(true); }
        } break;
      }
      case 'allow': R.kicked.delete(String(d.arg)); break;
      default: return cb({ ok: false });
    }
    sendRoom(R); sendPlayers(R, true);
    cb({ ok: true, room: roomInfo(R) });
  });

  sock.on('disconnect', () => {
    if (me && me.P.sid === sock.id) { me.P.online = false; sendPlayers(me.R); }
  });
});

QS.refresh();
if (require.main === module) server.listen(PORT, () => console.log('60초: 지구를 되살려라 서버 :' + PORT));
module.exports = { server, rooms, io };
