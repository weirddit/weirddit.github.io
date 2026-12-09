const AssetsUI = (() => {
  const addBtn = document.getElementById('addBtn'), setsEl = document.getElementById('sets');
  const size = b => b > 1e6 ? (b/1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b/1e3)) + ' KB';

  let expandedId = null;
  const seen = new Set();
  const wasReady = new Map();
  const musInput = document.getElementById('musInput');
  const musBtn = document.getElementById('musBtn'), musChip = document.getElementById('musChip'), musName = document.getElementById('musName');
  addBtn.onclick = () => { Store.addSet(); setsEl.scrollTop = setsEl.scrollHeight; };
  musBtn.onclick = () => musInput.click();
  document.getElementById('musRemove').onclick = () => Store.removeMusic();
  musInput.onchange = () => { Store.setMusic(musInput.files); musInput.value = ''; };
  ['dragover','drop'].forEach(e => window.addEventListener(e, ev => ev.preventDefault()));

  function slotEl(set, slot){
    const wrap = document.createElement('div'); wrap.className = 'slot';
    const f = set.files[slot.key];
    const btn = document.createElement('button'); btn.className = 'upload' + (f ? ' done' : ''); btn.type = 'button';
    btn.innerHTML = '<span class="ico">' + ICONS[slot.type] + '</span><strong>' + slot.label + '</strong><small>' + (f ? 'uploaded' : 'upload') + '</small>';
    const input = document.createElement('input');
    input.type = 'file'; input.accept = slot.accept; input.hidden = true;
    btn.onclick = () => input.click();
    input.onchange = () => Store.setFile(set.id, slot.key, input.files);
    const box = document.createElement('div'); box.className = 'up-wrap';
    box.append(btn, input);
    if(f){
      const x = document.createElement('button'); x.className = 'up-x'; x.type = 'button';
      x.textContent = '\u2715'; x.title = 'Remove file'; x.setAttribute('aria-label', 'Remove ' + f.name);
      x.onclick = () => Store.removeFile(set.id, slot.key);
      box.appendChild(x);
    }
    wrap.appendChild(box);
    return wrap;
  }

  const GRIP = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.8"/><circle cx="15" cy="6" r="1.8"/><circle cx="9" cy="12" r="1.8"/><circle cx="15" cy="12" r="1.8"/><circle cx="9" cy="18" r="1.8"/><circle cx="15" cy="18" r="1.8"/></svg>';

  // Drag a completed asset up/down. Only completed assets can be dragged, and only while all completed assets are hidden.
  function startDrag(e, card, set){
    e.preventDefault();
    const handle = e.currentTarget;
    try{ handle.setPointerCapture(e.pointerId); }catch(_){}
    const cards = () => [...setsEl.querySelectorAll('.set[data-ready="1"]')];
    const grab = e.clientY - card.getBoundingClientRect().top;
    let lastY = e.clientY;
    card.classList.add('dragging'); document.body.classList.add('dragging-set');

    const place = () => {
      for(let guard = 0; guard < 50; guard++){
        card.style.transform = '';
        const nat = card.getBoundingClientRect();
        const center = lastY - grab + nat.height / 2;
        const list = cards(), i = list.indexOf(card);
        const prev = list[i - 1], next = list[i + 1];
        if(prev){ const r = prev.getBoundingClientRect(); if(center < r.top + r.height / 2){ prev.before(card); continue; } }
        if(next){ const r = next.getBoundingClientRect(); if(center > r.top + r.height / 2){ next.after(card); continue; } }
        card.style.transform = 'translateY(' + (lastY - grab - nat.top) + 'px)';
        break;
      }
    };
    const move = ev => {
      lastY = ev.clientY;
      if(lastY < 70) window.scrollBy(0, -14); else if(lastY > window.innerHeight - 70) window.scrollBy(0, 14);
      place();
    };
    const finish = commit => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', cancel);
      const newIdx = cards().indexOf(card);
      card.style.transform = '';
      card.classList.remove('dragging'); document.body.classList.remove('dragging-set');
      if(commit) Store.reorderReady(set.id, newIdx); else render(Store.sets());
    };
    const up = () => finish(true), cancel = () => finish(false);
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', cancel);
    place();
  }

  function render(sets){
    const music = Store.music();
    musBtn.textContent = music ? 'Replace Music' : '+ Add Music';
    musBtn.title = 'Background music (plays at 30% volume)';
    musChip.hidden = !music;
    musName.textContent = music ? '\u266A ' + music.name : '';
    const allReady = sets.every(set => SLOTS.every(sl => set.files[sl.key]));
    addBtn.disabled = !allReady;
    addBtn.title = allReady ? '' : 'Upload all files of the current asset first';
    setsEl.innerHTML = '';
    sets.forEach(set => {
      const ready = SLOTS.every(sl => set.files[sl.key]);
      if(!seen.has(set.id)){ seen.add(set.id); expandedId = set.id; }
      if(wasReady.get(set.id) === false && ready && expandedId === set.id) expandedId = null;
      wasReady.set(set.id, ready);
    });
    const canReorder = sets.filter(x => SLOTS.every(sl => x.files[sl.key])).every(x => expandedId !== x.id);
    sets.forEach((set, n) => {
      const ready = SLOTS.every(sl => set.files[sl.key]);
      const open = expandedId === set.id;
      const card = document.createElement('div'); card.className = 'set' + (open ? '' : ' collapsed');
      if(ready) card.dataset.ready = '1';
      const head = document.createElement('div'); head.className = 'set-head';
      head.innerHTML = '<b>Asset ' + (n+1) + '</b><span class="status' + (ready ? ' ready' : '') + '" title="' + (ready ? 'Ready' : 'Incomplete') + '">' + (ready ? '\u2713 Ready' : 'Incomplete') + '</span>';
      const rm = document.createElement('button'); rm.className = 'rm'; rm.textContent = 'Remove';
      rm.onclick = () => Store.removeSet(set.id);
      const tog = document.createElement('button'); tog.className = 'rm'; tog.textContent = open ? 'Hide' : 'Show';
      tog.onclick = () => { expandedId = open ? null : set.id; render(Store.sets()); };
      head.append(tog, rm);
      if(ready){
        const h = document.createElement('button'); h.type = 'button'; h.className = 'drag-h'; h.innerHTML = GRIP;
        h.disabled = !canReorder;
        h.title = canReorder ? 'Drag to reorder' : 'Hide all completed assets to reorder';
        h.setAttribute('aria-label', 'Drag to reorder Asset ' + (n + 1));
        if(canReorder) h.onpointerdown = ev => { if(ev.button === 0 || ev.pointerType !== 'mouse') startDrag(ev, card, set); };
        head.prepend(h);
      }
      card.appendChild(head);
      if(open){
        const grid = document.createElement('div'); grid.className = 'slots';
        SLOTS.forEach(sl => grid.appendChild(slotEl(set, sl)));
        card.appendChild(grid);
      }
      setsEl.appendChild(card);
    });
  }
  Bus.on('assets:changed', render);
  render(Store.sets());
})();
