const BlurBg = (() => {
  const DIM = 0.38;
  const hasFilter = (() => { try{ return 'filter' in CanvasRenderingContext2D.prototype; }catch(e){ return false; } })();
  function render(im, W, H, blur){
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const g = out.getContext('2d', {alpha:false});
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const b = W * blur / 1000, m = b * 2.5;
    const rw = W + m * 2, rh = H + m * 2, sc = Math.max(rw / im.naturalWidth, rh / im.naturalHeight);
    const w = im.naturalWidth * sc, h = im.naturalHeight * sc, x = (W - w) / 2, y = (H - h) / 2;
    if(hasFilter || !b){
      if(b) g.filter = 'blur(' + b + 'px)';
      g.drawImage(im, x, y, w, h);
      if(b) g.filter = 'none';
    } else {
      let c = document.createElement('canvas'), k = Math.max(1, b / 1.2);
      c.width = Math.max(8, Math.round(W / k)); c.height = Math.max(8, Math.round(H / k));
      let cg = c.getContext('2d'); cg.imageSmoothingQuality = 'high'; cg.drawImage(im, x / k, y / k, w / k, h / k);
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, W, H);
    }
    g.fillStyle = 'rgba(0,0,0,' + DIM + ')'; g.fillRect(0, 0, W, H);
    return out;
  }
  return {render};
})();
