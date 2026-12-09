const Exporter = (() => {
  const EXPORT = {
    width:1080, height:1920, fps:60,
    videoBitrate:12000000,
    audioBitrate:192000, sampleRate:48000, channels:2,
    filename:'shorts.mp4'
  };
  const $ = id => document.getElementById(id);
  const btn = $('dlBtn'), label = $('dlLabel'), note = $('dlNote');
  const supported = ['VideoEncoder','AudioEncoder','VideoFrame','AudioData'].every(k => typeof window[k] !== 'undefined');
  let segs = [], busy = false;

  const cssNum = n => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(n)) || 0;
  const tick = () => new Promise(r => setTimeout(r, 0));
  const progress = p => { label.textContent = 'Exporting ' + Math.round(p * 100) + '%'; };
  const loadImg = async url => { const im = new Image(); im.src = url; await im.decode(); return im; };

  async function pickVideoConfig(){
    const base = {width:EXPORT.width, height:EXPORT.height, bitrate:EXPORT.videoBitrate, framerate:EXPORT.fps, latencyMode:'quality', avc:{format:'avc'}};
    for(const mode of ['constant','variable'])
      for(const codec of ['avc1.64002a','avc1.640032','avc1.4d002a','avc1.42002a']){
        const cfg = {...base, codec, bitrateMode:mode};
        try{ const r = await VideoEncoder.isConfigSupported(cfg); if(r.supported) return cfg; }catch(e){}
      }
    return null;
  }
  async function pickAudioConfig(){
    const base = {sampleRate:EXPORT.sampleRate, numberOfChannels:EXPORT.channels, bitrate:EXPORT.audioBitrate};
    for(const [codec, mux] of [['mp4a.40.2','aac'],['opus','opus']]){
      try{ const r = await AudioEncoder.isConfigSupported({...base, codec}); if(r.supported) return {cfg:{...base, codec}, mux}; }catch(e){}
    }
    return null;
  }

  async function buildAudio(list, total){
    const sr = EXPORT.sampleRate, n = Math.ceil(total * sr);
    const L = new Float32Array(n), R = new Float32Array(n);
    const ctx = new OfflineAudioContext(2, 1, sr);
    for(const s of list){
      if(s.gap) continue;
      const buf = await ctx.decodeAudioData((await (await fetch(s.audio)).arrayBuffer()));
      const a = buf.getChannelData(0), b = buf.numberOfChannels > 1 ? buf.getChannelData(1) : a;
      const off = Math.round(s.start * sr), len = Math.min(a.length, n - off);
      if(len > 0){ L.set(a.subarray(0, len), off); R.set(b.subarray(0, len), off); }
    }
    const m = Store.music();
    if(m){
      const G = 0.3, buf = await ctx.decodeAudioData((await (await fetch(m.url)).arrayBuffer()));
      const a = buf.getChannelData(0), b = buf.numberOfChannels > 1 ? buf.getChannelData(1) : a, len = Math.min(a.length, n);
      for(let i = 0; i < len; i++){ L[i] += a[i] * G; R[i] += b[i] * G; }
    }
    for(let i = 0; i < n; i++){ if(L[i] > 1) L[i] = 1; else if(L[i] < -1) L[i] = -1; if(R[i] > 1) R[i] = 1; else if(R[i] < -1) R[i] = -1; }
    return {L, R, n};
  }

  async function run(){
    const list = segs.map(s => ({...s}));
    const total = list.reduce((m, s) => Math.max(m, s.start + s.dur), 0);
    const W = EXPORT.width, H = EXPORT.height, fps = EXPORT.fps;
    let venc = null, aenc = null, fatal = null;
    try{
      progress(0); await tick();
      const vcfg = await pickVideoConfig(); if(!vcfg) throw new Error('H.264 encoding is not supported in this browser');
      const acfg = await pickAudioConfig(); if(!acfg) throw new Error('Audio encoding is not supported in this browser');

      const overlayEl = document.querySelector('.overlay');
      const ovImg = await loadImg(overlayEl.src);
      const imgs = await Promise.all(list.map(s => s.img ? loadImg(s.img) : null));
      const imgs2 = await Promise.all(list.map(s => s.img2 ? loadImg(s.img2) : null));
      const bgs = list.map((s, i) => s.bgImg && imgs2[i] ? BlurBg.render(imgs2[i], W, H) : null);
      const audio = await buildAudio(list, total);
      progress(0.05); await tick();

      const ow = W * cssNum('--overlay-width') / 100, oh = ow * ovImg.naturalHeight / ovImg.naturalWidth;
      const ox = (W - ow) / 2, oy = H * cssNum('--overlay-top') / 100;
      const minTop = oy + oh + H * cssNum('--overlay-gap') / 100;
      const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
      const g = canvas.getContext('2d', {alpha:false});
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      const drawSeg = i => {
        if(!imgs[i]){ g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.drawImage(ovImg, ox, oy, ow, oh); return; }
        const im = imgs[i], nw = im.naturalWidth, nh = im.naturalHeight;
        const maxBottom = H;
        let sc = Math.min(W / nw, H / nh), w = nw * sc, h = nh * sc;
        if(h > maxBottom - minTop){ sc = Math.min(W / nw, Math.max(1, maxBottom - minTop) / nh); w = nw * sc; h = nh * sc; }
        const top = Math.max(minTop, Math.min((H - h) / 2, maxBottom - h));
        const sg = list[i];
        g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
        if(bgs[i]) g.drawImage(bgs[i], 0, 0);
        g.drawImage(im, W / 2 - w / 2, top, w, h);
        if(imgs2[i]){ const h2 = imgs2[i].naturalHeight * (W / imgs2[i].naturalWidth); g.drawImage(imgs2[i], 0, top - h2, W, h2); }
        if(sg.cls !== 'comments') g.drawImage(ovImg, ox, oy, ow, oh);
      };

      const muxer = new Mp4Muxer.Muxer({
        target: new Mp4Muxer.ArrayBufferTarget(),
        video: {codec:'avc', width:W, height:H, frameRate:fps},
        audio: {codec:acfg.mux, numberOfChannels:EXPORT.channels, sampleRate:EXPORT.sampleRate},
        fastStart: 'in-memory'
      });

      venc = new VideoEncoder({output:(c, m) => muxer.addVideoChunk(c, m), error:e => { fatal = e; }});
      venc.configure(vcfg);
      const nFrames = Math.ceil(total * fps);
      let cur = -1, key = true;
      for(let i = 0; i < nFrames; i++){
        if(fatal) throw fatal;
        const t = i / fps;
        let si = Math.max(cur, 0);
        while(si + 1 < list.length && list[si + 1].start <= t + 1e-9) si++;
        if(si !== cur){ cur = si; key = true; drawSeg(si); }
        const frame = new VideoFrame(canvas, {timestamp:Math.round(i * 1e6 / fps), duration:Math.round(1e6 / fps)});
        venc.encode(frame, {keyFrame: key || i % (fps * 2) === 0});
        frame.close(); key = false;
        while(venc.encodeQueueSize > 6) await new Promise(r => setTimeout(r, 4));
        if(i % 10 === 0){ progress(0.05 + 0.8 * (i / nFrames)); await tick(); }
      }
      await venc.flush(); if(fatal) throw fatal;

      progress(0.86); await tick();
      aenc = new AudioEncoder({output:(c, m) => muxer.addAudioChunk(c, m), error:e => { fatal = e; }});
      aenc.configure(acfg.cfg);
      const CH = 48000;
      for(let off = 0; off < audio.n; off += CH){
        const n = Math.min(CH, audio.n - off), data = new Float32Array(n * 2);
        data.set(audio.L.subarray(off, off + n), 0); data.set(audio.R.subarray(off, off + n), n);
        const ad = new AudioData({format:'f32-planar', sampleRate:EXPORT.sampleRate, numberOfFrames:n, numberOfChannels:2, timestamp:Math.round(off * 1e6 / EXPORT.sampleRate), data});
        aenc.encode(ad); ad.close();
        while(aenc.encodeQueueSize > 20) await new Promise(r => setTimeout(r, 4));
      }
      await aenc.flush(); if(fatal) throw fatal;

      progress(0.95); await tick();
      muxer.finalize();
      return new Blob([muxer.target.buffer], {type:'video/mp4'});
    } finally {
      try{ venc && venc.state !== 'closed' && venc.close(); }catch(e){}
      try{ aenc && aenc.state !== 'closed' && aenc.close(); }catch(e){}
    }
  }

  async function save(blob){
    let dl = null;
    try{ dl = window.claude && claude.use ? await claude.use('downloads') : null; }catch(e){}
    if(dl){ await dl.save({filename:EXPORT.filename, data:blob}); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = EXPORT.filename;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }

  function refresh(){ btn.disabled = busy || !segs.length || !supported; }
  btn.onclick = async () => {
    if(busy || !segs.length) return;
    busy = true; refresh(); note.textContent = ''; Bus.emit('export:start');
    try{ await save(await run()); }
    catch(e){ if(!(e && e.code === 'declined')) note.textContent = 'Export failed: ' + ((e && e.message) || 'unknown error'); }
    busy = false; label.textContent = 'Export'; refresh();
  };
  if(!supported) note.textContent = 'Export needs a Chromium browser (Chrome or Edge).';
  Bus.on('timeline:changed', list => { segs = list; refresh(); });
})();
