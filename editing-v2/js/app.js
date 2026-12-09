const Bus = (() => {
  const map = {};
  return {
    on:(e,f)=>(map[e]=map[e]||[]).push(f),
    emit:(e,d)=>(map[e]||[]).forEach(f=>f(d))
  };
})();

const ICONS = {
  play:  '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
  image: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 8"/></svg>',
  audio: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2"/></svg>'
};
const SLOTS = [
  {key:'memeImage',    label:'meme image',     accept:'image/*', type:'image'},
  {key:'memeAudio',    label:'meme audio',     accept:'audio/*', type:'audio'},
  {key:'commentImage', label:'comments image', accept:'image/*', type:'image'},
  {key:'commentAudio', label:'comments audio', accept:'audio/*', type:'audio'},
  {key:'reactionImage', label:'reaction image', accept:'image/*', type:'image'},
  {key:'reactionAudio', label:'reaction audio', accept:'audio/*', type:'audio'}
];
