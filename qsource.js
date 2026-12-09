// 60초: 지구를 되살려라 — 공통 문제 은행(1~12단원)에서 문제를 만들어 줌 (서버 전용: 정답은 학생 기기로 보내지 않음)
// 순서: 문제 은행(인터넷) → 마지막으로 받은 저장본(data/qbank-cache.json) → 함께 넣어 둔 기본본(qbank-seed.json)
// © 2026 seoyuha · 무단 복제·재가공·재배포 금지
'use strict';
const fs = require('fs');
const path = require('path');

const URL = process.env.QBANK_URL || 'https://english-qbank-default-rtdb.asia-southeast1.firebasedatabase.app/qbank/g6.json';
const CACHE = path.join(__dirname, 'data', 'qbank-cache.json');
const SEED = path.join(__dirname, 'qbank-seed.json');
const UNITS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const status = { source: 'none', at: 0, error: '', units: {} };
let BANK = {}; // u -> {title, words, talks, sents}

const arr = x => (Array.isArray(x) ? x : Object.values(x || {})).filter(Boolean);
const norm = s => String(s || '').toLowerCase().replace(/[’‘`]/g, "'").replace(/[^a-z0-9가-힣' ]+/g, ' ').replace(/\s+/g, ' ').trim();
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
function uniq(list, key) { const seen = new Set(); return list.filter(x => { const k = key(x); if (!k || seen.has(k)) return false; seen.add(k); return true; }); }
function others(correct, pool, n, bad) {
  const c = norm(correct), b = new Set((bad || []).map(norm));
  return shuffle(uniq(pool.filter(p => norm(p) && norm(p) !== c && !b.has(norm(p))), norm)).slice(0, n);
}

function clean(d) {
  const words = uniq(arr(d.words).filter(w => w.en && w.ko).map(w => ({ en: String(w.en).trim(), ko: String(w.ko).trim(), emoji: w.emoji || '', ex: String(w.ex || '').trim(), tag: w.tag || '' })), w => norm(w.en));
  const talks = uniq(arr(d.talks).filter(t => t.q && t.a).map(t => ({ q: String(t.q).trim(), a: String(t.a).trim(), ko: String(t.ko || '').trim() })), t => norm(t.q + '|' + t.a));
  const sents = uniq(arr(d.sents).filter(s => s.en).map(s => ({ en: String(s.en).trim(), ko: String(s.ko || '').trim(), blank: String(s.blank || '').trim() })), s => norm(s.en));
  if (words.length < 4) return null;
  return { title: String(d.title || ''), words, talks, sents };
}
function apply(all, source) {
  const next = {}; let n = 0;
  UNITS.forEach(u => { const d = all && (all['u' + u] || all[u]); const c = d ? clean(d) : null; if (c) { next[u] = c; n++; } });
  if (n < 12 && source !== 'seed') { // 비어 있는 단원은 기본본으로 채움
    try { const seed = JSON.parse(fs.readFileSync(SEED, 'utf8')); UNITS.forEach(u => { if (!next[u]) { const c = clean(seed['u' + u] || {}); if (c) next[u] = c; } }); } catch (e) { }
  }
  if (!n) return 0;
  BANK = next; status.source = source; status.at = Date.now();
  UNITS.forEach(u => { const b = BANK[u]; status.units[u] = b ? { title: b.title, words: b.words.length, talks: b.talks.length, sents: b.sents.length } : null; });
  return n;
}
function loadLocal() {
  try { if (fs.existsSync(CACHE) && apply(JSON.parse(fs.readFileSync(CACHE, 'utf8')), 'cache')) return; } catch (e) { }
  try { apply(JSON.parse(fs.readFileSync(SEED, 'utf8')), 'seed'); } catch (e) { console.log('문제 은행 기본본을 읽지 못함', e.message); }
}
async function refresh() {
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 9000);
    const r = await fetch(URL, { signal: ctl.signal, cache: 'no-store' }); clearTimeout(t);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const all = await r.json();
    if (apply(all, 'online')) {
      try { fs.mkdirSync(path.dirname(CACHE), { recursive: true }); fs.writeFileSync(CACHE, JSON.stringify(all)); } catch (e) { }
      status.error = ''; console.log('문제 은행: 인터넷에서 불러옴'); return status;
    }
    throw new Error('단원 자료가 비어 있음');
  } catch (e) {
    status.error = String(e.message || e);
    if (status.source === 'none') loadLocal();
    console.log('문제 은행: ' + status.source + ' 사용 (' + status.error + ')');
    return status;
  }
}
loadLocal();
setInterval(() => { refresh(); }, 30 * 60 * 1000).unref();

/* ---------- 문제 만들기 ---------- */
// 결과: { kind, unit, prompt, sub, say, choices[3], ans, hint, key }
function makeQuestion(unit, recent) {
  const u = unit && BANK[unit] ? unit : pick(UNITS.filter(x => BANK[x]));
  const B = BANK[u]; if (!B) return null;
  const allWords = UNITS.filter(x => BANK[x]).flatMap(x => BANK[x].words);
  for (let tries = 0; tries < 12; tries++) {
    const kinds = ['w2k', 'k2w', 'k2w', 'blank', 'blank', 'blank', 'talk', 'talk'];
    const kind = pick(kinds);
    let q = null;
    if (kind === 'w2k') {
      const w = pick(B.words); const ws = others(w.ko, B.words.map(x => x.ko).concat(allWords.map(x => x.ko)).slice(0, 80), 2);
      if (ws.length === 2) q = { kind, prompt: 'What does "' + w.en + '" mean?', sub: '낱말의 뜻을 고르세요.', say: w.en, right: w.ko, wrong: ws, hint: w.ex ? '예문: ' + w.ex : (w.emoji ? '그림 힌트: ' + w.emoji : '첫 글자 소리를 떠올려 봐요.'), key: 'w:' + w.en };
    } else if (kind === 'k2w') {
      const w = pick(B.words); const ws = others(w.en, B.words.map(x => x.en), 2);
      if (ws.length === 2) q = { kind, prompt: '"' + w.ko + '" ' + (w.emoji || '') + ' in English?', sub: '알맞은 영어 낱말을 고르세요.', say: '', right: w.en, wrong: ws, hint: '첫 글자는 "' + w.en[0] + '", 모두 ' + w.en.replace(/\s/g, '').length + '글자예요.', key: 'k:' + w.en, sayAfter: w.en };
    } else if (kind === 'blank') {
      const cand = B.sents.filter(s => s.blank && new RegExp('\\b' + esc(s.blank) + '\\b').test(s.en))
        .concat(B.words.filter(w => w.ex && new RegExp('\\b' + esc(w.en) + '\\b').test(w.ex)).map(w => ({ en: w.ex, blank: w.en, ko: '' })));
      if (cand.length) {
        const s = pick(cand);
        const pool = B.sents.map(x => x.blank).concat(B.words.filter(w => !/\s/.test(w.en) || /\s/.test(s.blank)).map(w => w.en)).filter(Boolean);
        const ws = others(s.blank, pool.filter(p => !new RegExp('\\b' + esc(p) + '\\b', 'i').test(s.en)), 2);
        if (ws.length === 2) q = { kind, prompt: s.en.replace(new RegExp('\\b' + esc(s.blank) + '\\b'), '_____'), sub: '빈칸에 알맞은 말을 고르세요.', say: '', right: s.blank, wrong: ws, hint: s.ko ? '뜻: ' + s.ko : '문장을 소리 내어 읽어 봐요.', key: 'b:' + s.en, sayAfter: s.en };
      }
    } else if (kind === 'talk' && B.talks.length) {
      const t = pick(B.talks);
      const same = B.talks.filter(x => norm(x.q) === norm(t.q)).map(x => x.a);
      let pool = B.talks.filter(x => norm(x.q) !== norm(t.q)).map(x => x.a);
      if (uniq(pool, norm).length < 2) pool = pool.concat(UNITS.filter(x => x !== u && BANK[x]).flatMap(x => BANK[x].talks.map(y => y.a)));
      const ws = others(t.a, pool, 2, same);
      if (ws.length === 2) q = { kind, prompt: t.q, sub: '알맞은 대답을 고르세요.', say: t.q, right: t.a, wrong: ws, hint: t.ko ? '뜻: ' + t.ko.split(' - ')[0] : '질문을 다시 읽어 봐요.', key: 't:' + t.q + '|' + t.a, sayAfter: t.a };
    }
    if (!q) continue;
    if (recent && recent.includes(q.key) && tries < 10) continue;
    const choices = shuffle([q.right].concat(q.wrong));
    return { kind: q.kind, unit: u, title: B.title, prompt: q.prompt, sub: q.sub, say: q.say, sayAfter: q.sayAfter || '', choices, ans: choices.indexOf(q.right), hint: q.hint, key: q.key };
  }
  return null;
}
function unitTitles() { const o = {}; UNITS.forEach(u => { o[u] = BANK[u] ? BANK[u].title : ''; }); return o; }

module.exports = { refresh, status, makeQuestion, unitTitles, UNITS };
