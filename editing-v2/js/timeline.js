const Timeline = (() => {
  const $ = id => document.getElementById(id);
  const SECTIONS = [
    {name:'Meme',     img:'memeImage',    audio:'memeAudio',    cls:'meme'},
    {name:'Comments', img:'commentImage', audio:'commentAudio', cls:'comments'},
    {name:'Reaction', img:'reactionImage', audio:'reactionAudio', cls:'reaction'}
  ];
  const durs = new Map();
  let musDur = 0;
  const wavs = new Map();
  function silentWav(sec){
    const k = sec.toFixed(3); if(wavs.has(k)) return wavs.get(k);
    const sr = 8000, n = Math.max(1, Math.round(sec * sr)), b = new DataView(new ArrayBuffer(44 + n));
    const w = (o, t) => { for(let i = 0; i < t.length; i++) b.setUint8(o + i, t.charCodeAt(i)); };
    w(0,'RIFF'); b.setUint32(4, 36 + n, true); w(8,'WAVE'); w(12,'fmt '); b.setUint32(16,16,true); b.setUint16(20,1,true); b.setUint16(22,1,true);
    b.setUint32(24,sr,true); b.setUint32(28,sr,true); b.setUint16(32,1,true); b.setUint16(34,8,true); w(36,'data'); b.setUint32(40,n,true);
    for(let i = 0; i < n; i++) b.setUint8(44 + i, 128);
    const u = URL.createObjectURL(new Blob([b], {type:'audio/wav'})); wavs.set(k, u); return u;
  }
  let segs = [], token = 0;

  const getDur = a => durs.has(a.id) ? Promise.resolve(durs.get(a.id)) : new Promise(res => {
    const t = new Audio(); t.preload = 'metadata';
    t.onloadedmetadata = () => { durs.set(a.id, t.duration); res(t.duration); };
    t.onerror = () => res(0);
    t.src = a.url;
  });

  async function build(){
    const my = ++token, next = [];
    const sets = Store.sets();
    const m = Store.music();
    musDur = m ? await getDur(m) : 0;
    for(let n = 0; n < sets.length; n++){
      for(const sec of SECTIONS){
        const im = sets[n].files[sec.img], au = sets[n].files[sec.audio];
        if(!im || !au) continue;
        const d = await getDur(au);
        if(d > 0){
          const seg = {asset:n, name:'Asset ' + (n+1) + ' \u00b7 ' + sec.name, short:'#' + (n+1) + ' ' + sec.name, cls:sec.cls, img:im.url, audio:au.url, dur:d};
          if(sec.cls === 'comments' && sets[n].files.memeImage) { seg.img2 = sets[n].files.memeImage.url; seg.bgImg = seg.img2; seg.adjust = sets[n].adjust; }
          next.push(seg);
        }
      }
    }
    if(my !== token) return;
    let t = 0; next.forEach(x => { x.start = t; t += x.dur; });
    if(next.length && musDur > t + 0.01){
      const last = next[0];
      next.push({name:last.name, short:last.short, cls:last.cls, img:last.img, audio:silentWav(musDur - t), dur:musDur - t, start:t, gap:true});
      t = musDur;
    }
    segs = next;
    Bus.emit('timeline:changed', segs);
  }

  Bus.on('assets:changed', build);
})();
