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

  /* 1) Right-to-left B&W wipe  ->  slow zoom-in  (Pattern Intrupt 1 ke saath match)
        Pehle black & white screen par RIGHT se LEFT ki taraf failta hai (70% tak),
        phir video dheere-dheere zoom-in hoti hai aur aakhir mein bilkul 1.25x zoom + 70% B&W par rukti hai.
        Yehi Pattern Intrupt 1 ki shuruaat hai, isliye loop jaise hi dobara shuru hota hai,
        koi jump nahi dikhta. */
  {
    id: 'lp1', name: 'Loop Animation 1', desc: 'B&W right-to-left wipe + zoom-in (Pattern Intrupt 1 se match)',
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
    }
  }

];
