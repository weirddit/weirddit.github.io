/* =====================================================================
   PATTERN INTRUPT LIBRARY  (auto_editor.html isi file se animations leta hai)

   NAYA PATTERN JODNE KE LIYE: neeche list mein ek naya object add karo.

   {
     id:       'pi4',                 // unique id (kabhi repeat nahi hona chaiye)
     name:     'Pattern Intrupt 4',   // popup mein yehi naam dikhega
     desc:     'chhota description',  // popup mein naam ke neeche dikhega
     duration: 0.35,                  // seconds (0.2 - 0.5 best hai)
     render(g, p, e){ ... }
   }

   render(g, p, e) ko har frame par call kiya jata hai:
     g : canvas 2D context. Isme pehle se clean video frame bana hua hota hai.
         Aap chaho to uske upar draw karo, ya e.frame ko transform karke dobara draw karo.
     p : progress 0 -> 1 (0 = video ka pehla frame, 1 = effect ka end)
     e : helpers
         e.W, e.H        canvas ki width / height (hamesha % ya W,H ke hisaab se draw karo,
                         kyunki preview 540x960 hai aur export 1080x1920)
         e.frame         clean frame (canvas) - drawImage(e.frame, ...) ke liye
         e.t, e.dur      seconds mein time aur effect ki duration
         e.f             30fps frame number (random jitter ke liye use karo)
         e.rand(seed)    0..1 deterministic random (preview aur export mein same dikhega)
         e.out(p)        ease-out,  e.expo(p)  tez ease-out
         e.rgbSplit(g, src, dx, dy)   RGB channel split (g ko black karke 3 colour layers banata hai)
         e.invert(g, alpha)           colours invert karta hai (strobe look)

   Sirf visual effects hain, audio par koi asar nahi. Effect video ki length nahi badhata,
   sirf shuruaat ke `duration` seconds par chalta hai.
   ===================================================================== */
window.PatternInterrupts = [

  /* 1) Zoom-in + 70% B&W  (0.1s)
        Poore 0.1s tak video barabar zoomed-in aur 70% black & white rehti hai (colours thode dikhte hain),
        phir ek dum se normal size aur normal colour par aa jaati hai. Koi dheere-dheere change nahi. */
  {
    id: 'pi1', name: 'Pattern Intrupt 1', desc: 'Zoom-in + black and white', duration: 0.1,
    render(g, p, e) {
      const W = e.W, H = e.H;
      const ZOOM = 1.25;                                   // shuru mein kitna zoomed-in (1.25 = 25% zyada)
      const BW = 0.7;                                      // black & white kitna (0.7 = 70%, 1 = poora B&W, 0 = colour)
      const s = ZOOM;                                      // poore 0.1s barabar zoomed-in, phir seedha normal
      g.save();
      g.translate(W / 2, H / 2); g.scale(s, s); g.translate(-W / 2, -H / 2);
      g.drawImage(e.frame, 0, 0);
      g.restore();
      g.save();                                            // B&W poore time barabar (fade nahi hota)
      g.globalCompositeOperation = 'saturation'; g.globalAlpha = BW; g.fillStyle = '#808080';
      g.fillRect(0, 0, W, H);
      g.restore();
    }
  }

];
