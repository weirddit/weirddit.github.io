const Tabs = (() => {
  const btn = document.getElementById('tabBtn'), menu = document.getElementById('tabMenu'), title = document.getElementById('tabTitle');
  const items = [...menu.querySelectorAll('[data-tab]')];
  const panels = [...document.querySelectorAll('[data-panel]')];
  const setOpen = open => { menu.hidden = !open; btn.setAttribute('aria-expanded', open); };
  function show(name){
    items.forEach(i => {
      const on = i.dataset.tab === name;
      i.setAttribute('aria-current', on);
      if(on) title.textContent = i.textContent;
    });
    panels.forEach(p => { p.hidden = p.dataset.panel !== name; });
  }
  btn.onclick = () => setOpen(menu.hidden);
  items.forEach(i => { i.onclick = () => { show(i.dataset.tab); setOpen(false); btn.focus(); }; });
  document.addEventListener('click', e => { if(!e.target.closest('.tabs')) setOpen(false); });
  document.addEventListener('keydown', e => { if(e.key === 'Escape' && !menu.hidden){ setOpen(false); btn.focus(); } });
  return {show};
})();
