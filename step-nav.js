/* Step nav: a hidden pair of arrows at the left and right edges of the window, for moving through a prototype's
   steps. Nothing shows until the pointer reaches an edge (or an arrow gets keyboard focus); then a round chevron
   fades in with the name of the step it goes to.

   Plain JS, no modules. Defines window.ProtoNav and nothing else. A prototype hands it its handlers:

     ProtoNav.set({
       info: () => ({ prev: { label, n } | null, next: { label, n } | null }),   // n is optional, e.g. '3/8'
       go: (delta) => {},          // -1 or +1
       keys: true,                 // also take Left / Right (Shift+Left / Shift+Right inside text boxes)
     });
     ProtoNav.set(null);           // when the prototype goes away

   The handlers are read on every use, so a prototype can call set() as often as it likes. */
(function () {
  'use strict';
  if (window.ProtoNav) return;

  let H = null;
  let root = null;

  const CSS = `
.pnZone{position:fixed;top:50%;transform:translateY(-50%);height:44vh;min-height:160px;width:28px;z-index:2147483000;
  display:flex;align-items:center;pointer-events:auto;-webkit-tap-highlight-color:transparent}
.pnZone[data-side="prev"]{left:0;justify-content:flex-start}
.pnZone[data-side="next"]{right:0;flex-direction:row-reverse}
.pnZone[hidden]{display:none}
.pnBtn{all:unset;box-sizing:border-box;flex:none;width:36px;height:36px;margin:0 8px;border-radius:999px;display:grid;place-items:center;
  cursor:pointer;color:#1f2328;background:rgba(255,255,255,.94);border:1px solid rgba(31,35,40,.14);
  box-shadow:0 1px 2px rgba(0,0,0,.06),0 4px 14px rgba(0,0,0,.10);
  opacity:0;transform:scale(.92);transition:opacity .16s ease-out,transform .16s ease-out,background-color .12s}
.pnBtn svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.pnBtn:hover{background:#fff}
.pnBtn:active{transform:scale(.96)}
.pnBtn:focus-visible{outline:2px solid #0b7a4b;outline-offset:2px}
.pnTip{flex:none;max-width:220px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;
  font:500 12px/1.3 Geist,system-ui,-apple-system,"Segoe UI",sans-serif;color:#1f2328;background:rgba(255,255,255,.94);
  border:1px solid rgba(31,35,40,.12);border-radius:8px;padding:5px 8px;box-shadow:0 4px 14px rgba(0,0,0,.08);
  opacity:0;transition:opacity .16s ease-out}
.pnTip b{font-weight:500;color:#6a737d;margin-right:6px;font-variant-numeric:tabular-nums}
.pnZone:hover .pnBtn,.pnZone:focus-within .pnBtn{opacity:1;transform:none}
.pnZone:hover .pnTip,.pnZone:focus-within .pnTip{opacity:1}
:root.dark .pnBtn,:root.dark .pnTip{color:#e6edf3;background:rgba(32,36,42,.94);border-color:rgba(230,237,243,.16)}
:root.dark .pnBtn:hover{background:#2a2f36}
:root.dark .pnTip b{color:#9aa4ae}
@media (hover:none){.pnZone{display:none}}
@media (prefers-reduced-motion:reduce){.pnBtn,.pnTip{transition:none}}
@media print{.pnZone{display:none}}`;

  const CHEV = {
    prev: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m10 3.5-4.5 4.5 4.5 4.5"/></svg>',
    next: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3.5 4.5 4.5L6 12.5"/></svg>',
  };

  function ensure() {
    if (root || !document.body) return;
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    root = document.createElement('div');
    root.className = 'pnRoot';
    root.innerHTML = ['prev', 'next'].map((s) => `<div class="pnZone" data-side="${s}" hidden>`
      + `<button type="button" class="pnBtn" data-pn="${s}">${CHEV[s]}</button><span class="pnTip"></span></div>`).join('');
    /* keep the prototype's own capture-phase guards (opening overlays and the like) away from these clicks */
    ['pointerdown', 'mousedown', 'click'].forEach((type) => root.addEventListener(type, (e) => {
      e.stopPropagation();
      if (type !== 'click') return;
      const b = e.target.closest && e.target.closest('[data-pn]');
      if (b) { e.preventDefault(); move(b.dataset.pn === 'next' ? 1 : -1); }
    }));
    document.body.appendChild(root);
  }

  function info() {
    try { return (H && H.info && H.info()) || null; } catch (e) { return null; }
  }

  function refresh() {
    if (!root) return;
    const i = info();
    ['prev', 'next'].forEach((s) => {
      const zone = root.querySelector(`.pnZone[data-side="${s}"]`);
      const to = i && i[s];
      if (!H || !to) { zone.hidden = true; return; }
      zone.hidden = false;
      const label = to.label || (s === 'next' ? 'Next' : 'Back');
      zone.querySelector('.pnTip').innerHTML = `${to.n ? `<b>${esc(to.n)}</b>` : ''}${esc(label)}`;
      zone.querySelector('.pnBtn').setAttribute('aria-label', `${s === 'next' ? 'Next step' : 'Previous step'}: ${label}`);
    });
  }

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function move(delta) {
    if (!H) return;
    const i = info();
    if (i && !i[delta > 0 ? 'next' : 'prev']) return;
    H.go(delta);
    requestAnimationFrame(refresh);
  }

  const inBox = (t) => !!(t && t.closest && t.closest('textarea, input, select, [contenteditable=""], [contenteditable="true"]'));
  const ownsArrows = (t) => !!(t && t.closest && t.closest('[role="menu"], [role="menubar"], [role="tablist"], [role="radiogroup"], [role="listbox"], [role="slider"], [role="grid"], [role="tree"], [role="dialog"] [role="option"]'));

  document.addEventListener('keydown', (e) => {
    if (!H || !H.keys) return;
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
    if (!e.shiftKey && (inBox(e.target) || ownsArrows(e.target))) return;
    e.preventDefault();
    if (e.repeat) return;
    move(e.key === 'ArrowRight' ? 1 : -1);
  });

  /* the zones only appear when the pointer comes near an edge, so labels are fresh when they show */
  document.addEventListener('pointermove', (e) => {
    if (!root || !H) return;
    if (e.clientX < 60 || e.clientX > innerWidth - 60) refresh();
  }, { passive: true });

  window.ProtoNav = {
    set(handlers) {
      H = handlers || null;
      if (!H) { if (root) root.querySelectorAll('.pnZone').forEach((z) => { z.hidden = true; }); return; }
      if (!root) {
        if (document.body) ensure();
        else { document.addEventListener('DOMContentLoaded', () => { ensure(); refresh(); }, { once: true }); return; }
      }
      refresh();
    },
    refresh,
  };
})();
