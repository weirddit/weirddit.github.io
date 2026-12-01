/* =====================================================================
   LOOP ANIMATION LIBRARY  (auto_editor.html isi file se animations leta hai)

   Ye animation us waqt chalti hai jab assets khatam ho jaate hain aur aakhri image
   screen par ruki rehti hai (music lamba hai, video chhoti). Us poore ruke hue hisse
   mein animation chalti hai aur EXACT usi time mein khatam hoti hai (speed automatic).
   Matlab tail 2s ki ho ya 9s ki, animation hamesha poori hogi.

   NAYA LOOP JODNE KE LIYE: neeche list mein ek naya object add karo.

   {
     id:   'lp2',                    // unique id (kabhi repeat nahi hona chaiye)
     name: 'Loop Animation 2',       // popup mein yehi naam dikhega
     desc: 'chhota description',     // popup mein naam ke neeche dikhega
     render(g, p, e){ ... }
   }

   render(g, p, e) har frame par call hota hai:
     g : canvas 2D context. Isme pehle se clean frame bana hua hota hai.
     p : progress 0 -> 1  (0 = tail ka pehla frame, 1 = tail ka aakhri frame, hamesha poora 1 tak pahunchta hai)
     e : helpers (pattern_intrupt.js jaisa hi)
         e.W, e.H        canvas ki width / height (hamesha W,H ke hisaab se draw karo)
         e.frame         clean frame (canvas)
         e.t, e.dur      tail mein seconds aur tail ki total length (seconds)
         e.f             30fps frame number
         e.rand(seed)    deterministic random
         e.out(p) / e.expo(p)       ease-out
         e.inn(p) / e.inOut(p)      ease-in / ease-in-out
         e.clamp(x)      0..1 mein rokta hai
         e.rgbSplit(g, src, dx, dy), e.invert(g, alpha)

   IMPORTANT (seamless loop): aakhri frame (p = 1) ki look wahi honi chahiye jo
   pattern_intrupt.js ke pehle frame ki hai, tabhi video loop mein chalte waqt
   audience ko end/start ka pata nahi chalega.
   (Pattern Intrupt 1 ka pehla frame = 1.25x zoom + 70% black & white)
   ===================================================================== */
window.LoopAnimations = [

  /* 1) Right-to-left B&W wipe + space comets  ->  slow zoom-in  (Pattern Intrupt 1 ke saath match)
        Pehle black & white screen par RIGHT se LEFT ki taraf failta hai (70% tak),
        phir video dheere-dheere zoom-in hoti hai aur aakhir mein bilkul 1.25x zoom + 70% B&W par rukti hai.
        Yehi Pattern Intrupt 1 ki shuruaat hai, isliye loop jaise hi dobara shuru hota hai,
        koi jump nahi dikhta. */
  {
    id: 'lp1', name: 'Loop Animation 1', desc: 'B&W wipe + zoom-in + space comets (Pattern Intrupt 1 se match)',
    render(g, p, e) {
      const W = e.W, H = e.H;
      const ZOOM = 1.25;                    // end zoom  -> pattern_intrupt.js ke pi1 ke ZOOM ke barabar rakho
      const BW = 0.7;                       // end B&W   -> pattern_intrupt.js ke pi1 ke BW ke barabar rakho
      const WIPE_END = 0.45;                // tail ke pehle 45% mein B&W right-to-left poora fail jaata hai
      const ZOOM_START = 0.3;               // zoom 30% se shuru hoke end tak chalta hai (wipe ke saath thoda overlap)

      const wp = e.inOut(e.clamp(p / WIPE_END));                          // 0 -> 1 wipe progress
      const zp = e.inn(e.clamp((p - ZOOM_START) / (1 - ZOOM_START)));     // 0 -> 1 zoom progress (dheere shuru, end par tez)
      const s = 1 + (ZOOM - 1) * zp;

      g.save();                             // zoomed frame
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      g.translate(W / 2, H / 2); g.scale(s, s); g.translate(-W / 2, -H / 2);
      g.drawImage(e.frame, 0, 0);
      g.restore();

      if (wp > 0) {                         // B&W sirf right se left tak ke hisse mein
        const x = W * (1 - wp);
        g.save();
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.beginPath(); g.rect(x, 0, W - x + 1, H); g.clip();
        g.globalCompositeOperation = 'saturation'; g.globalAlpha = BW; g.fillStyle = '#808080';
        g.fillRect(0, 0, W, H);
        g.restore();
      }

      /* --- space comets: left-bottom aur right-top corner se ek-ek white line ---
         1) bahut tezi se ek doosre ke kareeb aati hain  2) thoda pause  3) bagal se chipak kar (side by side) nikal jaati hain.
         Timing seconds mein hai (tail chhoti ho to automatic scale ho jaati hai), tail ke shuru ke ~10% baad start hoti hai. */
      const L = Math.hypot(W, H), half = L / 2;
      const dx = W / L, dy = -H / L, nx = H / L, ny = W / L;     // dx,dy = diagonal (left-bottom -> right-top), nx,ny = uske perpendicular
      const lw = W * 0.0065, off = lw * 0.8;                      // line ki motai, aur dono lines ke beech ka offset (chipakne ke liye)
      const minLen = (W * 0.06) / half, maxLen = 0.7;             // comet ki tail ki min / max length (half-diagonal ke hisaab se)
      const TA = 0.30, TP = 0.22, TX = 0.50;                      // approach / pause / nikalna (seconds)
      const k = Math.min(1, 0.75 * e.dur / (TA + TP + TX));
      const tc = p * e.dur - 0.1 * e.dur;                         // comet start hone ke baad ke seconds
      const pos = u => {                                          // diagonal par position (-1 = corner, 0 = centre)
        if (u <= 0) return -1.25;
        if (u < TA * k) { const q = u / (TA * k); return -1.25 + 1.18 * (1 - Math.pow(1 - q, 4)); }   // bahut tez approach, centre ke paas ruk jaati hai
        if (u < (TA + TP) * k) return -0.07 + 0.03 * ((u - TA * k) / (TP * k));                      // chhota sa pause (halka drift)
        const q = Math.min(1, (u - (TA + TP) * k) / (TX * k)); return -0.04 + 1.94 * q * q * q;        // bagal se tez nikalti hai
      };
      if (tc > 0) {
        const head = pos(tc);
        let tail = Math.min(pos(tc - 0.07 * k), head - minLen); tail = Math.max(tail, head - maxLen);
        if (head < 2.1 && tail < 1.3) {
          for (const sg of [1, -1]) {                             // 1 = left-bottom wali, -1 = right-top wali
            const hx = W / 2 + sg * (dx * head * half + nx * off), hy = H / 2 + sg * (dy * head * half + ny * off);
            const tx = W / 2 + sg * (dx * tail * half + nx * off), ty = H / 2 + sg * (dy * tail * half + ny * off);
            const gr = g.createLinearGradient(tx, ty, hx, hy);
            gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,1)');
            g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
            g.shadowColor = '#fff'; g.shadowBlur = lw * 3;
            g.fillStyle = gr; g.beginPath();                      // patla triangle: head moti, tail nokdaar
            g.moveTo(hx + nx * lw / 2, hy + ny * lw / 2); g.lineTo(tx, ty); g.lineTo(hx - nx * lw / 2, hy - ny * lw / 2);
            g.closePath(); g.fill();
            g.fillStyle = '#fff'; g.beginPath(); g.arc(hx, hy, lw * 0.7, 0, Math.PI * 2); g.fill();   // chamakta head
            g.restore();
          }
        }
      }
    }
  }

];
