const Frame = (() => {
  const cssNum = n => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(n)) || 0;
  const loadImg = src => new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error('Image could not be loaded'));
    i.src = src;
  });

  function layout(W, H, im, im2, header){
    const ow = W * cssNum('--overlay-width') / 100, oh = ow * header.naturalHeight / header.naturalWidth;
    const ox = (W - ow) / 2, oy = H * cssNum('--overlay-top') / 100;
    const minTop = oy + oh + H * cssNum('--overlay-gap') / 100;
    const nw = im.naturalWidth, nh = im.naturalHeight;
    let sc = Math.min(W / nw, H / nh), w = nw * sc, h = nh * sc;
    if(h > H - minTop){ sc = Math.min(W / nw, Math.max(1, H - minTop) / nh); w = nw * sc; h = nh * sc; }
    const top = Math.max(minTop, Math.min((H - h) / 2, H - h));
    const h2 = im2 ? im2.naturalHeight * (W / im2.naturalWidth) : 0;
    return {ow, oh, ox, oy, w, h, top, h2};
  }

  // Meme position limits (in % of H): 0 = default = max up, negative = down.
  // Max down = meme's top edge reaches the screen's top (y = 0); it never goes below that.
  // If the meme's top is already at/below the screen top by default, it can't move down at all.
  function shiftMin(W, H, im, im2, header){
    if(!im || !im2) return 0;
    const L = layout(W, H, im, im2, header);
    const defaultY = L.top - L.h2;
    return -(Math.max(0, -defaultY) / H * 100);
  }

  function draw(g, W, H, {im, im2, bg, header, cls, shift = 0, memeScale = 1}){
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    if(!im){
      const ow = W * cssNum('--overlay-width') / 100, oh = ow * header.naturalHeight / header.naturalWidth;
      g.drawImage(header, (W - ow) / 2, H * cssNum('--overlay-top') / 100, ow, oh);
      return;
    }
    const L = layout(W, H, im, im2, header);
    if(bg) g.drawImage(bg, 0, 0);
    if(cls === 'meme' && memeScale !== 1){
      // pattern interrupt on the meme image only: scale around the image's own centre
      const w = L.w * memeScale, h = L.h * memeScale;
      g.drawImage(im, W / 2 - w / 2, L.top + L.h / 2 - h / 2, w, h);
    } else g.drawImage(im, W / 2 - L.w / 2, L.top, L.w, L.h);
    if(im2){
      // 0 = default (max up); moving down only; clamp so meme top never goes below the screen top
      const sh = Math.min(0, Math.max(shiftMin(W, H, im, im2, header), shift));
      const y = L.top - L.h2 - H * sh / 100;
      // crop: meme never overlaps the comment image
      g.save();
      g.beginPath(); g.rect(0, 0, W, L.top); g.clip();
      g.drawImage(im2, 0, y, W, L.h2);
      g.restore();
    }
    if(cls !== 'comments') g.drawImage(header, L.ox, L.oy, L.ow, L.oh);
  }

  // Pattern interrupt on the whole screen: draw an already-rendered frame scaled around the screen centre.
  // `s` may be a list of scales: the samples are averaged together (motion blur).
  function drawScaled(g, base, W, H, s){
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const list = Array.isArray(s) ? s : [s];
    list.forEach((sc, k) => {
      g.globalAlpha = 1 / (k + 1);
      g.drawImage(base, W / 2 - W * sc / 2, H / 2 - H * sc / 2, W * sc, H * sc);
    });
    g.globalAlpha = 1;
  }

  return {draw, drawScaled, loadImg, shiftMin};
})();
