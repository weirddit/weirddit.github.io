:root{--overlay-top:13%;--overlay-width:85%;--overlay-gap:2%}

:root{
  --blue:#1E90FF;--sky:#5CC8FF;--white:#FFFFFF;--cyan:#19B4F5;--black:#000000;
  color-scheme:dark;
}

*{box-sizing:border-box}
html{background:var(--black);-webkit-text-size-adjust:100%;text-size-adjust:100%}
body{margin:0;background:var(--black);color:var(--white);font:14px/1.45 "Inter",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
button{font:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
button:disabled{cursor:not-allowed}
:focus-visible{outline:3px solid var(--white);outline-offset:3px}
[hidden]{display:none !important}

.workspace{max-width:720px;margin:0 auto;padding:32px 20px;min-height:100vh;min-height:100dvh;display:flex}
.card{flex:1;min-width:0;display:flex;flex-direction:column;padding:28px;background:var(--black);border:2px solid var(--blue);border-radius:24px}
.tabs{position:relative;align-self:flex-start;margin-bottom:22px}
.tab-btn{display:flex;align-items:center;gap:10px;padding:0 0 10px;border:0;border-bottom:5px solid var(--cyan);background:var(--black);color:var(--white);font-size:24px;font-weight:800;letter-spacing:-.01em}
.tab-btn svg{color:var(--cyan)}
.tab-btn[aria-expanded="true"] svg{transform:rotate(180deg)}
.tab-menu{position:absolute;z-index:10;top:calc(100% + 8px);left:0;min-width:230px;display:flex;flex-direction:column;gap:4px;padding:6px;background:var(--black);border:2px solid var(--blue);border-radius:14px}
.tab-menu button{min-height:44px;padding:10px 14px;border:0;border-radius:10px;background:var(--black);color:var(--white);text-align:left;font-weight:600}
.tab-menu button:hover{background:var(--sky);color:var(--black)}
.tab-menu button[aria-current="true"]{background:var(--blue);color:var(--black)}
.tab-panel{flex:1;display:flex;flex-direction:column}

.actions{display:flex;flex-wrap:wrap;gap:12px}
.add-btn{flex:1 1 180px;min-height:50px;padding:12px 20px;border:2px solid var(--blue);border-radius:14px;background:var(--blue);color:var(--black);font-weight:700}
.add-btn:hover:not(:disabled){background:var(--sky);border-color:var(--sky)}
#musBtn{background:var(--black);color:var(--sky);border-color:var(--sky)}
#musBtn:hover{background:var(--sky);color:var(--black)}
.add-btn:disabled{background:var(--black);color:var(--blue);border-style:dashed}

.chip{display:flex;align-items:center;gap:10px;margin-top:12px;padding:8px 8px 8px 16px;border-radius:14px;background:var(--sky);color:var(--black);font-weight:600}
.chip span{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.chip button{min-height:36px;padding:6px 14px;border:0;border-radius:10px;background:var(--black);color:var(--white)}
.chip button:hover{background:var(--white);color:var(--black)}

.sets{flex:1;display:flex;flex-direction:column;gap:16px;margin-top:22px}
.sets:empty::before{content:"Click  + Add Assets  to begin";margin:auto 0;padding:48px 16px;text-align:center;white-space:pre-wrap;color:var(--sky);border:2px dashed var(--blue);border-radius:18px}
.set{padding:16px;border:2px solid var(--blue);border-radius:18px}
.set-head{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:16px}
.set.collapsed .set-head{margin-bottom:0}
.set-head b{font-size:16px}
.status{margin-right:auto;font-size:18px}
.rm{min-height:36px;padding:6px 14px;border:1px solid var(--sky);border-radius:10px;background:var(--black);color:var(--sky);font-size:13px}
.rm:hover{background:var(--sky);color:var(--black)}

.slots{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.up-wrap{position:relative;height:100%}
.upload{width:100%;height:100%;min-height:104px;padding:16px 38px;text-align:center;border:2px dashed var(--cyan);border-radius:14px;background:var(--black);color:var(--white)}
.upload:hover{border-style:solid;border-color:var(--white)}
.upload strong,.upload small{overflow-wrap:anywhere}
.upload strong{display:block;text-transform:capitalize}
.upload small{display:block;font-size:12px;color:var(--sky)}
.ico{display:block;line-height:0;margin-bottom:8px;color:var(--cyan)}
.ico svg{display:inline-block}
.upload.done{border-style:solid;border-color:var(--cyan);background:var(--cyan);color:var(--black)}
.upload.done small,.upload.done .ico{color:var(--black)}
.up-x{position:absolute;top:8px;right:8px;width:30px;height:30px;display:grid;place-items:center;border:0;border-radius:50%;background:var(--black);color:var(--white)}
.up-x:hover{background:var(--white);color:var(--black)}

.dl-btn{position:sticky;bottom:16px;width:100%;min-height:56px;margin-top:22px;display:flex;align-items:center;justify-content:center;gap:10px;border:2px solid var(--white);border-radius:16px;background:var(--white);color:var(--black);font-size:16px;font-weight:800}
.dl-btn:hover:not(:disabled){background:var(--cyan);border-color:var(--cyan)}
.dl-btn:disabled{background:var(--black);border-color:var(--blue);color:var(--blue)}
.dl-note{margin-top:10px;text-align:center;font-size:13px;color:var(--sky)}
.dl-note:empty{display:none}

@media (max-width:600px){
  .workspace{padding:10px}
  .card{padding:16px;border-radius:18px}
}
@media (max-width:440px){.slots{grid-template-columns:1fr}}
.set-head .status{margin-right:auto;padding:2px 10px;border:1px solid var(--sky);border-radius:99px;color:var(--sky);font-size:12px;font-weight:700}
.set-head .status.ready{background:var(--cyan);border-color:var(--cyan);color:var(--black)}

.cm-empty{margin:auto 0;padding:48px 16px;text-align:center;color:var(--sky);border:2px dashed var(--blue);border-radius:18px}
.cm-pick{display:flex;align-items:center;gap:12px;margin-bottom:16px;font-weight:700}
.cm-pick select{flex:1;min-height:46px;padding:8px 12px;font:inherit;font-weight:600;background:var(--black);color:var(--white);border:2px solid var(--blue);border-radius:12px}
.cm-canvas{display:block;width:min(100%,300px,calc(60vh * 9 / 16));min-width:200px;aspect-ratio:9/16;margin:0 auto 20px;border:2px solid var(--cyan);border-radius:14px}
.control{margin-bottom:16px}
.control-head{display:flex;justify-content:space-between;gap:12px;margin-bottom:8px;font-weight:700}
.control-head output{color:var(--sky);white-space:nowrap}
.control-row{display:flex;align-items:center;gap:12px}
.control-row .rm{width:44px;min-height:44px;padding:0;font-size:22px}
.control-row input{flex:1;min-width:0;height:44px;margin:0;background:transparent;-webkit-appearance:none;appearance:none;cursor:pointer}
.control-row input::-webkit-slider-runnable-track{height:8px;border-radius:8px;background:var(--blue)}
.control-row input::-webkit-slider-thumb{-webkit-appearance:none;width:26px;height:26px;margin-top:-9px;border:3px solid var(--cyan);border-radius:50%;background:var(--white)}
.control-row input::-moz-range-track{height:8px;border-radius:8px;background:var(--blue)}
.control-row input::-moz-range-thumb{width:20px;height:20px;border:3px solid var(--cyan);border-radius:50%;background:var(--white)}
.cm-reset{width:100%;min-height:46px}
