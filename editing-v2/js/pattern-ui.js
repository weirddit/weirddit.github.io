const PatternUI = (() => {
  const $ = id => document.getElementById(id);
  const empty = $('cpEmpty'), editor = $('cpEditor'), canvas = $('cpCanvas');
  const blur = $('cpBlur'), blurVal = $('cpBlurVal'), blurBox = $('cpBlurBox');
  const normal = $('cpNormal'), normalVal = $('cpNormalVal'), normalBox = $('cpNormalBox');
  const zoom = $('cpZoom'), dur = $('cpDur'), zoomVal = $('cpZoomVal'), durVal = $('cpDurVal');
  const sw = $('cpTarget'), lblScreen = $('cpLblScreen'), lblMeme = $('cpLblMeme');
  const g = canvas.getContext('2d', {alpha:false});
  const P = Store.pattern();
  let images = null, loadedUrl = null, token = 0, raf = 0, base = null;

  document.querySelectorAll('#cpEditor .ticks').forEach(ticks => {
    for(let v = -50; v <= 50; v += 5){ const t = document.createElement('span'); if(v === 0) t.className = 'mid'; ticks.appendChild(t); }
  });
  const fmt = v => v === 0 ? '0' : (v > 0 ? '+' : '\u2212') + Math.abs(v);
  // Normal Value must stay between 0 and the zoom value (inclusive)
  const clampNormal = v => Math.min(Math.max(0, P.zoom), Math.max(Math.min(0, P.zoom), v));

  function draw(){
    raf = 0;
    if(!images) return;
    const W = canvas.width, H = canvas.height, s = 1 + P.zoom / 100;
    if(P.target === 'meme'){
      Frame.draw(g, W, H, {im:images.meme, header:images.header, cls:'meme', memeScale:s});
    } else {
      if(!base){ base = document.createElement('canvas'); base.width = W; base.height = H; }
      Frame.draw(base.getContext('2d', {alpha:false}), W, H, {im:images.meme, header:images.header, cls:'meme'});
      Frame.drawScaled(g, base, W, H, s);
    }
  }
  const redraw = () => { if(!raf) raf = requestAnimationFrame(draw); };

  function showValues(){
    P.normal = clampNormal(P.normal);
    zoom.value = P.zoom; dur.value = P.dur; normal.value = P.normal;
    normalVal.textContent = P.zoom === 0 ? 'Off' : (P.normal === 0 ? '0 (normal)' : fmt(P.normal));
    normalBox.style.opacity = P.zoom === 0 ? '.45' : '1';
    blur.value = P.blur;
    blurVal.textContent = P.zoom === 0 ? 'Off' : (P.blur === 0 ? 'Off' : P.blur + '%');
    blurBox.style.opacity = P.zoom === 0 ? '.45' : '1';
    zoomVal.textContent = P.zoom === 0 ? 'Off' : (P.zoom > 0 ? '+' + P.zoom + ' zoom in' : '\u2212' + Math.abs(P.zoom) + ' zoom out');
    const ms = Math.round(P.dur * 1000);
    durVal.textContent = ms >= 1000 ? '1 s' : ms + ' ms';
    const meme = P.target === 'meme';
    sw.setAttribute('aria-checked', meme);
    lblScreen.classList.toggle('on', !meme); lblMeme.classList.toggle('on', meme);
  }

  function change(key, value){
    if(key === 'zoom') P.zoom = Math.min(50, Math.max(-50, Math.round(value / 5) * 5));
    else if(key === 'blur') P.blur = Math.min(100, Math.max(0, Math.round(value / 5) * 5));
    else if(key === 'normal') P.normal = clampNormal(Math.round(value / 5) * 5);
    else P.dur = Math.min(1, Math.max(0.1, Math.round(value * 10) / 10));
    showValues(); redraw();
  }

  async function render(){
    const first = Store.sets()[0], f = first && first.files.memeImage;
    empty.hidden = !!f; editor.hidden = !f;
    if(!f){ images = null; loadedUrl = null; token++; return; }
    showValues();
    if(f.url === loadedUrl){ redraw(); return; }
    const my = ++token; loadedUrl = f.url; images = null;
    g.fillStyle = '#000'; g.fillRect(0, 0, canvas.width, canvas.height);
    try{
      const [meme, header] = await Promise.all([f.url, document.querySelector('.overlay').src].map(Frame.loadImg));
      if(my !== token) return;
      images = {meme, header}; redraw();
    }catch(e){ if(my === token){ loadedUrl = null; console.error(e); } }
  }

  zoom.oninput = () => change('zoom', +zoom.value);
  normal.oninput = () => change('normal', +normal.value);
  blur.oninput = () => change('blur', +blur.value);
  dur.oninput = () => change('dur', +dur.value);
  document.querySelectorAll('[data-pstep]').forEach(b => {
    b.onclick = () => change(b.dataset.pkey, P[b.dataset.pkey] + +b.dataset.pstep);
  });
  sw.onclick = () => { P.target = P.target === 'meme' ? 'screen' : 'meme'; showValues(); redraw(); };
  $('cpReset').onclick = () => { Object.assign(P, Store.defaultPattern()); showValues(); redraw(); };

  Bus.on('assets:changed', render);
  showValues(); render();
})();
