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
    sets.forEach((set, n) => {
      const ready = SLOTS.every(sl => set.files[sl.key]);
      const open = expandedId === set.id;
      const card = document.createElement('div'); card.className = 'set' + (open ? '' : ' collapsed');
      const head = document.createElement('div'); head.className = 'set-head';
      head.innerHTML = '<b>Asset ' + (n+1) + '</b><span class="status' + (ready ? ' ready' : '') + '" title="' + (ready ? 'Ready' : 'Incomplete') + '">' + (ready ? '\u2713 Ready' : 'Incomplete') + '</span>';
      const rm = document.createElement('button'); rm.className = 'rm'; rm.textContent = 'Remove';
      rm.onclick = () => Store.removeSet(set.id);
      const tog = document.createElement('button'); tog.className = 'rm'; tog.textContent = open ? 'Hide' : 'Show';
      tog.onclick = () => { expandedId = open ? null : set.id; render(Store.sets()); };
      head.append(tog, rm);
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
