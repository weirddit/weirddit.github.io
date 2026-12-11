const CommentsUI = (() => {
  const $ = id => document.getElementById(id);
  const empty = $('cmEmpty'), editor = $('cmEditor'), select = $('cmSelect'), canvas = $('cmCanvas');
  const shift = $('cmShift'), blur = $('cmBlur'), shiftVal = $('cmShiftVal'), blurVal = $('cmBlurVal');
  const flash = $('cmFlash'), flashVal = $('cmFlashVal'), TR = Store.transition();
  const g = canvas.getContext('2d', {alpha:false});
  let current = null, images = null, bg = null, bgBlur = null, token = 0, raf = 0;

  const readySets = () => Store.sets()
    .map((set, n) => ({set, label:'Asset ' + (n + 1)}))
    .filter(x => SLOTS.every(sl => x.set.files[sl.key]));

  function draw(){
    raf = 0;
    if(!current || !images) return;
    const a = current.adjust, W = canvas.width, H = canvas.height;
    if(bgBlur !== a.blur){ bg = BlurBg.render(images.meme, W, H, a.blur); bgBlur = a.blur; }
    Frame.draw(g, W, H, {im:images.comment, im2:images.meme, bg, header:images.header, cls:'comments', shift:a.shift});
  }
  const redraw = () => { if(!raf) raf = requestAnimationFrame(draw); };

  function applyShiftLimits(){
    shift.max = 0; shift.step = 0.1;
    if(!images){ shift.min = Math.min(0, current.adjust.shift); return; } // limits unknown until images load
    const min = Math.floor(Frame.shiftMin(canvas.width, canvas.height, images.comment, images.meme, images.header) * 10) / 10;
    shift.min = min;
    current.adjust.shift = Math.min(0, Math.max(min, current.adjust.shift));
  }

  function showValues(){
    const a = current.adjust;
    applyShiftLimits();
    shift.value = a.shift; blur.value = a.blur;
    shiftVal.textContent = a.shift === 0 ? 'Default' : Math.abs(a.shift).toFixed(1).replace(/\.0$/, '') + ' down';
    blurVal.textContent = a.blur;
  }

  // White flash length (global, frames per side). Shown as "14 + 14 = 28 frames (0.47 s)".
  function showFlash(){
    const n = TR.frames, fps = Exporter.fps;
    flash.value = n;
    flashVal.textContent = n ? n + ' + ' + n + ' = ' + (2 * n) + ' frames (' + (2 * n / fps).toFixed(2) + ' s)' : 'Off';
  }
  function setFlash(v){ TR.frames = Math.round(Math.min(+flash.max, Math.max(+flash.min, v))); showFlash(); }

  async function open(set){
    const my = ++token;
    current = set; images = null; bgBlur = null;
    g.fillStyle = '#000'; g.fillRect(0, 0, canvas.width, canvas.height);
    showValues();
    try{
      const [meme, comment, header] = await Promise.all(
        [set.files.memeImage.url, set.files.commentImage.url, document.querySelector('.overlay').src].map(Frame.loadImg));
      if(my !== token) return;
      images = {meme, comment, header};
      showValues(); redraw();
    }catch(e){ if(my === token) console.error(e); }
  }

  function render(){
    const list = readySets();
    empty.hidden = list.length > 0;
    editor.hidden = !list.length;
    select.innerHTML = '';
    list.forEach(x => select.add(new Option(x.label, x.set.id)));
    if(!list.length){ current = null; images = null; token++; return; }
    const keep = list.find(x => current && x.set.id === current.id) || list[0];
    select.value = keep.set.id;
    open(keep.set);
  }

  function change(key, value){
    if(!current) return;
    const input = key === 'shift' ? shift : blur;
    current.adjust[key] = Math.min(+input.max, Math.max(+input.min, value));
    showValues(); redraw();
  }

  select.onchange = () => { const x = readySets().find(r => r.set.id === +select.value); if(x) open(x.set); };
  shift.oninput = () => change('shift', +shift.value);
  blur.oninput = () => change('blur', +blur.value);
  document.querySelectorAll('[data-step]').forEach(b => {
    b.onclick = () => { if(current) change(b.dataset.key, current.adjust[b.dataset.key] + +b.dataset.step); };
  });
  flash.oninput = () => setFlash(+flash.value);
  document.querySelectorAll('[data-tstep]').forEach(b => { b.onclick = () => setFlash(TR.frames + +b.dataset.tstep); });
  $('cmReset').onclick = () => {
    if(!current) return;
    Object.assign(current.adjust, Store.defaultAdjust());
    showValues(); redraw();
  };

  Bus.on('assets:changed', render);
  showFlash();
  render();
})();
