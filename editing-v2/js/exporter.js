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

  // White flash Comments -> Reaction (same asset). Returns the white-veil opacity (0..1) for every output frame.
  //   fade in : last N frames of the comments screen, opacity k/N (k = 1..N) -> the last comments frame is 100% white
  //   swap    : happens between that frame and the next, while the screen is fully white
  //   fade out: first N frames of the reaction screen, opacity 1 - k/N (k = 1..N) -> back to 0%
  // Every frame changes by exactly 1/N, so the veil moves at a constant speed. Segment membership uses the same
  // rule as the render loop, so the swap lands exactly on the real cut. If a screen is shorter than N frames, N shrinks to fit.
  function planFlash(list, nFrames, fps, frames){
    const alpha = new Float64Array(nFrames);
    if(!(frames > 0)) return alpha;
    const first = list.map(() => -1);
    for(let i = 0, s = 0; i < nFrames; i++){
      const t = i / fps;
      while(s + 1 < list.length && list[s + 1].start <= t + 1e-9) s++;
      if(first[s] < 0) first[s] = i;
    }
    for(let k = 0; k + 1 < list.length; k++){
      const a = list[k], b = list[k + 1];
      if(a.gap || b.gap || a.cls !== 'comments' || b.cls !== 'reaction' || a.asset !== b.asset) continue;
      if(first[k] < 0 || first[k + 1] < 0) continue;
      const fa = first[k], fb = first[k + 1];
      const fe = k + 2 < list.length && first[k + 2] >= 0 ? first[k + 2] : nFrames;
      const N = Math.min(frames, fb - fa), M = Math.min(frames, fe - fb);
      if(N < 1 || M < 1) continue;
      for(let j = 1; j <= N; j++) alpha[fb - N + j - 1] = j / N;
      for(let j = 1; j <= M; j++) alpha[fb + j - 1] = 1 - j / M;
    }
    return alpha;
  }

  async function run(){
    const list = segs.map(s => ({...s}));
    const PI = {...Store.pattern()};
    const TR = {...Store.transition()};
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
      const bgs = list.map((s, i) => s.bgImg && imgs2[i] ? BlurBg.render(imgs2[i], W, H, s.adjust.blur) : null);
      const audio = await buildAudio(list, total);
      progress(0.05); await tick();

      const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
      const g = canvas.getContext('2d', {alpha:false});

      // Captions: drawn on top of every frame (not affected by the pattern-interrupt zoom) on a separate output canvas.
      const caps = Captions.compiled(), CS = {...Captions.settings};
      let outCv = null, outG = null;
      if(caps.length){
        await Captions.loadFont();
        outCv = document.createElement('canvas'); outCv.width = W; outCv.height = H;
        outG = outCv.getContext('2d', {alpha:false});
      }
      const drawSeg = (i, ctx = g, memeScale = 1) => Frame.draw(ctx, W, H, {im:imgs[i], im2:imgs2[i], bg:bgs[i], header:ovImg, cls:list[i].cls, shift:list[i].adjust ? list[i].adjust.shift : 0, memeScale});

      // Pattern interrupt: runs from t = 0, in parallel with the video (adds no time).
      // Phase 1: zoom -> Normal Value over PI.dur (user-set). Phase 2: Normal Value -> 0 over the rest of Asset 1's meme audio.
      // Both phases are cubic Hermite curves that share the same speed at the junction, so there is no slow-down/stall between them.
      const piOn = PI.zoom !== 0, piWhole = PI.target !== 'meme';
      const sZ = 1 + PI.zoom / 100;
      const nv = Math.min(Math.max(0, PI.zoom), Math.max(Math.min(0, PI.zoom), PI.normal || 0));
      const sN = 1 + nv / 100;
      const audioEnd = list.length && list[0].cls === 'meme' ? list[0].dur : 0;
      const rem = nv !== 0 ? Math.max(0, audioEnd - PI.dur) : 0;
      const piEnd = PI.dur + rem;
      const twoPhase = nv !== 0 && nv !== PI.zoom && rem > 0;
      const herm = (p, y0, y1, m0, m1, T) => {
        const p2 = p * p, p3 = p2 * p;
        return (2 * p3 - 3 * p2 + 1) * y0 + (p3 - 2 * p2 + p) * T * m0 + (-2 * p3 + 3 * p2) * y1 + (p3 - p2) * T * m1;
      };
      let vJ = 0, m1a = 0, m2a = 0;
      if(twoPhase){
        m1a = (sN - sZ) / PI.dur; m2a = (1 - sN) / rem;
        vJ = 2 * m1a * m2a / (m1a + m2a);   // harmonic mean of both average speeds: monotone, no overshoot, no stall
      }
      const scaleAt = t => {
        if(t >= piEnd) return 1;
        if(!twoPhase) return herm(t / piEnd, sZ, 1, 3 * (1 - sZ) / piEnd, 0, piEnd);          // one smooth ease-out to 0
        if(t < PI.dur) return herm(t / PI.dur, sZ, sN, 3 * m1a, vJ, PI.dur);                   // zoom -> Normal Value
        return herm((t - PI.dur) / rem, sN, 1, vJ, 0, rem);                                    // Normal Value -> 0
      };
      // Motion blur (phase 1 only): average several samples of the zoom inside a short time window around each frame.
      // The window length follows the zoom speed and is faded to 0 before phase 1 ends, so the blur melts away with no jump.
      const blurAmt = Math.min(1, Math.max(0, (PI.blur || 0) / 100));
      const blurSpan = 0.12 * blurAmt;                                  // seconds covered at 100% strength
      const smooth = p => p * p * (3 - 2 * p);
      const blurFade = t => t >= PI.dur ? 0 : t <= PI.dur * 0.5 ? 1 : 1 - smooth((t - PI.dur * 0.5) / (PI.dur * 0.5));
      const scalesAt = t => {
        if(blurAmt <= 0 || t >= PI.dur) return [scaleAt(t)];
        const half = blurSpan * blurFade(t) / 2;
        const t0 = Math.max(0, t - half), t1 = t + half;
        const extent = Math.abs(scaleAt(t1) - scaleAt(t0)) * H / 2;     // approx. streak length in px at the screen edge
        if(extent < 0.6) return [scaleAt(t)];
        const n = Math.min(32, Math.max(3, Math.ceil(extent / 2.5) + 1));
        const out = [];
        for(let k = 0; k < n; k++) out.push(scaleAt(t0 + (t1 - t0) * k / (n - 1)));
        return out;
      };
      // Later memes (Asset 2, 3, ...): no zoom/blur, but they start at the Normal Value and ease back to 0 over their own meme audio.
      const laterOn = piOn && nv !== 0;
      const laterScale = (lt, d) => herm(Math.min(1, Math.max(0, lt / d)), sN, 1, 3 * (1 - sN) / d, 0, d);
      let baseCv = null, baseG = null;
      if(piOn && piWhole){ baseCv = document.createElement('canvas'); baseCv.width = W; baseCv.height = H; baseG = baseCv.getContext('2d', {alpha:false}); }

      const muxer = new Mp4Muxer.Muxer({
        target: new Mp4Muxer.ArrayBufferTarget(),
        video: {codec:'avc', width:W, height:H, frameRate:fps},
        audio: {codec:acfg.mux, numberOfChannels:EXPORT.channels, sampleRate:EXPORT.sampleRate},
        fastStart: 'in-memory'
      });

      venc = new VideoEncoder({output:(c, m) => muxer.addVideoChunk(c, m), error:e => { fatal = e; }});
      venc.configure(vcfg);
      const nFrames = Math.ceil(total * fps);
      // White flash: veil is applied on a copy of the frame, so the cached base frame stays untouched.
      // All images are already decoded above, so the reaction image appears with no hitch.
      const flashA = planFlash(list, nFrames, fps, TR.frames);
      let flashCv = null, flashG = null;
      if(flashA.some(v => v > 0)){ flashCv = document.createElement('canvas'); flashCv.width = W; flashCv.height = H; flashG = flashCv.getContext('2d', {alpha:false}); }
      let cur = -1, key = true, wasActive = false;
      for(let i = 0; i < nFrames; i++){
        if(fatal) throw fatal;
        const t = i / fps;
        let si = Math.max(cur, 0);
        while(si + 1 < list.length && list[si + 1].start <= t + 1e-9) si++;
        const segChanged = si !== cur;
        if(segChanged){ cur = si; key = true; }
        // Later memes (Asset 2, 3, ...) always animate the meme image only, whatever the Screen/Meme toggle says.
        // Asset 1 (and any other segment) follows the toggle: whole screen, or meme image only.
        const laterSeg = si > 0 && list[si].cls === 'meme' && !list[si].gap;
        const first = !laterSeg && piOn && t < piEnd - 1e-9 && (piWhole || (si === 0 && list[0].cls === 'meme'));
        const later = laterSeg && laterOn && t - list[si].start < list[si].dur - 1e-9;
        const active = first || later;
        const scales = later ? [laterScale(t - list[si].start, list[si].dur)] : first ? scalesAt(t) : [1];
        if(piOn && piWhole && !laterSeg){
          if(segChanged) drawSeg(si, baseG);
          if(segChanged || active || wasActive) Frame.drawScaled(g, baseCv, W, H, scales);
        } else if(segChanged || active || wasActive){
          if(scales.length === 1) drawSeg(si, g, scales[0]);
          else { scales.forEach((sc, k) => { g.globalAlpha = 1 / (k + 1); drawSeg(si, g, sc); }); g.globalAlpha = 1; }
        }
        wasActive = active;
        let src = canvas;
        if(flashG && flashA[i] > 0){
          flashG.drawImage(canvas, 0, 0);
          flashG.globalAlpha = flashA[i]; flashG.fillStyle = '#fff'; flashG.fillRect(0, 0, W, H); flashG.globalAlpha = 1;
          src = flashCv;
        }
        if(outG){
          outG.drawImage(src, 0, 0);
          const c = Captions.at(caps, t);
          if(c) Captions.draw(outG, W, H, c.text, {size:CS.size, pos:CS.pos, age:t - c.start});
          src = outCv;
        }
        const frame = new VideoFrame(src, {timestamp:Math.round(i * 1e6 / fps), duration:Math.round(1e6 / fps)});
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
  return {fps:EXPORT.fps};
})();
