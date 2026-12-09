const Store = (() => {
  let sets = [], sid = 0, fid = 0, music = null;
  const defaultAdjust = () => ({shift:0, blur:35});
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
    defaultAdjust,
    music:() => music,
    sets:() => sets
  };
})();
