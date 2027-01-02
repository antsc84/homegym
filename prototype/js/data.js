// Sample data for the prototype. Everything here is made up; nothing is read from or saved to the phone.
export const APP = 'HomeGym';

/* ---------- equipment ---------- */
export const CATALOG = [
  ['Free weights', [['kb', 'Kettlebells'], ['db', 'Dumbbells'], ['adb', 'Adjustable dumbbells'], ['bb', 'Barbell'], ['ez', 'EZ bar'], ['trap', 'Trap bar'], ['plates', 'Plates'], ['medball', 'Medicine ball'], ['slam', 'Slam ball'], ['sandbag', 'Sandbag'], ['vest', 'Weight vest']]],
  ['Rigs and benches', [['bar', 'Pull-up bar'], ['bench', 'Bench'], ['abench', 'Adjustable bench'], ['rack', 'Rack'], ['dip', 'Dip bars'], ['landmine', 'Landmine'], ['cable', 'Cable machine']]],
  ['Bodyweight and portable', [['assist', 'Assistance bands'], ['band', 'Resistance bands'], ['mini', 'Fabric mini bands'], ['sus', 'Suspension trainer'], ['rings', 'Rings'], ['abwheel', 'Ab wheel'], ['parallettes', 'Parallettes'], ['sliders', 'Sliders'], ['plyo', 'Plyo box'], ['stepbox', 'Step']]],
  ['Cardio', [['rower', 'Rower'], ['bike', 'Air bike'], ['rope', 'Skipping rope'], ['spin', 'Spin bike'], ['tread', 'Treadmill'], ['ski', 'Ski erg'], ['ellip', 'Elliptical'], ['sled', 'Sled'], ['out', 'Outdoor run, walk or ride']]],
  ['Mobility', [['slant', 'Slant board'], ['roller', 'Foam roller'], ['ball', 'Swiss ball'], ['mat', 'Mat'], ['mball', 'Massage ball'], ['blocks', 'Yoga blocks'], ['strap', 'Strap']]],
];
export const EQ = Object.fromEntries(CATALOG.flatMap(([, l]) => l));
export const EQ_NOTE = { assist: 'Five strengths', band: 'Long and loop', bench: 'Flat' };
/** Equipment one exercise needs, in words. "a|b" shows the one you have. */
export const eqText = (e, kit = []) => (e.eq.length ? e.eq.map((q) => { const l = q.split('|'); const k = l.find((x) => kit.includes(x)) || l[0]; return EQ1[k] || EQ[k]; }).join(', ') : 'No equipment');
/** Short names for one piece of kit, used in lists of exercises. */
export const EQ1 = { kb: 'Kettlebell', assist: 'Assistance band', band: 'Resistance band', mini: 'Mini band', out: 'Outdoors', db: 'Dumbbells', adb: 'Dumbbells' };
export const KB_SIZES = [4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32];
export const LOCATIONS = {
  Home: ['kb', 'bar', 'bench', 'assist', 'band', 'mini', 'sus', 'rower', 'bike', 'rope', 'slant', 'roller', 'ball'],
  Travel: ['band', 'mini', 'sus', 'rope', 'out'],
  Gym: ['kb', 'db', 'bb', 'plates', 'rack', 'abench', 'cable', 'bar', 'rower', 'tread', 'mat'],
};
export const BELLS = { 8: 1, 10: 1, 12: 1, 16: 1, 20: 1 };

/* ---------- exercises ---------- */
export const PATTERNS = ['Squat', 'Hinge', 'Push', 'Pull', 'Carry', 'Core', 'Cardio', 'Mobility'];
const X = {};
const add = (id, name, pattern, sub, eq, level, muscles, prog, cue, more = {}) => { X[id] = { id, name, pattern, sub, eq, level, muscles, prog, cue, unit: 'reps', sets: 3, n: 8, ...more }; };
const BELL_REPS = (a, b) => `One more rep each time, ${a} to ${b}. Then the next kettlebell.`;
const REPS = 'One more rep each time, then the harder version.';

add('goblet', 'Goblet squat', 'Squat', 'Two legs', ['kb'], 'Beginner', 'Thighs, glutes', BELL_REPS(8, 10), 'Hold the bell at your chest. Sit between your heels, elbows inside your knees.', { fig: 'goblet-squat', kg: 20, n: 10, easier: 'sussquat', harder: 'cossack', search: 'goblet squat form' });
add('sussquat', 'Suspension-assisted squat', 'Squat', 'Two legs', ['sus'], 'Beginner', 'Thighs, glutes', REPS, 'Hold the handles, sit down between your heels, chest up.', { harder: 'goblet' });
add('minisquat', 'Mini band squat', 'Squat', 'Two legs', ['mini'], 'Beginner', 'Thighs, glutes', REPS, 'Band above your knees. Push out against it all the way down.', { n: 12, harder: 'goblet' });
add('split', 'Split squat', 'Squat', 'One leg', [], 'Beginner', 'Thighs, glutes', REPS, 'Long stance. Drop the back knee straight down.', { side: 1 });
add('cossack', 'Cossack squat', 'Squat', 'Side to side', [], 'Intermediate', 'Inner thighs, glutes', 'Five levels, from weight shifts to holding a light kettlebell.', 'Shift to one side, other leg straight. Heel stays down.', { side: 1, n: 5, easier: 'suscossack' });
add('suscossack', 'Suspension-assisted Cossack', 'Squat', 'Side to side', ['sus'], 'Beginner', 'Inner thighs, glutes', REPS, 'Hold the handles lightly. Use them for balance only.', { side: 1, n: 5, harder: 'cossack' });
add('deadlift', 'Kettlebell deadlift', 'Hinge', 'Two legs', ['kb'], 'Beginner', 'Hamstrings, glutes, back', BELL_REPS(8, 10), 'Bell between your feet. Push the hips back, flat back, stand tall.', { kg: 20, n: 10, harder: 'swing' });
add('swing', 'Kettlebell swing', 'Hinge', 'Explosive', ['kb'], 'Intermediate', 'Glutes, hamstrings, grip', '15 reps, then 20. Then the next kettlebell.', 'Hinge, do not squat. Snap your hips and let the bell float to chest height.', { fig: 'kettlebell-swing', kg: 20, sets: 5, n: 15, easier: 'deadlift', search: 'kettlebell swing form' });
add('slrdl', 'Single-leg deadlift', 'Hinge', 'One leg', ['kb'], 'Intermediate', 'Hamstrings, glutes, balance', BELL_REPS(6, 8), 'Hips level. Reach the back leg long as you tip forward.', { side: 1, n: 6, kg: 10, easier: 'deadlift' });
add('ballcurl', 'Swiss ball leg curl', 'Hinge', 'Two legs', ['ball'], 'Intermediate', 'Hamstrings, glutes', REPS, 'Hips up. Roll the ball in with your heels, then slowly out.', { easier: 'bridge' });
add('bridge', 'Mini band glute bridge', 'Hinge', 'Two legs', ['mini'], 'Beginner', 'Glutes', REPS, 'Push through your heels. Ribs down, pause at the top.', { n: 12, harder: 'ballcurl' });
add('press', '1-arm kettlebell press', 'Push', 'Overhead', ['kb'], 'Intermediate', 'Shoulders, triceps', BELL_REPS(6, 8), 'Squeeze your glutes. Press up without leaning.', { side: 1, n: 6, kg: 16, easier: 'halfkneel' });
add('halfkneel', 'Half-kneeling press', 'Push', 'Overhead', ['kb'], 'Beginner', 'Shoulders, core', BELL_REPS(6, 8), 'One knee down. Ribs down, press past your ear.', { side: 1, n: 6, kg: 10, harder: 'press' });
add('bandpress', 'Band overhead press', 'Push', 'Overhead', ['band'], 'Beginner', 'Shoulders, triceps', REPS, 'Stand on the band. Press up without leaning back.', { n: 10, harder: 'press' });
add('floorpress', 'Kettlebell floor press', 'Push', 'Horizontal', ['kb'], 'Beginner', 'Chest, triceps', BELL_REPS(8, 10), 'Upper arm touches the floor, pause, press.', { side: 1, kg: 12 });
add('pushup', 'Push-up', 'Push', 'Horizontal', [], 'Beginner', 'Chest, triceps, core', REPS, 'One straight line, head to heels. Elbows about 45 degrees.', { easier: 'incline', harder: 'suspush' });
add('incline', 'Bench push-up', 'Push', 'Horizontal', ['bench|abench'], 'Beginner', 'Chest, triceps', REPS, 'Hands on the bench, body straight, chest to the edge.', { harder: 'pushup' });
add('suspush', 'Suspension push-up', 'Push', 'Horizontal', ['sus'], 'Advanced', 'Chest, triceps, core', REPS, 'Feet in the straps. Do not let your hips sag.', { easier: 'pushup' });
add('row', '1-arm row', 'Pull', 'Row', ['kb', 'bench|abench'], 'Beginner', 'Upper back, biceps', BELL_REPS(8, 10), 'Hand on the bench, back flat. Pull your elbow to your hip.', { side: 1, kg: 20, easier: 'susrow', harder: 'susrow1' });
add('susrow', 'Suspension row', 'Pull', 'Row', ['sus'], 'Beginner', 'Upper back, biceps', 'More reps, 8 to 12. Then walk your feet forward one mark.', 'Body straight like a plank. Pull your chest to your hands.', { fig: 'suspension-row', harder: 'susrow1', search: 'suspension trainer row form' });
add('susrow1', 'Single-arm suspension row', 'Pull', 'Row', ['sus'], 'Advanced', 'Upper back, core', 'More reps, 5 to 8. Then walk your feet forward one mark.', 'Do not let your body twist. Reach the free hand to the anchor.', { side: 1, n: 5, easier: 'susrow' });
add('bandrow', 'Seated band row', 'Pull', 'Row', ['band'], 'Beginner', 'Upper back, biceps', 'More reps, 10 to 15. Then a stronger band.', 'Sit tall. Pull to your ribs and pause.', { n: 10, harder: 'row' });
add('dbrow', 'Barbell row', 'Pull', 'Row', ['bb', 'plates'], 'Intermediate', 'Upper back, biceps', REPS, 'Hinge and hold still. Pull to your waist.');
add('facepull', 'Suspension face pull', 'Pull', 'Upper back', ['sus'], 'Beginner', 'Rear shoulders, upper back', REPS, 'Pull your hands beside your ears, elbows high.', { sets: 2, n: 10 });
add('hang', 'Dead hang', 'Pull', 'Vertical', ['bar'], 'Beginner', 'Grip, shoulders', 'Beat your last best by a few seconds.', 'Shoulders active, legs still. Breathe.', { unit: 'sec', n: 45 });
add('scap', 'Scap pulls', 'Pull', 'Vertical', ['bar'], 'Beginner', 'Lower traps, lats', 'One more rep each time, 5 to 10.', 'Arms straight. Pull your shoulders down, then let them rise.', { n: 9 });
add('negs', 'Pull-up negatives', 'Pull', 'Vertical', ['bar'], 'Intermediate', 'Lats, biceps', '3 to 5 reps, first 5 seconds down, then 8.', 'Step up to the top. Lower as slowly as you can control.', { n: 4, easier: 'bandpu' });
add('bandpu', 'Band-assisted pull-up', 'Pull', 'Vertical', ['bar', 'assist'], 'Intermediate', 'Lats, biceps', '3 to 5 reps, then a lighter band.', 'Full hang at the bottom, chin over the bar.', { n: 4, harder: 'negs' });
add('latpull', 'Band pull-down', 'Pull', 'Vertical', ['band', 'bar'], 'Beginner', 'Lats, biceps', REPS, 'Kneel under the bar. Pull your elbows to your ribs.', { n: 10, harder: 'bandpu' });
add('carry', 'Suitcase carry', 'Carry', 'One side', ['kb'], 'Beginner', 'Grip, side core', '30, 40, then 50 metres. Then the next kettlebell.', 'Walk tall. Do not lean towards the bell.', { side: 1, unit: 'm', n: 40, kg: 20 });
add('rack', 'Rack carry', 'Carry', 'One side', ['kb'], 'Intermediate', 'Core, upper back', '30, 40, then 50 metres. Then the next kettlebell.', 'Bell at your shoulder, elbow in, ribs down.', { side: 1, unit: 'm', n: 30, kg: 12, easier: 'carry' });
add('fallout', 'Suspension fallout', 'Core', 'Front', ['sus'], 'Intermediate', 'Abs, shoulders', REPS, 'Arms straight, reach forward slowly, ribs down.', { n: 6, easier: 'rollout' });
add('rollout', 'Swiss ball rollout', 'Core', 'Front', ['ball'], 'Beginner', 'Abs, shoulders', REPS, 'Forearms on the ball. Roll out until your back wants to arch, then stop.', { harder: 'fallout' });
add('sideplank', 'Side plank', 'Core', 'Side', [], 'Beginner', 'Side core', 'Five more seconds each time, to 45.', 'Elbow under your shoulder, hips high.', { side: 1, unit: 'sec', sets: 2, n: 25 });
add('pallof', 'Band press-out', 'Core', 'Anti-twist', ['band'], 'Beginner', 'Deep core', REPS, 'Stand side on to the band. Press out and do not let it turn you.', { side: 1, n: 10 });
add('complex', 'Kettlebell complex', 'Hinge', 'Whole body', ['kb'], 'Advanced', 'Whole body', 'One more round each time, 4 to 6. Then the next kettlebell.', '5 cleans, 5 front squats, 5 presses, 5 rows. Then the other side.', { side: 1, unit: 'rounds', sets: 1, n: 5, kg: 12 });
add('emom', 'Swings every minute', 'Hinge', 'Explosive', ['kb'], 'Intermediate', 'Glutes, lungs', '10, 12, then 15 swings a minute. Then the next kettlebell.', 'Start a set at the top of each minute. Rest with what is left.', { fig: 'kettlebell-swing', unit: 'min', sets: 1, n: 10, kg: 20 });
add('rowint', 'Rower intervals', 'Cardio', 'VO2 max', ['rower'], 'Intermediate', 'Heart, legs, back', 'Longer efforts every four weeks: 20 seconds, 1 minute, 4 minutes.', 'Push with your legs first. Hard means you cannot talk.', { unit: 'min', sets: 1, n: 16 });
add('bikeint', 'Air bike intervals', 'Cardio', 'VO2 max', ['bike'], 'Intermediate', 'Heart, legs', 'Longer efforts every four weeks.', 'Drive with arms and legs together.', { unit: 'min', sets: 1, n: 10 });
add('ropeint', 'Skipping intervals', 'Cardio', 'VO2 max', ['rope'], 'Intermediate', 'Heart, calves', 'More rounds, then longer ones.', 'Small jumps, wrists do the work.', { unit: 'min', sets: 1, n: 10 });
add('easyrow', 'Easy row', 'Cardio', 'Endurance', ['rower'], 'Beginner', 'Heart, legs, back', 'Two more minutes a week.', 'You should be able to hold a conversation.', { unit: 'min', sets: 1, n: 20 });
add('easybike', 'Easy air bike', 'Cardio', 'Endurance', ['bike'], 'Beginner', 'Heart, legs', 'Two more minutes a week.', 'You should be able to hold a conversation.', { unit: 'min', sets: 1, n: 20 });
add('walk', 'Walk', 'Cardio', 'Endurance', [], 'Beginner', 'Heart, legs', 'Build towards 30 minutes or more.', 'Brisk, but easy to talk.', { unit: 'min', sets: 1, n: 30 });

/* Rack, barbell, dumbbell, cable and other gym equipment.
   "a|b" in the equipment list means either will do. load: smallest weight change in kg. main: a big lift that goes first. acc: a smaller one that goes last. */
const BB = { load: 2.5, kg: 20, n: 6 }; const DB = { load: 2, kg: 8 }; const CB = { load: 2.5, kg: 10, n: 10 };
const UP = 'One more rep each time, 8 to 12. Then the next weight up.'; const UPB = 'One more rep each time, 5 to 8. Then add 2.5 kg.';
const db = 'db|adb'; const flat = 'bench|abench';
add('bbsquat', 'Barbell back squat', 'Squat', 'Two legs', ['bb', 'plates', 'rack'], 'Intermediate', 'Thighs, glutes, back', UPB, 'Set the safety bars first. Brace, sit down between your hips, drive up.', { ...BB, main: 1, easier: 'goblet', harder: 'frontsquat' });
add('frontsquat', 'Barbell front squat', 'Squat', 'Two legs', ['bb', 'plates', 'rack'], 'Advanced', 'Thighs, upper back', UPB, 'Set the safety bars first. Elbows high, chest tall all the way down.', { ...BB, main: 1, easier: 'bbsquat' });
add('dbsquat', 'Dumbbell goblet squat', 'Squat', 'Two legs', [db], 'Beginner', 'Thighs, glutes', UP, 'Hold one dumbbell upright at your chest. Sit between your heels.', { ...DB, harder: 'bulgarian' });
add('bulgarian', 'Dumbbell rear-foot-raised split squat', 'Squat', 'One leg', [db, flat], 'Intermediate', 'Thighs, glutes', UP, 'Back foot on the bench. Drop straight down, front heel stays flat.', { ...DB, side: 1, main: 1, easier: 'split' });
add('stepup', 'Dumbbell step-up', 'Squat', 'One leg', [db, 'plyo|stepbox|bench'], 'Beginner', 'Thighs, glutes', UP, 'Whole foot on the box. Push through it, do not spring off the back leg.', { ...DB, side: 1 });
add('bagsquat', 'Sandbag bear-hug squat', 'Squat', 'Two legs', ['sandbag'], 'Intermediate', 'Thighs, glutes, back', REPS, 'Hug the bag high on your chest. Stay tall.', { main: 1 });
add('landsquat', 'Landmine squat', 'Squat', 'Two legs', ['landmine', 'bb', 'plates'], 'Beginner', 'Thighs, glutes', UPB, 'Hold the end of the bar at your chest. Sit back and down.', { ...BB, n: 8, main: 1 });
add('bbdead', 'Barbell deadlift', 'Hinge', 'Two legs', ['bb', 'plates'], 'Intermediate', 'Hamstrings, glutes, back', UPB, 'Bar over mid-foot. Take the slack out, push the floor away.', { ...BB, kg: 40, n: 5, main: 1, easier: 'rdl' });
add('trapdead', 'Trap bar deadlift', 'Hinge', 'Two legs', ['trap', 'plates'], 'Beginner', 'Thighs, glutes, back', UPB, 'Stand in the middle. Chest up, push the floor away.', { ...BB, kg: 40, main: 1 });
add('rdl', 'Barbell Romanian deadlift', 'Hinge', 'Two legs', ['bb', 'plates'], 'Intermediate', 'Hamstrings, glutes', UPB, 'Soft knees. Slide the bar down your thighs until your hamstrings stop you.', { ...BB, n: 8, main: 1 });
add('thrust', 'Barbell hip thrust', 'Hinge', 'Two legs', ['bb', 'plates', flat], 'Beginner', 'Glutes', UPB, 'Shoulders on the bench, pad on the bar. Drive up, chin tucked.', { ...BB, n: 8, main: 1 });
add('dbrdl', 'Dumbbell Romanian deadlift', 'Hinge', 'Two legs', [db], 'Beginner', 'Hamstrings, glutes', UP, 'Soft knees, flat back. Push your hips back, weights close to your legs.', { ...DB, kg: 12, harder: 'rdl' });
add('pullthrough', 'Cable pull-through', 'Hinge', 'Two legs', ['cable'], 'Beginner', 'Glutes, hamstrings', UP, 'Face away from the low pulley. Hips back, then stand tall.', { ...CB });
add('slamball', 'Slam ball slam', 'Hinge', 'Explosive', ['slam'], 'Beginner', 'Whole body', REPS, 'Reach tall, then throw it down through the floor.', { n: 8 });
add('slidecurl', 'Slider leg curl', 'Hinge', 'Two legs', ['sliders'], 'Intermediate', 'Hamstrings', REPS, 'Hips up. Slide your heels in, then slowly out.', { acc: 1 });
add('bbbench', 'Barbell bench press', 'Push', 'Horizontal', ['bb', 'plates', 'rack', flat], 'Intermediate', 'Chest, triceps, shoulders', UPB, 'Set the safety bars at chest height. Feet planted, bar to mid-chest, press.', { ...BB, main: 1, easier: 'dbbench' });
add('incbench', 'Incline barbell press', 'Push', 'Horizontal', ['bb', 'plates', 'rack', 'abench'], 'Intermediate', 'Upper chest, shoulders', UPB, 'Low incline, safety bars set. Bar to your upper chest.', { ...BB, main: 1 });
add('dbbench', 'Dumbbell bench press', 'Push', 'Horizontal', [db, flat], 'Beginner', 'Chest, triceps', UP, 'Lower until your elbows are level with the bench, then press together.', { ...DB, main: 1, harder: 'bbbench' });
add('dbincline', 'Incline dumbbell press', 'Push', 'Horizontal', [db, 'abench'], 'Beginner', 'Upper chest, shoulders', UP, 'Low incline. Press up and slightly in.', { ...DB, main: 1 });
add('dip', 'Dip', 'Push', 'Horizontal', ['dip'], 'Advanced', 'Chest, triceps', REPS, 'Lean forward a little. Stop when your shoulders reach elbow height.', { n: 5, main: 1 });
add('ringpush', 'Ring push-up', 'Push', 'Horizontal', ['rings'], 'Intermediate', 'Chest, triceps, core', REPS, 'Keep the rings close. Turn your hands out at the top.', { easier: 'pushup' });
add('parapush', 'Parallette push-up', 'Push', 'Horizontal', ['parallettes'], 'Intermediate', 'Chest, triceps', REPS, 'Straight body. Lower your chest between your hands.', { easier: 'pushup' });
add('vestpush', 'Weighted vest push-up', 'Push', 'Horizontal', ['vest'], 'Intermediate', 'Chest, triceps, core', REPS, 'Vest snug. One straight line, head to heels.', { easier: 'pushup' });
add('fly', 'Cable chest fly', 'Push', 'Chest', ['cable'], 'Beginner', 'Chest', UP, 'Soft elbows. Bring your hands together in a wide arc.', { ...CB, kg: 5, acc: 1 });
add('ohp', 'Barbell overhead press', 'Push', 'Overhead', ['bb', 'plates', 'rack'], 'Intermediate', 'Shoulders, triceps', UPB, 'Squeeze your glutes. Move your head back, press, then stand under the bar.', { ...BB, n: 5, main: 1, easier: 'dbpress' });
add('dbpress', 'Dumbbell shoulder press', 'Push', 'Overhead', [db], 'Beginner', 'Shoulders, triceps', UP, 'Ribs down. Press up without leaning back.', { ...DB, harder: 'ohp' });
add('landpress', 'Landmine press', 'Push', 'Overhead', ['landmine', 'bb'], 'Beginner', 'Shoulders, upper chest', UPB, 'Lean in slightly. Press the bar up and forward.', { ...BB, side: 1, n: 8 });
add('lateral', 'Dumbbell lateral raise', 'Push', 'Shoulders', [db], 'Beginner', 'Side shoulders', UP, 'Lead with your elbows. Stop at shoulder height.', { ...DB, kg: 4, n: 10, acc: 1 });
add('cablelat', 'Cable lateral raise', 'Push', 'Shoulders', ['cable'], 'Beginner', 'Side shoulders', UP, 'Cable behind you, low pulley. Lift to shoulder height.', { ...CB, kg: 2.5, side: 1, acc: 1 });
add('pushdown', 'Cable triceps pushdown', 'Push', 'Arms', ['cable'], 'Beginner', 'Triceps', UP, 'Elbows pinned to your sides. Straighten fully.', { ...CB, acc: 1 });
add('dbtri', 'Dumbbell overhead triceps extension', 'Push', 'Arms', [db], 'Beginner', 'Triceps', UP, 'One dumbbell in both hands. Lower it behind your head, elbows in.', { ...DB, n: 10, acc: 1 });
add('skull', 'EZ bar triceps extension', 'Push', 'Arms', ['ez', 'plates', flat], 'Intermediate', 'Triceps', UP, 'Lying down, lower the bar to just behind your head.', { load: 2.5, kg: 10, n: 10, acc: 1 });
add('dbr', 'Dumbbell row', 'Pull', 'Row', [db, flat], 'Beginner', 'Upper back, biceps', UP, 'Hand on the bench, back flat. Pull your elbow to your hip.', { ...DB, kg: 12, side: 1, main: 1 });
add('cablerow', 'Seated cable row', 'Pull', 'Row', ['cable'], 'Beginner', 'Upper back, biceps', UP, 'Sit tall. Pull to your waist, pause, let it back slowly.', { ...CB, kg: 20, main: 1 });
add('landrow', 'Landmine row', 'Pull', 'Row', ['landmine', 'bb', 'plates'], 'Intermediate', 'Upper back, biceps', UPB, 'Straddle the bar, back flat. Pull to your chest.', { ...BB, n: 8, main: 1 });
add('ringrow', 'Ring row', 'Pull', 'Row', ['rings'], 'Beginner', 'Upper back, biceps', REPS, 'Body straight. Pull the rings to your ribs.');
add('pulldown', 'Cable lat pulldown', 'Pull', 'Vertical', ['cable'], 'Beginner', 'Lats, biceps', UP, 'Lean back slightly. Pull the bar to your upper chest.', { ...CB, kg: 20, main: 1, harder: 'pullup' });
add('pullup', 'Pull-up', 'Pull', 'Vertical', ['bar'], 'Advanced', 'Lats, biceps', '3 to 8 reps, then add weight.', 'Full hang to chin over the bar. No swinging.', { n: 3, main: 1, easier: 'bandpu' });
add('cableface', 'Cable face pull', 'Pull', 'Upper back', ['cable'], 'Beginner', 'Rear shoulders, upper back', UP, 'Rope at face height. Pull beside your ears, elbows high.', { ...CB, acc: 1 });
add('revfly', 'Dumbbell reverse fly', 'Pull', 'Upper back', [db], 'Beginner', 'Rear shoulders, upper back', UP, 'Hinge forward. Open your arms wide, soft elbows.', { ...DB, kg: 4, n: 10, acc: 1 });
add('dbcurl', 'Dumbbell curl', 'Pull', 'Arms', [db], 'Beginner', 'Biceps', UP, 'Elbows still. Lower slower than you lift.', { ...DB, acc: 1 });
add('ezcurl', 'EZ bar curl', 'Pull', 'Arms', ['ez', 'plates'], 'Beginner', 'Biceps', UP, 'Elbows by your sides. No swinging.', { load: 2.5, kg: 10, acc: 1 });
add('cablecurl', 'Cable curl', 'Pull', 'Arms', ['cable'], 'Beginner', 'Biceps', UP, 'Low pulley. Elbows still, squeeze at the top.', { ...CB, acc: 1 });
add('bandcurl', 'Band curl', 'Pull', 'Arms', ['band'], 'Beginner', 'Biceps', REPS, 'Stand on the band. Elbows still.', { n: 12, acc: 1 });
add('farmer', 'Dumbbell farmer carry', 'Carry', 'Two sides', [db], 'Beginner', 'Grip, core, upper back', 'Further each time, then heavier.', 'Walk tall, short steps, shoulders down.', { ...DB, kg: 16, unit: 'm', n: 30 });
add('trapcarry', 'Trap bar carry', 'Carry', 'Two sides', ['trap', 'plates'], 'Intermediate', 'Grip, core, upper back', 'Further each time, then heavier.', 'Stand up tall first, then walk with short steps.', { load: 2.5, kg: 40, unit: 'm', n: 30 });
add('bagcarry', 'Sandbag carry', 'Carry', 'Front', ['sandbag'], 'Beginner', 'Core, upper back', 'Further each time.', 'Hug the bag high. Keep breathing.', { unit: 'm', n: 30 });
add('sledpush', 'Sled push', 'Carry', 'Push', ['sled'], 'Beginner', 'Legs, lungs', 'Further each time, then heavier.', 'Arms straight, lean in, drive the floor back.', { unit: 'm', n: 20 });
add('chop', 'Cable chop', 'Core', 'Anti-twist', ['cable'], 'Beginner', 'Side core', UP, 'Turn from your ribs, hips still. Pull high to low.', { ...CB, side: 1 });
add('cablecrunch', 'Cable crunch', 'Core', 'Front', ['cable'], 'Beginner', 'Abs', UP, 'Kneel facing the cable. Curl your ribs to your hips.', { ...CB, kg: 15 });
add('wheel', 'Ab wheel rollout', 'Core', 'Front', ['abwheel'], 'Intermediate', 'Abs, shoulders', REPS, 'From your knees. Roll out only as far as your back stays flat.', { n: 6 });
add('kneeraise', 'Hanging knee raise', 'Core', 'Front', ['bar'], 'Intermediate', 'Abs, grip', REPS, 'No swinging. Curl your hips up at the top.', { n: 6 });
add('medtwist', 'Medicine ball twist', 'Core', 'Turning', ['medball'], 'Beginner', 'Side core', REPS, 'Sit tall, lean back a little. Turn your chest, not only your arms.', { side: 1 });
add('revlunge', 'Reverse lunge', 'Squat', 'One leg', [], 'Beginner', 'Thighs, glutes', REPS, 'Step back, drop straight down, push through the front foot.', { side: 1, n: 8 });
add('bwsquat', 'Bodyweight squat', 'Squat', 'Two legs', [], 'Beginner', 'Thighs, glutes', REPS, 'Three seconds down, one second pause, then up.', { n: 12 });
add('bridge', 'Single-leg glute bridge', 'Hinge', 'One leg', [], 'Beginner', 'Glutes, hamstrings', REPS, 'Push through your heel. Keep your hips level.', { side: 1, n: 8 });
add('hipwalk', 'Hamstring walkout', 'Hinge', 'Two legs', [], 'Intermediate', 'Hamstrings, glutes', REPS, 'Hips up. Walk your heels out in small steps, then back.', { n: 6 });
add('pike', 'Pike push-up', 'Push', 'Overhead', [], 'Intermediate', 'Shoulders, triceps', REPS, 'Hips high. Lower your head between your hands.', { n: 6 });
add('plank', 'Plank', 'Core', 'Front', [], 'Beginner', 'Abs, shoulders', 'Five more seconds each time, up to 60.', 'Elbows under shoulders. Squeeze your glutes, ribs down.', { unit: 'sec', n: 30 });
add('deadbug', 'Dead bug', 'Core', 'Front', [], 'Beginner', 'Abs', REPS, 'Lower back flat on the floor. Move slowly.', { side: 1, n: 8 });
const card = (id, name, eq, muscles, cue) => { add(`${id}int`, `${name} intervals`, 'Cardio', 'VO2 max', [eq], 'Intermediate', muscles, 'Longer efforts every four weeks.', cue, { unit: 'min', sets: 1, n: 16 }); add(`${id}easy`, `Easy ${name.toLowerCase()}`, 'Cardio', 'Endurance', [eq], 'Beginner', muscles, 'Two more minutes a week.', 'You should be able to hold a conversation.', { unit: 'min', sets: 1, n: 20 }); };
card('tread', 'Treadmill', 'tread', 'Heart, legs', 'Use the incline to make it hard. Clip the safety key on.');
card('spin', 'Spin bike', 'spin', 'Heart, legs', 'Add resistance until you cannot talk.');
card('ski', 'Ski erg', 'ski', 'Heart, upper back, core', 'Reach tall, then pull with your whole body.');
card('ellip', 'Elliptical', 'ellip', 'Heart, legs', 'Push and pull with your arms as well.');
card('run', 'Outdoor run', 'out', 'Heart, legs', 'Hard means you cannot talk. Walk the easy parts if you need to.');

/* Next steps for equipment you already own, used by the paths in paths.js. */
add('kbsplit', 'Kettlebell split squat', 'Squat', 'One leg', ['kb'], 'Intermediate', 'Thighs, glutes', BELL_REPS(8, 10), 'Hold the bell at your chest. Long stance, back knee straight down.', { side: 1, kg: 12, main: 1, easier: 'split', harder: 'kbrfess' });
add('kbrfess', 'Kettlebell Bulgarian split squat', 'Squat', 'One leg', ['kb', 'bench|abench'], 'Advanced', 'Thighs, glutes', BELL_REPS(8, 10), 'Back foot on the bench. Drop straight down, front heel stays flat.', { side: 1, kg: 10, main: 1, easier: 'kbsplit' });
add('swing1', '1-arm kettlebell swing', 'Hinge', 'Explosive', ['kb'], 'Advanced', 'Glutes, grip, side core', '10 reps, then 15. Then the next kettlebell.', 'Same swing, one hand. Do not let the bell turn your shoulders.', { side: 1, kg: 12, n: 10, easier: 'swing' });
add('pushfeet', 'Feet-raised push-up', 'Push', 'Horizontal', ['bench|abench'], 'Intermediate', 'Chest, shoulders, triceps', REPS, 'Feet on the bench. One straight line, chest to the floor.', { easier: 'pushup', harder: 'suspush' });
add('pikefeet', 'Feet-raised pike push-up', 'Push', 'Overhead', ['bench|abench'], 'Advanced', 'Shoulders, triceps', REPS, 'Feet on the bench, hips high. Lower your head between your hands.', { n: 5, easier: 'pike' });
add('wpullup', 'Weighted pull-up', 'Pull', 'Vertical', ['bar', 'kb'], 'Advanced', 'Lats, biceps', '3 to 5 reps, then the next kettlebell.', 'Hang the bell from a belt or your foot. Full hang to chin over the bar.', { kg: 8, n: 3, main: 1, easier: 'pullup' });
add('row2k', '2 km row', 'Cardio', 'Test', ['rower'], 'Intermediate', 'Heart, legs, back', 'Beat your last time.', 'Start slower than you want to. Save the hard part for the last 500 metres.', { unit: 'sec', sets: 1, n: 535, race: 1 });
const mob = (id, name, eq, cue, dose, more) => add(id, name, 'Mobility', 'Mobility', eq, 'Beginner', more, 'Hold steady, go a little deeper over the weeks.', cue, { fig: id, dose });
mob('slant-board-calf-stretch', 'Slant board calf stretch', ['slant'], 'Heels down, hips forward. Knees straight, then bent.', 60, 'Calves, ankles');
mob('hip-cars', 'Hip circles', [], 'Hold support. Biggest slow circle with the knee, pelvis still.', '3 each side', 'Hips');
mob('90-90-switches', '90/90 switches', [], 'Sit tall, hands behind. Swing both knees to the other side.', '8 each side', 'Hips');
mob('90-90-lean', '90/90 lean', [], 'Long spine. Hinge forward over the front shin.', 45, 'Hips, glutes');
mob('90-90-lift-offs', '90/90 lift-offs', [], 'Sit tall. Lift the back knee without leaning away.', '5 each side', 'Hips');
mob('cat-cow', 'Cat-cow', [], 'Hands under shoulders, knees under hips. Move slowly.', '8 reps', 'Spine');
mob('band-pull-aparts', 'Band pull-aparts', ['band'], 'Arms straight at shoulder height. Squeeze your shoulder blades.', '15 reps', 'Upper back');
mob('dead-bug', 'Dead bug', [], 'Low back pressed down. Breathe out as you reach.', '6 each side', 'Deep core');
mob('couch-stretch', 'Couch stretch', ['bench'], 'Back shin up the bench. Squeeze your glute, stay tall.', 90, 'Hip flexors, thighs');
mob('heels-up-squat', 'Heels-up squat', ['slant'], 'Heels on the high end. Sit down between your heels, chest up.', '5 slow reps', 'Ankles, hips');
mob('open-book', 'Open book', [], 'On your side, knees bent and stacked. Follow the hand with your eyes.', '6 each side', 'Upper back');
mob('thread-the-needle', 'Thread the needle', [], 'On all fours. Reach under, then turn up to the ceiling.', '6 each side', 'Upper back');
mob('bench-t-spine-extension', 'Bench back extension', ['bench'], 'Elbows on the bench, hips back. Breathe out and sink.', '5 slow breaths, 3 times', 'Upper back');
mob('wall-slides', 'Wall slides', [], 'Back, head and arms on the wall. Slide up, then down.', '10 reps', 'Shoulders');
mob('pigeon', 'Pigeon', [], 'Front shin across, back leg long. Square hips.', 90, 'Glutes, hips');
mob('frog-rocks', 'Frog rocks', [], 'Knees wide, on your forearms. Rock your hips back and forward.', '10 reps', 'Inner thighs');
for (const id of ['goblet', 'deadlift', 'press', 'row', 'dbrow', 'floorpress', 'halfkneel', 'bandpu', 'susrow', 'pushup', 'slrdl', 'cossack']) X[id].main = 1;
X.facepull.acc = 1; Object.assign(X.dbrow, { ...BB, n: 8, prog: UPB });
for (const [a, b] of [['split', 'kbsplit'], ['bwsquat', 'split'], ['revlunge', 'kbsplit'], ['plank', 'rollout'], ['pike', 'pikefeet'], ['pullup', 'wpullup'], ['dbsquat', 'bulgarian'], ['ballcurl', 'slrdl'], ['cossack', null], ['negs', 'pullup'], ['scap', 'negs'], ['deadbug', 'rollout']]) X[a].harder = b;
X.goblet.harder = 'kbsplit'; X.deadlift.harder = 'slrdl'; X.swing.harder = 'swing1'; X.pushup.harder = 'pushfeet'; X.press.harder = 'pikefeet'; X.carry.harder = 'rack'; X.bandpu.harder = 'pullup';
export const EX = X;
/** Rest between sets, in seconds: longer for heavy lifts, shorter for small ones. The builder and the workout menu can override it. */
export const restOf = (it) => { const e = X[it.ex]; return it.rest ?? (e.acc || e.pattern === 'Core' ? 60 : e.main && e.eq.some((q) => ['bb', 'trap'].includes(q)) ? 150 : e.main ? 90 : 75); };

/* ---------- routines and timed work ---------- */
export const ROUTINES = {
  warmup: { name: 'Warm-up', min: 7, moves: ['slant-board-calf-stretch', 'hip-cars', '90-90-switches', 'cat-cow', 'band-pull-aparts', 'dead-bug'] },
  mon: { name: 'Hip and ankle mobility', min: 5, moves: ['couch-stretch', 'heels-up-squat'] },
  wed: { name: 'Upper back mobility', min: 5, moves: ['open-book', 'thread-the-needle', 'bench-t-spine-extension', 'wall-slides'] },
  thu: { name: 'Hip and back mobility', min: 10, moves: ['slant-board-calf-stretch', 'couch-stretch', 'pigeon', 'open-book', 'heels-up-squat'] },
  fri: { name: 'Glute and hip mobility', min: 5, moves: ['pigeon', '90-90-lift-offs', 'frog-rocks'] },
  sat: { name: 'Mobility flow', min: 17, moves: ['slant-board-calf-stretch', 'hip-cars', 'heels-up-squat', '90-90-switches', '90-90-lean', 'couch-stretch', 'pigeon', 'frog-rocks', 'open-book'] },
};

/* ---------- this week ----------
   Item: { r: routine } | { iv: [rounds, hard, easy], ex } | { ex, sets, n, kg, note, why, last, got, next } */
const W = (r) => ({ r });
export const WEEK = [
  { id: 'mon', focus: 'Squat and press', kind: 'Strength', dow: 'Mon', day: 'Monday', date: 28, status: 'done', took: 52, items: [
    { r: 'warmup', got: 1 },
    { ex: 'goblet', sets: 3, n: 10, kg: 20, got: [10, 10, 10], next: 'Ready for the next exercise' },
    { ex: 'press', sets: 3, n: 6, kg: 16, got: [6, 6, 5], next: 'Third miss at this level' },
    { ex: 'deadlift', sets: 3, n: 9, kg: 20, got: [9, 9, 9], next: 'Next time 10 reps' },
    { ex: 'emom', sets: 1, n: 10, kg: 20, note: '12 swings', got: [10], next: 'Next time 15 swings' },
    { r: 'mon', got: 1 }] },
  { id: 'tue', kind: 'VO2 max', dow: 'Tue', day: 'Tuesday', date: 29, /* late: not finished by midnight, so skipped by itself */ status: 'skipped', late: true, min: 23, items: [
    W('warmup'), { ex: 'rowint', iv: [8, 60, 60] }] },
  { id: 'wed', focus: 'Pull and carry', kind: 'Strength', dow: 'Wed', day: 'Wednesday', date: 30, status: 'today', min: 55, items: [
    W('warmup'),
    { ex: 'hang', sets: 3, n: 45, why: 'Best so far is 40', last: '40, 34, 30 sec' },
    { ex: 'scap', sets: 3, n: 9, why: 'One more rep', last: '8, 8, 8' },
    { ex: 'negs', sets: 3, n: 4, note: '8 sec down', why: 'One more rep', last: '3, 3, 3, 8 sec down' },
    { ex: 'bandpu', sets: 3, n: 4, note: 'Heaviest band', why: 'One more rep', last: '3, 3, 3, heaviest band' },
    { ex: 'row', sets: 3, n: 8, kg: 20, why: 'Up from 16 kg', last: '16 kg, 10, 10, 10' },
    { ex: 'swing', sets: 5, n: 15, kg: 20, why: 'Repeat, last time was a grind', last: '20 kg, 15 reps, 5 sets' },
    { ex: 'carry', sets: 3, n: 40, kg: 20, why: '10 metres further', last: '20 kg, 30 m, 3 sets' },
    W('wed')] },
  { id: 'thu', kind: 'Endurance', dow: 'Thu', day: 'Thursday', date: 31, status: 'upcoming', min: 37, items: [
    W('warmup'), { ex: 'easyrow', sets: 1, n: 20, note: 'Or air bike, walk, jog' }, W('thu')] },
  { id: 'fri', focus: 'Kettlebell complex', kind: 'Strength', dow: 'Fri', day: 'Friday', date: 1, month: 'January', status: 'upcoming', min: 40, items: [
    W('warmup'), { ex: 'complex', sets: 1, n: 5, kg: 16, why: 'One more round', last: '16 kg, 4 rounds' }, { ex: 'cossack', sets: 2, n: 5, note: 'To a box', why: 'Next level', last: '5, 5, holding support' }, W('fri')] },
  { id: 'sat', focus: 'Flow and walk', kind: 'Mobility', dow: 'Sat', day: 'Saturday', date: 2, month: 'January', status: 'optional', min: 47, items: [
    W('sat'), { ex: 'walk', sets: 1, n: 30 }] },
  { id: 'sun', name: 'Rest day', kind: 'Rest', dow: 'Sun', day: 'Sunday', date: 3, month: 'January', status: 'rest', items: [] },
];
export const TODAY = 'wed';

/* ---------- history, for the detail page and Progress ---------- */
export const HISTORY = {
  goblet: [['Week 1', 16, 8], ['Week 2', 16, 9], ['Week 3', 16, 10], ['Week 5', 20, 8], ['Week 6', 20, 10]],
  swing: [['Week 1', 16, 15], ['Week 2', 16, 20], ['Week 3', 20, 15], ['Week 5', 20, 15]],
  row: [['Week 1', 12, 10], ['Week 2', 16, 8], ['Week 3', 16, 9], ['Week 5', 16, 10]],
  press: [['Week 1', 12, 6], ['Week 2', 12, 7], ['Week 3', 12, 8], ['Week 5', 16, 5], ['Week 6', 16, 5]],
  deadlift: [['Week 1', 16, 8], ['Week 2', 16, 9], ['Week 3', 16, 10], ['Week 5', 20, 8], ['Week 6', 20, 9]],
};
/** Retests: [name, exercise, first result, latest result, weeks between]. */
export const RETESTS = [['Dead hang', 'hang', 28, 40, 5], ['2 km row', 'row2k', 552, 538, 5]];
export const BALANCE = [
  ['Strength', 1, 3, '1 of 3 sessions'], ['VO2 max', 0, 1, 'Tuesday was skipped'], ['Endurance', 0, 1, 'Thursday'], ['Mobility', 1, 4, '1 of 4 finishers'],
];
