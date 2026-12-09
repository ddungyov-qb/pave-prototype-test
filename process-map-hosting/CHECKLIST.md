# Checklist before a test session

Run every check on both stories (`field-reports/ginny.html` and `field-reports/jerome.html`), served on localhost under the same `field-reports/` path as the live site, in Chrome at 1440 by 900 or larger. Use the mouse the way a tester does. A check passes only when its exit is met exactly. Write down pass or fail for each, per story.

"Something to press" means a button, an answer, a step or the request box that is visible and not covered. The edge arrows don't count.

## 1. A full click-through has no errors

Open the page with the DevTools console open. Click Begin, Send, one answer per plan question, then the green button on every screen (in a dialog, its main button) until the last screen.

**Exit:** zero red errors in the console from the brief to the last screen. The walk never waits more than 60 seconds on a screen with nothing to press.

## 2. Back and Forward always land on something to press

After check 1, press the browser's Back until the page leaves the prototype, then Forward until it stops moving.

**Exit:** every screen Back or Forward lands on has something to press. None of them is a build, a run or a change in progress. Back from "Agree on the app" stays on "Agree on the app" once and never shows the brief card or a plan question.

## 3. A reload always opens on something to press

Walk again. On each screen (the brief, the home, each plan question, every moment and every part of one, including while something builds or runs), reload once, then carry on from where the reload landed.

**Exit:** every reload opens on a screen with something to press, within 5 seconds. A reload in a moment that plays by itself opens on the screen just before it, where the button that starts it is. A reload during the opening (brief, home, plan questions) opens on the brief card: that's expected.

## 4. The edge arrows work on every screen

Move the pointer to the left and right edges of the window, midway down. On the brief, the home, each of the four plan questions, and every moment.

**Exit:** on every one of those screens the arrow appears with the name of the step it goes to, and a click moves one step that way. During the plan questions the right arrow answers or pages forward, the left arrow pages back. A click on the left arrow doesn't make the browser's history longer (`history.length` in the console stays the same).

## 5. Arrow keys on the home move the caret

Click Begin. While the request types itself in, and after, press plain Left and Right without clicking anything.

**Exit:** the page stays on the home, the request is not sent, and the caret moves in the request box. Shift+Left and Shift+Right still move a step, for the facilitator.

## 6. "Nothing planned yet" never sits beside a step

Answer the first plan question.

**Exit:** from the moment the first step shows under "Your steps", "Nothing planned yet" is not visible anywhere, through the last plan question.

## 7. The names agree

Read the brief card, the home's title, and one email in the story (the first report email, moment 9 or later).

**Exit, if NAMES is "keep":** the brief's name, the home's title and the email all say Ginny (or Jerome). **Exit, if NAMES is "drop":** none of the three says Ginny or Jerome, and the brief's title is the role.

## 8. Clarity is as before

**Exit:** on localhost, no request to `clarity.ms` in the Network tab. On the live site, one script request to `www.clarity.ms/tag/zpunf8h5su`.

## 9. apply.py gives the same file twice

Run `apply.py` on both files twice and compare (`shasum field-reports/*.html` after each run).

**Exit:** the two runs print the same hashes.

## 10. The live copy is the new one

Ten minutes after the push, open the live page and hard reload.

**Exit:** the brief card matches check 7 and `writeUrl` is defined in the console (`typeof writeUrl === 'function'`).
