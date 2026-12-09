/* Step nav: a hidden pair of arrows at the left and right edges of the window, for moving through a prototype's
   steps. Nothing shows until the pointer reaches an edge (or an arrow gets keyboard focus); then a round chevron
   fades in with the name of the step it goes to.

   Plain JS, no modules. Defines window.ProtoNav and nothing else. A prototype hands it its handlers:

     ProtoNav.set({
       info: () => ({ prev: { label, n } | null, next: { label, n } | null }),   // n is optional, e.g. '3/8'
       go: (delta) => {},          // -1 or +1
       keys: true,                 // also take Left / Right (Shift+Left / Shift+Right inside text boxes)
       list: () => [{ id, label, n, current }],   // optional: every step, for the Shift+M menu
       jump: (id) => {},           // optional: go straight to a step from the menu
     });
     ProtoNav.set(null);           // when the prototype goes away

   Shift+M (outside text boxes) opens a list of every step, the same facilitator menu the Process map has: a click or
   Enter jumps there, Up and Down move through it, Escape or Shift+M closes it. It needs keys, list and jump.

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
.pnMenu{position:fixed;top:16px;left:16px;z-index:2147483001;display:flex;flex-direction:column;width:300px;max-height:calc(100vh - 32px);
  box-sizing:border-box;padding:8px;border-radius:12px;background:#fff;color:#1f2328;
  box-shadow:0 0 0 1px rgba(31,35,40,.12),0 12px 32px rgba(0,0,0,.14);font:14px/20px Geist,system-ui,-apple-system,"Segoe UI",sans-serif}
.pnMenuH{display:flex;justify-content:space-between;margin:0;padding:6px 8px 8px;font-size:12px;line-height:16px;font-weight:600;color:#57606a}
.pnMenuH span{font-weight:400;color:#8c959f}
.pnList{margin:0;padding:0;list-style:none;overflow:auto}
.pnItem{all:unset;box-sizing:border-box;display:flex;align-items:baseline;gap:8px;width:100%;padding:6px 8px;border-radius:6px;cursor:pointer;color:inherit}
.pnItem[aria-current]{background:rgba(31,35,40,.08);font-weight:500}
.pnItem:hover{background:rgba(31,35,40,.05)}
.pnItem:focus-visible{outline:2px solid #0b7a4b;outline-offset:-2px}
.pnN{flex:none;width:20px;font-variant-numeric:tabular-nums;color:#8c959f}
:root.dark .pnMenu{background:#20242a;color:#e6edf3;box-shadow:0 0 0 1px rgba(230,237,243,.14),0 12px 32px rgba(0,0,0,.5)}
:root.dark .pnMenuH{color:#c9d1d9}
:root.dark .pnItem[aria-current]{background:rgba(230,237,243,.12)}
:root.dark .pnItem:hover{background:rgba(230,237,243,.07)}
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
    document.body.appendChild(root);
    /* keep the prototype's own capture-phase guards (opening overlays and the like) away from these clicks. They listen
       on the document, so a listener on root runs too late: a click on an arrow was swallowed during the plan questions
       (fixed 8 Dec). The window's capture phase runs before every document listener. */
    ['pointerdown', 'mousedown', 'click'].forEach((type) => window.addEventListener(type, (e) => {
      if (!root || !(e.target instanceof Node) || !root.contains(e.target)) return;
      e.stopImmediatePropagation();
      if (type !== 'click') return;
      const b = e.target.closest && e.target.closest('[data-pn]');
      if (b) { e.preventDefault(); move(b.dataset.pn === 'next' ? 1 : -1); }
    }, true));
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

  /* ---- the Shift+M step menu */
  let menu = null;
  function menuClose(refocus) {
    if (!menu) return;
    const back = menu.back;
    menu.remove(); menu = null;
    if (refocus && back && back.isConnected) back.focus({ preventScroll: true });
  }
  function menuOpen() {
    menuClose(false);
    let items;
    try { items = H.list() || []; } catch (e) { items = []; }
    if (!items.length) return;
    ensure();
    menu = document.createElement('div');
    menu.className = 'pnMenu';
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-label', 'Steps');
    menu.back = document.activeElement;
    menu.innerHTML = `<p class="pnMenuH">Steps<span>Shift+M</span></p><ol class="pnList">${items.map((x, i) => `<li><button type="button" class="pnItem" data-pn-id="${esc(x.id)}"${x.current ? ' aria-current="true"' : ''}>`
      + `<span class="pnN">${esc(x.n == null ? i + 1 : x.n)}</span><span>${esc(x.label)}</span></button></li>`).join('')}</ol>`;
    ['pointerdown', 'mousedown'].forEach((type) => menu.addEventListener(type, (e) => e.stopPropagation()));
    menu.addEventListener('click', (e) => {
      e.stopPropagation();
      const b = e.target.closest && e.target.closest('[data-pn-id]');
      if (!b) return;
      const id = b.dataset.pnId;
      menuClose(false);
      try { H && H.jump && H.jump(id); } catch (err) { /* the prototype's own problem */ }
      requestAnimationFrame(refresh);
    });
    document.body.appendChild(menu);
    const here = menu.querySelector('[aria-current]') || menu.querySelector('.pnItem');
    here.focus({ preventScroll: true });
    here.scrollIntoView({ block: 'nearest' });
  }
  /* a click anywhere else closes it */
  document.addEventListener('pointerdown', (e) => { if (menu && !menu.contains(e.target)) menuClose(false); }, true);

  /* capture, so the menu's keys win over the prototype's own while it is open */
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
    if (menu) {
      if (e.key === 'Escape' || (e.shiftKey && e.code === 'KeyM')) { e.preventDefault(); e.stopImmediatePropagation(); menuClose(true); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
        const all = [...menu.querySelectorAll('.pnItem')], i = all.indexOf(document.activeElement);
        const to = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : Math.max(0, Math.min(all.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)));
        all[to].focus({ preventScroll: false });
        e.preventDefault(); e.stopImmediatePropagation(); return;
      }
      if (e.key === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.stopImmediatePropagation(); return; }
      return;
    }
    if (!H || !H.keys || !H.list || !H.jump) return;
    if (e.shiftKey && e.code === 'KeyM' && !inBox(e.target)) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (!e.repeat) menuOpen();
    }
  }, true);

  document.addEventListener('keydown', (e) => {
    if (!H || !H.keys || menu) return;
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
      if (!H) menuClose(false);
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
