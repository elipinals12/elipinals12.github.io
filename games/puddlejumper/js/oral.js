// the oral exam: say it out loud, then tick what you mentioned. each line: question | point | point ...
export const ORAL = `
What papers do you need, you and the airplane, to fly today?|Pilot certificate, photo ID, medical or BasicMed|Airworthiness certificate, displayed|Registration|Operating limits: handbook, placards|Weight and balance
Prove to me this airplane is airworthy.|Annual within 12 calendar months|100-hour if for hire|Transponder 24 calendar months|ELT 12 months, battery half life or 1 hour use|Airworthiness directives done|It's also safe to fly, not just legal
Landing light is broken. Can we go?|Is it required by day/night rules (91.205)?|On the handbook equipment list?|Required by an airworthiness directive?|Then remove or turn off, placard "Inoperative"|I decide if it's safe
As a private pilot, what can you get paid for?|Nothing for flying people|Share costs equally: fuel, oil, airport fees, rental|Flying as part of a job if flying is only incidental|Charity flights under special rules
When can you take a friend up tonight?|3 takeoffs and full-stop landings in 90 days|From 1 hour after sunset to 1 hour before sunrise|Same category and class|Flight review within 24 calendar months
How did you decide to go today?|Pilot: IMSAFE|Aircraft: legal, performance, fuel|Environment: weather, terrain, airspace|External pressures|My personal minimums, written before
Walk me through your weather briefing.|Big picture: fronts, pressure|METARs and TAFs on the route|Winds aloft|AIRMETs, SIGMETs, pilot reports|NOTAMs and TFRs|What would make me cancel
We're halfway and the clouds are dropping. Now what?|Turn back or divert early|Never go into the cloud|Pick an airport behind or beside|Tell ATC, ask for help|Mention get-there-itis
What is density altitude and why care?|Pressure altitude corrected for temperature|Hot, high, humid = thin air|Weaker engine, prop and wing|Longer takeoff, weaker climb|Show it with the chart
Will we get off this runway today?|Look up takeoff distance with real numbers|Correct for wind, surface, slope|Add a safety margin|Obstacle at the end|Pick an abort point
Do the weight and balance with me.|Weight × arm = moment|Add weights, add moments|Total moment ÷ weight = CG|Check takeoff AND landing|What too far back does: unstable, hard to recover
What makes an airplane stall?|Too much angle of attack|Any speed, any attitude|Weight, bank and g raise the stall speed|Aft balance lowers it but is dangerous|Recover: angle down first, then power and level
How does a spin start, and how do you stop it?|Stall plus yaw|One wing more stalled|Power idle, ailerons neutral|Full opposite rudder|Forward to break the stall, then ease out
Why does she pull left on takeoff?|Torque|P-factor|Spiraling slipstream|Gyroscopic effect|Right rudder
Tell me about the engine and fuel system.|Four strokes|Magnetos make their own spark|How fuel flows, which tanks|Fuel grade and color|Mixture and carb heat|Oil cools and lubricates
Your alternator light comes on.|Follow the checklist, try a reset once|Turn off what's not needed|Battery lasts a short while|Engine keeps running on magnetos|Land soon, radio might die
Which gauges use the pitot and static ports? What if they clog?|Airspeed uses both|Altimeter and vertical speed: static only|Blocked pitot: zero, or acts like an altimeter|Blocked static: altimeter freezes|Pitot heat, alternate static air
Vacuum pump quits. What do you lose?|Attitude indicator|Heading indicator|Turn coordinator usually electric|Cover the liars|In clouds this is an emergency
Take me through the airspace from here to there.|Name each class on the chart|What it takes to get in|Weather minimums in each|Transponder and ADS-B needs|Special areas on the way
What do you need to enter Class B? C? D?|B: clearance, 3 miles, clear of clouds|C: two-way radio, callsign said back|D: two-way radio|Mode C and ADS-B for B and C|B: some airports need a full private certificate
Explain Class E and G weather minimums.|E below 10,000: 3 miles, 500 below, 1,000 above, 2,000 beside|E above 10,000: 5 miles, 1,000/1,000/1 mile|G low by day: 1 mile, clear of clouds|G at night: 3 miles and 5-1-2|Special VFR exists
How did you plan this trip?|True course, variation, wind, deviation|Checkpoints every 10 miles or so|Time and fuel for each leg|Reserve: 30 min day, 45 night|Altitude: odd or even plus 500|Alternates
You're lost.|Fly first|Climb, for view and radio|Confess on 121.5 or ATC|Comply|Conserve fuel|Use VOR, GPS, big landmarks
Engine quits at 3,000 feet. Talk me through it.|Best glide|Pick a field, into the wind|Restart flow: fuel, mixture, carb heat, mags|Mayday 121.5, squawk 7700|Fuel off, doors open, belts tight
Engine quits at 300 feet after takeoff.|Nose down right now|Land about straight ahead|Don't turn back|I briefed this before takeoff
Engine fire in the air?|Mixture and fuel off|Cabin heat off|Dive to blow it out if needed|No restart|Land
What does lack of oxygen do to you? What does the rule say?|Feels good, thinking goes|Blue nails, tunnel vision|12,500 to 14,000: crew after 30 min|Above 14,000 crew always, above 15,000 everyone offered|Go down, use oxygen
What are the night traps?|30 minutes to adapt|Look off to the side|Black hole approach|Narrow or sloped runway illusions|Clouds you can't see|Flashlight, spare bulbs or fuses
How do you avoid a runway incursion?|Diagram out, route written down|Read back every hold short|Stop to ask if unsure|Sterile cockpit|Lights on, look both ways
How do you dodge wake turbulence?|Worst: heavy, clean, slow|It sinks and drifts with wind|Landing: stay above, touch down past|Takeoff: lift off before its point|Wait 2 to 3 minutes
You had a hard landing and bent the prop. Who do you call?|Everyone safe first|NTSB right away if it's an accident (serious injury or major damage)|Or for the special list, like a fire in flight|Written report in 10 days if an accident|Don't move the wreck
Tell me the bad attitudes and their cures.|Anti-authority: follow the rules|Impulsivity: not so fast|Invulnerability: it could happen to me|Macho: taking chances is foolish|Resignation: I'm not helpless
What limits must you hold on the flight test?|Steep turn: 45° ±5, ±100 ft, ±10 kt|Heading ±10 or 15, height ±100 or 200 depending on the task|Short field: within 200 ft past my point|Normal landing: within 400 ft past it|Speed +10/−5 on approach
Brief me, I'm your passenger.|Belts: how, when|Doors and exits|Fire extinguisher|Don't touch these|Quiet when I raise a hand|Point out other planes
`.trim().split('\n').map(l => { const [q, ...pts] = l.split('|'); return { q, pts }; });
