const CaptionsUI = (() => {
  const $ = id => document.getElementById(id);
  const list = $('capList'), canvas = $('capCanvas'), g = canvas.getContext('2d', {alpha:false});
  const sizeIn = $('capSize'), posIn = $('capPos'), sizeVal = $('capSizeVal'), posVal = $('capPosVal'), lenEl = $('capLen');
  const S = Captions.settings;
  let header = null, raf = 0, focusId = null;

  function sample(){
    const f = Captions.items.find(x => x.id === focusId && x.text.trim());
    const any = f || Captions.items.find(x => x.text.trim());
    return any ? any.text : 'Caption';
  }
  function draw(){
    raf = 0;
    g.fillStyle = '#000'; g.fillRect(0, 0, canvas.width, canvas.height);
    if(header) Frame.draw(g, canvas.width, canvas.height, {im:null, header});   // black screen + header only
    Captions.draw(g, canvas.width, canvas.height, sample(), {size:S.size, pos:S.pos});
  }
  const redraw = () => { if(!raf) raf = requestAnimationFrame(draw); };

  function showValues(){
    sizeIn.value = S.size; posIn.value = S.pos;
    sizeVal.textContent = S.size;
    posVal.textContent = S.pos + '% from top';
  }
  function change(key, value){
    const inp = key === 'size' ? sizeIn : posIn;
    const step = +inp.step || 1;
    S[key] = Math.min(+inp.max, Math.max(+inp.min, Math.round(value / step) * step));
    showValues(); redraw();
  }

  function showError(it, row){
    const msg = Captions.check(it), err = row.querySelector('.cap-err');
    const [a, b, t] = row.querySelectorAll('.cap-in');
    err.textContent = msg; err.hidden = !msg;
    [a, b, t].forEach(i => i.classList.remove('bad'));
    if(!msg) return;
    if(msg.startsWith('Start')) a.classList.add('bad');
    else if(msg.startsWith('End time is')) b.classList.add('bad');
    else if(msg.startsWith('End time must')){ a.classList.add('bad'); b.classList.add('bad'); }
    else t.classList.add('bad');
  }

  function rowEl(it, n){
    const row = document.createElement('div'); row.className = 'cap-row';
    row.innerHTML =
      '<div class="cap-times">' +
        '<input class="cap-in" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="Caption ' + n + ' start time (ms)">' +
        '<span>ms to</span>' +
        '<input class="cap-in" inputmode="decimal" autocomplete="off" placeholder="1000" aria-label="Caption ' + n + ' end time (ms)">' +
        '<button type="button" class="rm cap-x" aria-label="Remove caption ' + n + '">\u2715</button>' +
      '</div>' +
      '<input class="cap-in cap-text" autocomplete="off" placeholder="Caption text (a word or two)" aria-label="Caption ' + n + ' text">' +
      '<div class="cap-err" role="alert" hidden></div>';
    const [a, b, t] = row.querySelectorAll('.cap-in');
    a.value = it.start; b.value = it.end; t.value = it.text;
    [[a, 'start'], [b, 'end'], [t, 'text']].forEach(([el, k]) => {
      el.oninput = () => { it[k] = el.value; focusId = it.id; redraw(); };
      el.onchange = () => showError(it, row);
      el.onfocus = () => { focusId = it.id; redraw(); };
    });
    row.querySelector('.cap-x').onclick = () => {
      Captions.removeItem(it.id);
      if(!Captions.items.length) Captions.addItem();
      renderRows(); redraw();
    };
    return row;
  }
  function renderRows(){
    list.innerHTML = '';
    Captions.items.forEach((it, i) => list.appendChild(rowEl(it, i + 1)));
  }

  $('capAdd').onclick = () => {
    const last = Captions.items[Captions.items.length - 1];
    const t = last ? Captions.parseTime(last.end) : NaN;
    const it = Captions.addItem(isNaN(t) ? '' : Captions.fmtTime(t));
    renderRows();
    const rows = list.querySelectorAll('.cap-row'), r = rows[rows.length - 1];
    r.scrollIntoView({block:'nearest'});
    r.querySelectorAll('.cap-in')[it.start ? 1 : 0].focus();
  };

  sizeIn.oninput = () => change('size', +sizeIn.value);
  posIn.oninput = () => change('pos', +posIn.value);
  document.querySelectorAll('[data-cstep]').forEach(b => {
    b.onclick = () => change(b.dataset.ckey, S[b.dataset.ckey] + +b.dataset.cstep);
  });
  $('capReset').onclick = () => { Object.assign(S, Captions.DEFAULTS); showValues(); redraw(); };

  Bus.on('timeline:changed', segs => {
    const total = segs.reduce((m, s) => Math.max(m, s.start + s.dur), 0);
    lenEl.textContent = total > 0 ? 'Video length: ' + Captions.fmtTime(total) + ' ms (captions after this are cut off)' : 'Video length appears after you complete an asset in Upload Assets.';
  });

  Captions.addItem(); renderRows(); showValues();
  Frame.loadImg(document.querySelector('.overlay').src).then(im => { header = im; redraw(); }).catch(console.error);
  Captions.loadFont().then(redraw);
  redraw();
})();
