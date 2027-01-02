# HomeGym

A home gym training app (web app, installed from GitHub Pages). Read `docs/brief.md` first: it holds the decisions, rules, design direction and build order.

## Working rules
- Never use em dashes, in replies, code, copy or commits.
- Check work before reporting it. Say plainly what is unclear or untested.
- Be impartial. No cheerleading.
- Ask before choosing anything the brief leaves open that is costly to change.
- Design approval comes before building. The clickable prototype is step 1.
- This repository is public. Never commit personal details: no names, email addresses, health data or exported backups.
- Do not open a pull request unless asked.

## The existing app
- Lives at https://github.com/antsc84/my-workout-app and stays in daily use. Never change it from here. It is public, so it can be cloned read-only as a reference.
- `main` is the live 1.5.0. `suspension` (1.6.0) and `double-bells` are unmerged.
- Worth reading: `js/progression.js`, `js/program.js`, `js/mobility.js`, `js/csv.js` (backup format), `assets/mobility/*.svg` (drawing style), and on `suspension`, `js/suspension.js`.
- Both apps share one GitHub Pages origin, so they share browser storage. Every database, cache and localStorage name here starts with `homegym-`. The service worker must only delete caches starting with `homegym-`, and its scope is `/homegym/`.
- Never tell anyone to delete either app from the home screen as a fix: it can erase their data.

## Lessons from the existing app
- Countdowns are 10 seconds at most.
- Saturday, including its mobility, is optional.
- Pop-ups are centred and match each other. The update pop-up has no "Later".
- Anything that erases data needs an extra confirmation.
- Done, skipped and upcoming sessions use one consistent layout, wherever they are opened from.
- Check light, dark, 320 px wide and large text for every screen.
