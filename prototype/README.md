# HomeGym clickable prototype

Design only. Nothing is saved, there is no service worker and no plan engine. All names of days, weights and results are sample data.

Open `index.html` through any local web server (the drawings are loaded with `fetch`, so opening the file directly will not work).

- Tap the menu (top right), then "Screens to review", for every screen and for the text size control.
- `#workout`, `#swap`, `#build`, `#make`, `#equipment`, `#library`, `#exercise`, `#plan`, `#progress`, `#lift`, `#menu`, `#backup`, `#finished`, `#block` and `#setup` at the end of the address open a screen directly.

## Design decisions
**Type.** The system font. On iPhone the base size follows the phone's text size setting. Text styles follow Apple's scale: large title 34, title 28 and 22, body 17, secondary 15, small 13. Titles grow more slowly than body text, as they do on iPhone. The workout numbers are the largest thing on any screen.

**Spacing.** Steps of 4. Side margin 20 (16 on narrow phones). Rows and buttons are at least 44 high, main buttons 52.

**Colour.** iPhone system greys, plus one accent for the main action, selection and progress. Status is never shown by colour alone. Red is for destructive actions only. The drawings keep their own colours.

**Workout flow.** Warm-ups, stretches and strength holds run and move on by themselves, with 5 to 10 seconds to get ready. Reps are always logged by hand. Timers wait while a menu is open. It can be turned off.

**Navigation.** Three tabs: Today, Plan, Progress. One menu in the same corner of each tab slides in from the right and holds exercises, equipment, goals, sounds, appearance and backup. The + on Today is for extra sessions. The "..." button only changes what is on screen. Detail slides in from the right, and swiping from the left edge goes back. Picking and swapping happen in sheets. Workout and first-time setup are full screen. Questions are centred pop-ups that all match.

## Files
- `css/app.css`: tokens first, then components
- `js/data.js`: sample exercises, week, equipment
- `js/pick.js`: chooses exercises from the ticked equipment. Main lifts stay the same, smaller ones change
- `js/paths.js`: what each exercise leads to, and the 3, 6 and 12 month estimate
- `js/progress.js`: Progress, next steps, being stuck, retests
- `js/plan.js`: any week, the year ahead, pausing, shorter sessions
- `js/ui.js`: navigation, sheets, pop-ups, shared parts
- `js/today.js`, `workout.js`, `build.js`, `gear.js`, `library.js`, `block.js`, `setup.js`: the screens
- `drawings/`: 16 from the current app, plus `goblet-squat`, `kettlebell-swing` and `suspension-row`, which are new and waiting for approval
