/* © seoyuha. All rights reserved. 무단 복제·배포·수정 금지
   60초: 지구를 되살려라 — 학생 화면·교사 화면·서버가 함께 쓰는 규칙과 자료 */
(function (root) {
  'use strict';

  const TILE = 40, COLS = 24, ROWS = 15, W = TILE * COLS, H = TILE * ROWS;
  const SCAV_TIME = 60, BAG = 4;

  /* ---------- 캐릭터 4명 ---------- */
  const CHARS = [
    { id: 'minu', name: '민우', role: '통신·기록 학생', color: '#3d7bd9' },
    { id: 'yuna', name: '유나', role: '생태 탐사 학생', color: '#e0686b' },
    { id: 'hana', name: '하나', role: '환경 연구원', color: '#8a5cd6' },
    { id: 'doyun', name: '도윤', role: '시설 기술자', color: '#c98a2b' }
  ];

  /* ---------- 물품 16종 [id, 우리말, 영어, 칸, 그림(img 이름 또는 이모지), 쓰임] ---------- */
  const ITEMS = [
    ['water', '생수', 'water', 1, 'img', '물 +12'],
    ['food', '비상식량', 'emergency food', 1, 'img', '식량 +12'],
    ['airfilter', '공기 필터', 'air filter', 2, 'img', '공기가 덜 나빠져요 · 맑은 하늘 3단계'],
    ['waterfilter', '정수 필터', 'water filter', 2, 'img', '매일 물 +4 · 깨끗한 강 3단계'],
    ['solar', '태양광 패널', 'solar panel', 2, 'img', '매일 전력 +6'],
    ['firstaid', '구급상자', 'first aid kit', 1, 'img', '치료할 때 건강 +30'],
    ['flashlight', '손전등', 'flashlight', 1, 'img', '탐사 위험 줄임'],
    ['radio', '라디오', 'radio', 1, 'img', '바깥 무전 듣기 · 가족 찾기'],
    ['meter', '환경 측정기', 'air checker', 1, 'img', '오염 조사(1단계)에 필요'],
    ['notebook', '연구 노트', 'research notebook', 1, 'img', '하루 첫 오답 한 번 봐줌'],
    ['seeds', '씨앗 상자', 'seed box', 1, 'img', '초록 지구 3단계'],
    ['tools', '수리 도구', 'repair tools', 2, 'img', '고치기·깨끗한 강 2단계'],
    ['suit', '방호복', 'safety suit', 2, 'img', '안전한 탐사 · 차단 작업'],
    ['map', '지도', 'map', 1, 'img', '탐사에서 더 많이 찾음'],
    ['battery', '배터리', 'battery', 1, 'img', '전력 +20'],
    ['recycle', '분리수거 도구', 'recycling kit', 1, 'img', '쓰레기 없는 도시 1단계']
  ].map(a => ({ id: a[0], ko: a[1], en: a[2], slots: a[3], icon: a[4], use: a[5] }));
  const ITEM = {}; ITEMS.forEach(i => ITEM[i.id] = i);

  /* ---------- 집 구조 2가지 (좌우 뒤집기로 4가지) ---------- */
  // # 벽 . 바닥 D 문 H 벙커 입구 / 가구: k 조리대 f 냉장고 o 가스레인지 t 식탁 s 소파 v TV b 침대 w 옷장 h 책장 p 화분 d 책상 x 상자
  const PLANS = [
    {
      map: [
        '########################',
        '#kkofk.#hh.....#w..bb..#',
        '#......#.......#...bb..#',
        '#.tt...#..ss...#.......#',
        '#.tt...D..ss...D.....p.#',
        '#......#.......#.......#',
        '#p.....#v......###D#####',
        '###D####.......#.......#',
        '#......D.......D..d....#',
        '#.xx...#.......#..d..h.#',
        '#......###.D.###.......#',
        '#.x..p.#.......#bb...w.#',
        '#.x....#..HH...#bb.....#',
        '#......#..HH..p#.......#',
        '########################'],
      rooms: [['주방', 'Kitchen', 3, 5, 'tile'], ['거실', 'Living room', 11, 7, 'wood'], ['안방', 'Bedroom', 18, 3, 'carpet'], ['서재', 'Study', 19, 9, 'wood2'],
        ['창고', 'Storage', 4, 10, 'concrete'], ['벙커 입구', 'Bunker', 11, 13, 'concrete'], ['아이 방', 'Kids room', 19, 13, 'carpet2']]
    },
    {
      map: [
        '########################',
        '#bb..w.#.......#kkofk..#',
        '#bb....#..HH...#.......#',
        '#......#..HH...#..tt...#',
        '#..p...D.......D..tt...#',
        '#......#.......#......p#',
        '####D###.......####D####',
        '#......#.......#.......#',
        '#.dd...D..ss...D..xx...#',
        '#.d..h.#..ss...#..xx...#',
        '#......#v......#.......#',
        '###D####.......#......h#',
        '#......D.......D.......#',
        '#bb...w#.......#..w.bb.#',
        '########################'],
      rooms: [['안방', 'Bedroom', 4, 3, 'carpet'], ['거실', 'Living room', 11, 9, 'wood'], ['주방', 'Kitchen', 19, 4, 'tile'], ['서재', 'Study', 4, 9, 'wood2'],
        ['창고', 'Storage', 20, 9, 'concrete'], ['아이 방', 'Kids room', 4, 12, 'carpet2'], ['욕실·세탁실', 'Laundry', 19, 12, 'tile2']]
    }
  ];
  const BLOCK = new Set('#kfotsvbwhpdx'.split(''));

  function rng(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // 씨앗(seed) 하나로 집·물품·가족 위치를 똑같이 만들어 냄 (교사 관전 화면도 같은 집을 그림)
  function genHouse(seed, playerChar) {
    const R = rng(seed);
    const plan = PLANS[Math.floor(R() * PLANS.length)], flip = R() < 0.5;
    const grid = plan.map.map(row => (flip ? row.split('').reverse() : row.split('')));
    const fx = x => (flip ? COLS - 1 - x : x);
    // 방 나누기: 라벨 칸에서 벽·문을 만날 때까지 채움
    const roomOf = grid.map(r => r.map(() => -1));
    const rooms = plan.rooms.map((r, i) => {
      const sx = fx(r[2]), sy = r[3], q = [[sx, sy]]; let n = 0, cx = 0, cy = 0;
      while (q.length) {
        const [x, y] = q.pop();
        if (x < 0 || y < 0 || x >= COLS || y >= ROWS || roomOf[y][x] !== -1) continue;
        const c = grid[y][x]; if (c === '#' || c === 'D') continue;
        roomOf[y][x] = i; n++; cx += x; cy += y;
        q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }
      return { ko: r[0], en: r[1], style: r[4], lx: n ? cx / n : sx, ly: n ? cy / n : sy };
    });
    const hatch = []; grid.forEach((r, y) => r.forEach((c, x) => { if (c === 'H') hatch.push([x, y]); }));
    const hx = (Math.min(...hatch.map(h => h[0])) + 1) * TILE, hy = (Math.min(...hatch.map(h => h[1])) + 1) * TILE;
    // 놓을 수 있는 칸: 바닥이고 벙커에서 3칸 넘게 떨어진 곳, 문 바로 앞은 피함
    const free = [];
    grid.forEach((r, y) => r.forEach((c, x) => {
      if (c !== '.') return;
      if (Math.abs((x + 0.5) * TILE - hx) + Math.abs((y + 0.5) * TILE - hy) < TILE * 3.2) return;
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => (grid[y + dy] || [])[x + dx] === 'D');
      if (nb) return;
      free.push([x, y]);
    }));
    for (let i = free.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [free[i], free[j]] = [free[j], free[i]]; }
    const used = new Set(), take = farFromHatch => {
      let best = -1, bd = -1;
      for (let i = 0; i < free.length; i++) {
        const [x, y] = free[i], k = x + ',' + y; if (used.has(k)) continue;
        // 이웃 칸이 비어 있어야 함(물건끼리 붙지 않게)
        let clash = false; for (const u of used) { const [ux, uy] = u.split(',').map(Number); if (Math.abs(ux - x) <= 1 && Math.abs(uy - y) <= 1) { clash = true; break; } }
        if (clash) continue;
        if (!farFromHatch) { best = i; break; }
        const d = Math.hypot((x + 0.5) * TILE - hx, (y + 0.5) * TILE - hy) + R() * 160;
        if (d > bd) { bd = d; best = i; }
      }
      if (best < 0) return null;
      const [x, y] = free[best]; used.add(x + ',' + y); return { x: (x + 0.5) * TILE, y: (y + 0.5) * TILE };
    };
    const family = CHARS.filter(c => c.id !== playerChar).map((c, i) => Object.assign({ id: 'f' + i, kind: 'family', char: c.id }, take(true)));
    // A family member is automatically collected with an empty bag. Ensure each
    // family cell can be approached from the hatch without crossing another
    // family cell; otherwise two relatives can accidentally trap a third.
    const cellOf = p => Math.floor(p.y / TILE) * COLS + Math.floor(p.x / TILE);
    const neighborCells = k => {
      const x = k % COLS, y = Math.floor(k / COLS), out = [];
      if (x > 0) out.push(k - 1); if (x + 1 < COLS) out.push(k + 1);
      if (y > 0) out.push(k - COLS); if (y + 1 < ROWS) out.push(k + COLS);
      return out;
    };
    function independentlyReachable(group) {
      const cells = new Set(group.map(cellOf)), startCell = Math.floor(hy / TILE) * COLS + Math.floor(hx / TILE);
      const seen = new Uint8Array(COLS * ROWS), queue = [startCell]; seen[startCell] = 1;
      for (let i = 0; i < queue.length; i++) for (const k of neighborCells(queue[i])) {
        if (seen[k] || cells.has(k) || BLOCK.has(grid[Math.floor(k / COLS)][k % COLS])) continue;
        seen[k] = 1; queue.push(k);
      }
      return [...cells].every(k => neighborCells(k).some(n => seen[n]));
    }
    if (!independentlyReachable(family)) {
      // Prefer changing just one position and keep the seeded item shuffle
      // exactly as before for already-valid maps.
      const ranked = free.map(([x,y]) => ({ x:(x+.5)*TILE, y:(y+.5)*TILE }))
        .sort((a,b) => (Math.hypot(b.x-hx,b.y-hy)-Math.hypot(a.x-hx,a.y-hy)));
      const apart = (p, group) => group.every(f => Math.abs(f.x-p.x)>TILE || Math.abs(f.y-p.y)>TILE);
      let fixed = false;
      for (let i=0; i<family.length && !fixed; i++) for (const p of ranked) {
        if (!apart(p, family.filter((_,j)=>j!==i))) continue;
        const next = family.map((f,j)=>j===i ? Object.assign({},f,p) : f);
        if (independentlyReachable(next)) { Object.assign(family[i],p); fixed=true; break; }
      }
      if (!fixed) {
        const positions=[];
        for (const p of ranked) {
          if (apart(p,positions) && independentlyReachable([...positions,p])) positions.push(p);
          if (positions.length===family.length) break;
        }
        if (positions.length===family.length) positions.forEach((p,i)=>Object.assign(family[i],p));
      }
      used.clear(); family.forEach(f=>used.add(Math.floor(f.x/TILE)+','+Math.floor(f.y/TILE)));
    }
    const list = ['water', 'water', 'water', 'food', 'food', 'food'].concat(ITEMS.map(i => i.id).filter(id => id !== 'water' && id !== 'food'));
    const items = [];
    list.forEach((id, i) => { const p = take(false); if (p) items.push({ id: 'i' + i, kind: 'item', item: id, x: p.x, y: p.y }); });
    // 시작 위치: 벙커 입구 옆 (매번 모든 물건을 왕복해서 날라야 함)
    let start = null;
    { const cands = []; grid.forEach((r, y) => r.forEach((c, x) => { if ((c !== '.' && c !== 'H') || used.has(x + ',' + y)) return; const d = Math.hypot((x + 0.5) * TILE - hx, (y + 0.5) * TILE - hy); if (d > TILE * 1.9 && d < TILE * 3.2) cands.push({ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE }); }));
      start = cands.length ? cands[Math.floor(R() * cands.length)] : { x: hx, y: hy }; }
    return { seed, grid, rooms, roomOf, hatch, hx, hy, family, items, start, flip };
  }
  function isBlocked(grid, x, y) { const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE); if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return true; return BLOCK.has(grid[ty][tx]); }
  function canStand(grid, x, y, r) {
    return !isBlocked(grid, x - r, y - r) && !isBlocked(grid, x + r, y - r) && !isBlocked(grid, x - r, y + r) && !isBlocked(grid, x + r, y + r);
  }
  function onHatch(house, x, y) { return Math.abs(x - house.hx) < TILE * 0.95 && Math.abs(y - house.hy) < TILE * 0.95; }

  /* ---------- 4대 복원 프로젝트 (각 3단계) ---------- */
  const PROJECTS = [
    { id: 'air', ko: '푸른 하늘 되찾기', en: 'CLEAN AIR', icon: '🌬️', steps: [
      { ko: '공장 배출 조사', en: 'Check the smoke.', need: 'meter' },
      { ko: '배출구 막기', en: 'Stop the smoke.', need: 'suit' },
      { ko: '공기 정화 설비 복구', en: 'Fix the air cleaner.', need: 'airfilter' }] },
    { id: 'water', ko: '깨끗한 강 만들기', en: 'CLEAN WATER', icon: '💧', steps: [
      { ko: '폐수 유입 조사', en: 'Find the dirty water.', need: 'map' },
      { ko: '새는 배출관 막기', en: 'Close the leaking pipe.', need: 'tools' },
      { ko: '정수장 다시 켜기', en: 'Turn on the water plant.', need: 'waterfilter' }] },
    { id: 'waste', ko: '쓰레기 없는 도시', en: 'ZERO WASTE', icon: '♻️', steps: [
      { ko: '쓰레기 분류', en: 'Sort the trash.', need: 'recycle' },
      { ko: '위험 폐기물 따로 두기', en: 'Keep the bad trash away.', need: 'suit' },
      { ko: '재활용 설비 가동', en: 'Start the recycling machine.', need: null, power: 20 }] },
    { id: 'green', ko: '초록빛 지구', en: 'GREEN EARTH', icon: '🌳', steps: [
      { ko: '오염된 흙 조사', en: 'Check the soil.', need: 'meter' },
      { ko: '흙 되살리기', en: 'Clean the soil.', need: null, water: 15 },
      { ko: '우리 동네 나무 심기', en: 'Plant local trees.', need: 'seeds' }] }
  ];

  /* ---------- 20일 이야기와 선택 사건 ----------
     eff: air water power food health pol energy / fam: 가족 1명 돌아옴 / gain: 물품 / need: 그 물품이 있어야 고를 수 있음 */
  const EVENTS = [
    { t: '벙커 문이 닫히다', en: 'The bunker door is closed. What should we do first?', ko: '벙커 문이 닫혔어요. 먼저 무엇을 할까요?', c: [
      { en: 'Check our supplies.', ko: '가져온 물품을 확인해요.', eff: { energy: 1 }, r: '물품을 정리했어요. 계획을 세우기 쉬워졌어요.' },
      { en: 'Open the door again.', ko: '문을 다시 열어요.', eff: { air: -12, health: -8 }, r: '유독가스가 들어왔어요! 얼른 닫았어요.' },
      { en: 'Turn on the radio.', ko: '라디오를 켜요.', need: 'radio', eff: { energy: 2 }, r: '"Stay inside. Close the windows." 안내 방송을 들었어요.' }] },
    { t: '오염된 식수', img: 'river', en: 'The tap water is dirty. What should we do?', ko: '수돗물이 더러워요. 어떻게 할까요?', c: [
      { en: 'Use the water filter.', ko: '정수 필터를 써요.', need: 'waterfilter', eff: { water: 15 }, r: '물이 맑아졌어요!' },
      { en: 'Boil the water.', ko: '물을 끓여요.', eff: { power: -10, water: 8 }, r: '전기를 써서 물을 조금 깨끗하게 했어요.' },
      { en: 'Drink it now.', ko: '그냥 마셔요.', eff: { health: -15 }, r: '배가 아파요… 더러운 물은 위험해요.' }] },
    { t: '환풍기 고장', en: 'The fan is broken. First, turn off the power. Then, fix it.', ko: '환풍기가 고장 났어요. 먼저 전원을 끄고, 그다음 고쳐요.', c: [
      { en: 'Turn off the power and fix the fan.', ko: '전원을 끄고 환풍기를 고쳐요.', need: 'tools', eff: { air: 15 }, r: '환풍기가 다시 돌아요. 공기가 좋아졌어요.' },
      { en: 'Fix the fan with the power on.', ko: '전원을 켠 채로 고쳐요.', eff: { health: -15 }, r: '찌릿! 순서가 틀렸어요. 먼저 전원을 꺼야 해요.' },
      { en: 'Hit the fan hard.', ko: '환풍기를 세게 때려요.', eff: { air: -6 }, r: '더 망가졌어요.' }] },
    { t: '바깥의 무전', en: '"Hello? Is anyone there? We need help."', ko: '"여보세요? 누구 있어요? 도와주세요."', c: [
      { flag: 'answered', en: 'Yes, we are here. Where are you?', ko: '네, 여기 있어요. 어디 계세요?', need: 'radio', fam: 1, eff: { energy: 1 }, r: '무전으로 길을 알려 줬어요. 놓친 가족이 있었다면 벙커로 돌아와요!' },
      { en: 'Sorry, I can\'t hear you.', ko: '미안해요, 잘 안 들려요.', eff: {}, r: '무전이 끊겼어요.' },
      { en: 'Turn off the radio.', ko: '라디오를 꺼요.', eff: { power: 3 }, r: '전력을 조금 아꼈어요.' }] },
    { t: '첫 지상 탐사', img: 'explore', en: 'Find the place with the dirtiest air.', ko: '공기가 가장 더러운 곳을 찾아요.', c: [
      { en: 'Check the air near the factory.', ko: '공장 근처 공기를 재요.', need: 'meter', eff: { pol: -4, energy: 1 }, r: '공장이 가장 큰 오염원이라는 걸 알아냈어요.' },
      { en: 'Go to the park and play.', ko: '공원에 가서 놀아요.', eff: { health: -8 }, r: '나쁜 공기 때문에 기침이 나요.' },
      { en: 'Stay inside today.', ko: '오늘은 안에 있어요.', eff: {}, r: '안전하지만 알아낸 것은 없어요.' }] },
    { t: '폐수가 흐르는 강', img: 'river', en: 'Stop the polluted water from entering the river.', ko: '오염된 물이 강으로 들어가지 않게 막아요.', c: [
      { en: 'Close the leaking pipe.', ko: '새는 배출관을 막아요.', eff: { pol: -5, water: 5 }, r: '오염수가 강으로 흘러드는 것을 막았어요!' },
      { en: 'Plant more trees near the river.', ko: '강가에 나무를 더 심어요.', eff: { pol: -1 }, r: '좋은 일이지만, 오염원부터 막아야 해요.' },
      { en: 'Collect plastic bottles from the riverbank.', ko: '강가의 플라스틱 병을 주워요.', eff: { pol: -2 }, r: '조금 깨끗해졌지만 폐수는 계속 흘러요.' }] },
    { t: '정수장 다시 켜기', en: 'First, clean the filter. Second, turn on the pump.', ko: '먼저 필터를 닦고, 두 번째로 펌프를 켜요.', c: [
      { en: 'Clean the filter, then turn on the pump.', ko: '필터를 닦고 펌프를 켜요.', eff: { water: 15 }, r: '정수장이 돌아가요! 물이 늘었어요.' },
      { en: 'Turn on the pump first.', ko: '펌프부터 켜요.', eff: { power: -10, water: 3 }, r: '필터가 막혀서 물이 조금밖에 안 나와요.' },
      { en: 'Wait for the rain.', ko: '비가 오길 기다려요.', eff: {}, r: '비는 오지 않았어요.' }] },
    { t: '쓰레기 산', en: 'Sort the trash: plastic, paper, and cans.', ko: '쓰레기를 플라스틱, 종이, 캔으로 나눠요.', c: [
      { en: 'Put the cans in the can box.', ko: '캔은 캔 상자에 넣어요.', need: 'recycle', eff: { pol: -4, energy: 1 }, r: '분리수거 완료! 쓰레기가 줄었어요.' },
      { en: 'Burn all the trash.', ko: '쓰레기를 모두 태워요.', eff: { air: -12, pol: 3 }, r: '검은 연기가 피어올라요. 공기가 나빠졌어요.' },
      { en: 'Throw it in the river.', ko: '강에 버려요.', eff: { water: -10, pol: 4 }, r: '강이 더 더러워졌어요.' }] },
    { t: '재활용 센터', en: 'We can reuse this bottle. What can we do?', ko: '이 병을 다시 쓸 수 있어요. 어떻게 할까요?', c: [
      { en: 'Use it again as a flower pot.', ko: '화분으로 다시 써요.', eff: { food: 4, energy: 1 }, r: '병 화분에서 새싹이 자라요.' },
      { en: 'Throw it away.', ko: '버려요.', eff: { pol: 2 }, r: '쓰레기가 하나 더 늘었어요.' },
      { en: 'Buy a new bottle.', ko: '새 병을 사요.', eff: {}, r: '쓸 수 있는 병을 그냥 두었어요.' }] },
    { t: '중간 환경 보고서', en: 'Report: The air is bad. The water is getting better. What should we do first?', ko: '보고서: 공기는 나빠요. 물은 좋아지고 있어요. 무엇부터 할까요?', c: [
      { en: 'Clean the air first.', ko: '공기부터 깨끗하게 해요.', eff: { air: 8, energy: 2 }, r: '맞아요! 가장 나쁜 것부터 해결해요.' },
      { en: 'Get more water first.', ko: '물부터 더 구해요.', eff: { water: 5 }, r: '물은 이미 좋아지고 있었어요. 보고서를 다시 읽어 봐요.' },
      { en: 'Do nothing.', ko: '아무것도 안 해요.', eff: { air: -5 }, r: '공기가 더 나빠졌어요.' }] },
    { t: '멈춘 공장', img: 'explore', en: 'Smoke is coming out of the factory. Stop the smoke safely.', ko: '공장에서 연기가 나와요. 안전하게 연기를 막아요.', c: [
      { en: 'Wear a safety suit and close the smoke pipe.', ko: '방호복을 입고 배출구를 닫아요.', need: 'suit', eff: { pol: -6, air: 6 }, r: '불법 배출구를 닫았어요!' },
      { en: 'Go in without a mask.', ko: '마스크 없이 들어가요.', eff: { health: -20 }, r: '위험해요! 연기를 마셨어요.' },
      { en: 'Take a photo and tell the town.', ko: '사진을 찍어 마을에 알려요.', eff: { pol: -2 }, r: '사람들이 공장에 관심을 갖기 시작했어요.' }] },
    { t: '에너지 부족', en: 'We need to save energy. What should we do?', ko: '에너지를 아껴야 해요. 어떻게 할까요?', c: [
      { en: 'Turn off the lights when you leave.', ko: '나갈 때 불을 꺼요.', eff: { power: 15 }, r: '전력을 아꼈어요!' },
      { en: 'Leave the TV on all day.', ko: 'TV를 하루 종일 켜 둬요.', eff: { power: -10 }, r: '전력이 줄었어요.' },
      { en: 'Keep the fridge door open.', ko: '냉장고 문을 열어 둬요.', eff: { food: -8, power: -5 }, r: '음식이 상했어요.' }] },
    { t: '사라진 숲의 흔적', en: 'Check the soil before you plant trees.', ko: '나무를 심기 전에 흙을 살펴요.', c: [
      { en: 'Check the soil with the air checker.', ko: '측정기로 흙을 검사해요.', need: 'meter', eff: { energy: 2, pol: -2 }, r: '어디가 안전한 흙인지 알아냈어요.' },
      { en: 'Plant trees anywhere.', ko: '아무 데나 심어요.', eff: { food: -4 }, r: '오염된 흙이라 나무가 시들었어요.' },
      { en: 'Wait until next year.', ko: '내년까지 기다려요.', eff: {}, r: '시간이 흘렀어요.' }] },
    { t: '씨앗의 기적', img: 'stage3', en: 'Plant seeds that grow well here.', ko: '이곳에서 잘 자라는 씨앗을 심어요.', c: [
      { en: 'Plant local seeds.', ko: '우리 지역 씨앗을 심어요.', need: 'seeds', eff: { food: 15, pol: -3 }, r: '새싹이 쑥쑥! 먹을거리도 생겼어요.' },
      { en: 'Plant plastic flowers.', ko: '플라스틱 꽃을 꽂아요.', eff: { pol: 2 }, r: '보기엔 예쁘지만 자연은 회복되지 않아요.' },
      { en: 'Pick all the flowers.', ko: '꽃을 모두 꺾어요.', eff: { pol: 1 }, r: '남은 꽃마저 사라졌어요.' }] },
    { t: '이웃의 구조 요청', en: '"We have no water. Can you share some?"', ko: '"물이 없어요. 조금 나눠 줄 수 있나요?"', c: [
      { flag: 'kind', en: 'Sure. Here you are.', ko: '물론이죠. 여기 있어요.', eff: { water: -10, energy: 3, health: 5 }, r: '이웃이 고마워하며 복원을 돕기로 했어요!' },
      { en: 'Let\'s trade. Do you have batteries?', ko: '바꿔요. 배터리 있어요?', eff: { water: -8, power: 15 }, r: '물과 배터리를 바꿨어요.' },
      { en: 'Sorry, we can\'t.', ko: '미안해요, 안 돼요.', eff: {}, r: '이웃이 슬프게 돌아갔어요.' }] },
    { t: '복원 작전 점검', img: 'stage2', en: 'Compare: The air is cleaner than before. The river is still dirty.', ko: '비교: 공기는 전보다 깨끗해요. 강은 아직 더러워요.', c: [
      { en: 'Work on the river next.', ko: '다음엔 강을 살려요.', eff: { water: 8, energy: 2 }, r: '정확해요! 아직 나쁜 곳에 힘을 모아요.' },
      { en: 'Work on the air again.', ko: '다시 공기를 해요.', eff: { air: 5 }, r: '공기는 이미 좋아지고 있었어요.' },
      { en: 'Stop all the work.', ko: '모든 일을 멈춰요.', eff: { pol: 3 }, r: '오염이 다시 늘었어요.' }] },
    { t: '마지막 배출관', en: 'Read the report: "The last pipe is behind the old school, next to the river."', ko: '보고서: "마지막 배출관은 옛 학교 뒤, 강 옆에 있다."', c: [
      { en: 'Go behind the old school.', ko: '옛 학교 뒤로 가요.', eff: { pol: -6, energy: 1 }, r: '찾았다! 마지막 배출관을 막았어요.' },
      { en: 'Go to the hospital.', ko: '병원으로 가요.', eff: { health: -5 }, r: '헛걸음이에요. 보고서를 다시 읽어요.' },
      { en: 'Go to the bank.', ko: '은행으로 가요.', eff: { health: -5 }, r: '여기엔 배출관이 없어요.' }] },
    { t: '도시의 선택', en: 'We have money for only one thing. What should we build?', ko: '한 가지만 지을 돈이 있어요. 무엇을 지을까요?', c: [
      { en: 'Build a recycling center.', ko: '재활용 센터를 지어요.', eff: { pol: -5, energy: 1 }, r: '쓰레기가 자원이 되었어요!' },
      { en: 'Repair the water plant.', ko: '정수장을 고쳐요.', eff: { water: 15, pol: -2 }, r: '깨끗한 물이 늘었어요.' },
      { flag: 'parking', en: 'Build a bigger parking lot.', ko: '더 큰 주차장을 지어요.', eff: { pol: 4 }, r: '차가 늘어 공기가 나빠졌어요.' }] },
    { t: '정화 시스템 연결', img: 'stage4', en: 'Connect the air, water, waste, and green systems.', ko: '공기·물·쓰레기·초록 시스템을 하나로 연결해요.', c: [
      { en: 'Connect all the systems.', ko: '모든 시스템을 연결해요.', minPower: 25, eff: { power: -20, pol: -6, energy: 2 }, r: '도시 전체가 함께 깨끗해지기 시작했어요!' },
      { en: 'Turn everything off.', ko: '모두 꺼요.', eff: { power: 10 }, r: '전력은 아꼈지만 정화가 멈췄어요.' },
      { en: 'Connect only the lights.', ko: '불만 연결해요.', eff: { power: -5 }, r: '불은 켜졌지만 정화와는 상관없어요.' }] },
    { t: '다시 열린 문', img: 'stage4', en: 'The door opens. Let\'s go outside!', ko: '문이 열려요. 밖으로 나가요!', c: [] }
  ];
  function eventFor(day, days) { // 10일 모드에서는 20개 이야기 중 고르게 뽑음
    if (days >= 20) return EVENTS[Math.min(day, 20) - 1];
    if (day >= days) return EVENTS[19];
    return EVENTS[Math.min(18, Math.round((day - 1) * 18 / (days - 2)))];
  }

  /* ---------- 숫자 규칙 ---------- */
  const RULE = {
    qPerDay: 3,
    stepCost(days) { return days >= 20 ? 6 : 4; },
    exploreCost: 2, healCost: 2,
    start(items, people) { // 벙커에 들어갈 때 처음 상태
      const n = id => items.filter(x => x === id).length;
      return {
        air: 70, water: Math.min(100, 30 + 12 * n('water')), food: Math.min(100, 30 + 12 * n('food')),
        power: Math.min(100, 50 + 20 * n('battery')), health: 85, pol: 92, people
      };
    }
  };
  const STATS = [['air', '공기', '🌬️', '#5fb7ff'], ['water', '물', '💧', '#3a8cff'], ['power', '전력', '⚡', '#ffcc33'], ['food', '식량', '🍞', '#f39a4a'], ['health', '가족 건강', '❤️', '#ff5d6c'], ['pol', '외부 오염도', '☁️', '#9a8f86']];

  // 결말 18가지. tier(true/normal/gray)는 순위·결과표용, id는 이야기
  const ENDINGS = {
    true: { tier: 'true', short: '진엔딩', ko: '진엔딩 · 다시 푸른 지구', img: 'end_true', text: '네 가지 복원 프로젝트를 모두 끝냈어요. 벙커 문을 열자 파란 하늘과 맑은 강이 우리를 반겨요. 도시가 다시 푸르게 살아나요!' },
    true_hero: { tier: 'true', short: '진엔딩 · 영어 환경 영웅', ko: '진엔딩 · 영어 환경 영웅', img: 'end_v12_true_hero', text: '지구를 되살렸을 뿐 아니라 영어 미션도 거의 다 한 번에 맞혔어요! 세계 환경 회의에 초대받아 영어로 우리 도시의 복원 이야기를 들려줘요. "We saved our Earth together!"' },
    true_family: { tier: 'true', short: '진엔딩 · 온 가족의 푸른 지구', ko: '진엔딩 · 온 가족의 푸른 지구', img: 'end_v12_true_family', text: '한 명도 놓치지 않고 온 가족이 함께 벙커를 나왔어요. 강가에서 다 같이 소풍을 하며 약속해요. 다시는 지구를 아프게 하지 않기로!' },
    normal_tired: { tier: 'normal', short: '일반 · 지친 영웅', ko: '일반 엔딩 · 지친 영웅', img: 'end_v12_normal_tired', text: '네 가지 복원을 모두 끝냈지만 가족들이 너무 지쳤어요. 도시는 푸르게 돌아왔는데, 가족은 한동안 병원에서 쉬어야 해요. 다음엔 건강도 꼭 챙겨요!' },
    normal_almost: { tier: 'normal', short: '일반 · 한 걸음 남은 지구', ko: '일반 엔딩 · 한 걸음 남은 지구', img: 'end_v12_normal_almost', text: '세 가지 복원을 끝냈어요! 도시 대부분이 살아났지만 아직 {miss} 일이 남았어요. 이웃들과 힘을 모으면 곧 끝낼 수 있을 거예요.' },
    normal_water: { tier: 'normal', short: '일반 · 강가의 마을', ko: '일반 엔딩 · 강가의 마을', img: 'end_v12_normal_water', text: '강이 다시 맑아졌어요. 물고기가 돌아오고 사람들이 강가에 모여 작은 마을을 다시 세워요. 깨끗한 물이 새로운 시작이 되었어요.' },
    normal_green: { tier: 'normal', short: '일반 · 새싹 도시', ko: '일반 엔딩 · 새싹 도시', img: 'end_v12_normal_green', text: '우리가 심은 씨앗이 싹을 틔웠어요. 회색 거리 사이로 초록 새싹이 자라나고, 아이들이 나무 이름을 영어로 외우며 놀아요.' },
    normal_air: { tier: 'normal', short: '일반 · 다시 보이는 별', ko: '일반 엔딩 · 다시 보이는 별', img: 'end_v12_normal_air', text: '공장 연기가 멈추고 공기가 맑아졌어요. 그날 밤, 벙커 밖에서 몇 년 만에 처음으로 반짝이는 별을 보았어요.' },
    normal_waste: { tier: 'normal', short: '일반 · 재활용 마을', ko: '일반 엔딩 · 재활용 마을', img: 'end_v12_normal_waste', text: '쓰레기 산이 사라지고 재활용 공장이 돌아가요. 버려진 물건으로 집과 놀이터를 다시 만드는 재활용 마을이 생겼어요.' },
    normal_empty: { tier: 'normal', short: '일반 · 빈자리', ko: '일반 엔딩 · 빈자리', img: 'end_v12_normal_empty', text: '네 가지 복원을 모두 끝내 도시는 다시 푸르러졌어요. 하지만 벙커를 떠난 {lost}의 자리는 비어 있어요. 어딘가에서 같은 하늘을 보고 있기를 바라며 창가에 꽃을 놓아 두어요.' },
    gray_alone: { tier: 'gray', short: '불완전 · 홀로 남은 생존자', ko: '불완전 엔딩 · 홀로 남은 생존자', img: 'end_v12_gray_alone', text: '가족들이 하나둘 벙커를 떠나고 혼자 남았어요. 텅 빈 벙커에서 라디오만 지지직거려요. 다음엔 물과 식량을 넉넉히 챙겨 모두를 지켜 내요.' },
    space: { tier: 'gray', short: '특별 · 새로운 행성으로', ko: '특별 엔딩 · 새로운 행성으로', img: 'end_v12_space', text: '지구의 오염은 끝내 걷히지 않았어요. 그때 라디오로 우주 정거장의 신호가 들려왔어요. 태양광으로 모은 전력으로 신호를 보내고, 가족과 함께 우주선에 올라 새로운 행성에 첫 집을 지어요. 하지만 창밖의 파란 지구를 볼 때마다 생각해요. "We will come back."' },
    bad_storm: { tier: 'bad', short: '불행 · 지구의 분노', ko: '불행 엔딩 · 지구의 분노', img: 'end_v12_bad_storm', text: '오염이 끝까지 쌓이자 지구가 화를 냈어요. 하늘을 뒤덮은 거대한 폭풍이 몰아치고, 하루 만에 도시는 하얀 얼음에 덮였어요. 벙커의 불빛도 하나둘 꺼지고… 모두가 사라졌어요. 지구를 지키는 시간은 생각보다 짧아요. 다시 60초로 돌아가 이번엔 꼭 지구를 구해요!' },
    bad: { tier: 'bad', short: '불행 · 멈춰 버린 지구', ko: '불행 엔딩 · 멈춰 버린 지구', img: 'end_v12_bad', text: '복원은 끝내 시작되지 못했어요. 오염은 더 짙어지고 벙커의 문은 다시 열리지 않았어요. 지구의 회복에 실패했어요… 하지만 이건 게임이에요! 영어 미션으로 에너지를 모아 처음부터 다시 지구를 구해 봐요.' },
    normal_neighbors: { tier: 'normal', short: '일반 · 이웃과 함께', ko: '일반 엔딩 · 이웃과 함께 세운 마을', img: 'end_v12_normal_neighbors', text: '물이 부족할 때 이웃에게 나눠 준 그날을 이웃들은 잊지 않았어요. 벙커 밖으로 나오자 이웃들이 달려와 함께 복원을 도와요. 작은 친절이 마을 전체를 살렸어요.' },
    gray_family: { tier: 'gray', short: '불완전 · 다시 만날 그날까지', ko: '불완전 엔딩 · 다시 만날 그날까지', img: 'end_v12_gray_family', text: '살아남았지만 아직 찾지 못한 가족이 있어요. 라디오를 켜 두고 매일 이름을 불러요. 다음엔 60초 안에 모두 함께 대피해요!' },
    gray_one: { tier: 'gray', short: '불완전 · 작은 희망 하나', ko: '불완전 엔딩 · 작은 희망 하나', img: 'end_v12_gray_one', text: '{done} 일은 끝냈어요! 하늘은 아직 회색이지만 작은 희망이 생겼어요. 더 많은 영어 미션으로 에너지를 모아 다시 도전해요.' },
    gray: { tier: 'gray', short: '불완전 엔딩', ko: '불완전 엔딩 · 회색빛 하늘', img: 'end_gray', text: '살아남았지만 오염원이 많이 남았어요. 벙커를 정비하고 다시 도전해요.' },
    normal: { tier: 'normal', short: '일반 엔딩', ko: '일반 엔딩 · 다시 시작하는 도시', img: 'end_normal', text: '두 가지 이상 복원했어요. 안전한 곳부터 생활이 다시 시작돼요.' }
  };
  // run: {proj:{air,water,waste,green}, stats:{health}, missing:[], qOk, qTot}
  function pickEnding(run) {
    const P = run.proj || {}, ids = PROJECTS.filter(p => P[p.id] >= 3).map(p => p.id), n = ids.length;
    const health = (run.stats && run.stats.health) || 0, missing = (run.missing || []).length, lost = (run.lost || []).filter(c => !(run.famChars || []).includes(c));
    const flags = run.flags || [];
    const cname = c => (CHARS.find(x => x.id === c) || {}).name || '가족', lostNames = lost.map(cname).join('·');
    const acc = run.qTot ? run.qOk / run.qTot : 0;
    const name = id => (PROJECTS.find(p => p.id === id) || {}).ko || '';
    let id;
    if (n >= 4 && lost.length) id = 'normal_empty';
    else if (n >= 4) id = health < 30 ? 'normal_tired' : run.qTot >= 15 && acc >= 0.9 ? 'true_hero' : !missing ? 'true_family' : 'true';
    else if (n === 3) id = 'normal_almost';
    else if (n === 2 && flags.includes('kind')) id = 'normal_neighbors';
    // A green + waste partnership builds the recycling village, while other
    // two-project pairs keep the original priority and neighbor story.
    else if (n === 2 && ids.includes('waste') && ids.includes('green')) id = 'normal_waste';
    else if (n === 2) id = ['water', 'green', 'air', 'waste'].map(k => 'normal_' + k).find(k => ids.includes(k.slice(7)));
    else if (n <= 1 && ((run.items || []).includes('radio') || flags.includes('answered')) && (run.items || []).includes('solar') && ((run.stats && run.stats.power) || 0) >= 50 && (run.stats.pol || 0) >= 60) id = 'space';
    else if (n === 0 && ((run.stats && run.stats.pol) || 0) >= (flags.includes('parking') ? 90 : 98)) id = 'bad_storm';
    else if (n === 0 && ((run.stats && run.stats.pol) || 0) >= 85) id = 'bad';
    else if (lost.length >= 2 && !(run.famChars || []).length) id = 'gray_alone';
    else if (missing >= 2) id = 'gray_family';
    else if (n === 1) id = 'gray_one';
    else id = 'gray';
    const miss = PROJECTS.filter(p => !ids.includes(p.id)).map(p => "'" + p.ko + "'").join(', ');
    const done = ids.map(k => "'" + name(k) + "'").join(', ');
    let text = ENDINGS[id].text.replace('{miss}', miss).replace('{done}', done).replace('{lost}', lostNames);
    if (lost.length && !['normal_empty', 'gray_alone', 'space', 'bad_storm'].includes(id)) text += ' 벙커를 떠난 ' + lostNames + '은(는) 끝내 돌아오지 않았어요.';
    return { id, tier: ENDINGS[id].tier, done: n, text };
  }


  const api = { TILE, COLS, ROWS, W, H, SCAV_TIME, BAG, CHARS, ITEMS, ITEM, PLANS, genHouse, isBlocked, canStand, onHatch, rng, PROJECTS, EVENTS, eventFor, RULE, STATS, ENDINGS, pickEnding };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.E60 = api;
})(typeof window !== 'undefined' ? window : globalThis);
