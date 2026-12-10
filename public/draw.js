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
  let cachePixels = 0;
  function background(house, scale=1) {
    const key = house.seed + ':' + scale;
    if (cache.has(key)) { const cv=cache.get(key); cache.delete(key); cache.set(key,cv); return cv; }
    const cv = document.createElement('canvas'); cv.width = Math.round(E.W*scale); cv.height = Math.round(E.H*scale);
    const g = cv.getContext('2d'); g.setTransform(scale,0,0,scale,0,0);
    g.fillStyle = '#20262b'; g.fillRect(0, 0, E.W, E.H);
    const grid = house.grid;
    for (let y = 0; y < E.ROWS; y++) for (let x = 0; x < E.COLS; x++) {
      const c = grid[y][x]; if (c === '#') continue;
      const r = house.roomOf[y][x], st = r >= 0 ? house.rooms[r].style : 'wood';
      const pal = FLOOR[st] || FLOOR.wood;
      const fx=x*T,fy=y*T;
      const floor=g.createLinearGradient(fx,fy,fx+T,fy+T); floor.addColorStop(0,pal[(x+y)%2]); floor.addColorStop(1,pal[(x+y+1)%2]);
      g.fillStyle=floor;g.fillRect(fx,fy,T,T);
      if(st.startsWith('wood')){
        g.strokeStyle='rgba(87,53,26,.14)';g.lineWidth=.8;
        for(let i=0;i<3;i++){const yy=fy+5+i*12+(x%3);g.beginPath();g.moveTo(fx+3,yy);g.bezierCurveTo(fx+13,yy-2,fx+25,yy+2,fx+37,yy);g.stroke();}
      } else if(st.startsWith('carpet')){
        g.fillStyle='rgba(255,255,255,.18)';for(let i=0;i<3;i++)for(let j=0;j<3;j++)g.fillRect(fx+5+i*13,fy+5+j*13,1.7,1.7);
      } else if(st.startsWith('tile')){
        g.strokeStyle='rgba(90,83,67,.12)';g.strokeRect(fx+2,fy+2,T-4,T-4);
      }
      // 장식용 바닥 선: 충돌 및 이동 판정에는 영향 없음
      g.strokeStyle = 'rgba(67,45,28,.18)'; g.lineWidth = 1;
      g.strokeRect(x*T+.5,y*T+.5,T-1,T-1);
      if (st.startsWith('wood')) { g.beginPath(); g.moveTo(x*T,y*T+T*.48); g.lineTo((x+1)*T,y*T+T*.48); g.stroke(); }
      if (st.startsWith('carpet')) { g.fillStyle='rgba(255,255,255,.13)'; g.fillRect(x*T+T*.45,y*T+T*.45,2,2); }
      if (c === 'D') { g.fillStyle = '#a77a48'; g.fillRect(x * T, y * T, T, T); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x * T + 4, y * T + 4, T - 8, T - 8); }
    }
    // 벽
    for (let y = 0; y < E.ROWS; y++) for (let x = 0; x < E.COLS; x++) {
      if (grid[y][x] !== '#') continue;
      const xx=x*T,yy=y*T;const wall=g.createLinearGradient(xx,yy,xx,yy+T);wall.addColorStop(0,'#8a755d');wall.addColorStop(.20,'#635040');wall.addColorStop(.24,'#4a4036');wall.addColorStop(1,'#2c2824');
      g.fillStyle=wall;g.fillRect(xx,yy,T,T);
      g.strokeStyle='#211d1a';g.lineWidth=1.5;g.strokeRect(xx+.75,yy+.75,T-1.5,T-1.5);
      g.strokeStyle='rgba(236,205,158,.32)';g.beginPath();g.moveTo(xx+2,yy+2);g.lineTo(xx+T-2,yy+2);g.stroke();
    }
    // 가구 (이어진 같은 글자는 하나로 그림)
    const done = new Set();
    for (let y = 0; y < E.ROWS; y++) for (let x = 0; x < E.COLS; x++) {
      const c = grid[y][x]; if (!FURN[c] || done.has(x + ',' + y)) continue;
      let w = 1, h = 1; while (grid[y][x + w] === c) w++; while (grid[y + h] && grid[y + h][x] === c) h++;
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) done.add((x + xx) + ',' + (y + yy));
      const [col] = FURN[c], px = x * T + 3, py = y * T + 3, pw = w * T - 6, ph = h * T - 6;
      paintFurniture(g,c,px,py,pw,ph,col);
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
    cache.set(key,cv);cachePixels+=cv.width*cv.height;
    while(cache.size>1 && cachePixels>8_000_000){const old=cache.keys().next().value,im=cache.get(old);cachePixels-=im.width*im.height;cache.delete(old);}
    return cv;
  }
  function round(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  // Crisp, illustrated top-down furnishings; all decorative coordinates stay inside original footprints.
  function paintFurniture(g,c,x,y,w,h,col){
    g.save();g.translate(x,y);
    const box=(a,b,cw,ch,fill,stroke='#302920',r=4)=>{
      const ww=w*cw,hh=h*ch;round(g,w*a,h*b,ww,hh,Math.min(r,ww*.35,hh*.35));g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=1.25;g.stroke();}
    };
    const line=(a,b,c1,d,color='#4b392b',lw=1)=>{g.strokeStyle=color;g.lineWidth=lw;g.beginPath();g.moveTo(w*a,h*b);g.lineTo(w*c1,h*d);g.stroke();};
    const circle=(a,b,r,fill,stroke='#292b2b')=>{g.beginPath();g.arc(w*a,h*b,Math.min(w,h)*r,0,Math.PI*2);g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=1;g.strokeStyle=stroke;g.stroke();}};
    g.fillStyle='rgba(21,18,15,.28)';round(g,2,4,w,h,5);g.fill();
    const base=g.createLinearGradient(0,0,w,h);base.addColorStop(0,col);base.addColorStop(.55,col);base.addColorStop(1,'#342e2b');
    box(0,0,1,1,base,'#2d2820',5);
    box(.035,.035,.93,.93,'rgba(255,244,218,.1)','rgba(255,235,191,.45)',4);
    if(c==='b'){
      box(.055,.05,.89,.90,'#e4d9bb','#55483c',5);box(.10,.28,.80,.65,'#4d81b0','#325b87',4);
      box(.13,.09,.74,.19,'#fff8e6','#b5a68e',4);line(.12,.35,.88,.35,'#a9c9e1',1.8);line(.21,.40,.21,.88,'#83add1',1);
    }else if(c==='s'){
      box(.09,.08,.82,.84,'#355776','#1f384c',6);box(.16,.13,.68,.24,'#729bbc','#294864',4);
      box(.17,.41,.31,.43,'#6690b2','#2e4e69');box(.52,.41,.31,.43,'#6690b2','#2e4e69');box(.035,.19,.13,.72,'#426d90');box(.835,.19,.13,.72,'#426d90');
    }else if(c==='t'||c==='d'){
      box(.07,.07,.86,.86,'#b78751','#6b482b',5); for(let i=1;i<5;i++)line(.13,i*.16,.87,i*.16,'#956b40',1);
      if(c==='d'){box(.23,.10,.54,.37,'#303e46','#191e21');box(.29,.16,.42,.22,'#79b5be','#3c6872');box(.28,.59,.44,.16,'#d1c2ac','#614f3b');}
    }else if(c==='k'){
      box(.08,.08,.84,.84,'#d4d9d8','#53636a');box(.18,.18,.64,.45,'#8ca8ac','#3c5c62');box(.27,.26,.46,.29,'#b5dce0','#567a83');circle(.5,.72,.07,'#344f59');
    }else if(c==='f'){
      box(.11,.06,.78,.88,'#e0e5de','#59656a');line(.13,.41,.87,.41,'#677779',1.5);box(.72,.18,.06,.13,'#71878a',null,2);box(.72,.55,.06,.23,'#71878a',null,2);
    }else if(c==='o'){
      box(.07,.07,.86,.86,'#869097','#3a4247');for(const a of [.28,.72])for(const b of [.28,.72]){circle(a,b,.15,'#27343a','#181d20');circle(a,b,.09,'#53656a','#8c9999');}
    }else if(c==='v'){
      box(.07,.12,.86,.62,'#202b33','#14242e');box(.13,.18,.74,.48,'#70a0a7','#4b6a78');line(.24,.30,.44,.22,'#badce0',1.4);box(.36,.77,.28,.13,'#3b4849',null,2);
    }else if(c==='w'){
      box(.07,.06,.86,.88,'#946239','#553b2a');line(.5,.1,.5,.9,'#563f2d',1.5);box(.40,.4,.045,.17,'#d2b174',null,1);box(.555,.4,.045,.17,'#d2b174',null,1);
    }else if(c==='h'){
      box(.07,.08,.86,.84,'#725037','#483322');const pal=['#b87943','#557c89','#d0ac67','#6b874a'];for(let y=0;y<2;y++){for(let i=0;i<4;i++)box(.15+i*.175,.14+y*.39,.135,.31,pal[(i+y)%4],'#4e4030',1);line(.1,.48+y*.39,.9,.48+y*.39,'#3d2a20',1.5);}
    }else if(c==='p'){
      circle(.5,.53,.34,'#976847','#523e2a');circle(.5,.46,.27,'#4b5130','#293e26');
      for(let i=0;i<6;i++){let ang=i*Math.PI/3;g.save();g.translate(w*.5,h*.44);g.rotate(ang);g.fillStyle=i%2?'#8ebb57':'#4f8844';g.strokeStyle='#28512c';g.lineWidth=.8;g.beginPath();g.ellipse(0,-h*.17,w*.10,h*.23,0,0,Math.PI*2);g.fill();g.stroke();g.restore();}
    }else if(c==='x'){
      box(.07,.07,.86,.86,'#b48a55','#624a2e');line(.13,.14,.87,.86,'#77532f',2);line(.87,.14,.13,.86,'#77532f',2);box(.36,.36,.28,.28,'#c6a16f','#86633f',2);
    }
    g.restore();
  }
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

  // Match the backing store to displayed pixels, capped at 2x for memory.
  // Re-evaluate on layout/device changes, not on every animation frame.
  const canvasScales=new WeakMap();
  function renderScale(canvas){
    const now=performance.now(),dpr=window.devicePixelRatio||1,prev=canvasScales.get(canvas);
    if(prev&&prev.dpr===dpr&&now-prev.at<500)return prev.scale;
    const rect=canvas.getBoundingClientRect();
    const ratio=rect.width&&rect.height?Math.min(rect.width/E.W,rect.height/E.H)*dpr:dpr;
    const scale=Math.min(2,Math.max(.5,Math.ceil(ratio*4)/4));
    canvasScales.set(canvas,{dpr,at:now,scale});return scale;
  }
  /* 상태(st): {px,py, taken:Set|array 물품 id, fam:[id 구조됨], carry:[{item|fam}], t:남은초, me:bool, labels:bool} */
  function drawHouse(g, house, st, time) {
    const scale=renderScale(g.canvas);
    const w=Math.round(E.W*scale),h=Math.round(E.H*scale);
    if(g.canvas.width!==w||g.canvas.height!==h){g.canvas.width=w;g.canvas.height=h;}
    g.setTransform(scale,0,0,scale,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    g.drawImage(background(house,scale),0,0,E.W,E.H);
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
