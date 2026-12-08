// ===== workout data: muscles, exercise families (level ladders), stretches, routine =====
// EDITING SAFELY: progress is saved by level KEY = move-name-slug@target (e.g. 'push-ups@3x12'), never by position.
//  - add / remove / reorder moves or steps freely: saved levels + logs re-find themselves by key.
//  - if a saved key disappears, the user lands on the closest step of the same move, else the family's first level.
//  - RENAMING a move or CHANGING a step target: add an alias below (old key → new key) so history follows it.
//  - removing a whole family hides its logs; adding one starts everyone at its first level.
//  - routine: edit DAYS freely. Changing CYCLE length shifts where everyone is in the cycle (position = count % length).
// target codes: '3x12' reps · '3x12/s' reps per side · '3x30s' hold · '3x30s/s' hold per side
//               'mi1.5@16' run: >=1.5 mi in <=16 min · 'x8' sprints: 8 reps

const MUSCLES = {
  neck_f:{n:'neck (front)'}, neck_b:{n:'neck (back)'},
  trap_u:{n:'upper traps'}, trap_m:{n:'mid traps'}, trap_l:{n:'lower traps'},
  delt_f:{n:'front delts'}, delt_s:{n:'side delts'}, delt_r:{n:'rear delts'}, cuff:{n:'rotator cuff'},
  chest_u:{n:'upper chest'}, chest_m:{n:'mid chest'}, chest_l:{n:'lower chest'}, serratus:{n:'serratus'},
  lats:{n:'lats'}, rhomb:{n:'rhomboids'},
  biceps:{n:'biceps'}, brach:{n:'brachialis'}, triceps:{n:'triceps'},
  fore_f:{n:'forearm flexors / grip'}, fore_e:{n:'forearm extensors'},
  abs:{n:'abs'}, obl:{n:'obliques'}, tva:{n:'deep core (TVA)'}, erect:{n:'lower back'},
  glute:{n:'glutes'}, glute_m:{n:'glute med'}, hipflex:{n:'hip flexors'},
  add:{n:'adductors'}, abd:{n:'abductors'},
  quad:{n:'quads'}, ham:{n:'hamstrings'},
  gastro:{n:'calves'}, soleus:{n:'soleus'}, tib:{n:'shins (tibialis)'}, feet:{n:'feet & ankles'},
};

const CATS = {
  push:{n:'push', c:'#ff5a6e'}, pull:{n:'pull', c:'#4aa8ff'}, posture:{n:'posture', c:'#a98bff'},
  core:{n:'core', c:'#ffb02e'}, legs:{n:'legs', c:'#3ddc84'}, run:{n:'run', c:'#c9ccd3'},
};

// L(name, target, how, cue, img?, muscle override?)
const L = (n,t,how,cue,img,mus) => ({n,t,how,cue,img,mus});

const FAMILIES = [
  // ================= PUSH =================
  {id:'push', n:'push-up', cat:'push', rest:75, mus:{p:['chest_m','delt_f','triceps'], s:['serratus','chest_l','abs']}, lv:[
    L('wall push-ups','3x15','Stand an arm\'s length from a wall, hands on it at shoulder height and a bit wider than shoulders. Lean in until your nose nearly touches, then press back to straight arms.','body stays one straight line','Incline_Push-Up'),
    L('incline push-ups (table)','3x15','Hands on a sturdy table or counter edge, walk feet back until your body is a straight plank. Lower your chest to the edge, press back up.','squeeze glutes, no sagging hips','Incline_Push-Up_Medium'),
    L('knee push-ups','3x15','From a plank, drop your knees to the floor and cross your ankles. Hands under your shoulders, lower your chest to an inch off the floor, then push up.','straight line knees to head'),
    L('push-ups','3x15','Hands slightly wider than shoulders under your upper chest, body in one line. Lower over ~2 seconds until your chest nearly touches, elbows ~45° from your body, then press up.','push the floor away','Pushups'),
    L('deficit push-ups','3x12','Hands on two equal stacks of books (or two stair edges) so your chest can sink below hand level. Lower deep for a full chest stretch, then press up.','deep stretch, slow down'),
    L('archer push-ups','3x8/s','Hands very wide. Lower toward one hand while the other arm goes straight out to the side. Press up and alternate sides.','straight arm just assists','Push-Up_Wide'),
    L('one-arm incline push-ups','3x8/s','One hand on a counter, feet wide, other hand behind your back. Lower your chest to the counter edge and press up. Lower the surface over time.','hips square to the floor'),
    L('one-arm push-ups','3x5/s','Feet wide, one hand under your chest, other hand behind your back. Lower under control and press up without twisting.','brace hard, fight the rotation','Single-Arm_Push-Up'),
  ]},
  {id:'upchest', n:'upper chest', cat:'push', rest:75, mus:{p:['chest_u','delt_f'], s:['triceps','serratus']}, lv:[
    L('reverse-grip incline push-ups','3x12','Hands on a table edge with fingers pointing back toward you, elbows tucked tight. Lower your chest to the edge and press up. The flipped grip shifts work to the upper chest.','elbows brush your ribs','Incline_Push-Up_Reverse_Grip'),
    L('low decline push-ups','3x12','Feet on the bottom stair or a low step, hands on the floor slightly wider than shoulders. Lower your chest toward the floor, then press up.','one straight downhill line','Push-Ups_With_Feet_Elevated'),
    L('decline push-ups (chair)','3x12','Feet up on a chair seat. Lower your upper chest toward the floor between your hands, then press up. Higher feet = more upper chest.','chest leads, hips don\'t pike','Decline_Push-Up'),
    L('decline push-ups','3x20','Same as chair decline push-ups, just more reps. Control 2 seconds down every rep.','full range every rep','Decline_Push-Up'),
    L('high decline push-ups','3x12','Feet on a sofa back or 3 stairs up, body nearly 45° downhill. Lower your forehead/upper chest toward the floor, press up.','tight core, no banana back'),
    L('decline archer push-ups','3x6/s','Feet on a chair, hands very wide. Lower toward one hand, other arm straight. Alternate.','slow and controlled'),
  ]},
  {id:'dips', n:'dips', cat:'push', rest:90, mus:{p:['chest_l','triceps'], s:['delt_f','chest_m']}, lv:[
    L('bench dips, knees bent','3x12','Hands on a sturdy chair edge beside your hips, feet flat and knees bent. Slide off, bend elbows straight back to 90°, press back up.','shoulders down, chest proud','Bench_Dips'),
    L('bench dips, legs straight','3x15','Same as before but legs straight out, heels on the floor. More bodyweight goes through your arms.','elbows point back, not out','Bench_Dips'),
    L('feet-up bench dips','3x15','Hands on one chair, heels on a second chair in front of you. Lower to 90° at the elbows, press up.','no shrugging'),
    L('slow feet-up bench dips','3x15','Feet-up bench dips with a 3-second lowering every rep.','3 seconds down'),
    L('chair parallel dips','3x10','Two sturdy chairs back-to-back (or a kitchen counter corner), one hand on each. Lift your feet, lean slightly forward, lower until shoulders are just below elbows, press up.','lean forward for chest','Dips_-_Chest_Version'),
  ]},
  {id:'pike', n:'shoulder press', cat:'push', rest:90, mus:{p:['delt_f','triceps','trap_u'], s:['chest_u','serratus','delt_s']}, lv:[
    L('hands-up pike push-ups','3x8','Hands on a stair or sofa seat, walk feet in so hips pike up high. Bend elbows to bring your head toward the edge, press back up.','hips high, head goes forward of hands'),
    L('pike push-ups','3x10','Hands on the floor, feet walked in so your body makes an upside-down V. Lower the top of your head toward the floor, then press up.','make a triangle: hands + head','Handstand_Push-Ups'),
    L('feet-up pike push-ups','3x10','Feet on a chair, hands on the floor, hips stacked high over your shoulders. Lower head to floor, press up.','stack hips over hands'),
    L('wall handstand hold','3x30s','Kick up into a handstand with your belly facing away from the wall (or walk your feet up the wall facing it). Lock arms, push the floor away, hold.','push tall, ribs in'),
    L('wall handstand push-up negatives','3x5','In a wall handstand, lower your head to the floor as slowly as you can (~5s). Come down and kick back up for each rep.','slow, 5 seconds down'),
    L('wall handstand push-ups','3x8','In a wall handstand, lower your head to the floor and press back to straight arms.','elbows forward, not flared','Handstand_Push-Ups'),
    L('deficit wall handstand push-ups','3x5','Wall HSPU with hands on two equal stacks of books (or parallettes) so your head sinks below hand level. Full range.','shoulders to hands at the bottom'),
    L('freestanding handstand push-up negatives','3x3','Kick up to a freestanding handstand, lower your head to the floor as slowly as you can while balancing, come down. Needs a solid freestanding handstand first.','balance with fingers, 5s down'),
    L('freestanding handstand push-ups','3x3','From a freestanding handstand, lower your head to the floor and press back up without a wall. The crown jewel of pushing.','stack, lower, drive'),
  ]},
  {id:'latraise', n:'side delts', cat:'push', rest:60, mus:{p:['delt_s'], s:['trap_u','delt_f']}, lv:[
    L('towel wall lateral slides','3x12/s','Towel on a smooth wall, forearm on it, elbow bent 90°. Step feet back and lean in, then slide your forearm up in a lateral-raise arc to shoulder height, pushing yourself off the wall with the side of your shoulder.','lift through the side of the shoulder'),
    L('deep-lean wall lateral slides','3x12/s','Same as towel slides but feet further from the wall so more bodyweight leans into your arm.','slow up, slower down'),
    L('water-bottle lateral raises','3x15','Hold full water bottles (or jugs). Arms slightly bent, raise them out to the sides to shoulder height, pinkies slightly up, lower slowly.','lead with elbows, no swinging','Side_Lateral_Raise'),
    L('lean-away bottle lateral raise','3x12/s','Hold a door frame with one hand and lean away. With a heavy bottle in the other hand, raise it out to the side to shoulder height.','constant tension, 3s down'),
  ]},
  {id:'tri', n:'triceps', cat:'push', rest:75, mus:{p:['triceps'], s:['chest_m','delt_f']}, lv:[
    L('close-grip incline push-ups','3x12','Hands on a table edge, close together under your chest. Elbows stay tucked as you lower, press up.','elbows brush ribs','Incline_Push-Up_Close-Grip'),
    L('knee diamond push-ups','3x12','On your knees, thumbs and index fingers touching in a diamond under your chest. Lower your chest to your hands, press up.','elbows back, not out'),
    L('diamond push-ups','3x12','Full plank with hands in a diamond under your chest. Lower until your chest touches your hands, press up.','squeeze triceps at the top','Push-Ups_-_Close_Triceps_Position'),
    L('sphinx push-ups','3x10','Plank on your forearms, hands a bit ahead. Press through palms to straighten elbows into a high plank, then lower back to forearms.','only the elbows move'),
    L('table skull crushers','3x10','Hands on a table edge, body in a plank leaning in. Bend only at the elbows so your forehead dips below the edge, then extend back.','elbows point down, hips locked'),
  ]},
  {id:'serr', n:'serratus', cat:'push', rest:45, mus:{p:['serratus'], s:['chest_m','delt_f']}, lv:[
    L('wall scapular push-ups','3x15','Hands on a wall, arms straight. Without bending elbows, let your chest sink between your shoulder blades, then push the wall away spreading them apart.','arms stay locked'),
    L('knee scapular push-ups','3x15','Knee plank, arms straight. Pinch shoulder blades together, then push the floor away to round your upper back.','tiny move, big squeeze'),
    L('scapular push-ups','3x15','Full plank, arms locked. Sink between your shoulder blades, then push the floor away as far as you can.','spread the blades wide'),
    L('push-up plus','3x12','Do a normal push-up, then at the top push further, rounding your upper back to spread the shoulder blades.','extra push at the top','Pushups'),
  ]},
  {id:'wrist', n:'wrists & forearms', cat:'push', rest:45, mus:{p:['fore_f','fore_e'], s:['brach']}, lv:[
    L('wrist circles & rocks','3x15','On all fours, palms down, rock gently forward and back over your wrists, then circle them. Then flip to backs of hands and repeat gently.','gentle, pain-free','Wrist_Circles'),
    L('loaded wrist leans','3x30s','On all fours, palms flat, fingers forward. Shift your shoulders forward past your hands until you feel a strong but comfortable stretch in the wrists. Hold, breathing. Then fingers pointing back toward your knees.','progress the lean, never pain'),
    L('wrist push-ups','3x12','On knees, palms flat, fingers forward. Keeping arms straight, lift your palms so you rise onto your fingers, lower slowly.','fingers stay down'),
    L('reverse wrist push-ups','3x10','On knees, backs of hands on the floor, fingers pointing toward your knees. Gently push up to straight wrists, lower slowly.','go easy, build up'),
    L('knuckle push-ups','3x10','Push-ups on your fists (soft surface), wrists straight and stacked.','wrists dead straight'),
    L('fingertip push-ups','3x8','Push-ups on your fingertips with fingers spread, arched hands.','claw the floor'),
  ]},

  // ---- push skills ----
  {id:'handstand', n:'handstand', cat:'push', rest:60, mus:{p:['delt_f','fore_f','trap_u'], s:['serratus','triceps','tva','fore_e']}, lv:[
    L('high plank hold','3x30s','Push-up position on straight arms, hands under shoulders, fingers spread. Hold. The first step in getting wrists used to bodyweight.','push the floor away, spread fingers'),
    L('pike hold on hands','3x30s','Hands on the floor, walk your feet in until hips are high and shoulders stack over your hands. Hold, pushing tall.','shoulders over wrists'),
    L('crow pose','3x15s','Squat, hands flat shoulder-width, knees resting on the backs of your upper arms. Lean forward until your feet float. Hold.','lean forward, look ahead'),
    L('wall walk-ups','3x3','Plank with feet against a wall. Walk your feet up the wall and hands back toward it until you are nearly vertical, chest facing the wall. Hold 3s, walk down.','tight body the whole way'),
    L('chest-to-wall handstand','3x30s','Walk up into a handstand with your chest facing the wall, hands ~a hand-length away. Body straight, push tall through the shoulders.','ribs in, toes pointed'),
    L('wall shoulder taps','3x6/s','In a chest-to-wall handstand, shift onto one hand and tap that shoulder with the other. Alternate.','shift, don\'t twist'),
    L('wall toe pulls','3x5','Chest-to-wall handstand. Pull your toes off the wall to balance freestanding for a second or more, then return.','fingers do the balancing'),
    L('freestanding handstand','3x10s','Kick up in open space and balance. Fall forward? Press fingertips. Falling back? Ease into the heel of the hand. Learn to cartwheel out safely first.','stack wrist, shoulder, hip, toes'),
  ]},
  {id:'planche', n:'planche', cat:'push', rest:90, mus:{p:['delt_f','serratus','fore_f'], s:['chest_m','triceps','abs','biceps']}, lv:[
    L('knee planche lean','3x20s','Knees down, hands by your hips with fingers turned out or back. Lean your shoulders forward past your hands, arms locked straight.','straight arms, round the upper back'),
    L('planche lean','3x20s','Full plank, fingers turned out. Lean your shoulders well forward of your hands, arms locked. Lean further over time.','protract, lock elbows'),
    L('pseudo planche push-ups','3x8','Push-ups with hands by your waist and shoulders leaned far forward of your hands the whole time.','keep the lean'),
    L('tuck planche','3x5s','Hands on floor or parallettes, lean forward and lift your feet with knees tucked to chest, hips at shoulder height. Arms straight.','push the floor, round the back'),
    L('advanced tuck planche','3x5s','Tuck planche with a flat back: hips pushed up and back, knees away from chest.','flat back, hips high'),
    L('straddle planche','3x3s','Legs straight and spread wide, body parallel to the floor, only hands touching.','lean, protract, squeeze glutes'),
    L('full planche','3x3s','Legs together, body a straight board parallel to the floor, balanced on straight arms. Legendary.','one straight line'),
    L('planche push-ups','3x3','From a full (or straddle) planche, bend the arms to lower and press back up without touching down.','keep the lean'),
  ]},

  // ================= PULL =================
  {id:'row', n:'row', cat:'pull', rest:90, mus:{p:['lats','rhomb','delt_r'], s:['biceps','trap_m','fore_f']}, lv:[
    L('door frame rows','3x15','Grip both sides of an open door frame at chest height, feet close to the frame. Lean back with straight arms, then row your chest to the frame.','pinch shoulder blades'),
    L('towel door rows','3x12','Loop a towel around both knobs of a closed, sturdy door (or the handle). Hold the ends, feet near the door, lean back and row yourself in.','chest to hands'),
    L('table rows, knees bent','3x10','Lie under a sturdy table, grip the edge shoulder-width. Feet flat, knees bent. Pull your chest to the edge, lower slowly.','elbows back, chest up','Inverted_Row'),
    L('table rows','3x12','Same as before but legs straight, heels on the floor, body one line.','squeeze at the top','Inverted_Row'),
    L('feet-up table rows','3x12','Table rows with heels on a chair so your body is horizontal.','no hip sag'),
    L('archer table rows','3x6/s','Wide grip under the table. Pull toward one hand while the other arm straightens out.','one arm does the work'),
    L('one-arm table rows','3x5/s','Under a table (or low bar), one hand on the edge, feet wide. Row your chest to that hand without twisting.','square hips, no rotation'),
  ]},
  {id:'lat', n:'lats', cat:'pull', rest:75, mus:{p:['lats'], s:['biceps','trap_l','rhomb']}, lv:[
    L('prone towel pulldowns','3x12','Lie face down, arms overhead holding a towel taut. Lift arms a little, pull the towel down behind your head toward your upper back, pulling it apart hard. Reach back up.','pull the towel apart'),
    L('floor lat slides','3x8','Face down on a towel on a smooth floor, arms overhead, palms down. Press palms into the floor and pull your body forward to your hands.','drive elbows to hips'),
    L('wide table rows to sternum','3x12','Under a table, grip wider than shoulders. Pull your lower chest to the edge, elbows driving down toward your hips.','elbows to back pockets','Inverted_Row'),
    L('feet-up wide table rows','3x12','Wide table rows with heels on a chair.','slow lowering'),
  ]},
  {id:'bicep', n:'biceps', cat:'pull', rest:60, mus:{p:['biceps','brach'], s:['fore_f']}, lv:[
    L('towel curls','3x12/s','Sit or stand, loop a towel under one foot, hold both ends in one hand. Curl up while your leg resists. Make it hard.','fight your own leg'),
    L('underhand door frame rows','3x12','Like door frame rows but palms facing up/toward you. Lean back, curl-row yourself to the frame.','lead with the elbows'),
    L('underhand table rows','3x10','Under a table, palms facing you, shoulder width. Row your chest to the edge.','squeeze the biceps','Inverted_Row'),
    L('table bodyweight curls','3x8','Under a table, underhand grip. Keep elbows pointing at your feet and curl your forehead up to your hands.','only elbows bend'),
    L('hammer-grip towel table curls','3x8','Drape towels over the table edge, grip them palms facing each other. Curl yourself up.','grip hard, slow down'),
  ]},
  {id:'reardelt', n:'rear delts', cat:'pull', rest:45, mus:{p:['delt_r'], s:['trap_m','rhomb','cuff']}, lv:[
    L('prone reverse flys','3x12','Lie face down, arms straight out to the sides like a T, thumbs up. Lift arms as high as you can, lower slowly.','thumbs to ceiling'),
    L('prone reverse flys, 3s hold','3x12','Same, but hold every rep at the top for 3 seconds.','hold 3 at the top'),
    L('door frame face pulls','3x12','Grip door frame at face height, lean back. Pull your face toward the frame with elbows high and wide.','elbows high'),
    L('table face pulls','3x10','Under a table, overhand grip. Pull with elbows flared high so the edge comes to your neck.','elbows out at 90°'),
  ]},
  {id:'grip', n:'grip', cat:'pull', rest:45, mus:{p:['fore_f'], s:['fore_e']}, lv:[
    L('towel wrings','3x10','Hold a rolled towel with both hands, wring it as hard as you can like squeezing water out. Each twist = 1. Switch directions.','max squeeze'),
    L('knee fingertip plank','3x20s','Knee plank on fingertips, hands spread. Hold.','claw the floor'),
    L('fingertip plank','3x30s','Full plank on your fingertips. Hold.','arched hands'),
    L('towel table row hold','3x30s','Hang towels over a sturdy table edge, lie under and grip them. Pull to the top of a row and hold.','crush the towel'),
    L('towel hang','3x20s','Drape two towels over a pull-up bar, grip one in each hand and hang with straight arms. Brutal on the forearms. No bar yet? A doorway pull-up bar (~$25) is the best buy in calisthenics; a playground bar or sturdy tree branch works too. Until then, keep doing table rows.','crush the towels'),
    L('one-arm dead hang','3x10s/s','Hang from a bar with one hand, shoulder engaged (not hanging loose in the socket). Other hand ready to grab.','shoulder pulled down'),
  ]},

  // ---- bar skills (need a pull-up bar) ----
  {id:'pullup', n:'pull-up', cat:'pull', rest:120, mus:{p:['lats','biceps'], s:['rhomb','trap_l','fore_f','delt_r']}, lv:[
    L('dead hang','3x30s','Hang from a bar with an overhand grip, arms straight. Builds grip and opens the shoulders. No bar yet? A doorway pull-up bar (~$25) is the best buy in calisthenics; a playground bar or sturdy tree branch works too. Until then, keep doing table rows.','relax, breathe, crush the bar'),
    L('scapular pulls','3x8','Dead hang. Without bending your elbows, pull your shoulder blades down and back so your body rises an inch. Lower.','shoulders away from ears'),
    L('feet-assisted pull-ups','3x10','Bar at a height where your feet touch a chair in front or the floor behind. Pull your chin over the bar using as little leg as needed.','legs only help'),
    L('flexed-arm hang','3x10s','Jump or step up so your chin is over the bar. Hold it there.','chest to bar'),
    L('pull-up negatives','3x5','Jump to chin over bar, then lower as slowly as you can (5s+) to a dead hang.','5 seconds down'),
    L('pull-ups','3x8','Overhand grip slightly wider than shoulders. From a dead hang, pull until your chin clears the bar, lower all the way.','full hang to chin over'),
    L('chest-to-bar pull-ups','3x6','Pull explosively until your chest touches the bar. The bridge to muscle-ups.','pull to the sternum'),
    L('archer pull-ups','3x4/s','Wide grip. Pull toward one hand while the other arm straightens along the bar.','straight arm just assists'),
    L('one-arm negatives','3x2/s','Get to the top with both arms, let go with one, lower as slowly as possible.','fight the whole way down'),
    L('towel-assisted one-arm pull-ups','3x3/s','One hand on the bar, the other gripping a towel hung lower on the bar. Pull mostly with the bar arm. Lower the towel grip over time.','towel hand helps less each week'),
    L('one-arm pull-ups','3x2/s','One hand, dead hang to chin over bar. Legendary.','brace everything, pull hard'),
  ]},
  {id:'muscleup', n:'muscle-up', cat:'pull', rest:120, mus:{p:['lats','triceps','chest_l'], s:['biceps','delt_f','fore_f']}, lv:[
    L('bar support hold','3x20s','Jump to the top of the bar: arms locked straight, bar at your hips, body leaning slightly forward. Hold. No bar yet? A doorway pull-up bar (~$25) is the best buy in calisthenics; a playground bar or sturdy tree branch works too. Until then, keep doing table rows.','shoulders down, arms locked'),
    L('straight bar dips','3x8','From the support hold, lower your chest toward the bar and press back to straight arms.','lean forward over the bar'),
    L('explosive pull-ups','3x5','Pull-ups as fast and high as you can, aiming to get the bar to your lower chest or belly.','pull the bar to your hips'),
    L('jumping muscle-ups','3x5','Bar at reach height. Jump and pull, roll your chest over the bar, press out to support.','fast transition'),
    L('muscle-up negatives','3x3','From support on top, lower slowly through the transition into a hanging position.','control the turnover'),
    L('muscle-ups','3x3','Dead hang. Small swing, explosive pull to the hips, lean over, press out. Legendary.','pull low, lean over fast'),
    L('strict muscle-ups','3x3','No swing or kip. From a dead-still hang, pull and transition with pure strength.','zero kip'),
  ]},
  {id:'lever', n:'front lever', cat:'pull', rest:90, mus:{p:['lats','abs'], s:['delt_r','rhomb','tva','triceps']}, lv:[
    L('hanging tuck raises','3x8','Dead hang. Pull your knees up toward your chest while pulling down on the bar with straight arms, rolling your hips up toward the bar. Lower slowly. No bar yet? A doorway pull-up bar (~$25) is the best buy in calisthenics; a playground bar or sturdy tree branch works too. Until then, keep doing table rows.','arms straight, pull the bar down'),
    L('tuck front lever','3x5s','From a hang, pull with straight arms until your back is flat and horizontal, knees tucked to chest. Hold.','push the bar toward your hips'),
    L('advanced tuck front lever','3x5s','Same but flat back with hips extended so thighs make 90° with your torso.','flat back'),
    L('one-leg front lever','3x5s/s','One leg extended straight, the other tucked. Switch legs each set.','hips level'),
    L('straddle front lever','3x5s','Both legs straight and spread wide, body horizontal under the bar.','squeeze glutes'),
    L('full front lever','3x5s','Body a straight board, horizontal under the bar, arms straight. Legendary.','depress the shoulders'),
  ]},
  {id:'backlever', n:'back lever', cat:'pull', rest:90, mus:{p:['delt_f','biceps','chest_m'], s:['erect','glute','lats']}, lv:[
    L('skin the cat','3x3','Hang, tuck your knees and roll back through your arms until you face the floor, then return. Go only as deep as comfortable. No bar yet? A doorway pull-up bar (~$25) is the best buy in calisthenics; a playground bar or sturdy tree branch works too. Until then, keep doing table rows.','slow, easy on the shoulders'),
    L('german hang','3x15s','From skin the cat, stay at the bottom with shoulders opened behind you, feet pointing down. Hold.','relax into it gently'),
    L('tuck back lever','3x5s','From the german hang, bring your tucked body up until your back is horizontal, face down.','straight arms'),
    L('advanced tuck back lever','3x5s','Same, but flat back and hips opened to 90°.','squeeze glutes'),
    L('straddle back lever','3x5s','Legs straight and spread, body horizontal, face down.','pinkies turned out'),
    L('full back lever','3x5s','Body a straight horizontal board face down, arms straight behind you. Legendary.','glutes tight, lean in'),
  ]},
  {id:'hang', n:'hanging core', cat:'core', rest:60, mus:{p:['abs','hipflex'], s:['obl','fore_f','lats']}, lv:[
    L('hanging knee raises','3x10','Dead hang. Raise your knees to your chest without swinging, lower slowly. No bar yet? A doorway pull-up bar (~$25) is the best buy in calisthenics; a playground bar or sturdy tree branch works too. Until then, keep doing table rows.','no swing, curl the pelvis'),
    L('hanging leg raises','3x8','Dead hang, legs straight. Raise them to horizontal or higher, lower slowly.','legs locked'),
    L('toes-to-bar','3x6','From a hang, lift straight legs all the way until your toes touch the bar.','pull the bar down'),
    L('hanging windshield wipers','3x4/s','Toes to the bar, then rotate your legs side to side like a wiper while hanging.','slow and controlled'),
  ]},
  {id:'flag', n:'human flag', cat:'core', rest:90, mus:{p:['obl','lats','delt_s'], s:['triceps','abd','fore_f']}, lv:[
    L('pole side lean','3x20s/s','Grip a sturdy vertical pole (street sign, playground pole, wall bars): top hand above head pulling, bottom hand at hip pushing. Feet on the floor, lean sideways away and hold.','top arm pulls, bottom pushes'),
    L('vertical flag','3x10s/s','Same grip. Kick your legs up so your body hangs vertical along the pole, arms locked.','push the bottom arm hard'),
    L('tuck human flag','3x5s/s','From the vertical flag, lower your tucked body sideways toward horizontal.','hips up'),
    L('straddle human flag','3x5s/s','Legs straight and spread, body sideways and horizontal.','lock the bottom arm'),
    L('human flag','3x5s/s','Legs together, body a horizontal flag off the pole. Legendary.','push, pull, squeeze'),
  ]},

  // ================= POSTURE =================
  {id:'ytw', n:'Y-T-W', cat:'posture', rest:45, mus:{p:['trap_m','trap_l','rhomb'], s:['delt_r','cuff']}, lv:[
    L('wall slides','3x10','Back, head and butt against a wall, arms in a goalpost (W) shape on the wall. Slide them up into a Y keeping contact, then back to W.','ribs down, back flat'),
    L('prone Y-T-W raises','3x8','Face down, thumbs up. Lift arms into a Y overhead, then a T to the sides, then a W (elbows to ribs). That\'s 1 rep.','lift from the shoulder blades'),
    L('prone Y-T-W, 3s holds','3x8','Same but hold each letter 3 seconds at the top.','hold, don\'t shrug'),
    L('prone Y-T-W, long hold','3x8','Hold each letter 5 seconds, arms fully long.','5 count each'),
  ]},
  {id:'cuff', n:'rotator cuff', cat:'posture', rest:30, mus:{p:['cuff'], s:['delt_r','trap_m']}, lv:[
    L('no-moneys','3x15','Elbows bent 90° tucked to your sides, palms up. Rotate hands out away from each other as far as you can, squeezing shoulder blades.','elbows glued to ribs'),
    L('side-lying external rotation','3x15/s','Lie on your side, top elbow pinned to your side bent 90°. Rotate your forearm up toward the ceiling, lower slowly.','elbow stays put'),
    L('prone 90/90 rotations','3x10','Face down, arms out at 90°, elbows bent 90° pointing down. Rotate forearms up toward the ceiling, hold 3s.','hold 3 at the top'),
    L('bottle side-lying rotation','3x12/s','Side-lying external rotation holding a full water bottle.','slow, 3s down'),
  ]},
  {id:'back', n:'lower back', cat:'posture', rest:45, mus:{p:['erect','glute'], s:['ham','trap_l']}, lv:[
    L('bird dogs','3x10/s','On all fours, reach one arm forward and the opposite leg back until level. Hold 2s, return, switch.','no hip tilt'),
    L('superman','3x12','Face down, arms out front. Lift chest, arms and legs a few inches, squeeze, lower slowly. Look at the floor.','reach long, don\'t crunch','Superman'),
    L('superman hold','3x30s','Lift into a superman and hold.','breathe, stay long','Superman'),
    L('bed-edge back extensions','3x12','Hips on the edge of a bed/sofa, feet hooked under something (or held). Lower your torso, then lift to a straight line.','straight line, don\'t overarch','Hyperextensions_With_No_Hyperextension_Bench'),
    L('back extensions, 3s hold','3x15','Bed-edge back extensions holding the top 3 seconds.','hold 3 at the top'),
  ]},
  {id:'neck', n:'neck', cat:'posture', rest:30, mus:{p:['neck_f','neck_b'], s:['trap_u']}, lv:[
    L('chin tucks','3x10','Sit or stand tall. Glide your chin straight back into a double chin, hold 3s, release.','straight back, not down'),
    L('hand-resisted tucks & extensions','3x10','Hand on forehead: press head forward into it 3s. Hands behind head: press back into them 3s. 1 each = 1 rep.','gentle pressure','Isometric_Neck_Exercise_-_Front_And_Back'),
    L('4-way neck isometrics','3x10s','Press your head into your hand front, back, left and right, 10s each, without moving.','firm, never force','Isometric_Neck_Exercise_-_Sides'),
    L('bed-edge neck curls','3x12','Lie face up with head off a bed edge: tuck chin and curl head up. Then face down: lift head back. 12 each way.','slow and controlled'),
  ]},

  // ================= CORE =================
  {id:'abs', n:'abs', cat:'core', rest:45, mus:{p:['abs'], s:['hipflex','obl']}, lv:[
    L('crunches','3x15','On your back, knees bent, hands by your ears. Curl your ribs toward your hips lifting shoulder blades off the floor, lower slowly.','curl, don\'t yank the neck','Crunches'),
    L('reverse crunches','3x12','On your back, knees bent up. Curl your hips off the floor toward your ribs, lower slowly.','roll the pelvis up','Reverse_Crunch'),
    L('lying leg raises','3x12','On your back, legs straight, hands under hips. Raise legs to vertical, lower slowly without your back arching.','low back stays down','Flat_Bench_Lying_Leg_Raise'),
    L('V-ups','3x10','Lie flat, arms overhead. Simultaneously lift legs and torso to touch hands to feet in a V, lower with control.','fold in half','Jackknife_Sit-Up'),
    L('dragon flag negatives','3x5','On your back gripping a sofa leg or bed frame behind your head. Swing up onto your upper back, body straight, and lower as slowly as you can.','one straight board'),
    L('dragon flags','3x5','Same setup. Lower your straight body until it hovers above the floor, then raise it back up to vertical without bending at the hips.','only the shoulders touch'),
  ]},
  {id:'plank', n:'plank', cat:'core', rest:45, mus:{p:['tva','abs'], s:['delt_f','glute','serratus']}, lv:[
    L('knee plank','3x30s','Forearms under shoulders, knees down, straight line knees to head. Hold.','squeeze glutes'),
    L('plank','3x45s','Forearms under shoulders, body in a straight line heels to head. Hold.','ribs down, glutes tight','Plank'),
    L('plank','3x60s','Same, longer.','breathe slow','Plank'),
    L('RKC plank','3x20s','Plank, but max tension: pull elbows toward toes, squeeze glutes and quads as hard as you can.','everything tight'),
    L('long-lever plank','3x30s','Plank with elbows a few inches past your eyes. Harder lever.','no sagging'),
    L('towel body saws','3x10','Forearm plank with feet on a towel (smooth floor). Slide your body back and forth from the shoulders.','core locked'),
  ]},
  {id:'side', n:'side plank', cat:'core', rest:45, mus:{p:['obl'], s:['tva','glute_m','abd']}, lv:[
    L('knee side plank','3x30s/s','Elbow under shoulder, knees bent and stacked. Lift hips into a line from knees to head.','hips up and forward'),
    L('side plank','3x30s/s','Elbow under shoulder, feet stacked, legs straight. Lift hips, hold.','don\'t sag','Side_Bridge'),
    L('side plank','3x45s/s','Same, longer.','top hip stacked','Side_Bridge'),
    L('side plank dips','3x12/s','In a side plank, lower hip to tap the floor, lift back up high.','high lift each rep'),
    L('star side plank','3x30s/s','Side plank with your top leg lifted high and held.','stay stacked'),
  ]},
  {id:'rot', n:'rotation', cat:'core', rest:45, mus:{p:['obl'], s:['abs','hipflex']}, lv:[
    L('bicycle crunches','3x20','On your back, hands by ears. Bring one elbow toward the opposite knee while extending the other leg, alternate. Each side = 1.','rotate the ribs, not the elbow','Air_Bike'),
    L('Russian twists','3x20','Sit leaning back ~45°, feet up or down. Rotate your torso side to side, touching the floor beside your hip.','turn the shoulders','Russian_Twist'),
    L('bent-knee windshield wipers','3x10/s','On your back, arms out, knees up at 90°. Lower knees to one side, shoulders stay down, return.','slow both ways'),
    L('windshield wipers','3x8/s','Same with legs straight up.','control the drop'),
  ]},
  {id:'hollow', n:'hollow body', cat:'core', rest:45, mus:{p:['tva','abs'], s:['hipflex']}, lv:[
    L('dead bugs','3x10/s','On your back, arms up, knees at 90°. Lower opposite arm and leg toward the floor keeping your low back pressed down, return, switch.','low back glued down','Dead_Bug'),
    L('tuck hollow hold','3x30s','On your back, knees tucked, shoulders lifted, low back pressed into floor. Hold.','press the back down'),
    L('hollow hold','3x30s','Arms overhead, legs straight and low, shoulders up, low back on the floor. Hold the banana.','long and tight'),
    L('hollow rocks','3x15','From a hollow hold, rock back and forth like a rocking chair without breaking shape.','keep the shape'),
    L('long hollow hold','3x60s','Hollow hold for a full minute.','breathe shallow'),
  ]},
  {id:'hipflex', n:'hip flexors', cat:'core', rest:45, mus:{p:['hipflex'], s:['abs','quad']}, lv:[
    L('standing knee drives','3x12/s','Stand tall, drive one knee up as high as possible, hold 2s, lower slowly.','tall posture'),
    L('seated knee tucks','3x15','Sit on a chair edge, lean back slightly, hands on the seat. Pull knees to chest, extend.','control both ways','Seated_Leg_Tucks'),
    L('seated straight-leg lifts','3x12/s','Sit on the floor, legs straight, hands beside knees. Lift one straight leg off the floor as high as you can, lower.','knee locked'),
    L('tuck L-sit','3x15s','Hands on two sturdy chairs (or the floor). Press up and lift your hips, knees tucked to chest.','push shoulders down'),
    L('L-sit','3x15s','Same, legs straight out in an L.','toes pointed, legs locked'),
    L('V-sit','3x5s','From an L-sit, lean shoulders back and lift your straight legs as high as you can toward a V. Hands on the floor or parallettes.','push tall, legs up'),
  ]},

  // ================= LEGS =================
  {id:'squat', n:'squat', cat:'legs', rest:90, mus:{p:['quad','glute'], s:['add','ham','erect']}, lv:[
    L('chair sit-to-stands','3x15','Stand in front of a chair. Sit back slowly until you touch, then stand up without using your hands.','weight in the heels'),
    L('bodyweight squats','3x20','Feet shoulder-width, toes slightly out. Sit hips back and down until thighs are at least parallel, stand up.','knees track over toes','Bodyweight_Squat'),
    L('split squats','3x12/s','Long staggered stance. Lower straight down until back knee nearly touches, drive up through the front foot.','straight down','Split_Squats'),
    L('Bulgarian split squats','3x12/s','Rear foot on a sofa/chair behind you. Lower until front thigh is parallel, drive up.','torso slightly forward'),
    L('assisted pistol to chair','3x8/s','Stand on one leg in front of a chair, other leg out front. Lower on one leg to sit, stand back up on that leg.','slow sit, strong stand'),
    L('shrimp squats','3x6/s','Stand on one leg, hold the other foot behind you. Lower until your back knee touches the floor, stand.','chest up, knee down'),
    L('pistol squats','3x6/s','Stand on one leg, other leg straight out front, arms forward. Squat all the way down on one leg and stand.','balance first, then power'),
  ]},
  {id:'lunge', n:'lunge', cat:'legs', rest:75, mus:{p:['quad','glute'], s:['add','glute_m','ham']}, lv:[
    L('reverse lunges','3x10/s','Step one foot back and lower until both knees are ~90°, push back up through the front heel.','torso tall','Crossover_Reverse_Lunge'),
    L('walking lunges','3x12/s','Lunge forward, then step through into the next lunge.','knee softly to floor','Bodyweight_Walking_Lunge'),
    L('stair step-ups','3x12/s','Step up onto a high stair (2 steps) or sturdy chair, drive through the top foot, stand tall, step down slowly.','don\'t push off the bottom foot','Step-up_with_Knee_Raise'),
    L('jumping lunges','3x10/s','From a lunge, jump and switch legs mid-air, land softly into the opposite lunge.','soft landing','Split_Jump'),
    L('deficit reverse lunges','3x12/s','Stand on the bottom stair, step back down to the floor into a deep lunge, return.','deep stretch'),
  ]},
  {id:'hinge', n:'glutes', cat:'legs', rest:75, mus:{p:['glute'], s:['ham','erect']}, lv:[
    L('glute bridges','3x15','On your back, knees bent, feet flat near hips. Drive hips up until in line with knees and shoulders, squeeze, lower.','squeeze 1s at top','Butt_Lift_Bridge'),
    L('single-leg glute bridges','3x12/s','Same with one foot planted and the other leg lifted.','hips level','Single_Leg_Glute_Bridge'),
    L('sofa hip thrusts','3x15','Upper back on a sofa edge, feet flat. Drop hips, then drive up to a flat tabletop, squeeze.','chin tucked, ribs down'),
    L('single-leg hip thrusts','3x12/s','Sofa hip thrust on one leg.','all glute'),
    L('paused single-leg hip thrusts','3x12/s','Single-leg hip thrust with a 3-second squeeze at the top.','hold 3'),
  ]},
  {id:'ham', n:'hamstrings', cat:'legs', rest:90, mus:{p:['ham'], s:['glute','gastro']}, lv:[
    L('heel-dig bridges','3x8','On your back, heels on the floor a bit further out than a normal bridge, toes up. Dig your heels down and drive your hips up. You\'ll feel it in the hamstrings, not just glutes.','pull heels toward butt','Butt_Lift_Bridge'),
    L('bridge walkouts','3x8','From a glute bridge, walk your heels out a few small steps, then back in, hips up the whole time.','keep hips high'),
    L('towel slider curls','3x10','On your back on a smooth floor, heels on a towel. Bridge up, then slide heels out to straight and curl back in.','hips stay up'),
    L('single-leg slider curls','3x8/s','Same with one heel on the towel.','slow out'),
    L('Nordic curl negatives','3x5','Kneel with heels hooked under a sofa (or held by a partner). Body straight knees to head, lower forward as slowly as possible, catch with hands, push back up.','fight the fall','Natural_Glute_Ham_Raise'),
    L('Nordic curls','3x6','Same but pull yourself back up with your hamstrings.','hips straight','Floor_Glute-Ham_Raise'),
  ]},
  {id:'add', n:'adductors', cat:'legs', rest:45, mus:{p:['add'], s:['obl']}, lv:[
    L('side-lying adductor raises','3x12/s','Lie on your side, top leg bent and foot in front. Lift the bottom straight leg up, lower slowly.','lead with the heel'),
    L('short Copenhagen plank','3x20s/s','Side plank with your top knee on a chair seat, bottom leg tucked under. Press down with the top leg to lift hips.','crush the chair'),
    L('long Copenhagen plank','3x20s/s','Same with the top ankle/foot on the chair (straight leg).','hips high'),
    L('Copenhagen leg raises','3x10/s','Long Copenhagen plank, raise the bottom leg up to meet the chair, lower.','stay stacked'),
  ]},
  {id:'abd', n:'hip abductors', cat:'legs', rest:45, mus:{p:['glute_m','abd'], s:['glute']}, lv:[
    L('clamshells','3x15/s','Side-lying, knees bent 45°, feet together. Lift top knee like a clam opening, lower slowly.','don\'t roll back'),
    L('side-lying leg raises','3x15/s','Side-lying, bottom knee bent, top leg straight slightly behind you. Lift it toward the ceiling.','toes point forward','Leg_Lift'),
    L('side plank leg raises','3x12/s','Knee side plank, lift your top straight leg up and down.','hips up the whole time'),
    L('stair hip hikes','3x15/s','Stand sideways on a stair on one leg, other leg hanging off. Drop the hanging hip, then lift it above level using the standing hip.','straight standing knee'),
  ]},
  {id:'calf', n:'calves', cat:'legs', rest:45, mus:{p:['gastro'], s:['soleus','feet']}, lv:[
    L('floor calf raises','3x20','Stand tall, rise onto your toes as high as possible, lower slowly.','full squeeze'),
    L('stair calf raises','3x20','Balls of feet on a stair edge, heels hanging. Drop heels for a full stretch, rise to full tiptoe.','full stretch, full squeeze'),
    L('single-leg stair calf raises','3x12/s','Same on one leg, lightly holding the rail.','no bouncing'),
    L('slow single-leg calf raises','3x15/s','Single-leg, 3 seconds down every rep.','3 down, pause'),
  ]},
  {id:'soleus', n:'soleus', cat:'legs', rest:45, mus:{p:['soleus'], s:['gastro']}, lv:[
    L('seated calf raises','3x20','Sit on a chair, feet flat. Press hands down on knees and raise heels as high as possible.','push hard on your knees'),
    L('bent-knee stair calf raises','3x20','Stair calf raises with knees bent ~30° the whole time.','knees stay bent'),
    L('single-leg bent-knee raises','3x15/s','Same on one leg.','slow and full'),
  ]},
  {id:'tib', n:'shins', cat:'legs', rest:30, mus:{p:['tib'], s:['feet']}, lv:[
    L('seated toe raises','3x20','Sit, feet flat. Keep heels down and lift toes as high as you can toward your shins.','pull toes up hard'),
    L('wall tibialis raises','3x20','Back against a wall, heels a foot out. Heels down, lift your toes toward your shins, lower slowly.','feel the shin burn'),
    L('far wall tib raises','3x20','Same with heels further from the wall (harder).','slow down'),
    L('single-leg wall tib raises','3x15/s','Wall tib raise on one foot.','full range'),
  ]},
  {id:'feet', n:'feet & balance', cat:'legs', rest:30, mus:{p:['feet'], s:['soleus','glute_m','tib']}, lv:[
    L('towel scrunches','3x20','Seated, foot on a towel. Scrunch your toes to pull the towel toward you, spread and repeat.','grab with all toes'),
    L('single-leg balance','3x30s/s','Stand on one barefoot leg, knee soft, hold steady.','grip the floor'),
    L('eyes-closed balance','3x20s/s','Single-leg balance with eyes closed.','tiny corrections'),
    L('single-leg RDL reach','3x10/s','On one leg, hinge forward reaching toward the floor while the other leg goes back, stand tall.','hips square'),
  ]},
  {id:'power', n:'jumps', cat:'legs', rest:75, mus:{p:['quad','glute'], s:['gastro','ham']}, lv:[
    L('squat jumps','3x8','Squat down and explode up as high as possible, land softly into the next rep.','land quiet','Freehand_Jump_Squat'),
    L('broad jumps','3x6','Swing arms and jump forward as far as possible, stick the landing, reset.','stick it','Standing_Long_Jump'),
    L('tuck jumps','3x8','Jump high and pull knees to chest, land soft.','knees to chest','Knee_Tuck_Jump'),
    L('single-leg hops','3x8/s','Hop forward on one leg, landing softly each time.','soft knee'),
  ]},

  // ================= RUN =================
  {id:'run_short', n:'short run', cat:'run', rest:0, run:true, mus:{p:['quad','ham','gastro'], s:['glute','hipflex','soleus']}, lv:[
    L('walk-jog 1 mi','mi1@15','Alternate jogging and walking for 1 mile. Easy, conversational.','light and quick'),
    L('1 mile run','mi1@12','Run 1 mile at an easy pace you could talk at.','tall, relaxed shoulders','Trail_Running_Walking'),
    L('1.5 mile run','mi1.5@16','Easy 1.5 miles.','quick light steps'),
    L('2 mile run','mi2@20','Easy 2 miles.','nose-breathing pace'),
    L('2 mile tempo','mi2@17','2 miles at a comfortably hard pace.','steady effort'),
    L('3 mile run','mi3@25','3 miles at tempo-ish pace.','even splits'),
  ]},
  {id:'run_long', n:'long run', cat:'run', rest:0, run:true, mus:{p:['quad','ham','gastro'], s:['glute','hipflex','soleus','feet']}, lv:[
    L('2 mi walk-jog','mi2@30','Long and easy. Walk breaks are fine.','easy is the point'),
    L('2.5 mile easy','mi2.5@32','Slow steady run.','could hold a conversation'),
    L('3 mile easy','mi3@36','Slow steady 3 miles, finishing relaxed.','nose-breathe'),
    L('4 mile easy','mi4@46','Slow steady 4 miles.','relax the shoulders'),
    L('5 mile easy','mi5@56','5 easy miles.','fuel & water after'),
    L('6 mile easy','mi6@66','6 easy miles.','easy pace, long time'),
    L('8 mile easy','mi8@88','8 easy miles.','you\'re a runner now'),
  ]},
  {id:'run_hill', n:'hill run', cat:'run', rest:0, run:true, mus:{p:['glute','quad','gastro'], s:['ham','hipflex']}, lv:[
    L('1 mi hilly walk-jog','mi1@16','Route with hills. Jog the flats, power-walk the climbs.','short steps uphill'),
    L('1.5 mi hills','mi1.5@20','Hilly route, run the climbs.','lean slightly forward'),
    L('1.5 mi hills, faster','mi1.5@17','Same route, faster.','push the ground away'),
    L('2 mi hills','mi2@22','2 hilly miles.','drive the arms'),
    L('3 mi hills','mi3@32','3 hilly miles.','recover on downhills'),
  ]},
  {id:'run_sprint', n:'sprints', cat:'run', rest:0, run:true, sprint:true, mus:{p:['ham','glute','quad'], s:['gastro','hipflex','abs']}, lv:[
    L('6 strides','x6','Warm up with 5 min easy jog. Then 6 × ~100 m at 80% effort, walk back to recover each time.','smooth and fast, not all-out'),
    L('8 strides','x8','8 × 100 m at 80%, walk back.','relaxed face'),
    L('6 sprints','x6','6 × 100 m near all-out, walk back + 1 min rest.','high knees, drive arms'),
    L('8 sprints','x8','8 × 100 m near all-out.','tall posture'),
    L('6 × 200 m','x6','6 × 200 m hard, 2 min walk between.','hold form when tired'),
    L('10 hill sprints','x10','10 × ~15 s all-out up a hill, walk down to recover.','attack the hill'),
  ]},
];

// ===== extra demo images (see img/CREDITS.md) for moves without their own photo =====
const IMG_EXTRA = {
  'bird dogs':'wg_bird-dog', 'fingertip push-ups':'wg_finger-pushup', 'fingertip plank':'wg_finger-pushup', 'knee fingertip plank':'wg_finger-pushup',
  'hands-up pike push-ups':'wg_pike-push-ups', 'feet-up pike push-ups':'wg_pike-push-ups',
  'wall handstand hold':'wg_handstand-pushup', 'wall handstand push-up negatives':'wg_handstand-pushup',
  'tuck hollow hold':'wg_hollow-hold', 'hollow hold':'wg_hollow-hold', 'hollow rocks':'wg_hollow-hold', 'long hollow hold':'wg_hollow-hold',
  'standing knee drives':'wg_high-knees', 'pistol squats':'wg_pistol-squat', 'assisted pistol to chair':'wg_pistol-squat',
  'wall scapular push-ups':'wg_scapular-pushups', 'knee scapular push-ups':'wg_scapular-pushups', 'scapular push-ups':'wg_scapular-pushups',
  'single-leg hops':'wg_single-leg-soft-landing-holds', 'deficit reverse lunges':'wg_reverse-lunges', 'back extensions, 3s hold':'wg_hyperextensions',
  'high decline push-ups':'ek_0075', 'decline archer push-ups':'ek_0075', 'heel-dig bridges':'ek_0109', 'bridge walkouts':'ek_0109',
  'knee side plank':'ek_0113', 'side plank dips':'ek_0113', 'star side plank':'ek_0113', 'knee diamond push-ups':'ek_0188',
};
for (const f of FAMILIES) for (const l of f.lv) {
  if (!l.img && IMG_EXTRA[l.n]) l.img = IMG_EXTRA[l.n];
  if (!l.img && f.run) l.img = 'Trail_Running_Walking';
}
// ===== progression steps: each move climbs through rep/time/pace steps before the next move =====
// '' drops a level (merged into the previous move's steps)
const PROG = {
  push:['3x10|3x15|3x20','3x10|3x15','3x8|3x12|3x15','3x5|3x8|3x12|3x15|3x20','3x8|3x12','3x4/s|3x6/s|3x8/s','3x5/s|3x8/s','3x1/s|3x3/s|3x5/s'],
  upchest:['3x8|3x12','3x8|3x12','3x8|3x12','3x15|3x20','3x8|3x12','3x4/s|3x6/s'],
  dips:['3x8|3x12','3x10|3x15','3x10|3x15','3x10|3x15','3x3|3x6|3x10|3x15'],
  pike:['3x5|3x8','3x6|3x10|3x12','3x6|3x10','3x15s|3x30s|3x45s|3x60s','3x3|3x5','3x2|3x5|3x8','3x2|3x4|3x6','3x1|3x2|3x3','3x1|3x3|3x5'],
  latraise:['3x8/s|3x12/s|3x15/s','3x10/s|3x12/s|3x15/s','3x12|3x15|3x20','3x8/s|3x12/s|3x15/s'],
  tri:['3x8|3x12|3x15','3x8|3x12','3x5|3x8|3x12|3x15','3x6|3x10','3x6|3x10|3x12'],
  serr:['3x10|3x15|3x20','3x10|3x15','3x10|3x15|3x20','3x8|3x12|3x15'],
  wrist:['3x15','3x15s|3x30s|3x45s','3x8|3x12|3x15','3x6|3x10','3x6|3x10|3x15','3x5|3x8|3x12'],
  row:['3x10|3x15|3x20','3x8|3x12','3x6|3x10|3x12','3x6|3x12|3x15','3x6|3x12','3x3/s|3x6/s|3x8/s','3x2/s|3x4/s|3x6/s'],
  lat:['3x8|3x12|3x15','3x5|3x8|3x12','3x8|3x12','3x6|3x12'],
  bicep:['3x8/s|3x12/s|3x15/s','3x8|3x12|3x15','3x6|3x10|3x12','3x4|3x8|3x10','3x5|3x8'],
  reardelt:['3x8|3x12|3x15','3x8|3x12','3x8|3x12|3x15','3x6|3x10|3x12'],
  grip:['3x10|3x15','3x10s|3x20s|3x30s','3x15s|3x30s|3x45s','3x15s|3x30s|3x45s','3x10s|3x20s|3x30s','3x5s/s|3x10s/s|3x20s/s'],
  ytw:['3x10|3x15','3x5|3x8|3x10','3x5|3x8','3x5|3x8'],
  cuff:['3x10|3x15|3x20','3x10/s|3x15/s|3x20/s','3x6|3x10|3x12','3x8/s|3x12/s|3x15/s'],
  back:['3x6/s|3x10/s','3x8|3x12|3x15','3x15s|3x30s|3x45s','3x8|3x12|3x15','3x10|3x15'],
  neck:['3x10|3x15','3x6|3x10','3x10s|3x15s|3x20s','3x8|3x12|3x15'],
  abs:['3x10|3x15|3x20','3x8|3x12|3x15','3x8|3x12|3x15','3x6|3x10|3x15','3x3|3x5|3x8','3x1|3x3|3x5|3x8'],
  plank:['3x20s|3x30s|3x45s','3x30s|3x45s|3x60s','','3x15s|3x20s|3x30s','3x20s|3x30s|3x45s','3x6|3x10|3x15'],
  side:['3x20s/s|3x30s/s','3x20s/s|3x30s/s|3x45s/s|3x60s/s','','3x8/s|3x12/s|3x15/s','3x15s/s|3x30s/s'],
  rot:['3x14|3x20|3x30','3x14|3x20|3x30','3x6/s|3x10/s','3x5/s|3x8/s|3x12/s'],
  hollow:['3x6/s|3x10/s','3x20s|3x30s|3x45s','3x20s|3x30s|3x45s','3x10|3x15|3x20','3x60s'],
  hipflex:['3x8/s|3x12/s','3x10|3x15|3x20','3x8/s|3x12/s','3x10s|3x15s|3x20s','3x5s|3x10s|3x15s|3x20s','3x2s|3x5s|3x10s'],
  squat:['3x10|3x15','3x15|3x20|3x30','3x8/s|3x12/s|3x15/s','3x8/s|3x12/s|3x15/s','3x5/s|3x8/s','3x3/s|3x6/s','3x3/s|3x6/s|3x10/s'],
  lunge:['3x6/s|3x10/s','3x8/s|3x12/s','3x8/s|3x12/s|3x15/s','3x6/s|3x10/s','3x8/s|3x12/s'],
  hinge:['3x10|3x15|3x20','3x8/s|3x12/s|3x15/s','3x10|3x15|3x20','3x8/s|3x12/s|3x15/s','3x8/s|3x12/s'],
  ham:['3x8|3x12','3x3|3x5|3x8','3x6|3x10|3x15','3x5/s|3x8/s|3x12/s','3x3|3x5|3x8','3x2|3x4|3x6|3x8'],
  add:['3x8/s|3x12/s|3x15/s','3x10s/s|3x20s/s|3x30s/s','3x10s/s|3x20s/s|3x30s/s','3x6/s|3x10/s'],
  abd:['3x10/s|3x15/s|3x20/s','3x10/s|3x15/s|3x20/s','3x8/s|3x12/s|3x15/s','3x10/s|3x15/s|3x20/s'],
  calf:['3x15|3x20|3x25','3x15|3x20|3x25','3x8/s|3x12/s|3x15/s','3x10/s|3x15/s|3x20/s'],
  soleus:['3x15|3x20|3x30','3x15|3x20|3x25','3x10/s|3x15/s|3x20/s'],
  tib:['3x15|3x20|3x25','3x15|3x20|3x25','3x15|3x20|3x25','3x10/s|3x15/s|3x20/s'],
  feet:['3x15|3x20|3x25','3x20s/s|3x30s/s|3x45s/s|3x60s/s','3x10s/s|3x20s/s|3x30s/s','3x6/s|3x10/s'],
  power:['3x5|3x8|3x10','3x4|3x6','3x5|3x8|3x10','3x5/s|3x8/s'],
  handstand:['3x20s|3x30s|3x45s|3x60s','3x20s|3x30s|3x45s','3x5s|3x10s|3x20s|3x30s','3x2|3x3|3x5','3x20s|3x30s|3x45s|3x60s','3x4/s|3x6/s|3x10/s','3x3|3x5|3x8','3x3s|3x5s|3x10s|3x20s|3x30s|3x45s|3x60s'],
  planche:['3x10s|3x20s|3x30s','3x10s|3x20s|3x30s|3x45s','3x5|3x8|3x12','3x3s|3x6s|3x10s|3x15s','3x3s|3x6s|3x10s','3x2s|3x5s|3x8s','3x2s|3x5s|3x8s','3x1|3x3|3x5'],
  pullup:['3x10s|3x20s|3x30s|3x45s|3x60s','3x5|3x8|3x12','3x5|3x8|3x12','3x5s|3x10s|3x20s','3x3|3x5','3x1|3x3|3x5|3x8|3x10|3x12','3x3|3x5|3x8','3x2/s|3x4/s|3x6/s','3x1/s|3x2/s|3x3/s','3x1/s|3x3/s','3x1/s|3x2/s|3x3/s'],
  muscleup:['3x10s|3x20s|3x30s','3x3|3x6|3x10','3x3|3x5|3x8','3x3|3x5','3x2|3x4','3x1|3x2|3x3|3x5','3x1|3x3|3x5'],
  lever:['3x5|3x8|3x12','3x5s|3x10s|3x15s','3x5s|3x10s|3x15s','3x3s/s|3x6s/s|3x10s/s','3x3s|3x6s|3x10s','3x2s|3x5s|3x8s|3x10s'],
  backlever:['3x2|3x3|3x5','3x10s|3x20s|3x30s','3x5s|3x10s|3x15s','3x5s|3x10s|3x15s','3x3s|3x6s|3x10s','3x2s|3x5s|3x8s|3x10s'],
  hang:['3x6|3x10|3x15','3x5|3x8|3x12','3x3|3x6|3x10','3x3/s|3x5/s|3x8/s'],
  flag:['3x10s/s|3x20s/s|3x30s/s','3x5s/s|3x10s/s|3x20s/s','3x3s/s|3x6s/s|3x10s/s','3x2s/s|3x5s/s|3x8s/s','3x2s/s|3x5s/s|3x8s/s|3x10s/s'],
  run_short:['mi1@15','mi1@12|mi1@10','mi1.5@16|mi1.5@14','mi2@20|mi2@18','mi2@17|mi2@16','mi3@25|mi3@23'],
  run_long:['mi2@30','mi2.5@32','mi3@36|mi3@33','mi4@46|mi4@43','mi5@56|mi5@52','mi6@66|mi6@62','mi8@88|mi8@82'],
  run_hill:['mi1@16','mi1.5@20','mi1.5@17','mi2@22|mi2@20','mi3@32|mi3@29'],
  run_sprint:['x6','x8','x6','x8|x10','x6|x8','x10|x12'],
};
for (const f of FAMILIES) {
  const pr = PROG[f.id];
  f.lv = f.lv.flatMap((l, o) => {
    const ts = pr ? pr[o] : l.t;
    if (ts === '') return [];
    const steps = ts.split('|');
    return steps.map((t, k) => ({...l, t, o, ot: l.t, step: k, steps: steps.length}));
  });
}
// old key → new key, per family. e.g. push: {'push-ups@3x15': 'push-ups@3x14'}
const ALIASES = {};
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
for (const f of FAMILIES) {
  f.lv.forEach(l => l.k = slug(l.n) + '@' + l.t);
  const seen = new Set(); f.lv.forEach(l => { if (seen.has(l.k)) console.warn('duplicate level key', f.id, l.k); seen.add(l.k); });
}
const FAM = Object.fromEntries(FAMILIES.map(f=>[f.id,f]));

// ===== routine: 14-slot cycle (week A + week B) =====
const DAYS = {
  COL:{n:'COLOSSUS', blurb:'legs head to toe + core', c:'#3ddc84', items:['squat','hinge','ham','add','abd','calf','soleus','tib','feet','abs','plank']},
  TIT:{n:'TITAN', blurb:'push: handstand, planche, chest, shoulders, triceps', c:'#ff5a6e', items:['wrist','handstand','planche','push','upchest','pike','dips','latraise','tri','serr']},
  IRO:{n:'IRONCLAD', blurb:'pull: pull-ups, muscle-ups, back + easy run', c:'#4aa8ff', items:['pullup','muscleup','row','lat','bicep','reardelt','cuff','back','grip','hang','run_short']},
  SUMA:{n:'SUMMIT', blurb:'skills: handstand, planche, front lever + hills', c:'#ffb02e', items:['handstand','planche','lever','pullup','lunge','hinge','power','hipflex','side','run_hill']},
  SUMB:{n:'SUMMIT', blurb:'skills: muscle-up, levers, flag + sprints', c:'#ffb02e', items:['handstand','muscleup','lever','backlever','flag','squat','ham','dips','hollow','run_sprint']},
  ODY:{n:'ODYSSEY', blurb:'long easy run + light prehab', c:'#c9ccd3', items:['run_long','tib','neck','cuff','ytw','rot']},
  REST:{n:'REST', blurb:'recover. grow.', c:'#7a7f8a', items:[], rest:true},
};
const CYCLE = ['COL','TIT','IRO','SUMA','REST','ODY','REST', 'COL','TIT','IRO','SUMB','REST','ODY','REST'];

// ===== stretches =====
// S(id, name, area, level 1-3, dynamic?, secs, perSide, muscles, how, img)
const S = (id,n,area,lvl,dyn,secs,side,mus,how,img) => ({id,n,area,lvl,dyn,secs,side,mus,how,img});
const AREAS = ['neck','shoulders','chest','arms','upper back','lower back','core','hips','glutes','thighs','calves & feet'];
const STRETCHES = [
  // dynamic (warmup)
  S('armcirc','arm circles','shoulders',1,1,30,0,['delt_f','delt_s','delt_r','cuff'],'Arms straight out to the sides. Small circles forward, growing bigger, then reverse.','Arm_Circles'),
  S('shcirc','shoulder rolls','shoulders',1,1,20,0,['trap_u','delt_s'],'Roll shoulders up, back and down in big slow circles, then reverse.','Shoulder_Circles'),
  S('dynchest','dynamic chest openers','chest',1,1,30,0,['chest_m','chest_u','delt_f'],'Swing arms open wide behind you, then cross them in front. Rhythmic, not forced.','Dynamic_Chest_Stretch'),
  S('neckmob','neck nods & turns','neck',1,1,30,0,['neck_f','neck_b','trap_u'],'Slowly nod yes 5 times, then turn no 5 times, then tilt ear to shoulder each side.','Side_Neck_Stretch'),
  S('wristcirc','wrist circles','arms',1,1,20,0,['fore_f','fore_e'],'Interlace fingers and roll wrists in circles both ways.','Wrist_Circles'),
  S('catcow','cat-cow','lower back',1,1,30,0,['erect','abs','trap_m'],'On all fours, arch your back and look up (cow), then round it and tuck your chin (cat). Flow with breath.','Cat_Stretch'),
  S('wgs','world\'s greatest stretch','hips',2,1,30,1,['hipflex','ham','glute','obl'],'Lunge forward, drop the same-side hand inside your front foot, rotate the other arm to the ceiling, return and switch.','Worlds_Greatest_Stretch'),
  S('inchworm','inchworms','thighs',1,1,30,0,['ham','delt_f','tva'],'Fold forward, walk hands out to a plank, walk feet up to hands. Repeat.','Inchworm'),
  S('legswing','leg swings (front/back)','hips',1,1,20,1,['ham','hipflex','glute'],'Hold a wall, swing one leg forward and back, growing the range.','Front_Leg_Raises'),
  S('legswingside','leg swings (side)','hips',1,1,20,1,['add','abd','glute_m'],'Face a wall, swing one leg across your body and out to the side.','Side_Leg_Raises'),
  S('hipcirc','hip circles','hips',1,1,20,0,['glute_m','hipflex','erect'],'Hands on hips, draw big circles with your hips both directions.','Standing_Hip_Circles'),
  S('ankcirc','ankle circles','calves & feet',1,1,20,1,['feet','tib','gastro'],'Lift one foot and draw slow circles with your toes both ways.','Ankle_Circles'),
  S('buttkick','butt kicks','thighs',1,1,30,0,['quad','ham'],'Jog in place kicking heels up to your butt.','Single_Leg_Butt_Kick'),
  S('jacks','jumping jacks','calves & feet',1,1,30,0,['gastro','delt_s','add','abd'],'Classic jumping jacks to raise heart rate.'),
  S('torsotwist','torso twists','core',1,1,30,0,['obl','erect'],'Feet wide, arms loose, rotate your torso side to side letting arms swing.','Standing_Lateral_Stretch'),
  // static (cooldown)
  S('chinchest','chin-to-chest','neck',1,0,30,0,['neck_b','trap_u'],'Gently drop your chin toward your chest, hands lightly on the back of your head.','Chin_To_Chest_Stretch'),
  S('sideneck','side neck stretch','neck',1,0,30,1,['trap_u','neck_f'],'Drop ear toward shoulder, opposite hand reaching down. Gentle hand assist.','Side_Neck_Stretch'),
  S('lookceil','neck extension','neck',1,0,20,0,['neck_f'],'Sit tall and slowly look up to the ceiling, lips closed.','Looking_At_Ceiling'),
  S('doorchest','doorway chest stretch','chest',1,0,30,1,['chest_m','chest_u','delt_f'],'Forearm on a door frame, elbow at shoulder height. Step through until you feel the chest open.','Elbows_Back'),
  S('crossbody','cross-body shoulder','shoulders',1,0,30,1,['delt_r','rhomb'],'Pull one straight arm across your chest with the other arm.','Shoulder_Stretch'),
  S('frontdelt','front delt stretch','shoulders',1,0,30,0,['delt_f','chest_u','biceps'],'Sit, hands behind you on the floor fingers back, slide hips forward.','Seated_Front_Deltoid'),
  S('sleeper','sleeper stretch','shoulders',2,0,30,1,['cuff','delt_r'],'Lie on your side, bottom arm at 90° in front. Gently press the forearm down toward the floor.'),
  S('ohtri','overhead triceps','arms',1,0,30,1,['triceps','lats'],'Reach one hand down your back, other hand gently pushes the elbow.','Triceps_Stretch'),
  S('bicst','seated biceps stretch','arms',1,0,30,0,['biceps','delt_f','chest_m'],'Sit with knees bent, hands behind you fingers back. Slide butt toward feet.','Seated_Biceps'),
  S('foref','kneeling forearm stretch','arms',1,0,30,0,['fore_f'],'On knees, palms down, fingers pointing back toward you. Lean back gently.','Kneeling_Forearm_Stretch'),
  S('foree','wrist extensor stretch','arms',1,0,30,1,['fore_e'],'Arm straight, palm down, gently pull the back of the hand toward you.','Side_Wrist_Pull'),
  S('child','child\'s pose','lower back',1,0,45,0,['lats','erect','glute'],'Kneel, sit hips to heels, reach arms long on the floor, forehead down.','Childs_Pose'),
  S('walllat','wall lat stretch','upper back',1,0,30,1,['lats','triceps'],'Hand on a wall overhead, sink your hips away until the side of your back stretches.','One_Arm_Against_Wall'),
  S('thread','thread the needle','upper back',1,0,30,1,['rhomb','trap_m','delt_r'],'On all fours, slide one arm under your body along the floor, rest shoulder down.','Upper_Back_Stretch'),
  S('midback','middle back stretch','upper back',1,0,30,1,['rhomb','trap_m','obl'],'Stand, hands on hips, gently rotate your torso and hold.','Middle_Back_Stretch'),
  S('kneeschest','knees to chest','lower back',1,0,30,0,['erect','glute'],'On your back, hug both knees to your chest, rock gently.','Hug_Knees_To_Chest'),
  S('cobra','cobra','core',1,0,30,0,['abs','hipflex'],'Face down, hands under shoulders. Press up lifting your chest, hips stay down.','Lower_Back_Curl'),
  S('sidebend','standing side bend','core',1,0,30,1,['obl','lats'],'Reach one arm overhead and lean to the opposite side.','Standing_Lateral_Stretch'),
  S('twist','lying spinal twist','lower back',1,0,30,1,['obl','erect','glute'],'On your back, drop both knees to one side, arms out, look the other way.','Lying_Crossover'),
  S('fig4','figure-4 stretch','glutes',1,0,30,1,['glute','glute_m'],'On your back, ankle across the opposite knee, pull that thigh toward you.','Ankle_On_The_Knee'),
  S('kneeacross','knee across body','glutes',1,0,30,1,['glute_m','abd','erect'],'On your back, pull one knee across your body toward the opposite shoulder.','Knee_Across_The_Body'),
  S('pigeon','pigeon pose','glutes',2,0,45,1,['glute','glute_m','hipflex'],'From all fours, bring one knee forward behind your wrist, back leg straight. Sink hips.'),
  S('hipflexst','kneeling hip flexor','hips',1,0,30,1,['hipflex','quad'],'Half-kneel, tuck your pelvis and shift forward until the front of the back hip stretches.','Kneeling_Hip_Flexor'),
  S('couch','couch stretch','thighs',3,0,45,1,['quad','hipflex'],'Back knee on the floor against a sofa, shin up the sofa. Tall torso, squeeze glute.'),
  S('sidequad','side-lying quad stretch','thighs',1,0,30,1,['quad','hipflex'],'Lie on your side, pull your top foot to your butt.','On_Your_Side_Quad_Stretch'),
  S('seatedham','seated hamstring','thighs',1,0,30,1,['ham','gastro'],'Sit, one leg straight, other foot to inner thigh. Hinge forward over the straight leg.','Seated_Hamstring'),
  S('toetouch','standing toe touch','thighs',1,0,30,0,['ham','erect'],'Feet together, hinge forward, let your head hang toward your toes.','Standing_Toe_Touches'),
  S('9090ham','90/90 hamstring','thighs',2,0,30,1,['ham'],'On your back, thigh vertical, hold behind the knee and straighten the leg.','90_90_Hamstring'),
  S('butterfly','butterfly','hips',1,0,30,0,['add'],'Sit, soles of feet together, knees out. Gently press knees down and lean forward.','Groin_and_Back_Stretch'),
  S('sidegroin','side-lying groin stretch','hips',1,0,30,1,['add'],'Lie on your side and open the top leg up and back.','Side_Lying_Groin_Stretch'),
  S('frog','frog stretch','hips',3,0,45,0,['add','glute'],'On all fours, slide knees wide, feet out, ankles in line with knees. Sink hips back.'),
  S('deepsquat','deep squat hold','hips',2,0,45,0,['add','soleus','feet','erect'],'Sit into your deepest squat, heels down, elbows push knees out.'),
  S('straddle','straddle stretch','thighs',3,0,45,0,['add','ham'],'Sit with legs wide, hinge forward with a flat back.','The_Straddle'),
  S('wallcalf','wall calf stretch','calves & feet',1,0,30,1,['gastro'],'Hands on a wall, one leg back straight, heel down, lean in.','Calf_Stretch_Hands_Against_Wall'),
  S('soleusst','soleus stretch','calves & feet',1,0,30,1,['soleus','feet'],'Same as wall calf but bend the back knee.','Standing_Soleus_And_Achilles_Stretch'),
  S('shinst','kneeling shin stretch','calves & feet',2,0,30,0,['tib','feet'],'Kneel with tops of feet flat, sit back on your heels, lift knees slightly.'),
  S('plantar','toe extension stretch','calves & feet',1,0,30,1,['feet'],'Kneel with toes tucked under, sit back gently onto your heels.'),
  S('dancer','dancer\'s stretch','lower back',2,0,30,1,['erect','obl','glute'],'Sit, cross one leg over the other, twist toward the top knee.','Dancers_Stretch'),
  S('bridge','wheel / back bridge','core',3,0,20,0,['abs','hipflex','delt_f','chest_m'],'On your back, hands by your ears, press up into a full back bridge.'),
];
const STR = Object.fromEntries(STRETCHES.map(s=>[s.id,s]));
STR.pigeon.img = 'wg_pigeon-stretch';

// move/stretch name → ExerciseDB gif id (hotlinked from static.exercisedb.dev; photo shows if it fails)
const GIFS = {
  "wall push-ups":'LEH9jxP', "incline push-ups (table)":'B1EVP9F', "knee push-ups":'ZOuKWir', "push-ups":'I4hDWkc',
  "archer push-ups":'A9qxk2F', "one-arm push-ups":'MUic5zN', "reverse-grip incline push-ups":'XaaRnRn', "low decline push-ups":'i5cEhka',
  "decline push-ups (chair)":'i5cEhka', "decline push-ups":'i5cEhka', "high decline push-ups":'i5cEhka', "bench dips, knees bent":'RrLske5',
  "bench dips, legs straight":'9RT8oQW', "feet-up bench dips":'9ZGnq1w', "slow feet-up bench dips":'9ZGnq1w', "chair parallel dips":'9WTm7dq',
  "wall handstand push-ups":'rQxwMxO', "deficit wall handstand push-ups":'rQxwMxO', "freestanding handstand push-up negatives":'rQxwMxO', "freestanding handstand push-ups":'rQxwMxO',
  "water-bottle lateral raises":'DsgkuIt', "lean-away bottle lateral raise":'n5cWCsI', "close-grip incline push-ups":'1YB40kg', "knee diamond push-ups":'v3vLFW0',
  "diamond push-ups":'soIB2rj', "table skull crushers":'s0HKO2I', "wall scapular push-ups":'GdMa1ET', "knee scapular push-ups":'gMyx3Qn',
  "scapular push-ups":'gMyx3Qn', "push-up plus":'pvBMLHA', "wrist circles & rocks":'2zNKRUB', "crow pose":'rQhGcin',
  "freestanding handstand":'XooAdhl', "planche lean":'LYJodFS', "straddle planche":'BL3GHeY', "full planche":'YZ4961r',
  "planche push-ups":'gw9PqGk', "door frame rows":'wd4ds3s', "towel door rows":'uTv34oq', "table rows, knees bent":'VPPtusI',
  "table rows":'1YUWDNZ', "feet-up table rows":'Mxa7Cr8', "wide table rows to sternum":'1YUWDNZ', "feet-up wide table rows":'Mxa7Cr8',
  "scapular pulls":'uTBt1HV', "feet-assisted pull-ups":'f4xtKBj', "pull-ups":'lBDjFxJ', "pull-up negatives":'lBDjFxJ',
  "archer pull-ups":'72BC5Za', "one-arm negatives":'HjdqmZa', "one-arm pull-ups":'HjdqmZa', "straight bar dips":'LQFOrMn',
  "muscle-ups":'yJUHKTn', "strict muscle-ups":'yJUHKTn', "muscle-up negatives":'yJUHKTn', "jumping muscle-ups":'yJUHKTn',
  "full front lever":'PkCN2lv', "straddle front lever":'PkCN2lv', "skin the cat":'MSfvriJ', "full back lever":'GaSzzuh',
  "straddle back lever":'GaSzzuh', "hanging knee raises":'03lzqwk', "hanging tuck raises":'03lzqwk', "hanging leg raises":'I3tsCnC',
  "toes-to-bar":'gdPIyyO', "human flag":'pQ0Mx1Z', "straddle human flag":'pQ0Mx1Z', "bed-edge back extensions":'zhMwOwE',
  "back extensions, 3s hold":'zhMwOwE', "crunches":'TFqbd8t', "reverse crunches":'nCU1Ekp', "lying leg raises":'WhuFnR7',
  "V-ups":'mbkgB44', "towel body saws":'XeMvLgE', "side plank":'RKjH6Lt', "star side plank":'VO2qeJg',
  "bicycle crunches":'1ZFqTDN', "Russian twists":'XVDdcoj', "bent-knee windshield wipers":'6sYyrRX', "windshield wipers":'UGhRD1A',
  "dead bugs":'iny3m5y', "seated knee tucks":'OyoZ3Pu', "seated straight-leg lifts":'Hgs6Nl1', "L-sit":'UpWmA5E',
  "V-sit":'ZuXu4Eq', "bodyweight squats":'6YUfHPL', "split squats":'9E25EOx', "pistol squats":'nqs5HGV',
  "walking lunges":'IZVHb27', "jumping lunges":'PM1PZjg', "glute bridges":'u0cNiij', "single-leg glute bridges":'rmEukuS',
  "Nordic curl negatives":'ZSY3MsL', "Nordic curls":'ZSY3MsL', "side-lying adductor raises":'c8f5cSY', "side-lying leg raises":'7WaDzyL',
  "side plank leg raises":'VO2qeJg', "floor calf raises":'bJYHBIN', "stair calf raises":'6HmFgmx', "single-leg stair calf raises":'0jp9Rlz',
  "slow single-leg calf raises":'0jp9Rlz', "squat jumps":'LIlE5Tn', "broad jumps":'uZKq7lo', "wrist circles":'2zNKRUB',
  "world's greatest stretch":'DFGXwZr', "inchworms":'TV87DNB', "ankle circles":'uL9CsKm', "jumping jacks":'1g5bPpA',
  "dynamic chest openers":'3uj0Ozg', "side neck stretch":'x2chWLO', "overhead triceps":'Z5YStHW', "middle back stretch":'GSDioYu',
  "knees to chest":'znP9SIh', "cobra":'01qpYSe', "standing side bend":'1jXLYEw', "side-lying quad stretch":'BWnJR72',
  "seated hamstring":'99rWm7w', "standing toe touch":'BbfB8Gb', "butterfly":'bWlZvXh', "frog stretch":'2Dk4xQV',
  "wall calf stretch":'m0tCHqc', "kneeling hip flexor":'tFGKm99', "deep squat hold":'75Bgtjy', "straddle stretch":'HIgYKAB',
  "doorway chest stretch":'iDGtjyi', "cross-body shoulder":'xifhB5W', "side-lying groin stretch":'hC6oYY5', "wrist extensor stretch":'UtmIqcI',
};
