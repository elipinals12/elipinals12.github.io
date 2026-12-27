// question balloons, checked against FAA sources (14 CFR, AIM, PHAK 8083-25C, AFH 8083-3C) in dec 2026.
// one per line: skill | question | right | wrong | wrong | why | FAA test standard items it covers
// item codes: "I.A.K1" = PA.I.A.K1.  "IV.*.R2b" = that item in every IV task.  "~text" = every item starting with that text
const RAW = `
legal|To carry passengers by day you need 3 takeoffs and landings within...|90 days|30 days|12 months|Same category and class of airplane. Tailwheel ones must be full stop.|I.A.K1
legal|How often do you need a flight review?|every 24 calendar months|every 12 months|every 5 years|At least 1 hour flying and 1 hour of ground talk with an instructor.|I.A.K1
legal|Minimum total flight time for a private certificate (Part 61)?|40 hours|20 hours|60 hours|At least 20 with an instructor and 10 solo. Most people take longer.|I.A.K1
legal|You moved house. Tell the FAA within...|30 days|90 days|1 year|After that you can't fly until you do.|I.A.K1
legal|Splitting costs with friends. You must pay at least...|your equal share|nothing|half, always|Only fuel, oil, airport fees and rental can be shared.|I.A.K2
legal|Can a private pilot be paid to fly passengers?|no|yes, up to $500|yes, with a medical|Not for compensation or hire. That takes a commercial certificate.|I.A.K2
legal|You're 30 with a third-class medical. It lasts...|60 calendar months|24 calendar months|12 calendar months|If you were 40 or older on exam day: 24.|I.A.K3
legal|You start a new medication and feel off. Your medical is still valid on paper. You...|don't fly|fly, the paper is valid|fly only in daytime|You ground yourself whenever a condition would make you unable to meet the standard.|I.A.K3
legal|You carry these to fly as pilot:|pilot certificate, photo ID, medical (or BasicMed proof)|just your logbook|just your certificate|You must show them if the FAA, NTSB or police ask.|I.A.K4
legal|BasicMed lets you fly an airplane weighing up to...|12,500 lb with 6 passengers|6,000 lb with 5 passengers|any weight|Older books say 6,000 lb. The rule changed. Also 18,000 ft and 250 knots max.|I.A.K5
legal|BasicMed needs an online course every 24 months and a doctor's checklist every...|48 months|12 months|60 months|And you must have held an FAA medical after July 14, 2006.|I.A.K5
legal|You did 3 landings last month, first flying in a year. You are...|current, maybe not proficient|proficient|neither|Current is legal. Proficient is actually good at it.|I.A.R1 XI.A.R5
legal|New airplane type, new screens. Smartest move?|fly with an instructor first|read the brochure|just go slowly|Same category doesn't mean same habits.|I.A.R2
legal|Over 200 horsepower? You need a...|high performance endorsement|type rating|commercial certificate|Complex (flaps, retractable gear, controllable prop) needs its own one too.|I.A.K2
legal|Papers in the airplane spell ARROW. The W is...|weight and balance|weather report|wing inspection|Airworthiness, Registration, Radio license (abroad), Operating limits, Weight & balance.|I.B.K1a II.A.K2
legal|Which one must be displayed where people can see it?|airworthiness certificate|registration|your medical|It stays valid as long as she is maintained by the rules.|I.B.K1a
legal|Annual inspection was done March 10. It's good through...|March 31 next year|March 10 next year|December 31|Calendar months run to the end of the month.|I.B.K1b
legal|An airplane rented out with an instructor also needs an inspection every...|100 hours|50 hours|10 hours|For carrying people for hire, or teaching in a plane you provide.|I.B.K1b
legal|Transponder check is due every...|24 calendar months|12 calendar months|100 hours|Altimeter and static checks are also 24, but only needed for IFR.|I.B.K1b VI.B.K4
legal|An Airworthiness Directive (AD) is...|mandatory|a suggestion|only for airliners|Skip it and flying is illegal. A bulletin (SAIB) is advice only.|I.B.K1c
legal|Annual expired, mechanic is at another field, plane is safe. You can get a...|special flight permit|new certificate|verbal OK from a friend|Also called a ferry permit. From the FAA.|I.B.K1d
legal|Who is primarily responsible for keeping the airplane airworthy?|the owner or operator|the mechanic|the FAA|But the pilot in command decides if she's safe for THIS flight.|I.B.K1e
legal|Which can a private pilot do on their own plane?|change the oil|rebuild the engine|patch the wing spar|That's preventive maintenance. Log it: what, date, signature, certificate number and kind.|I.B.K2
legal|Day VFR gear list includes airspeed, altimeter, compass and...|fuel gauge for each tank|attitude indicator|a radio|No gyros needed for legal day VFR. Surprising, right?|I.B.K3 I.B.K3a
legal|Night adds position lights, anticollision light, power source, and...|spare fuses you can reach|a second radio|a parachute|A landing light too, if flying for hire.|I.B.K3 XI.A.K3 ~Inoperative equipment.
legal|A Minimum Equipment List (MEL) tells you...|what may be broken and still fly|what tools to carry|minimum pilot hours|It needs an FAA letter of authorization for that exact airplane.|I.B.K3b
legal|The Kinds of Operation Equipment List (KOEL) is found in...|the airplane's flight manual|the chart supplement|your logbook|It lists the gear needed for day, night, VFR, IFR.|I.B.K3c
legal|No MEL. The clock's broken and not required. Before flying you...|disable or remove it and placard it|ignore it|wait for a new plane|Marked "Inoperative", recorded, and judged safe by a pilot or mechanic.|I.B.K3a I.B.K3d I.B.R1 II.B.R2
legal|"Experimental" on the certificate means she...|flies under special limits|is illegal|can't leave the airport|Standard = normal, utility and so on. Special = experimental, light-sport, restricted.|I.B.K4
legal|You break a flight rule because of a real emergency. That is...|allowed, as much as needed|never allowed|allowed only with a tower|Pilot in command has the final say. Send a report only if the FAA asks.|VI.C.K2
legal|Which must you report to the NTSB immediately?|an in-flight fire|a flat tire|a rough landing|Also accidents, flight control failure, midair collision, a missing plane. Written report in 10 days after an accident.|III.A.K8

engine|Pull back on the yoke. What moves?|the elevator|the rudder|the flaps|Elevator pitches, ailerons roll, rudder yaws.|I.G.K1a I.F.K3
engine|The trim wheel's job is to...|take away the pressure in your hand|make you climb|steer on the ground|Set the nose first, then trim until it stays by itself.|I.G.K1b ~Trimming the aircraft
engine|Four strokes of a piston engine:|intake, compression, power, exhaust|suck, spin, stop, rest|spark, fuel, oil, air|Suck, squeeze, bang, blow.|I.G.K1c
engine|A fixed-pitch prop shows its power on the...|tachometer|manifold gauge|compass|RPM. A constant-speed prop uses manifold pressure too.|I.G.K1c
engine|Why two magnetos?|backup and a better burn|one per fuel tank|to charge the battery|They make their own spark, so the engine runs even with a dead battery.|I.G.K1c II.F.K1a
engine|You climb but never lean the mixture. It gets...|too rich|too lean|just right|Air thins out, fuel doesn't. Rough running and fouled plugs.|I.G.K1c VI.A.K6
engine|Fuel burning in violent explosions instead of smoothly is...|detonation|preignition|vapor lock|Too lean, too hot, or too low a fuel grade. Preignition is a hot spot lighting it early.|I.G.K1c IX.C.K1
engine|Fixed-pitch prop, carb ice forming. First sign?|RPM slowly drops|oil pressure drops|engine gets louder|Full carb heat. It may run rougher while the ice melts. That's good.|I.G.K1c IX.C.K1 I.C.K3i
engine|100LL fuel is colored...|blue|red|clear|Jet A is clear or straw. Never put it in a piston avgas engine.|I.G.K1e
engine|Why fill the tanks after the last flight of the day?|less air inside, so less water forms|it is cheaper|to balance the wings|Damp air condenses as the tank cools.|I.G.K1e XII.A.K1
engine|High-wing tanks can feed the engine using just...|gravity|the battery|the propeller|Low wings need pumps.|I.G.K1e
engine|Oil pressure drops, oil temp climbs. You...|land as soon as possible|tap the gauge and go on|add fuel|Engine failure may be close. Aim for a field now.|I.G.K1e I.G.R1 I.G.R2 I.G.K2
engine|You press a brake pedal. What carries your push to the wheel?|hydraulic fluid|a cable to the prop|air from the pitot tube|Fluid doesn't squash, so your push arrives at the brake.|I.G.K1e I.G.K1d
engine|Tricycle gear beats tailwheel because it's...|steadier on the ground|lighter|faster|Weight sits ahead of the main wheels, so it resists swerving around.|I.G.K1d
engine|Ammeter shows discharge in flight. The...|alternator has quit|battery is full|engine is off|Turn off what you don't need. The battery is all you have left.|I.G.K1f IX.C.K2a I.G.R2
engine|Alternator out, battery dies. The engine...|keeps running|stops at once|loses half its power|Magnetos feed the spark by themselves.|I.G.K1f IX.C.K2a
engine|Popped circuit breaker for the radio. You may reset it...|once, if you need it and smell no smoke|until it holds|never touch it|Popping again means a real fault, and heat.|I.G.K1f I.G.R2
engine|Cabin heat in most small planes comes from...|air around the exhaust|the battery|friction|A cracked muffler can leak carbon monoxide into the cabin.|I.G.K1i I.H.K1f
engine|Pitot heat is an example of...|anti-ice|navigation|cabin heat|Most training planes are NOT approved for flight in icing at all.|I.G.K1j IX.C.K4 I.F.R2
engine|Pilot must use oxygen after 30 minutes above cabin altitude...|12,500 ft|10,000 ft|18,000 ft|All the time above 14,000. Offered to everyone above 15,000.|I.G.K1l IX.C.K4 I.H.K1a
engine|Autopilot does something odd. First move?|disconnect and hand fly|reprogram it|watch what happens|Fly the plane first. Know every way to switch it off.|I.G.R3 ~Management of automated navigation VIII.E.K4 II.B.R1
engine|Glass screen vs round dials: a computer turns motion into the attitude picture. It's the...|AHRS|ADS-B|ELT|The air data computer (ADC) handles speed and height.|I.G.K1g I.G.K1h
engine|Cold morning start. Too much priming can cause...|an engine fire|carb ice|a flat battery|If it catches fire: keep cranking to suck the flames in, then mixture off, fuel off.|II.C.K1 II.C.K4
engine|Engine just started. Oil pressure stays at zero for 30 seconds. You...|shut down|rev it up|taxi and see|Metal is grinding dry. In real cold, allow a bit longer.|II.C.K4 II.C.K3
engine|Starter cranks and cranks. You should...|stop and let it cool|hold it until it starts|push harder|Starters overheat quickly. Follow the handbook's limit.|II.C.K3
engine|Dead battery, using an external power cart. First check...|voltage, polarity and the handbook steps|tire pressure|the weather|Wrong hookup cooks the electronics. Keep everyone clear of the prop.|II.C.K2
engine|Before the starter: window open and shout...|"Clear prop!"|"Fore!"|"All aboard!"|Then look, wait, and start. Treat every prop as if it could turn by itself.|II.C.R1 II.C.K1
engine|Mag check: switch to one mag and RPM doesn't drop at all. That's...|suspicious, mag may not be grounding|perfect|a strong engine|A dead ground wire means a "hot" prop on the ramp.|II.F.K1b II.F.K1a

gauges|Which ones use the static port?|airspeed, altimeter, vertical speed|just airspeed|compass and turn needle|Only airspeed also uses the pitot tube.|I.G.K1h ~Function and operation
gauges|Pitot tube AND its drain clog. In a climb, airspeed reads...|higher and higher|zero|correct|It acts like an altimeter. Don't chase it with the nose!|IX.C.K2c ~Instrument limitations and potential errors
gauges|Pitot opening clogs but the drain stays open. Airspeed goes to...|zero|the red line|the last value|The trapped pressure leaks out through the drain.|IX.C.K2c
gauges|Static port clogs. The altimeter...|freezes|spins|reads zero|Vertical speed shows zero too. Use alternate static air.|IX.C.K2c
gauges|Using alternate static air inside the cabin usually makes the altimeter read...|a bit high|a bit low|zero|Cabin pressure is a little lower than outside.|IX.C.K2c I.G.K2
gauges|Vacuum pump fails. Which two slowly lie?|attitude and heading indicators|airspeed and altimeter|compass and tachometer|Cover them up! The turn coordinator is usually electric.|IX.C.K2b I.G.K1h
gauges|Heading indicator slowly drifts. Fix it by...|matching it to the compass in level flight|tapping it|adding power|About every 15 minutes. It's called precession.|I.G.K1h ~Instrument limitations and potential errors
gauges|Screens go black. You use...|standby instruments and eyes outside|your phone's game|the radio|Then load shedding and land. Practice this before you need it.|IX.C.K2d
gauges|Altimeter set to 29.92 shows...|pressure altitude|true altitude|height above ground|Correct that for temperature and you get density altitude.|I.G.K1h I.F.K2a
gauges|On the ground, set the altimeter right. It should match field elevation within...|75 ft|10 ft|300 ft|Otherwise have it checked.|II.F.K1b I.G.K1h
gauges|Altimeter setting drops 1.00 inch. That's about how many feet?|1,000|100|10,000|1 inch of mercury is about 1,000 ft down low.|I.G.K1h I.C.K3
gauges|Flying from warm air into very cold air, true altitude is...|lower than shown|higher than shown|exact|"From hot to cold, look out below."|I.G.K1h ~Instrument limitations and potential errors
gauges|Corrected for position error, indicated airspeed becomes...|calibrated|true|ground|Then thin air correction gives true. Add wind for groundspeed.|I.G.K1h VI.A.K5d I.D.K3a
gauges|Climbing at a steady indicated speed, true airspeed...|increases|decreases|stays the same|Roughly 2% per 1,000 ft.|VI.A.K5d I.D.K3a
gauges|Compass turning error: turning from north, the compass at first...|lags behind|leads ahead|is perfect|From south it leads. UNOS: Undershoot North, Overshoot South.|VI.A.K2
gauges|Heading east, you speed up. Compass swings toward...|north|south|west|ANDS: Accelerate North, Decelerate South. No error on north or south headings.|VI.A.K2
gauges|Turn coordinator shows...|rate of roll and turn|pitch|bank angle exactly|A standard rate turn is 3° per second: 2 minutes for a full circle.|I.G.K1h ~Indication of the aircraft attitude
gauges|White triangle on top of the airspeed's white arc is...|max flaps speed|stall speed|cruise speed|Bottom of white: stall with flaps down. Bottom of green: stall clean.|I.F.R2 IX.A.K3
gauges|Which speed is NOT marked on the dial?|maneuvering speed (Va)|never exceed|flaps range|It changes with weight, so look it up.|I.F.R2 V.A.K2c

perf|Hot, high, humid. The airplane...|performs worse|performs better|doesn't care|Three H's: all make the air thinner.|I.F.K2 I.F.K2a IV.*.K1 VII.A.R4
perf|Standard sea level air is 29.92 inches and...|15°C|0°C|25°C|It cools about 2°C per 1,000 ft.|I.F.K2a I.C.K3c
perf|Each 1°C hotter than standard adds roughly how much density altitude?|120 ft|10 ft|1,000 ft|A 35°C day at 5,000 ft can feel like 8,600.|I.F.K2a I.F.K1 VI.A.K5d
perf|Chart says 1,000 ft of takeoff roll. Plan for...|clearly more|exactly 1,000|less|A new plane and a test pilot made that chart. Many pilots add half again.|I.F.R1 I.F.R3 I.F.K1 I.F.K2b
perf|Grass or soft runway makes the takeoff roll...|longer|shorter|the same|More rolling drag. Wet grass also makes stopping longer.|I.F.K2d ~Takeoff surface ~Landing surface
perf|Taking off with a 10% tailwind (6 kt of 60) stretches the roll about...|21%|1%|10%|Ground speed is squared in the distance. A small tailwind costs a lot.|~Tailwind I.F.K2d
perf|A 10% headwind on landing shortens the roll about...|19%|1%|50%|Same squared rule, in your favor.|~Effects of atmospheric conditions, including wind, on approach IV.N.K2
perf|10% more weight means takeoff distance grows at least...|21%|5%|0%|Heavier: higher liftoff speed AND slower to speed up.|I.F.K2e I.F.K2f
perf|Uphill runway: takeoff roll is...|longer|shorter|unchanged|Landing uphill is shorter.|I.F.K2d ~Selection of runway
perf|90 degree crosswind, 20 knots. Same wind at 30° off the nose gives a crosswind of...|10 knots|20 knots|2 knots|sin 30° = one half. At 60° it's about 17.|~Crosswind I.F.K1
perf|"Maximum demonstrated crosswind" is...|what the test pilot was shown to handle|always a legal limit|a stall speed|Your own limit should be lower at first.|~Crosswind I.F.R2
perf|Center of gravity too far forward. She...|needs more elevator to flare|spins easily|flies faster|Higher stall speed too. Far aft: unstable, spin hard to stop.|I.F.K2e I.F.K2f
perf|Flap setting for takeoff should be...|what the handbook says|always full|always zero|Flaps shorten the roll but hurt the climb.|I.F.K2c ~Appropriate airplane configuration
perf|Longest range comes at...|best lift-to-drag speed|top speed|slowest speed|Longest time in the air (endurance) is slower still.|I.F.K1 VI.A.K6
perf|"Behind the power curve" means going slower needs...|more power|less power|no power|Pulling back won't climb you. Lower the nose or add power.|VII.A.K1 I.F.K3
perf|Water on the runway, high speed, no braking. You are...|hydroplaning|stalling|taxiing|Roughly 9 × the square root of tire pressure, in knots. Land slow, use the air to brake.|~Landing surface I.F.K2d
perf|Leaving a mountain airport on a hot day, lean the mixture...|for best power before takeoff|only at night|never|Full rich up high makes less power. Follow the handbook.|I.F.K2b IV.N.K2 ~Potential engine failure in takeoff

makers|What causes all weather, really?|uneven heating by the sun|the moon|airplanes|Warm air rises, cool air flows in.|I.C.K3 I.C.K3c
makers|Northern hemisphere: wind around a LOW spins...|counterclockwise and inward|clockwise and outward|straight out|Highs do the opposite. Coriolis bends it.|I.C.K3b I.C.K2b
makers|Unstable air gives you...|puffy clouds, bumps, good visibility|flat clouds, smooth, haze|fog|Stable: flat clouds, steady rain, smooth and hazy.|I.C.K3a I.C.K3f
makers|Temperature goes UP as you climb. That's an...|inversion|occlusion|updraft|A lid. Traps haze and fog, and wind shear can hide on top.|I.C.K3a I.C.K3l
makers|Ground 20°C, dew point 12.4°C. Puffy cloud bases at about...|3,000 ft|300 ft|8,000 ft|Spread ÷ 2.5 × 1,000 ft (they close at 2.5°C per 1,000 ft).|I.C.K3d I.C.K3f
makers|Cold front passing brings...|wind shift, gusts, then clear and cooler|days of drizzle|no change|Steep and fast: short, rough showers. Warm fronts are slow, low and gray.|I.C.K3e
makers|Every front you cross has a change in...|wind direction|runway length|gravity|Temperature and pressure change too.|I.C.K3e I.C.K3b
makers|A thunderstorm needs moisture, unstable air and...|a lifting push|cold ground|night time|Stages: cumulus (all up), mature (rain starts, up and down, worst), dissipating (all down).|I.C.K3h
makers|Microburst: headwind jumps up, then...|a downdraft and a big tailwind|calm|a rainbow|Lasts 5 to 15 minutes, up to 6,000 ft/min down. Never fly through one.|I.C.K3h ~Windshear IV.*.R2b VII.B.R6 VII.C.R6 VII.D.R4
makers|Line of storms ahead of a cold front is a...|squall line|jet stream|ridge|Often the nastiest of all.|I.C.K3h
makers|Smooth lens-shaped clouds over mountains warn of...|mountain wave, strong turbulence|calm air|snow only|Cross ridges at 45° with plenty of height, so you can turn away.|I.C.K3b I.C.K3g
makers|Fog on a clear, calm night over land is...|radiation fog|advection fog|upslope fog|Advection fog is moist air sliding over something cooler. Needs wind, can last days.|I.C.K3j
makers|Ice forms on you when you're in visible moisture and it's...|at or below freezing|dry and cold|above 15°C|Worst: freezing rain, clear ice. Leave at once: turn back or change altitude.|I.C.K3i I.C.R1c
makers|Frost forms when a surface is below the dew point and...|below freezing|above freezing|wet|Remove it all. Rough wings lift less and stall sooner.|I.C.K3k
makers|Smoke, haze and volcanic ash all cut visibility. Which must you never enter?|volcanic ash|haze|mist|It sandblasts the windows and can wreck an engine.|I.C.K3l
makers|"Moderate" turbulence means...|you strain at the belt but keep control|no bumps|out of control|Slow to maneuvering speed, hold attitude, let height wander.|I.C.K3g V.A.K2c
makers|Biggest danger right behind a storm that isn't a cloud?|gust front and shear|nice sunset|dry air|Outflow can hit 15 to 20 miles out.|~Windshear

weather|Best single place to get a preflight briefing by phone or web?|Flight Service (1800wxbrief)|a TV app|the fuel desk|Ask for a "standard briefing". 1-800-WX-BRIEF.|I.C.K1 I.C.K2
weather|Leaving in 8 hours. Ask for an...|outlook briefing|abbreviated briefing|no briefing|Outlook for 6+ hours ahead. Abbreviated updates one you already have.|I.C.K1
weather|A forecast for the area 5 miles around an airport is a...|TAF|METAR|PIREP|METAR = what is. TAF = what will be. Usually good for 24 or 30 hours.|I.C.K2c
weather|In a TAF, "FM271500" means...|from 15:00 Zulu on the 27th, a lasting change|visibility 1,500 ft|until 3 pm local|TEMPO = short spells. PROB40 = 40% chance.|I.C.K2c I.D.K3b
weather|A report from a pilot in the air ("UA") is a...|PIREP|SIGMET|TAF|Best source for cloud tops, ice and bumps. Give them too!|I.C.K2a
weather|SPECI is...|an unscheduled METAR because things changed|a special price|a forecast|AUTO means no human checked it.|I.C.K2a
weather|Lines close together on a surface analysis chart mean...|strong wind|calm wind|fog|Isobars join equal pressure. Tight = steep.|I.C.K2b
weather|Quick map of ceilings and visibility now?|CVA chart|weight chart|sectional chart|Ceiling and Visibility Analysis. Situational only, not for go/no-go by itself.|I.C.K2b
weather|The tool that replaced text area forecasts?|GFA, an interactive map|ELT|ATIS|Graphical Forecasts for Aviation: clouds, wind, ice, for hours ahead.|I.C.K2d
weather|Winds aloft "2715-08" means...|270° true at 15 kt, −8°C|15° at 27 kt|27 kt gust 15|9900 = light and variable. Over 100 kt they add 50 to the direction.|I.C.K2e
weather|Convective outlook (AC) predicts...|thunderstorm risk|fog|wind at 9,000 ft|From marginal up to high risk.|I.C.K2f
weather|Worst news for small planes: a convective SIGMET is about...|severe storms|light rain|birds|SIGMET: severe ice or turbulence for everyone. AIRMET: moderate stuff that matters to little planes.|I.C.K2g
weather|AIRMET Zulu warns about...|icing and freezing level|turbulence|fog and mountains hidden|Sierra = can't see. Tango = turbulence. Zulu = ice.|I.C.K2g
weather|Weather on your tablet screen can be how old?|15 to 20 minutes, or more|always live|1 second|Use it to stay far away, never to pick a path between storms.|I.C.K4 I.C.R2 I.C.R2a I.C.R2c I.C.R2b
weather|Your personal minimums should be...|stricter than legal, written down beforehand|the legal minimum|whatever feels fine today|Decide on the ground, not when you're tempted.|I.C.R1b
weather|Clouds lower than forecast, halfway there. You...|turn back or divert early|press on, almost there|go under at 300 ft|Continuing into bad weather is one of the deadliest mistakes.|I.C.R1 I.C.R1a VI.C.R3 I.C.R2b
weather|ATIS is...|recorded airport info with a letter name|a radar|a weather balloon|Say the letter on first call. ASOS/AWOS are robots that read out weather each minute.|III.B.K4

airspace|Class A starts at...|18,000 ft|10,000 ft|the ground|Instrument flights only. Everyone on 29.92.|I.E.K1
airspace|Solid blue rings on the chart, upside-down wedding cake. That's...|Class B|Class C|Class E|Class C is solid magenta. Class D is dashed blue.|I.E.K2 I.E.K1
airspace|Class C needs two-way radio, transponder and...|ADS-B Out|a clearance|an instrument rating|If they say your callsign, you're in contact. "Aircraft calling, stand by" is not.|I.E.K1 I.E.R1 VI.B.K4
airspace|A dashed magenta circle around an airport means Class E starts at...|the surface|1,200 ft|18,000 ft|Fuzzy magenta: it starts at 700 ft above ground.|I.E.K2 I.E.K1
airspace|Class G below 1,200 ft, daytime. Minimum to stay legal?|1 mile, clear of clouds|3 miles, 5-1-2|5 miles|At night it's 3 miles and 500/1,000/2,000.|I.E.K1
airspace|Class B weather minimum for you?|3 miles and clear of clouds|1 mile|5 miles|ATC is separating everyone there.|I.E.K1
airspace|Above 10,000 ft in Class E you need 5 miles and clouds...|1,000 below, 1,000 above, 1 mile beside|500 below only|just clear|Everyone is faster up there.|I.E.K1
airspace|Ceiling is 800 ft at a Class D field, visibility 2. To leave you could ask for...|special VFR|a discount|Class A clearance|1 mile, clear of clouds, day only unless instrument rated. You must ask, they won't offer.|I.E.K4
airspace|Prohibited area on the chart. You...|never enter|enter quietly|enter above 500 ft|Restricted: only with permission. Think missiles.|I.E.K3
airspace|Military Operations Area (MOA). VFR you may...|enter, but be very careful|never enter|enter with a clearance only|Call Flight Service or ATC to see if it's hot.|I.E.K3
airspace|Gray line labeled "VR1207" is...|a low fast military route|a road|a river|4 numbers = at or below 1,500 ft. 3 numbers = some part above.|I.E.K3 I.E.K2
airspace|The President visits. Suddenly there's a...|TFR, check NOTAMs|parade lane|new runway|Temporary Flight Restriction. Check right before every flight.|I.E.K3 II.A.R5
airspace|Around Washington DC there's a special rules area (SFRA). You need...|training, a flight plan and a code|nothing|just a tall antenna|Fighters do come up.|I.E.K3 II.A.R5
airspace|An interceptor rocks its wings beside you. You...|rock yours, follow, call 121.5|speed away|ignore it|Squawk 7700 unless told otherwise.|I.D.K6
airspace|Airport symbol is blue. That means it has...|a control tower|water runways|no fuel|Magenta = no tower. Little ticks around it = fuel.|I.E.K2
airspace|"CT 118.3 ★" the star means...|part-time tower|best tower|closed|When it closes, use the CTAF, and the airspace may change class.|I.E.K2 III.A.K1
airspace|Big bold "12⁵" in a chart square means...|highest thing there tops out near 12,500 ft|125 ft|12.5 miles wide|Maximum elevation figure. Terrain and obstacles, above sea level.|I.E.K2 VI.A.K3
airspace|Lowest you can fly over a city?|1,000 ft above anything within 2,000 ft|500 ft|as low as you like|Elsewhere 500 ft up. Over empty land or water, 500 ft from any person or thing.|I.D.K2 I.E.K1
airspace|Max speed below 10,000 ft?|250 knots|200 knots|no limit|200 near Class C and D airports, and under Class B.|I.E.K1

nav|Magnetic course 090, more than 3,000 ft up. Good VFR altitude?|5,500|4,500|6,000|East is odd, plus 500. West is even, plus 500. Magnetic course, not heading.|I.D.K2 VI.A.K4b
nav|Day VFR fuel reserve?|30 minutes|10 minutes|1 hour|45 at night. Smart people keep an hour.|I.D.K3c I.D.R6
nav|60 miles at 120 knots takes...|30 minutes|60 minutes|2 hours|Time = distance ÷ speed. 120 knots is 2 miles a minute.|I.D.K3a VI.A.K5c I.D.K3
nav|Burning 8 gallons an hour for 1.5 hours uses...|12 gallons|8 gallons|15 gallons|Then add climb, taxi and reserve.|I.D.K3c
nav|True course to magnetic: variation is 10° East. You...|subtract 10|add 10|ignore it|"East is least, west is best."|VI.A.K5a VI.A.K2 I.D.K3a
nav|Variation comes from the Earth. Deviation comes from...|metal and electrics in your plane|the wind|the sun|The little card by the compass corrects it.|VI.A.K2
nav|You land at 14:30 Pacific Standard (UTC−8). In Zulu that's...|22:30|06:30|14:30|Pilots everywhere share one clock.|I.D.K3b
nav|Flying by matching the ground to the chart is...|pilotage|dead reckoning|autopilot|Dead reckoning = heading, speed and time. Use both.|VI.A.K1 VI.A.K7
nav|Best checkpoint?|a lake beside a highway crossing|one lonely farm|a cow|Big, unique, close to your route, every 10 miles or so.|VI.A.K4c VI.A.K3 VI.A.K4a
nav|The angle you aim off to cancel the wind is the...|wind correction angle|angle of attack|deviation|Course plus this angle is your heading.|VI.A.K5b VI.A.K5a
nav|You reach a checkpoint 5 minutes late. That means...|more headwind, so recheck fuel|a slow watch|nothing|New groundspeed, new arrival time, new fuel math.|VI.A.K7 VI.A.R3 I.D.K3b I.D.R6
nav|VFR flight plan: after landing you must...|close it yourself|do nothing|call the tower only|30 minutes late and they start looking for you.|I.D.K5
nav|VFR flight plan is filed with Flight Service, and starts working when you...|activate it|print it|buy fuel|It holds who, what, route, time, fuel, people aboard. It's for rescue, not ATC.|I.D.K4 I.D.K5
nav|Your VOR needle is centered with a FROM flag on 090. You're...|east of the station|west of the station|on top of it|Radials point out from the station, like spokes.|VI.B.K1 VIII.F.K2
nav|Before trusting a VOR, listen for...|its Morse code ID|music|the tower|No ID = maybe down for repairs. Needle half scale is about 5° off.|VI.B.K1 VI.B.R4 ~Limitations of the navigation system VIII.F.K2
nav|GPS needs how many satellites for a 3D position?|4|1|2|5 to check itself (RAIM), 6 to kick out a bad one.|VI.B.K2
nav|GPS database is out of date. For VFR...|don't trust it alone, check the chart|it's always fine|it switches off|Airspace and frequencies change every 28 days.|VI.B.K2 II.B.K3 ~Limitations of the navigation system
nav|Tablet dies mid-flight. Good thing you had...|a backup chart and power|a spare goose|a game|Tablets overheat and run out. Plan for it.|I.D.K1a I.D.R7 ~Use of an electronic flight bag VI.B.R4
nav|"Flight following" gives you...|radar traffic calls when they have time|right of way|a guarantee of no traffic|Still your eyes, your job. They may drop you when busy.|VI.B.K3 III.A.K7 I.D.R5 VIII.F.K3
nav|ADS-B Out does what?|broadcasts your position|plays weather|steers|ADS-B In is the part that shows YOU traffic and weather.|VI.B.K4
nav|Lost! The five C's start: Climb, Communicate, then...|Confess, Comply, Conserve|Cry, Circle, Crash|Cruise, Coast, Call home|Higher sees farther and hears better.|VI.D.K1 VI.D.K2 VI.D.R4
nav|Best habit to never get lost?|write the time over each checkpoint|follow birds|fly lower|Last known spot + time + heading = a small circle to search.|VI.D.R3 VI.D.K1
nav|Unsure where you are and fuel's getting low. Ask for help...|now|after 30 more minutes|never, it's embarrassing|121.5 or any ATC. They can spot you on radar.|VI.D.R4 VI.D.K2 VI.C.R5 ~When to seek assistance
nav|Diverting. First thing?|turn roughly toward it, then refine|compute perfectly while circling|call home|Pick one with enough runway, fuel, weather. Then heading, distance, time, fuel.|VI.C.K1 VI.C.R4 VI.C.R5 VI.C.R3
nav|Route goes over a wide lake. Higher altitude helps because...|you can glide to shore|it's prettier|it's warmer|Plan height by glide distance, terrain, wind and clouds.|I.D.K1 I.D.K2 VI.A.K4b VI.A.K4a I.D.R3 II.A.K4

signs|Red sign, white letters "18-36". It's...|a runway, hold here|a parking spot|a taxiway name|Yellow on black = where you are. Black on yellow = where things are.|II.D.K3 II.D.K6c
signs|Yellow lines: two solid, two dashed. You're on the solid side. You...|stop, need permission to cross|drive over|park|Dashed side: cross and get fully clear of the runway.|II.D.K3 II.D.K6c ~Runway incursion
signs|Taxiway lights are blue at the edge and...|green in the center|red in the center|white in the center|Runway edges are white. Lights at the far end look red.|XI.A.K2 II.D.K3 XI.A.K6
signs|Big yellow X on a runway?|closed|treasure|cross here|Chevrons: not for landing or taxi either.|II.D.K3
signs|White arrows leading to a line on the runway. The part before is...|okay for takeoff, not for landing|closed|for helicopters|A displaced threshold, usually because of something tall.|II.D.K3
signs|Ground says "Taxi to runway 27 via Alpha." You reach runway 18 on the way. You...|stop and wait for a clearance to cross|cross it|take off|Every runway crossing needs its own OK, even closed ones.|II.D.K2 II.D.K6c II.D.R4 ~Runway incursion
signs|You expected "left on Bravo" and maybe heard it. That trap is...|expectation bias|hypoxia|precession|Write it down, read it back. Ask if unsure.|II.D.R2 I.H.R4
signs|Unsure where you are on the airport. Stop and...|ask for progressive taxi|guess|turn off the radio|They'll steer you turn by turn. Just don't stop on a runway.|II.D.K6a II.D.K6e II.D.R3
signs|Before moving, have ready the...|airport diagram with hot spots|camera|flight plan copy|Hot spots are places where people get confused. In the Chart Supplement.|II.D.K1 II.D.K6a
signs|Windsock points east. Wind is from the...|west|east|south|The small end points where the wind goes. A tetrahedron points into it.|II.D.K4 III.B.K2
signs|Segmented circle at an airport shows...|traffic pattern direction|parking|a helipad|L-shapes show which way to turn.|II.D.K4 III.B.K2
signs|Beacon flashing white and green is a...|civilian land airport|military field|hospital|White, white, green = military. Yellow, white = seaplanes. On in daytime = weather is below VFR.|XI.A.K2
signs|To switch on runway lights at a quiet airport, click the mic...|3, 5 or 7 times|once|for 10 seconds|On the CTAF, within 5 seconds. 7 = brightest. Lasts 15 minutes.|XI.A.K2
signs|Red lights in the runway ahead light up as you line up. That is...|runway status lights: stop, it's not safe|a welcome|approach lights|Never cross red, even if you were cleared. Tell ATC.|III.A.K9
signs|Taxiing at night: strobes...|off if they blind others|always on|only in rain|Nav lights on, taxi slowly, beacon on when the engine runs.|II.D.K5 II.D.K6d XI.A.K6 XI.A.R4
signs|While taxiing, your eyes and head belong...|outside|in your checklist|on your phone|Do checklists when stopped. No chatter: sterile cockpit.|II.D.R1 II.F.R1 II.D.K6a
signs|Tower suddenly changes your runway. You...|stop and re-brief it|hurry|say nothing|New distance, new wind, new route. Ask for time.|II.F.R2 II.D.R3
signs|LAHSO means tower wants you to land and...|stop before a crossing runway|leave quickly|fly over|You can say no! Students shouldn't accept. Know the distance available. Go-around still allowed.|~Land and hold short IV.N.R9
signs|Landing: plan to use which part of the runway?|the first third|the middle|the last third|Not down by then? Go around.|~Selection of runway IV.N.R1

radio|Where do you find an airport's frequencies?|chart and Chart Supplement|your logbook|the wing|Also on the tablet or the GPS database.|III.A.K1 VIII.F.K1 II.D.K1 II.D.K6b
radio|"Roger" means...|I heard you|yes|I will do it|"Wilco" = will comply. "Affirmative" = yes.|III.A.K2 III.A.R4 III.A.R1
radio|"Say again" vs "Repeat"? If unsure what they told you...|ask again|guess|stay silent|Never act on a half-heard clearance.|III.A.R1 III.A.R4 VIII.F.K1
radio|Tower: "Line up and wait." You...|enter the runway and hold|take off|hold short|No takeoff until you hear "cleared for takeoff".|II.D.K2 III.A.K2 III.B.K1
radio|VFR transponder code?|1200|7500|0000|Mode C sends altitude. ALT on whenever moving, on the ground too.|III.A.K4
radio|Need Mode C and ADS-B Out within 30 miles of...|big Class B airports|every airport|the coast|The "Mode C veil". Also in and above Class C, and above 10,000 ft (over 2,500 up).|III.A.K4 VI.B.K4
radio|Changing codes, avoid rolling through...|7500, 7600, 7700|1200|4444|You could set off alarms by accident.|III.A.K4
radio|Radio silent all at once. First check...|volume, plugs, frequency|the engine|the flaps|Stuck mic, headset jack, popped breaker, then alternator.|III.A.K6 III.A.K5
radio|Radio really dead, in good weather, towered field. You...|squawk 7600, join the pattern, watch for lights|leave the country|land anywhere without looking|Rock your wings by day, flash your light by night to say "got it".|III.A.K5 III.A.K3
radio|Flashing red light from the tower while you fly:|airport unsafe, don't land|cleared to land|speed up|On the ground: get off the runway.|III.A.K3
radio|On the ground: flashing green?|cleared to taxi|cleared for takeoff|stop|Steady green = take off. Flashing white = go back to where you started.|III.A.K3
radio|When should you say "Mayday"?|as soon as you're in serious danger|only after a crash|never|"Pan-pan" for urgent but not yet deadly. Nobody gets in trouble for asking.|III.A.R2 IX.B.K6 ~When to seek assistance
radio|Traffic "2 o'clock". Look...|ahead and to the right|behind|left|Clock is based on your track. In a crosswind, adjust.|VIII.F.K3 III.B.R1 VIII.F.R2

landing|Pattern order:|upwind, crosswind, downwind, base, final|base, final, downwind|final, upwind, base|Usually 1,000 ft up. Enter at 45° to the middle of downwind.|III.B.K1 III.B.K2 V.B.K4
landing|Two planes on approach. Who goes first?|the lower one|the faster one|the bigger one|But no cutting in to grab it.|III.B.K3
landing|Best defense against a midair?|look outside in small steps|fly faster|trust the radio|10° slices, a second or more each. Traffic that doesn't move in the window is the one that hits you.|~Collision hazards III.B.R1
landing|Before any maneuver, first do...|clearing turns|a photo|a radio song|Two 90° turns, looking everywhere. Low wing: lift the wing. High wing: dip it.|~Collision hazards
landing|Wake from a big jet is worst when it's...|heavy, clean and slow|light and fast|parked|It sinks behind and drifts with the wind. Light crosswind can hold it on your runway.|~Wake turbulence III.B.R3 II.F.R3
landing|Taking off behind a jet that just took off. Lift off...|before its liftoff point, then turn upwind|after its liftoff point|right behind it|Stay above and upwind. Wait 3 minutes if you start partway down.|~Wake turbulence II.F.R3
landing|A stable approach means...|steady path, speed, and set up early|many corrections|diving at the end|Not stable by 500 ft? Go around.|~A stabilized approach IV.M.R9 ~Low altitude maneuvering
landing|Low and slow on final. Fix it with...|power, plus small nose change|just pull up|more flaps|Height and speed are your energy. Both low = add energy.|~A stabilized approach
landing|Gusts 10 over the steady wind. Add how much to approach speed?|5 knots (half)|10 knots|0|Half the gust factor. Less flap can help too.|IV.*.K2 ~Windshear ~Wind correction techniques on approach
landing|Sudden speed loss on final from windshear. You...|full power, go around|pull hard|add flaps|Don't wait to see if it gets better.|~Windshear IV.N.R2 III.B.R3
landing|Drifting left over the runway in the flare. Use...|a bit of right wing down, left rudder|just rudder|flaps|Land on the upwind wheel first. Never touch down sideways.|~Wind correction techniques on approach ~Wind correction techniques on takeoff IV.M.R8 ~Crosswind
landing|Nose bouncing up and down after touchdown (porpoise). You...|add power and go around|push forward|brake hard|Chasing it makes it grow until the nose gear breaks.|IV.N.R1 IV.B.R3a
landing|Short field: cross the fence at...|the handbook speed, full flaps, aim precise|extra speed|no flaps|Then brakes, flaps up. Without a number: 1.3 × stall, or less.|IV.F.K1 IV.F.K2 IV.F.K3
landing|Soft field: keep weight off the...|nosewheel|tail|wing|Hold it off, a touch of power, no brakes, and don't stop in the mud.|IV.D.K1 IV.D.K2 IV.D.K3
landing|Forward slip is for...|losing height without gaining speed|going faster|turning around|One wing low, opposite rudder. Great with no flaps.|IV.M.K1 IV.M.K4 IV.M.K2
landing|During a slip, watch out: airspeed may...|read wrong|double|stop|And some planes limit slips with flaps, or fuel may slosh off the outlet.|IV.M.R7
landing|In a slip with crosswind, lower the wing...|into the wind|away from the wind|either|Then straighten out before touching down.|IV.M.K3 IV.M.R8
landing|Within a wingspan of the ground she floats. That's...|ground effect|a thermal|a stall|Less induced drag. Too fast = long float.|IV.C.K4 I.F.K3 IV.*.K2

takeoff|Soft field takeoff: lift off early, then...|stay low until fast enough to climb|climb steeply|retract everything|Ground effect lets you fly too slow to climb. Speed up in it first.|IV.C.K4 IV.C.K5 IV.C.K3 IV.C.K1
takeoff|Why hold the nose up on a soft field roll?|moves weight from wheels to wings|better view|cools the engine|And don't stop on the mushy stuff. Keep rolling.|IV.C.K5
takeoff|P-factor pulls left because...|the down-going blade bites more|the pilot sits left|the fuel is heavier|Strongest slow, nose high, full power.|IV.C.K6 I.F.K3
takeoff|Not at 70% of liftoff speed by half the runway. You...|abort|keep hoping|pull harder|Pick your abort point before you start.|~Rejected takeoff ~Potential engine failure ~Selection of runway
takeoff|Door pops open right after takeoff. You...|fly the plane, land normally|slam it shut now|jump|Noisy, not dangerous. Distraction is what kills.|IX.C.K5 IX.C.R2 IX.C.R4
takeoff|Say your engine-out plan out loud...|before every takeoff|after landing|only on tests|"Below 500 ft, land ahead." Beats the freeze of surprise.|~Potential engine failure II.F.R4 IX.C.R4
takeoff|Climbing out into the sun near an airport. Good idea to...|lower the nose now and then to look|close your eyes|turn lights off|Lights on makes you easier to see.|~Collision hazards ~Distractions
takeoff|Max climb angle speed Vx is ___ than Vy.|slower|faster|the same|They move closer as you go up, and meet at the absolute ceiling.|~Best angle of climb
takeoff|Seat belts: before takeoff you must...|show how they work and tell them to buckle|hope they know|only buckle kids|Taxi, takeoff and landing. You keep yours on the whole flight.|II.B.K1
takeoff|SAFETY briefing includes belts, air, fire extinguisher, exits, talking and...|"Your questions?"|yelling|yawning|Tell them when to be quiet, too.|II.B.K1 II.B.R3 IX.D.K2
takeoff|Best way to use a checklist?|do the flow, then read to confirm|from memory|after landing|Interrupted? Start that list again.|II.B.K2 IX.C.R1 II.F.K1 II.F.K1c
takeoff|Loose bag in the back. It can...|jam controls or shift the balance|help you glide|nothing|Tie it down. Weigh it too.|II.B.K4
takeoff|Walkaround: why drain fuel from each tank?|find water, dirt, wrong fuel|make it lighter|cool the engine|Water sinks as clear bubbles.|II.A.K3a II.A.K3b II.A.K3c II.A.K3
takeoff|Nick in the propeller. It matters because it can...|crack and throw a blade|look ugly|slow the radio|Ask a mechanic to dress it out.|II.A.K3c II.A.K3b
takeoff|Before the flight you're required to know weather, fuel, alternates, and...|runway lengths and takeoff distances|the pilot's birthday|hotel prices|"All available information." That's the actual rule.|II.A.K3d I.D.K1 II.A.K4 I.F.K1
takeoff|Controls free and correct: yoke left means left aileron goes...|up|down|nowhere|Thumb up points to the raised aileron.|II.F.K1a II.F.K1b
takeoff|Parked and done. Postflight you...|shut down by list, tie down, check for damage|just leave|leave the master on|Master left on = dead battery. Any problem goes in the log.|XII.A.K1 XII.A.K2 XII.A.R1
takeoff|Passengers get out when...|prop has stopped, and you walk with them|engine is idling|they feel like it|Props are invisible when spinning.|XII.A.R4 II.C.R1
takeoff|Unknown person poking around planes. You...|report it (866-GA-SECURE)|ignore it|chase them|Lock up, take the keys, follow the airport's gate rules.|II.A.R5 XII.A.R3

slow|In slow flight, the controls feel...|mushy|stiff|electric|Little air over them. Bigger, gentler moves.|VII.A.K1
slow|Stall horn beeps while you're slowing on approach. You...|lower the nose, add power|ignore, it always does that|pull up|A horn near the ground is never background noise.|VII.A.R1 ~Stall warning(s) during normal ~Range and limitations of stall
slow|Can you count on the stall horn?|not alone, it can fail or ice up|always|only at night|Also feel the shake, mushy controls, high nose.|~Range and limitations of stall VII.B.K2 VII.C.K2
slow|Slow, and the ball is out to one side. Risk?|a spin if she stalls|better climb|nothing|Center the ball with your feet.|~Uncoordinated flight
slow|Slow, level and heavier: you need...|more angle and more power|less of both|flaps up only|Weight, load, flaps and balance all move the edge.|VII.A.K1

stall|Power-on stalls sneak up when...|climbing steeply after takeoff|cruising|taxiing|High nose, high power, strong left yaw. Lots of right rudder.|VII.C.K3 VII.C.R1 VII.C.K1
stall|Power-off stalls sneak up when...|slow in the pattern, turning to final|climbing|parked|Overshot final? Don't tighten the turn. Go around.|VII.B.K3 VII.B.R1 ~Low altitude maneuvering VII.B.K1
stall|Turning to final, too much rudder and opposite aileron. That sets up a...|cross-control stall|perfect landing|forward slip|It can flip you with almost no warning, too low to fix.|VII.B.R5 VII.C.R5 VII.D.R1 V.A.R5
stall|You recover and yank the nose up too soon. You get a...|secondary stall|spiral|medal|Wait for flying speed, then ease up.|~Secondary stalls VII.B.R4 VII.C.R4
stall|Go-around with nose-up trim: power goes in, nose shoots up. That's an...|elevator trim stall|overbank|adverse yaw|Push hard to hold it, then trim.|VII.C.R5 IV.N.R3 IV.N.R4
stall|Recovery order:|nose down, wings level, power, smooth climb|power, pull, hope|flaps, turn, pull|Trim helps. Angle first, always.|~Fundamentals of stall recovery ~Stall recovery procedure
stall|Why do wings twist so the root stalls first?|ailerons still work, and you get a warning shake|looks nicer|saves fuel|Called washout.|VII.B.K2 VII.C.K2
stall|Stalled in a spin, both wings are stalled but...|one more than the other|neither spins|equally|The deeper one drops and drags, so you corkscrew.|VII.D.K1 VII.D.K2
stall|Spin phases in order:|entry, incipient, developed, recovery|start, middle, crash|roll, loop, dive|Incipient lasts 2 to 4 turns in most planes. Get out early.|VII.D.K2
stall|PARE: Power idle, Ailerons neutral, Rudder opposite, Elevator...|forward|back|neutral|Spin stops: rudder neutral, then pull gently out of the dive.|VII.D.K3 VII.D.R3
stall|Airspeed low and steady while spinning, but in a spiral dive it's...|climbing fast|zero|also low|Spiral: power off, level the wings, then ease up.|VII.D.K2 V.A.K2b
stall|Practice stalls so you finish above...|1,500 ft over the ground|500 ft|10,000 ft|And do clearing turns first.|VII.B.R4 VII.C.R4 ~Collision hazards

turns|Past about 45° she wants to roll steeper by herself. That's...|overbanking tendency|adverse yaw|torque|The outer wing flies faster and lifts more. Hold slight opposite aileron.|V.A.K2b V.A.K1
turns|You stall at high speed by pulling hard in a turn. Called...|an accelerated stall|a soft stall|flutter|More g, same critical angle, sooner.|V.A.K2d ~Secondary stalls VII.B.R5
turns|Same bank, but faster. Turn radius gets...|bigger|smaller|the same|And you turn slower too. Slow down to turn tight.|V.A.K2e V.B.K3
turns|Normal category airplanes are built for...|+3.8 g|+2 g|+9 g|Utility 4.4, aerobatic 6. Above Va you can exceed it.|V.A.K2d I.F.R2
turns|During a steep turn, look mostly...|outside at the horizon|at the altimeter|at your lap|Quick glances inside. Pick a landmark to roll out on.|~Division of attention V.A.K1 ~Distractions V.A.K2a
turns|A maneuver over 60° of bank with passengers needs...|parachutes for everyone|a permit|nothing|Aerobatics: 1,500 ft up, 3 miles visibility, not over crowds or airways.|I.F.R2 V.A.R3

circle|Circling a tree in wind. Bank steepest when...|flying downwind (fastest)|flying upwind|never changes|Fast over the ground = needs a tighter turn.|V.B.K2 V.B.K3
circle|Why practice turns around a point?|learn to feel and fix wind drift|it's a race|to get dizzy|It splits your attention, like a real pattern.|V.B.K1 V.B.R1
circle|The rectangular course is really practice for...|the traffic pattern|crop dusting|parking|Crab on each side, change bank at each corner.|V.B.K4
circle|Ground reference work is flown at...|600 to 1,000 ft, with a landing field picked|100 ft|5,000 ft|Low enough to see drift. Always know where you'd go if it got quiet.|V.B.R3 V.B.R2 V.B.K1

glide|Best glide gets you farthest. Minimum sink gives you...|the most time|the most speed|more fuel|A little slower than best glide. Handy when waiting near a good spot.|IX.B.K2b IX.B.K2a
glide|Gliding into a strong headwind. Fly...|a bit faster than best glide|slower|same, always|Get through the wind sooner. With a tailwind, a bit slower.|IX.B.K2c IX.B.K3
glide|Picked a field. A better one appears late and far. You...|stick with the first|switch|circle between|Changing your mind low is how people come up short.|IX.B.R2 IX.B.R1
glide|Forced landing field choice: best is...|long, flat, into the wind, no wires|a road with traffic|a pretty lake|Wires are invisible, so look for poles.|IX.B.R1 IX.B.R5
glide|Gliding to the field: full flaps go down...|only when you're sure you'll make it|right away|never|You can lose extra height. You can't get it back.|IX.B.R4 IX.B.K4
glide|Prop stopped, field picked, speed set. Next: check...|fuel, mixture, carb heat, mags|the radio music|your photos|Most quiet engines just want fuel or carb heat.|IX.B.K1 IX.C.K1
glide|Before touching down in a field:|fuel off, doors cracked open, belts tight|flaps up|more power|Less fire, easy exit.|IX.B.K1
glide|ELT sends on 406 MHz (old ones 121.5). Test an old one only...|first 5 minutes of each hour|any time|at night|Three sweeps max. Battery: replace after 1 hour total use or half its life.|IX.B.K5 IX.D.K1
glide|ELT must be inspected every...|12 calendar months|24 calendar months|5 years|You can fly without it up to 90 days while it's repaired.|IX.D.K1
glide|After a hard landing, check the ELT by...|listening on 121.5|shaking it|smelling it|You may have set off a rescue.|IX.D.K1 XII.A.K1

goaround|When to go around?|the moment it doesn't look right|after the second bounce|only if told|Deciding late is the danger.|IV.N.R1 IV.N.R2 ~Rejected landing
goaround|Go-around, first hand move:|full power (carb heat off)|flaps up all at once|gear up|Power, pitch, then clean up slowly.|IV.N.R3 IV.N.K1
goaround|Why not dump all the flaps at once?|you'd sink|they'd break|it's rude|A bit at a time as speed builds.|IV.N.R4 IV.N.R6
goaround|Hot day, high field, full flaps go-around. Climb will be...|weak, so decide early|great|normal|Full flaps may not climb at all.|IV.N.K2 IV.N.R2
goaround|Go-around with a plane on the runway below. You...|move to one side to see it|fly over it|land anyway|Usually to the right, then keep talking on the radio.|IV.N.R5 IV.N.R8 IV.N.R7

hood|You fly into cloud by accident. First minute:|level the wings, trust the gauges, then turn back|dive under|speed up|Gentle 180, standard rate. Then ask ATC for help.|VIII.E.K3 ~Instrument flying hazards ~When to seek assistance
hood|Nose high, speed falling. Recover:|power up, nose down, level wings|pull, turn|idle, pull|In that order. Stall is close.|VIII.E.K2 VIII.E.R9 VIII.E.R7
hood|Nose low, speed rising, banked. Recover:|power off, level wings, ease up|pull hard first|full power|Pulling while banked only tightens the spiral.|VIII.E.K2 VIII.E.R9 VIII.E.R8 VIII.E.R7
hood|Staring at one gauge is called...|fixation|omission|scanning|Leaving one out is omission. Come back to the attitude indicator between each.|~Fixation and omission ~Proper instrument cross-check
hood|Attitude shows a climb, but altimeter and speed say dive. You...|compare with the others, find the liar|trust the biggest|close your eyes|Two that agree beat one that doesn't.|~Instrument Interpretation VIII.E.R5 ~Proper instrument cross-check
hood|Flying on gauges, controls should be moved...|small and smooth|big and quick|not at all|Set power and nose, trim, check, adjust.|~Control application solely ~Trimming the aircraft
hood|Quickest way to see if wings are level inside a cloud?|attitude indicator|airspeed|fuel gauge|Turn coordinator backs it up.|~Indication of the aircraft attitude ~Function and operation
hood|What leads people into odd attitudes?|distraction, clouds, wake, bad gauges|too much fuel|good weather|Stress and tired minds too. Notice early.|VIII.E.K1 VIII.E.R1

dive|When do you need to get down NOW?|fire, smoke, lost cabin pressure|hunger|a late meeting|Also a very sick passenger.|IX.A.K1
dive|Emergency descent: throttle idle, bank 30 to 45°, and...|don't exceed the speed limits|flaps at any speed|pull hard|Bank keeps you feeling normal and lets you look below.|IX.A.K2 IX.A.K3 IX.A.R3 IX.A.K4 IX.A.R2
dive|Rough air during a fast descent. Stay below...|the yellow arc (Vno)|the red line|the white arc|Yellow is smooth air only.|IX.A.K3 IX.A.K4
dive|Start leveling off...|about 10% of descent rate early|at the ground|never|1,500 ft/min down: start 150 ft above.|IX.A.R1 IX.A.R4

uhoh|Engine fire in flight. First?|fuel off, mixture off|open the window|climb|Then cabin heat off, faster glide to blow it out, land. Don't restart.|IX.C.K3 IX.A.K2
uhoh|Smell of burning wires. First?|master switch off|more power|heater on|Then vents, extinguisher if needed, land soon.|IX.C.K3 IX.C.K2a
uhoh|You use the fire extinguisher in the cabin. Then...|open the vents|close everything|nap|It can use up your air. Aim at the base of the fire.|IX.D.K2
uhoh|Flaps come down on one side only! You...|put them back to where they matched|add more|jump|Split flaps roll you hard. Land without, a bit faster.|IX.C.K2e
uhoh|Flaps won't come down at all. Landing will be...|faster and longer|shorter|impossible|Flatter approach, longer runway. Speed from the handbook.|IX.C.K2e
uhoh|Trim runs away. You...|hold the yoke, cut its power, slow down|let go|speed up|Slower = lighter forces.|IX.C.K2f
uhoh|Sudden bang. Your brain freezes. Best cure?|"Fly the plane first", breathe, then think|press every button|shout|Startle passes in seconds if you have a script.|IX.C.R4 IX.C.R3
uhoh|Desert or snow below. Pack for how long?|2 to 3 days|2 hours|a month|Water, clothes, shelter, signals, first aid.|IX.D.R1 IX.D.K3a IX.D.K3b IX.D.K3
uhoh|Long over-water trip: carry...|life vests worn or within reach|skis|a ladder|And inflate only after you get out.|IX.D.K3c
uhoh|Plane has a whole-airplane parachute. Use it when...|you've lost control or have no safe landing|you're a little late|it's windy|Early beats late. It needs height. Brief passengers on the handle.|IX.D.K4 IX.D.R2
uhoh|Pilot passes out and there's an autoland button. Passengers should...|press it, sit back, buckle|climb out|fly it themselves|Show them where it is before you go.|IX.D.K5 IX.D.R3

body|Hypoxia is sneaky because at first you feel...|great|awful|cold|Blue nails, fuzzy thinking, giggles. Go lower, use oxygen.|I.H.K1a I.H.R1 I.H.K1
body|Tingling fingers, dizzy, scared, breathing fast. Likely...|hyperventilation|sunburn|food poisoning|Slow down your breathing, or talk out loud.|I.H.K1b
body|Stuffy nose. Going up and down may...|hurt badly and rupture an eardrum|cure it|do nothing|Blocked sinuses can't equalize. Don't fly with a cold.|I.H.K1c
body|No horizon, and your ears say "level" but gauges say turning. Believe...|the gauges|your ears|your passenger|In a slow steady turn your inner ear goes quiet.|I.H.K1d I.H.R3
body|Passenger looks green. Help with...|fresh air, eyes on the horizon|a book|a barrel roll|Avoid big moves, and head down.|I.H.K1e
body|Headache and drowsy with the heater on. Suspect...|carbon monoxide|boredom|altitude|No smell! Heater off, vents open, land. Carry a detector.|I.H.K1f
body|A bit of stress helps. Too much...|narrows your thinking|makes you stronger|is good training|Leave the argument on the ground, or stay with it.|I.H.K1g II.A.R1
body|Slept 4 hours. You're flying like someone who...|has been drinking|had coffee|is fine|Only sleep fixes it.|I.H.K1h II.A.K1
body|Hot cockpit, headache, cramps. You need...|water, before you feel thirsty|coffee|a sweater|Eat something, too.|I.H.K1i
body|Shivering, clumsy, slurring in a cold plane. That's...|hypothermia|hypoxia only|jet lag|Warm layers, heat, land.|I.H.K1j
body|Scuba dive with decompression stops, or flying above 8,000 ft. Wait at least...|24 hours|1 hour|4 hours|12 hours after an easy dive if staying below 8,000.|I.H.K1l
body|Bottle to throttle, by rule:|8 hours, and under 0.04|4 hours|2 hours|And no hangover. Many pilots wait 24.|I.H.K2
body|Allergy pill makes you sleepy. Flying after it is...|not allowed|fine|fine with coffee|Common sleepy pills show up in many accidents. Check the FAA's list, wait it out.|I.H.K3 I.H.K2
body|You got a drunk-driving action. Report it to the FAA within...|60 days|1 year|never|In writing. A separate thing from your medical form.|I.H.K2
body|IMSAFE: Illness, Medication, Stress, Alcohol, Fatigue and...|Emotion / Eating|Engine|Elevation|Check the pilot like you check the plane.|II.A.K1 II.A.R1 I.H.R1 I.D.R1
body|Smoking or being unfit makes your body feel...|higher than you really are|lower|stronger|Less oxygen carried in the blood.|I.H.K1a I.H.K3

choices|"Rules don't apply to me." That attitude is...|anti-authority|macho|resignation|Antidote: "Follow the rules, they're usually right."|I.H.R2
choices|"Quick, do something, anything!" is...|impulsivity|macho|invulnerability|Antidote: "Not so fast. Think first."|I.H.R2
choices|"It won't happen to me." Antidote?|"It could happen to me."|"I can do it."|"Hurry."|Invulnerability. Macho's cure: "Taking chances is foolish."|I.H.R2
choices|"What's the use?" is resignation. Antidote?|"I'm not helpless. I can make a difference."|"Oh well."|"Someone else will fix it."|Keep flying until the last part stops.|I.H.R2
choices|PAVE checks Pilot, Aircraft, enVironment and...|External pressures|Engine|Elevation|Do it before every flight.|~Pilot. ~Aircraft. ~Environment ~External pressures I.H.K4
choices|Friend's wedding, bad weather, everyone waiting. That squeeze is...|external pressure|proficiency|hypoxia|Tell people beforehand you may not make it. Have a plan B.|~External pressures I.C.R1
choices|DECIDE starts with...|Detect a change|Drive on|Delay|Detect, Estimate, Choose, Identify, Do, Evaluate.|I.H.K4
choices|3P model: Perceive, Process...|Perform|Panic|Pause|Keep looping it. The 5 P's: Plan, Plane, Pilot, Passengers, Programming.|I.H.K4
choices|Best resource when you're overloaded?|anyone who can help: ATC, a passenger, autopilot|silence|speed|Solo pilots still have a crew.|I.H.K4 VIII.F.R2 VI.C.R5
choices|You see only the clues that match your plan. That's...|confirmation bias|good focus|experience|Ask: "What would prove me wrong?"|I.H.R4
choices|Always in this order:|fly, steer, talk|talk, steer, fly|steer, talk, fly|Aviate, navigate, communicate.|~Distractions IX.C.R2 I.H.R3
choices|Near an airport, phones, chat and tablets should be...|away|in hand|with passengers' photos|Sterile cockpit: just flying below about 1,000 ft or in the pattern.|II.B.R1 II.B.R3 ~Distractions III.B.R2
choices|"Get-there-itis" is...|pressing on when you shouldn't|a cold|good planning|Many small okay steps make one bad day.|I.H.R3 I.C.R1a
choices|Dropping something from a plane is...|okay only if nobody can get hurt|always illegal|always fine|Take reasonable precautions first.|I.D.R3

night|Eyes need how long to fully adjust to the dark?|30 minutes|5 minutes|2 hours|One bright light and you start over.|XI.A.K1 XI.A.K5 XI.A.R3
night|To see a dim thing at night, look...|slightly beside it|straight at it|through a flashlight|The center of your eye is blind in the dark.|XI.A.K1 XI.A.K5
night|One essential thing to carry at night?|a flashlight, plus a spare|sunglasses|a kite|Red or dim light keeps your night eyes. But red hides red lines on charts.|XI.A.K4 XI.A.K5
night|Runway is narrower than you're used to. You feel...|too high, so you'd fly too low|too low|fast|A wide runway does the opposite: you'd flare high.|I.H.K1k XI.A.K8 XI.A.R3
night|Runway slopes uphill. You feel...|too high, so you'd fly too low|too low|perfect|Use the red and white lights, not your gut.|I.H.K1k XI.A.K8
night|Dark water, then a lit runway ahead: the "black hole". Pilots end up...|too low|too high|just right|Stay on the glide lights.|I.H.K1k XI.A.K8 XI.A.R3
night|Stare at one light in the dark and it seems to...|move|vanish|grow|Autokinesis. Keep your eyes moving.|XI.A.K8 I.H.K1k
night|Town lights below start blinking out at night. Likely...|cloud between you and them|bedtime|UFOs|You often can't see clouds at night until you're in one.|XI.A.R6
night|Position lights must be on from...|sunset to sunrise|midnight to dawn|only in cloud|Logging "night" is between the ends of civil twilight. Passenger night landings: 1 hour after sunset.|XI.A.K3 II.D.K5
night|Engine quits at night. Aim for...|dark empty land near a road|bright houses|the darkest hole|Plan routes over lights and airports so you never need to.|XI.A.K5 IX.B.R1
night|Tall towers at night show...|red or flashing white lights|green lights|nothing|Guy wires reach out far and are unlit. Stay well above.|XI.A.K2 XI.A.R1
night|You see red on the right side and green on the left of another plane. It is...|coming at you|flying away|parked|Its left wing is on your right. Turn right!|XI.A.K7 XI.A.R1
legal|100-hour check was due at 3302.5. Done late, at 3309.5. Next one due?|3402.5|3409.5|3400.0|Overrun allowed only to fly to the shop (up to 10 hours), and it counts against the next one.|I.B.K1b
legal|Airplane, rotorcraft, glider, lighter-than-air. For pilots these are...|categories|classes|types|Classes come next: single-engine land, sea... For airplane certification the words mean something else!|I.A.K1
legal|Who can ask to see your pilot certificate?|FAA, NTSB, TSA or any police officer|only the FAA|any passenger|Show it. You don't have to hand it over for keeps.|I.A.K3
legal|Drugs or alcohol, crash or not: a DUI on the road must be reported to the FAA within...|60 days|1 year|never|In writing, to their security office. Separate from your medical form.|I.A.K1
engine|Which catches carb ice more easily?|a float carburetor|fuel injection|both the same|Fuel evaporating plus the narrow throat chills the air. Injection has no such throat.|IX.C.K1
nav|VOT test signal, needle centered. The dial should read...|0 FROM or 180 TO|0 TO or 180 FROM|whatever you like|Works from any spot. Think: Cessna 182, "180 TO".|VI.B.K1
nav|GPS loses RAIM. That means...|you can't trust the position|height is still perfect|fuel is low|No proof the satellites are honest. Cross-check with something else.|VI.B.K2
nav|114 knots over the ground for 7.5 minutes. You covered...|14.25 miles|15 miles|7.5 miles|114 × 7.5 ÷ 60.|I.D.K3a
airspace|Around Class C there's a helpful outer area where approach will usually work with you. Radius?|20 nautical miles|5 nautical miles|50 nautical miles|Not required to talk there. The rings: 5 at the surface, 10 for the shelf.|I.E.K1
airspace|Flying right over the top of Class C, below 10,000 ft. ADS-B Out?|needed|not needed|only at night|In it and above it. Under the shelf, no.|III.A.K4 VI.B.K4
airspace|Class G, over 1,200 ft up but under 10,000, at night. Stay how far below clouds?|500 ft|1,000 ft|just clear|And 3 miles visibility. By day in that same layer 1 mile is enough.|I.E.K1
radio|Say 5,500 feet the right way.|five thousand five hundred|fifty-five hundred|five point five|10,500 = one zero thousand five hundred. 9 is "niner".|III.A.K2
radio|Landing lights on, even by day, below...|10,000 ft|1,000 ft|18,000 ft|Most of all within 10 miles of an airport, in haze, or near birds. "Operation Lights On".|III.B.R1
makers|Wind near the ground blows from a different direction than at 5,000 ft because of...|friction with the ground|the moon|stronger Coriolis down low|Friction slows it, so Coriolis bends it less. Down low it cuts toward the low.|I.C.K3b
makers|Warm, moist, STABLE air slides up a hill. You get...|flat layer clouds|thunderstorms|clear sky|Stable = stratus. Unstable = tall cumulus.|I.C.K3d
weather|Calling a weather briefer. Start with...|I'm a pilot, my plane number, visual flight, my route|my home address|how many seats I have|Then type, height, time, and how long.|I.C.K1
perf|Runway 2,100 ft, takeoff over the trees needs 1,980 today and it's getting hotter. Best call?|wait until it's cooler, recalculate|just go, it fits|try it once alone to see|Book numbers are a new plane with a perfect pilot. 120 ft isn't a margin.|I.H.K4
glide|Gliding to a field, why hold one exact speed?|or you can't judge where you'll land|to keep the engine warm|so passengers relax|Every speed change moves your touchdown spot.|IX.B.K4
stick|Torque and friends pull hardest at...|low speed, high power, nose high|high speed, low power|glide|Takeoff and climb. Right rudder ready.|I.F.K3
`;
export const BANK2 = RAW.trim().split('\n').filter(Boolean).map(l => { const p = l.split('|').map(s => s.trim()); return { skill: p[0], q: p[1], a: p[2], wrong: [p[3], p[4]], why: p[5], acs: p[6] ? p[6].split(/ (?=~|[IVX]+\.)/) : [], n: p.length }; });
