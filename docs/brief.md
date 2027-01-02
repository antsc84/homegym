# HomeGym: product brief

A new, separate app. The current Workout Tracker stays live and unchanged.

## 1. The idea
One app that plans and guides all home training: strength, VO2 max, endurance and mobility. You tell it what equipment you own. It builds sessions you can do, swaps what you do not like, and moves you on only when you have earned it.

**The gap:** the logging apps (Hevy, Strong) are strength-first. Fitbod plans around equipment, but reviewers still call it primarily a strength app. Mobility and intervals are side features. Here all four are equal.

## Decisions made (30 December 2026)
1. **For the owner and family only.** Installed from GitHub Pages like the current app. Web app. No accounts.
2. **Each person uses their own phone with their own plan.** Setup asks three things: who it is for, the goal, and days, session length and equipment. Levels start easy and follow what is logged, or come from the current app's backup.
3. **Adults and teenagers.** Teen setup: technique first, lighter loads, no max-effort tests, no body weight or waist tracking. Ask only "adult or teen", never a date of birth.
4. **A set plan, plus "Make me a session"** for days that do not go to plan (time available, equipment, focus).
5. **Equipment owned:** kettlebells 8, 10, 12, 16, 20 kg (one each), pull-up bar, full set of assistance bands, resistance bands, fabric mini bands, suspension trainer, bench, slant board, rower, air bike, foam roller, Swiss ball, skipping rope. Write and check exercises for these first.
6. **Bring everything over:** import the current app's CSV backup. History, weights, levels and retests carry across, and the 12-week program becomes a plan that picks up at the current week. The live app is version 1.5.0; also accept files from the unmerged `suspension` branch.
7. **Workout screen: one exercise at a time**, with the full list a swipe away.
8. **Every new block starts with a choice:** balanced, strength first, VO2 max and endurance first, or rotating focus. Show how the last block went first.
9. **Demos: drawings plus a video link.** Same style as the 16 mobility drawings (near side, far side, props, red arrows; light and dark). Drawn in batches, each batch checked by the owner. No third-party photos.
10. **Name:** HomeGym (working name). Repository `homegym`. Keep the display name in one place so it is easy to change. Storage names start with `homegym-`.
11. **Progress before variety.** Main lifts stay the same for the whole block. Only the smaller exercises change.
12. **Every exercise leads somewhere:** more reps, then more weight, then a harder version. At the top of what the equipment allows, the app suggests the next exercise (for example goblet squat, then split squat, then Bulgarian split squat). The person decides when to change.
13. **Estimates at 3, 6 and 12 months,** if training continues as it has. Shown as a range, slowing over time, labelled as an estimate, and with what is possible on the equipment owned. Not shown before four weeks of results, or for teenagers.
14. **Built for years:** any past or future week can be opened, a year of blocks is suggested, the plan can be paused, three misses at one level offers a choice, and every session counts, planned or not.
15. **Workouts run themselves.** Warm-ups, stretches and holds count down and move on. After the last set, the next exercise follows within 10 seconds unless the person taps Wait. Sets of reps are always logged by hand. Back, Pause and Undo stay on screen, and it can be turned off.
16. **Three tabs and one menu.** Today, Plan and Progress. The menu is a full-width screen that slides in from the right with a back arrow, like every other screen. It holds exercises, equipment, goals, sounds, appearance, backup and import. The + on Today is for extra sessions only. The "..." button only changes what is on screen.
17. **One suggestion at a time,** after the workout and at the top of its section in Progress. Never on Today or in the middle of a workout.
18. **Never hidden:** Start, Undo, skipped sessions, and a backup reminder on Today when one is due. Skipped sessions and the backup reminder are outlined on Today. "Short on time?" is first in the session's "..." menu, which sits beside the session name and on the workout card on Today.

## 2. What the mainstream apps offer

| App | Worth taking | Worth avoiding |
|---|---|---|
| Hevy | Fast set logging; routine folders; replace, reorder and superset from one menu; rest timer per exercise; custom exercises | Free plan limits (4 routines, 7 custom exercises); social feed |
| Strong | Plain, quick logging | Reviewers report slow feature updates |
| Fitbod | Equipment profiles you switch between; plans that learn from edits | Early plans can feel generic; interval timers buried in settings; some users report losing access to history after cancelling |
| Ladder, Future, Caliber | A clear plan for today; demos and timer in one place | Depends on coaches and subscriptions |
| Apple Workout | Warm-up, repeating work/recovery and cooldown as one simple builder | No strength progression |

Most sources are store listings, vendor help pages and review blogs, so treat opinions as indicative. These apps were not used hands-on.

## 3. Rules kept from the current app
1. The app opens on this week. Today is obvious.
2. Tap any day to see it. Done, skipped and upcoming look the same.
3. Hit every set: move up one step. Miss, or call it a grind: repeat. It never steps back by itself.
4. Lighter weeks: half the sets, no progression.
5. A swap keeps each exercise's own history.
6. A planned session that is not finished by midnight is skipped automatically. There is no separate "missed" state. It can still be done today or moved, without guilt. The original day stays marked as skipped. A session still running at midnight can be finished and counts for the day it began. Optional sessions, rest days and a paused plan are never skipped this way. Doing it today takes the place of today's workout, which then moves to another day or is left out that week. One tap on the notice opens that choice. With two or more skipped in a week, one reminder opens a suggested plan for the days left: one each of strength, intervals and endurance first, then a second strength workout when a free day has no strength before or after it, hard days apart where there is room, no doubling up, and every day open to change. What does not fit stays skipped and does not carry into the next week. After a week with fewer than half of the planned sessions done, the app offers to repeat it, which moves the rest of the block back a week. Moving on is always the other choice.
7. Guided player for anything timed.
8. Works offline. Your data is yours: free export and import.
9. Anything destructive needs a typed confirmation.

## 4. Main features
**Equipment.** Searchable, grouped list with weights owned and "I have two":
- Free weights: kettlebells, dumbbells (fixed, adjustable), barbell, EZ bar, trap bar, plates, medicine ball, slam ball, sandbag, weight vest
- Rigs and benches: rack, flat and adjustable bench, pull-up bar, dip bars, landmine, cable machine
- Bodyweight and portable: suspension trainer, rings, bands (long, loop), ab wheel, parallettes, sliders, plyo box, step
- Cardio: rower, air bike, spin bike, treadmill, ski erg, elliptical, skipping rope, sled, outdoor run, walk, ride
- Mobility: mat, slant board, foam roller, massage ball, yoga blocks, strap, exercise ball
- Locations, e.g. Home, Travel, Gym. Switching one re-checks every planned session.

**Exercise library.** Each exercise has: movement pattern, muscles, equipment needed, difficulty, how it is measured, how it progresses, cue, demo, easier and harder versions.

**Swap.** Same pattern first, filtered to equipment owned. "This session" or "From now on". Can mark "never show me this".

**Build your own.** Start blank, from a template or from a past session. Blocks: warm-up, sets, superset, circuit, EMOM, intervals, steady cardio, mobility, cooldown. Every block follows the progression rules.

**Plan tab.** The current plan and what comes next at the top. Below it, one library with a switch between plans and workouts. Each side starts with a way to create one, then yours, then ready-made ones. Plans of your own start from an empty week, a copy of the current plan, or a library plan.

**Plan builder.** Choose a focus, days a week and minutes a session. It proposes a week, explains why in one line per day, and everything is editable.

**Balance.** One simple view of the week: strength, VO2 max, endurance, mobility.

**Progress.** Per exercise, plus retests (2 km row, dead hang, body measures, strength bests).

## 5. Planning rules
| Quality | Weekly default | Basis |
|---|---|---|
| Strength | 2 to 4 sessions; all patterns covered: squat, hinge, push, pull, carry, core | WHO: all major muscle groups, 2 or more days |
| Endurance | Build towards 150 min moderate, or the equivalent mix with vigorous | WHO: 150 to 300 min moderate, or 75 to 150 min vigorous |
| VO2 max | 1 session, optionally 2. Progress towards intervals of 2 min or more and 15+ min of hard work | Meta-analysis of 53 trials (2019). Sessions per week is a design choice, not a finding |
| Mobility | Warm-up before strength; a short finisher most days; one longer flow | Carried over from the current app |

- Strength and cardio in the same week is fine: a 2022 meta-analysis found no loss of muscle or maximal strength.
- Explosive work is the exception. Keep it at least 3 hours from cardio, or on another day.
- No hard intervals the day before heavy lower-body work (design choice).
- Lighter week about every fourth (design choice, from the current program).
- New exercises start easy. The first session finds the level.
- General fitness guidance, not medical advice. Pain has its own button: stop, swap, note it.

## 6. Design: Apple, not AI
**Under review.** The prototype now opens on a Combined design made from the parts picked from the concepts: capsule calendar line, a landscape for each workout, cards that open in place one at a time, three tabs and a round + button, and totals under the workout on Today. Swiping changes the day or week. Start is inside the workout, not on Today. Sessions are named by type and focus ("Strength, pull and carry"), not by letter (see `prototype/README.md`). It breaks some rules below on purpose: cards, pictures and a gradient on the + button. No swipe to start. The rules stand until the design is settled.

- System font, Dynamic Type sizes, system colours. One accent, used only for the main action and progress.
- Type and space make the hierarchy, not boxes. Grouped lists rather than a card around everything.
- One main action per screen. Secondary actions live in a menu or sheet.
- Three tabs: Today, Plan, Progress. Everything else sits behind one menu (decision 16).
- Sheets for picking and swapping; push for detail. Swipe back always works.
- Workout mode is its own full-screen space: current set, big numbers, nothing else.
- Motion explains a change, then stops. Respects Reduce Motion.
- Plain short words. No slogans, streak pressure, badges for everything, gradients, emoji, glow or decorative icons.
- Every screen designed in light, dark, largest text and smallest phone before it counts as done.
- Follow the Human Interface Guidelines. Do not copy Apple's artwork, icons or the Activity rings.

## 7. Technology
**Recommended: web app first, structured to be wrapped for the App Store later.** Same install method as now, no fees, and testable during the build.

| | Web app | Native iPhone app |
|---|---|---|
| Cost | None | 99 USD a year to share or use TestFlight |
| Needs | Safari | Xcode, normally on a Mac |
| Look | Close to Apple | Real system components |
| Lock-screen timer, Apple Health, Watch | No | Yes |
| Vibration on iPhone | Not dependable | Yes |

TypeScript, a small component framework, IndexedDB. Program logic separate from the screens, so it can move to a native app.

**Safety next to the current app:** a second GitHub Pages site on the same account shares browser storage with the first. The new app must use its own database name and cache prefix, never `workout-tracker` or `workout-`, and must only touch its own.

## 8. Content
- [free-exercise-db](https://github.com/yuhonas/free-exercise-db): 897 exercises. The text is public domain.
- **Do not use its photos.** Its own README says not to assume they are public domain.
- It is thin where this app is strong: 5 suspension exercises, nothing named cossack, pigeon or couch stretch. The current app's mobility and suspension moves fill part of that.
- Start with about 150 well-checked exercises, not 897 unchecked ones.
- Drawings: extend the existing 16-drawing style, one or two positions per move. Draw the owned-equipment exercises first. An exercise without an approved drawing shows its cue and video link only.
- Video: search link, or your own saved link.

## 9. Build order
1. **Design first:** clickable prototype of Today, workout mode, swap and the builder. Approve before building.
2. **Core:** equipment, library, logging, progression, history, import from the current app.
3. **Build your own** and swaps.
4. **Plan builder** and weekly balance.
5. **Guided cardio, intervals and mobility.**
6. **Progress and retests.** Then decide on the App Store.

The current app stays in daily use until the new one has handled a full training week.

## 10. Not in the first version
Social feed, calorie tracking, AI chat coach, accounts and sync, Watch app.

## Sources
[Fitbod on the App Store](https://apps.apple.com/us/app/fitbod-gym-fitness-planner/id1041517543) · [TechRadar on Fitbod](https://www.techradar.com/health-fitness/fitbod-app-review) · [Indie Hackers on Fitbod](https://www.indiehackers.com/post/fitbod-app-review-2026-honest-take-after-real-testing-45d5f07a1b) · [Hevy features guide](https://help.hevyapp.com/hc/en-us/articles/33106320824727-Everything-You-Need-to-Know-About-the-Hevy-App-2026-Features-Guide) · [Hevy custom exercises](https://help.hevyapp.com/hc/en-us/articles/34264544382615-How-to-Create-Edit-and-Duplicate-Custom-Exercises-in-Hevy) · [Unstar app ranking](https://unstar.app/blog/strava-strong-fitbod-nike-run-club-peloton-apple-fitness-workout-apps-ranked-2026) · [Ladder](https://apps.apple.com/us/app/-/id1502936453) · [Apple custom workouts](https://support.apple.com/guide/iphone/customize-a-workout-iphbcd56be45/ios) · [Apple tab bar guidance](https://developer.apple.com/design/human-interface-guidelines/tab-bars.md) · [WHO guidelines](https://bjsm.bmj.com/content/54/24/1451) · [HIIT meta-analysis 2019](https://pubmed.ncbi.nlm.nih.gov/30733142/) · [Concurrent training 2022](https://link.springer.com/article/10.1007/s40279-021-01587-7) · [Apple Developer Program](https://developer.apple.com/programs/)
