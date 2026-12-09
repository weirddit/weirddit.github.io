// Captions: data + canvas drawing shared by the preview (captions-ui.js) and the exporter.
// Style = Caption Prototype: Poppins 800, yellow #ffe21f, thick black outline, soft shadow, "pop" entrance.
const Captions = (() => {
  const FONT = '"Poppins","Arial Rounded MT Bold","Segoe UI",system-ui,sans-serif';
  const DEFAULTS = {size:17, pos:68};          // size = font size in % of screen width, pos = text centre in % from top
  const settings = {...DEFAULTS};
  const items = [];                            // raw rows: {id, start:'', end:'', text:''}
  const POP = 0.28;                            // seconds, same as the prototype's animation
  let uid = 0;

  const addItem = (start = '') => { const it = {id:++uid, start, end:'', text:''}; items.push(it); return it; };
  const removeItem = id => { const i = items.findIndex(x => x.id === id); if(i >= 0) items.splice(i, 1); };

  // "mm:ss", "mm:ss.s" or plain seconds -> seconds (NaN if invalid)
  function parseTime(v){
    const s = String(v == null ? '' : v).trim().replace(',', '.');
    let m = s.match(/^(\d+):([0-5]?\d(?:\.\d+)?)$/);
    if(m) return +m[1] * 60 + parseFloat(m[2]);
    if(/^\d+(?:\.\d+)?$/.test(s)) return parseFloat(s);
    return NaN;
  }
  function fmtTime(sec){
    sec = Math.max(0, sec || 0);
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }
  // '' = fine (or completely empty row), otherwise a short message
  function check(it){
    if(!it.start.trim() && !it.end.trim() && !it.text.trim()) return '';
    const a = parseTime(it.start), b = parseTime(it.end);
    if(isNaN(a)) return 'Start time is not valid. Use mm:ss, e.g. 00:05';
    if(isNaN(b)) return 'End time is not valid. Use mm:ss, e.g. 00:08';
    if(b <= a) return 'End time must be after start time';
    if(!it.text.trim()) return 'Add the caption text';
    return '';
  }
  // valid rows only, sorted by start
  function compiled(){
    return items.filter(it => it.text.trim() && !check(it))
      .map(it => ({start:parseTime(it.start), end:parseTime(it.end), text:it.text.trim()}))
      .sort((a, b) => a.start - b.start);
  }
  // caption visible at time t (if two overlap, the one that started later wins)
  function at(list, t){
    let hit = null;
    for(const c of list) if(c.start <= t + 1e-9 && t < c.end - 1e-9) hit = c;
    return hit;
  }

  function loadFont(){
    try{ return document.fonts ? document.fonts.load('800 100px Poppins').catch(() => {}) : Promise.resolve(); }
    catch(e){ return Promise.resolve(); }
  }

  // CSS cubic-bezier easing (the prototype uses cubic-bezier(.2,1.4,.4,1))
  function bezier(x1, y1, x2, y2){
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = t => ((ax * t + bx) * t + cx) * t, Y = t => ((ay * t + by) * t + cy) * t;
    return x => {
      if(x <= 0) return 0; if(x >= 1) return 1;
      let lo = 0, hi = 1, t = x;
      for(let i = 0; i < 40; i++){
        const v = X(t); if(Math.abs(v - x) < 1e-6) break;
        if(v < x) lo = t; else hi = t;
        t = (lo + hi) / 2;
      }
      return Y(t);
    };
  }
  const ease = bezier(.2, 1.4, .4, 1);
  // Prototype keyframes: 0% scale .5 rot -4deg opacity 0 | 60% scale 1.12 rot 1deg opacity 1 | 100% scale 1 rot 0
  function pop(age){
    if(!(age < POP)) return {s:1, r:0, a:1};
    const p = Math.max(0, age) / POP;
    if(p < 0.6){ const e = ease(p / 0.6); return {s:.5 + .62 * e, r:-4 + 5 * e, a:Math.min(1, Math.max(0, e))}; }
    const e = ease((p - 0.6) / 0.4);
    return {s:1.12 - .12 * e, r:1 - e, a:1};
  }

  function draw(g, W, H, text, o = {}){
    text = String(text || '').trim(); if(!text) return;
    const size = o.size != null ? o.size : settings.size, pos = o.pos != null ? o.pos : settings.pos;
    const words = text.split(/\s+/), maxW = W * 0.9;
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = W * size / 100;
    const wrap = f => {
      g.font = '800 ' + f + 'px ' + FONT;
      const lines = []; let cur = '';
      for(const w of words){
        const t = cur ? cur + ' ' + w : w;
        if(cur && g.measureText(t).width > maxW){ lines.push(cur); cur = w; } else cur = t;
      }
      lines.push(cur); return lines;
    };
    let lines = wrap(fs);
    const widest = Math.max(...lines.map(l => g.measureText(l).width));
    if(widest > maxW){ fs *= maxW / widest; lines = wrap(fs); }   // one long word: shrink so it fits
    const lh = fs * 1.08, bh = lines.length * lh;
    const cy = Math.min(H - bh / 2, Math.max(bh / 2, H * pos / 100));
    const p = pop(o.age == null ? Infinity : o.age);
    g.translate(W / 2, cy); g.rotate(p.r * Math.PI / 180); g.scale(p.s, p.s); g.globalAlpha = p.a;
    g.lineJoin = 'round'; g.miterLimit = 2; g.lineWidth = fs * 0.3;
    g.strokeStyle = '#000'; g.fillStyle = '#ffe21f';
    lines.forEach((l, i) => {
      const y = -bh / 2 + (i + 0.5) * lh;
      g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowOffsetX = 0; g.shadowOffsetY = fs * 0.06 * p.s; g.shadowBlur = fs * 0.1 * p.s;
      g.strokeText(l, 0, y);                                     // outline first, fill on top (paint-order: stroke fill)
      g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0;
      g.fillText(l, 0, y);
    });
    g.restore();
  }

  return {settings, DEFAULTS, items, addItem, removeItem, parseTime, fmtTime, check, compiled, at, draw, loadFont};
})();
