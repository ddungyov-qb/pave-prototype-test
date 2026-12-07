# Pave prototype (moderated test)

Static build of a mock-data prototype for an internal usability test. Temporary: this repository will be deleted after testing.

## Step links and arrows

Every step of each prototype has its own address, so the browser's Back and Forward move between steps and any step can be shared as a link:

- **Canvas**: `#/x/canvas-loop?test&at=<checkpoint>` (for example `at=c8b`). The address follows along as the story plays.
- **Guided**: `#/x/guided?test&step=<screen>` (`explain`, `website`, `tables`, `connections`, `workflow`, `workers`, `live`). The starting point rides along as `sol=<process id>`, or as `q=<text>&src=prompt|spreadsheet`.
- **Process map** (`field-reports/*.html`): `?m=<moment>` plus `&sub=<part>` for later parts of a moment. No `m` means the opening.

Hidden arrows: move the pointer to the left or right edge of the window and a round arrow fades in, labelled with the step it goes to. Left and Right on the keyboard do the same (Shift+Left and Shift+Right work inside text boxes too). The arrows come from `step-nav.js`, which is also inlined into each field-reports page.
