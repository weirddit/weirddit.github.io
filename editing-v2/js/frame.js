const Frame = (() => {
  const cssNum = n => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(n)) || 0;
  const loadImg = src => new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error('Image could not be loaded'));
    i.src = src;
  });

  function draw(g, W, H, {im, im2, bg, header, cls, shift = 0}){
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const ow = W * cssNum('--overlay-width') / 100, oh = ow * header.naturalHeight / header.naturalWidth;
    const ox = (W - ow) / 2, oy = H * cssNum('--overlay-top') / 100;
    if(!im){ g.drawImage(header, ox, oy, ow, oh); return; }
    const minTop = oy + oh + H * cssNum('--overlay-gap') / 100;
    const nw = im.naturalWidth, nh = im.naturalHeight;
    let sc = Math.min(W / nw, H / nh), w = nw * sc, h = nh * sc;
    if(h > H - minTop){ sc = Math.min(W / nw, Math.max(1, H - minTop) / nh); w = nw * sc; h = nh * sc; }
    const top = Math.max(minTop, Math.min((H - h) / 2, H - h));
    if(bg) g.drawImage(bg, 0, 0);
    g.drawImage(im, W / 2 - w / 2, top, w, h);
    if(im2){
      const h2 = im2.naturalHeight * (W / im2.naturalWidth);
      g.drawImage(im2, 0, top - h2 - H * shift / 100, W, h2);
    }
    if(cls !== 'comments') g.drawImage(header, ox, oy, ow, oh);
  }

  return {draw, loadImg};
})();
