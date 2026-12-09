# Hosting the Process map pages (Ginny and Jerome)

This folder is everything needed to put Alex's builds of the Process map user test on the GitHub Pages site, with the additions the site has (Clarity, the edge arrows, step links, the role brief, the chat fixes below). It lives in the site's repo so the hosting additions are never lost between builds: Alex sends only the builds, and this folder is the one source for everything added on top. Follow it as written. Ask Daniel before doing anything it doesn't cover.

The repo is public and served as is (it has `.nojekyll`), so this folder is publicly reachable too. Keep anything private out of it.

## First: the names decision

**Decided 8 Dec: drop.** `apply.py` already has `NAMES = "drop"`. Don't change it unless Daniel asks.

The brief card on the site has no name ("Team lead for crews in the field"), but the home says "What are we building next, Ginny?" and the emails in the story say "You, Ginny" and "Thanks, Ginny". Jerome the same. They have to agree.

- **Keep the names.** The brief shows the name and the role, like the rest of the story. Edit in `apply.py`: `NAMES = "keep"`
- **Drop the names.** The brief shows "Your role" and the role as its title, the home asks "What are we building next?" and the emails say "You" and "Thanks". Edit in `apply.py`: `NAMES = "drop"`

`apply.py` refuses to run until `NAMES` is set. Going from "drop" back to "keep" needs a fresh build, because "drop" takes the names out of the file.

## What's in the folder

| File | What it is |
|---|---|
| `hosting-overlay.js` | Everything the hosted copy adds: step links, Back and Forward, the edge arrows' labels, the brief card, and the chat fixes: room to scroll the task panel past the chat card, the wheel over the card scrolls the panel, and the chat stays on top while a step's panel opens. |
| `step-nav.js` | The edge arrows. Keep it the same as the one at the site root. |
| `apply.py` | Puts the noindex meta, the Clarity snippet, `step-nav.js` and `hosting-overlay.js` into each build. |
| `CHECKLIST.md` | The checks to pass before a test session. |

## Deploy on the Pages site

1. Copy Alex's `ginny.html` and `jerome.html` (they are not kept in this folder) over `field-reports/ginny.html` and `field-reports/jerome.html` in the site's repo. Keep those names and paths: the picker links to them and Clarity names the task from the file name.
2. From the repo root run:
   `python3 process-map-hosting/apply.py field-reports/ginny.html field-reports/jerome.html`
   It changes both files in place and prints one line per file.
3. If you changed `step-nav.js` here, copy it to the site root too. Its API is the same, so the other prototypes that load it keep working, and they get the same click fix. The two Process map pages don't load it from the root: they carry their own copy inline. Don't add a `<script src="…step-nav.js">` to them.
4. Serve the site on localhost (for example `python3 -m http.server 8000` from the repo root, then open `http://localhost:8000/field-reports/ginny.html`) and run every check in `CHECKLIST.md` on both stories. Clarity stays off on localhost, so these runs don't reach the recordings.
5. Commit and push. GitHub Pages serves these files with a ten-minute cache, so wait ten minutes after the push before a session, and open the page once with a hard reload to confirm the new copy is live.

## What not to change by hand

- Don't edit `ginny.html` or `jerome.html` after `apply.py`. A change to the hosting goes in `hosting-overlay.js`, then run `apply.py` again. A change to the story goes to Alex.
- Don't bring back the earlier hand edits: `pnUrl`, the `popstate` handler, `pnPick`, `pnInfo`, the inline brief, or `nvOpeningOwnsArrows`. The overlay replaces all of them. `nvOpeningOwnsArrows` is gone on purpose: on the home, before the tester clicks anything, plain Left and Right jumped back to the brief or sent the request. Now they move the caret in the request box, as Alex's build intends.
- Don't call `history.pushState` or `history.replaceState` anywhere else. The build writes the address in exactly one place (`writeUrl`), and the overlay replaces that one function.
- Don't change the Clarity snippet unless Daniel asks. It sits in `apply.py` (`CLARITY`) exactly as it was on the site.

## When Alex sends a new build

1. Put the new `ginny.html` and `jerome.html` over the ones in `field-reports/`, straight from Alex, unchanged.
2. Run `apply.py` on them again (step 2 above). Running it twice on the same file gives the same file, so a second run never hurts.
3. If `apply.py` says the build is older than 8 Dec, or that it found none of the names to drop, stop and ask Alex: the build changed in a way this folder doesn't know.
4. Run `CHECKLIST.md` again, then push.

## How the step links behave

So you can tell a bug from the design:

- Every place a tester stops on has its own address, `?m=` for the moment and `?sub=` for a part of it. The opening (brief, home, plan questions) is the address with no `m`.
- A screen that plays by itself (a build, a test run, Pave making a change, the hand-over between two steps) never gets an address. The build decides which those are (`playsItself` in the build). So Back, Forward and a reload always land on something to press. A link that names one of those moments on purpose still opens it, for the facilitator.
- When the plan questions end, the opening's entry becomes "Agree on the app", with a copy on top. Back from "Agree on the app" stays there once, then leaves the prototype. It never goes back into the brief or the plan questions.
- The left edge arrow and the Left key never add an entry. When the step they go back to is the entry before, they go back through history, so Forward still works afterwards.
- A reload during the opening starts again at the brief card. That's the build's own behaviour: the opening keeps nothing between loads.

## Clarity

The snippet records each tester's session (clicks, scrolling, the page as they saw it) to Microsoft's Clarity service, tagged with the tester code from `?tester=`. It is unchanged from the site. Worth knowing when a session uses real names or real data.
