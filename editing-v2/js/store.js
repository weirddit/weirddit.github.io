const Store = (() => {
  let sets = [], sid = 0, fid = 0, music = null;
  const defaultAdjust = () => ({shift:0, blur:35});
  const defaultPattern = () => ({zoom:0, normal:0, dur:1, blur:50, target:'screen'}); // zoom: -50..50 (%), normal: value between 0 and zoom, dur: 0.1..1 s, blur: 0..100 (motion blur strength, phase 1 only), target: 'screen' | 'meme'
  const pattern = defaultPattern();
  const defaultTransition = () => ({frames:14}); // white flash between Comments -> Reaction: frames per side (fade in = fade out), 0 = off
  const transition = defaultTransition();
  const emit = () => Bus.emit('assets:changed', sets);
  const slotOf = k => SLOTS.find(x => x.key === k);
  const revoke = set => Object.values(set.files).forEach(f => URL.revokeObjectURL(f.url));
  return {
    addSet(){ const set = {id:++sid, files:{}, adjust:defaultAdjust()}; sets.push(set); emit(); return set; },
    removeSet(id){ const set = sets.find(x => x.id === id); if(!set) return; revoke(set); sets = sets.filter(x => x.id !== id); emit(); },
    setFile(id, key, list){
      const set = sets.find(x => x.id === id), slot = slotOf(key);
      const f = [...list].find(x => x.type.startsWith(slot.type));
      if(!set || !f) return;
      if(set.files[key]) URL.revokeObjectURL(set.files[key].url);
      set.files[key] = {id:++fid, name:f.name, size:f.size, url:URL.createObjectURL(f)};
      emit();
    },
    removeFile(id, key){
      const set = sets.find(x => x.id === id); if(!set || !set.files[key]) return;
      URL.revokeObjectURL(set.files[key].url); delete set.files[key]; emit();
    },
    setMusic(list){
      const f = [...list].find(x => x.type.startsWith('audio')); if(!f) return;
      if(music) URL.revokeObjectURL(music.url);
      music = {id:++fid, name:f.name, size:f.size, url:URL.createObjectURL(f)}; emit();
    },
    removeMusic(){ if(!music) return; URL.revokeObjectURL(music.url); music = null; emit(); },
    // Reorder only completed sets among themselves; incomplete sets keep their positions.
    reorderReady(id, toIdx){
      const isReady = x => SLOTS.every(sl => x.files[sl.key]);
      const slots = []; sets.forEach((x, i) => { if(isReady(x)) slots.push(i); });
      const rs = slots.map(i => sets[i]);
      const from = rs.findIndex(x => x.id === id);
      if(from < 0){ emit(); return; }
      const [m] = rs.splice(from, 1);
      rs.splice(Math.max(0, Math.min(rs.length, toIdx)), 0, m);
      slots.forEach((si, k) => { sets[si] = rs[k]; });
      emit();
    },
    defaultAdjust,
    defaultPattern,
    defaultTransition,
    pattern:() => pattern,
    transition:() => transition,
    music:() => music,
    sets:() => sets
  };
})();
