/* Hosting overlay for the Process map user test (Ginny and Jerome), 8 Dec.
   Everything the hosted copy adds to a build, in one script that apply.py puts after the build's own scripts.
   Plain JS, no modules. It reads the build's globals (state, MOMENTS, OP, intro, go, nvBack and the rest) and
   replaces exactly two of them: writeUrl (the build's one place that writes the address) and opBriefHtml (the brief
   card). It wraps nvBack so a backward move never adds a history entry.

   What it does:
   1. Step links. Each place a participant stops on has its own address (?m=, ?sub=), so the browser's Back and
      Forward walk the steps and a step can be shared as a link. The opening (brief, home, plan questions) is the
      address with no m. A state that plays by itself (a build, a run, a hand-over) never gets an address: the build
      decides which those are (playsItself), so a reload, Back or Forward always lands on something to click.
   2. The opening ends without leaving a way back into it. The opening's entry becomes the first story step, with a
      copy of it on top, so Back from "Agree on the app" stays put once, then leaves the prototype.
   3. A backward move (the left arrow, the edge arrow) goes back through history to the entry of the step it lands on
      when this tab made one, and otherwise rewrites the current entry. It never adds one.
   4. The edge arrows (step-nav.js, inlined before this script) with the step names, Left and Right left to the build.
   5. The brief card: role, today, goal and how. The names decision lives in apply.py (NAMES), which writes
      window.PN_NAMES before this script runs. */
(function () {
  'use strict';
  const NAMES = window.PN_NAMES === 'drop' ? 'drop' : 'keep';

  /* ---- 5. the brief card */
  const BRIEF = {
    ginny: {
      role: 'Team lead for crews in the field',
      today: ['Crews fill in a paper sheet after every job', 'You type them all up at the end of the week', 'Signed-off reports reach your manager by hand'],
      goal: 'Reports on phones, in one place, with signed-off ones sent to your manager',
    },
    jerome: {
      role: 'Operations lead for crews in the field',
      today: ['Crews fill in a paper sheet after every job', 'You type them all up at the end of the week', 'The office types parts and invoices in again'],
      goal: 'Reports on phones, signed-off ones sent on, parts reordered and customers invoiced',
    },
  };
  const HOW = 'Your request is already typed in on the next screen. Send it, then pick answers as Pave builds. No typing needed.';
  const PERSON = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
  document.head.insertAdjacentHTML('beforeend', `<style id="pnHostingCss">
.opBrief .opEyebrow{margin:0 0 12px;font-size:var(--ui-type-caption);line-height:var(--ui-type-caption-leading);font-weight:var(--ui-weight-medium);color:var(--ui-ink-2)}
.opBrief .opToday{margin:0;padding:0 0 0 1.1em;font-size:var(--ui-type-lead);line-height:var(--ui-type-lead-leading);color:var(--ui-ink-1)}
.opBrief .opToday li{text-wrap:pretty}
.opBrief .opToday + .opH{margin-block-start:12px}
.opBrief[data-names="drop"] .opName{text-wrap:balance}
.aBody::after{content:"";display:block;flex:none;block-size:var(--pnChatRoom,0px)}
.pRow .aBody::after,.pThing .aBody::after{display:none}
/* while a step's panel opens (a view transition), keep the chat card and its question on top: its own layer, shown as it ends up */
#stage section.chat{view-transition-name:pn-chat}
::view-transition-group(pn-chat){z-index:100;animation:none}
::view-transition-old(pn-chat){display:none}
::view-transition-new(pn-chat){animation:none}
</style>`);
  /* the brief replaces the build's own, so the build's opening (Begin, the home, its timing) is untouched */
  window.opBriefHtml = function opBriefHtml() {
    const story = (typeof V2 !== 'undefined' && V2.story) || 'ginny';
    const s = opStory(), b = BRIEF[story] || BRIEF.ginny;
    const who = NAMES === 'drop'
      ? `<p class="opEyebrow">Your role</p><span class="opAvatar" aria-hidden="true">${PERSON}</span><h1 class="opName" id="opName">${utEsc(b.role)}</h1>`
      : `<span class="opAvatar" aria-hidden="true">${utEsc(s.first[0])}</span><h1 class="opName" id="opName">${utEsc(s.first)}</h1><p class="opRole">${utEsc(b.role)}</p>`;
    return `<div class="opBrief" role="dialog" aria-modal="true" aria-labelledby="opName" tabindex="-1" data-names="${NAMES}">
    <div class="opBriefCol">
      ${who}
      <div class="opCard">
        <h2 class="opH">Today</h2><ul class="opToday">${b.today.map((t) => `<li>${utEsc(t)}</li>`).join('')}</ul>
        <h2 class="opH">Goal</h2><p class="opP">${utEsc(b.goal)}</p>
        <h2 class="opH">How</h2><p class="opP">${utEsc(HOW)}</p>
      </div>
      <button type="button" class="button opBegin" data-kind="primary" data-op="begin">Begin</button>
      <p class="opNote">There are no wrong answers. Say what you’re thinking as you go.</p>
    </div></div>`;
  };
  /* the build drew its own brief before this script ran: draw this one in its place */
  {
    const old = document.querySelector('#opening .opBrief');
    if (old) {
      const had = old.contains(document.activeElement), t = document.createElement('div');
      t.innerHTML = window.opBriefHtml(); const fresh = t.firstElementChild;
      if (old.hidden) fresh.hidden = true;
      old.replaceWith(fresh);
      if (had) fresh.focus({ preventScroll: true });
    }
  }

  /* ---- 1 to 3. step links */
  const shotMode = typeof shot !== 'undefined' && shot;
  const opening = () => { if (intro) return true; try { return !!OP; } catch (e) { return false; } };
  const keyOf = (url) => (url.searchParams.get('m') ? [url.searchParams.get('m'), url.searchParams.get('sub') || '', url.searchParams.get('way') || ''].join('|') : '');
  /* the entries this tab has made, by index, so a backward move can tell whether the step before is the one it lands
     on. Kept in sessionStorage, so a reload keeps them. */
  const SKEY = 'pn-steps:' + location.pathname;
  let steps = [];
  try { steps = JSON.parse(sessionStorage.getItem(SKEY) || '[]'); } catch (e) { steps = []; }
  const save = () => { try { sessionStorage.setItem(SKEY, JSON.stringify(steps.slice(0, 400))); } catch (e) { /* private mode */ } };
  let at = history.state && Number.isInteger(history.state.pn) ? history.state.pn : -1;
  if (at < 0 || at >= steps.length) { at = 0; steps = []; }
  const PN = { back: 0, backUntil: 0, popping: false, wentBack: false };
  const setEntry = (url, how) => {
    const k = keyOf(url);
    if (how === 'push') { at += 1; steps = steps.slice(0, at); }
    steps[at] = k; save();
    history[how === 'push' ? 'pushState' : 'replaceState']({ pn: at }, '', url);
  };

  window.writeUrl = function writeUrl() {
    if (shotMode) return;
    try {
      if (opening()) {
        const url = new URL(location);
        url.searchParams.delete('m'); url.searchParams.delete('sub'); url.searchParams.delete('pick'); url.searchParams.delete('shot');
        if (url.href !== location.href || !history.state || history.state.pn !== at) setEntry(url, 'replace');
        return;
      }
      if (playsItself(state.m, state.sub)) return;
      const was = new URL(location), url = stopUrl(state), k = keyOf(url);
      if (k === keyOf(was)) { if (url.href !== was.href || !history.state || history.state.pn !== at) setEntry(url, 'replace'); return; }
      if (PN.popping) { setEntry(url, 'replace'); return; }
      /* the opening just ended: its entry becomes this step, and a copy goes on top, so Back stays here once */
      if (keyOf(was) === '') { setEntry(url, 'replace'); setEntry(url, 'push'); return; }
      if (PN.back > 0 || performance.now() < PN.backUntil) {
        PN.backUntil = 0;
        const j = steps.lastIndexOf(k, at - 1);
        if (j >= 0 && at - j <= 12) { PN.wentBack = true; at = j; history.go(j - (history.state ? history.state.pn : at)); return; }
        setEntry(url, 'replace'); return;
      }
      setEntry(url, 'push');
    } catch (e) { /* some file:// contexts refuse */ }
  };

  /* a backward move never adds an entry. The move itself may land a frame later (a view transition), hence the window */
  const nvBack0 = window.nvBack;
  window.nvBack = function nvBack() {
    PN.back += 1; PN.backUntil = performance.now() + 1500;
    try { return nvBack0.apply(this, arguments); } finally { PN.back -= 1; }
  };

  addEventListener('popstate', () => {
    at = history.state && Number.isInteger(history.state.pn) ? history.state.pn : at;
    /* the backward move already drew this step; history.back() only moved the entry */
    if (PN.wentBack) { PN.wentBack = false; return; }
    const u = new URLSearchParams(location.search);
    const m = Math.min(LAST, Math.max(0, parseInt(u.get('m'), 10) || 0));
    PN.popping = true;
    try {
      nvMenuClose();
      nvStill(() => {
        if (!m) { if (!opening()) playIntro(); return; }
        if (typeof OP !== 'undefined' && OP) opSkip();
        else if (intro) stopIntro();
        if (BUILD.on) stopBuild();
        const way = u.get('way') === 'email' && m <= 2 ? 'email' : 'tracker';
        if (way !== WAY) setWay(way, m);
        const subs = subsOf(m), sub = subs.includes(u.get('sub')) ? u.get('sub') : subs[0];
        if (m !== state.m || sub !== state.sub) go({ m, sub, pick: pickAt(m, sub) });
      });
    } finally {
      /* go() can commit a frame later; keep the flag up until it has */
      requestAnimationFrame(() => requestAnimationFrame(() => { PN.popping = false; }));
    }
  });

  /* ---- 4. the edge arrows */
  const name = (m) => (WAY === 'email' ? ['Your steps, from the email', 'Agree on the email'][m - 1] : BEATS[m - 1]) || `Moment ${m}`;
  function info() {
    const ph = nvPhase();
    if (ph !== 'story') return { prev: ph === 'brief' ? null : { label: 'Back' }, next: { label: ph === 'intro' ? BEATS[0] : 'Continue' } };
    const last = wayLast(), subs = subsOf(state.m), more = subs.indexOf(state.sub) < subs.length - 1;
    const prev = state.sub !== subs[0] ? { n: `${state.m}/${last}`, label: `${name(state.m)}, from the start` }
      : state.m > 1 ? { n: `${state.m - 1}/${last}`, label: name(state.m - 1) } : { label: 'Start' };
    const next = more ? { n: `${state.m}/${last}`, label: `${name(state.m)}, next part` }
      : state.m < last ? { n: `${state.m + 1}/${last}`, label: name(state.m + 1) } : null;
    return { prev, next };
  }
  if (window.ProtoNav && !shotMode) window.ProtoNav.set({
    keys: false, /* Left and Right are already the build's own keys (navKey), and plain arrows in a text box are the caret's */
    info,
    go: (d) => {
      stage.querySelectorAll('.flCxWrap').forEach((n) => n.remove());
      if (d > 0) { nvStill(nvFwd); return; }
      /* the left arrow steps over a state that plays by itself, so it lands where there is something to press. A move
         can land a frame or two later, so wait for it before looking */
      const here = () => `${opening()}|${state.m}|${state.sub}`;
      const step = (tries) => {
        const was = here();
        nvStill(() => window.nvBack());
        let frames = 0;
        const look = () => {
          if (here() === was && frames++ < 30) { requestAnimationFrame(look); return; }
          if (tries > 1 && !opening() && playsItself(state.m, state.sub)) step(tries - 1);
        };
        requestAnimationFrame(look);
      };
      step(4);
    },
  });

  /* the chat card floats over the bottom of the task panel: give the panel room to scroll past it,
     and let the wheel scroll the panel underneath while the pointer is on the card */
  const roomForChat = () => {
    const chat = document.querySelector('section.chat');
    const r = chat && chat.offsetParent ? chat.getBoundingClientRect() : null;
    const room = r && r.height ? Math.max(0, Math.round(innerHeight - r.top)) : 0;
    const v = room + 'px';
    if (document.documentElement.style.getPropertyValue('--pnChatRoom') !== v) document.documentElement.style.setProperty('--pnChatRoom', v);
  };
  roomForChat(); setInterval(roomForChat, 400); addEventListener('resize', roomForChat);
  const canScroll = (el, dy) => {
    const s = getComputedStyle(el);
    if (!/(auto|scroll)/.test(s.overflowY) || el.scrollHeight <= el.clientHeight) return false;
    return dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0;
  };
  addEventListener('wheel', e => {
    const chat = e.target.closest && e.target.closest('section.chat');
    if (!chat || !e.deltaY) return;
    for (let el = e.target; el && el !== chat.parentElement; el = el.parentElement) if (canScroll(el, e.deltaY)) return;
    for (const under of document.elementsFromPoint(e.clientX, e.clientY)) {
      if (chat.contains(under)) continue;
      for (let el = under; el && el !== document.body; el = el.parentElement) {
        if (canScroll(el, e.deltaY)) { el.scrollTop += e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY; e.preventDefault(); return; }
      }
      return;
    }
  }, { capture: true, passive: false });

  /* the build wrote its address before this script ran: write it again, this script's way */
  window.writeUrl();
})();
