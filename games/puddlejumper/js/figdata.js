// made from the FAA's own test booklet (Airman Knowledge Testing Supplement, FAA-CT-8080-2H, public domain).
// numbers copied from its tables, positions are 0..1 on the pictures in ../fig
export const D = {"winds":{"ALS":["-","-","2420","2635-08","2535-18","2444-30","245945","246755","246862"],"AMA":["-","2714","2725+00","2625-04","2531-15","2542-27","265842","256352","256762"],"DEN":["-","-","2321-04","2532-08","2434-19","2441-31","235347","236056","236262"],"HLC":["-","1707-01","2113-03","2219-07","2330-17","2435-30","244145","244854","245561"],"MKC":["0507","2006+03","2215-01","2322-06","2338-17","2348-29","236143","237252","238160"],"STL":["2113","2325+07","2332+02","2339-04","2356-16","2373-27","239440","730649","731960"]},"wx":[0.1669,0.2594,0.3513,0.4444,0.5374,0.6282,0.7218,0.8132,0.9057],"wy":{"ALS":0.4332,"AMA":0.506,"DEN":0.5788,"HLC":0.6516,"MKC":0.7244,"STL":0.7971},"land":[[0.2744,0.5758,0.3655,0.5758],[0.4627,0.5758,0.5559,0.5758],[0.6491,0.5758,0.7443,0.5758],[0.8395,0.5758,0.9347,0.5758]],"da":[0.1072,0.8569,0.6814,0.069],"xw":[0.0969,0.8368,0.5562,0.2967],"pf":[0.9128,0.1103,0.9206],"lim":[[1617,1800],[1625,1808],[1632,1817],[1640,1825],[1648,1834],[1656,1843],[1663,1851],[1671,1860],[1679,1868],[1686,1877],[1694,1885],[1702,1894],[1709,1903],[1717,1911],[1725,1920],[1733,1928],[1740,1937],[1748,1945],[1756,1954],[1763,1963],[1771,1971],[1779,1980],[1786,1988],[1794,1997],[1802,2005],[1810,2014],[1817,2023],[1825,2031],[1833,2040],[1840,2048],[1848,2057],[1856,2065],[1863,2074],[1871,2083],[1879,2091],[1887,2100],[1894,2108],[1902,2117],[1911,2125],[1921,2134],[1932,2143],[1942,2151],[1953,2160],[1963,2168],[1974,2176],[1984,2184],[1995,2192],[2005,2200],[2016,2208],[2026,2216],[2037,2224],[2048,2232],[2058,2239],[2069,2247],[2080,2255],[2090,2263],[2101,2271],[2112,2279],[2123,2287],[2133,2295],[2144,2303],[2155,2311],[2166,2319],[2177,2326],[2188,2334],[2199,2342],[2210,2350],[2221,2358],[2232,2366],[2243,2374],[2254,2381],[2265,2389],[2276,2397],[2287,2405],[2298,2413],[2309,2421],[2320,2428],[2332,2436],[2343,2444],[2354,2452],[2365,2460],[2377,2468],[2388,2475],[2399,2483],[2411,2491],[2422,2499]],"cr":{"alt":[0,2000,4000,6000,8000,10000,12000,14000,16000],"mp":[[20.7,20.4,20.1,19.8,19.5,19.2,18.8,17.4,16.1],[21.2,21.0,20.7,20.4,20.2,19.9,18.8,17.4,16.1],[21.8,21.5,21.3,21.0,20.8,20.3,18.8,17.4,16.1]],"gph":[[11.5,11.5,11.5,11.5,11.5,11.5,11.5,10.5,9.7],[11.5,11.5,11.5,11.5,11.5,11.5,10.9,10.1,9.4],[11.5,11.5,11.5,11.5,11.5,11.4,10.6,9.8,9.1]],"kt":[[147,149,152,155,157,160,162,159,156],[150,153,156,158,161,163,163,160,156],[153,156,159,161,164,166,163,160,155]]},"cy":[0.3998,0.4552,0.5107,0.5661,0.6216,0.677,0.7324,0.7879,0.8433],"ck":[0.3338,0.6347,0.9364],"cg":[0.2951,0.5961,0.8978],"size":{"2":[883,679],"3":[1004,356],"4":[819,644],"8":[1015,1036],"9":[677,644],"12":[1352,349],"14":[1370,207],"15":[1362,549],"17":[1352,393],"19":[1085,1382],"20":[1298,1821],"21":[1299,1821],"22":[1299,1827],"23":[1298,1828],"24":[1828,1299],"25":[1825,1299],"26":[1298,1827],"28":[794,759],"31":[978,1540],"32":[614,1370],"33":[573,1368],"34":[1015,1349],"35":[1825,719],"36":[1015,884],"37":[1553,938],"38":[1825,603],"40":[1553,894],"47":[744,832],"48":[945,1092],"49":[677,607],"50":[678,607],"52":[979,1551],"58":[893,216],"60":[746,376],"62":[744,580],"64":[880,946],"65":[756,1082],"66":[744,415],"72":[1369,615],"78":[1298,1825]}};
// skill | figure | question | right | wrong | wrong | why | where to look (x,y)
export const PAPER_ROWS = `
chart|20|Fentress (NFE), dashed magenta circle around it. What airspace?|Class E down to the ground|Class C|Class G|Dashed magenta = Class E from the surface.|0.3846,0.5118
chart|20|Chesapeake Regional: how long is its longest runway?|5,500 ft|1,900 ft|12,307 ft|Reads 19 *L 55: elevation 19, lights, 55 hundred feet.|0.2548,0.5355
chart|20|Outer ring of Norfolk Class C, "40 over 12". Its floor is...|1,200 ft above sea level|12,000 ft|the ground|Top over bottom, in hundreds. SFC would mean the ground.|0.3482,0.2873
chart|20|What strange hazard sits south of Elizabeth City?|an unmarked balloon on a cable|a volcano|gliders only|To 3,008 ft. The cable is what gets you. Boxes like this are worth reading!|0.4748,0.8813
chart|20|Elizabeth City's blue dashed ring with [25]. Class D reaches up to...|2,500 ft above sea level|250 ft|25,000 ft|Box number = ceiling in hundreds, sea level.|0.3854,0.7741
chart|20|W-50 off the coast is a warning area. It means...|danger over the ocean, maybe live fire|no planes ever|special weather|Starts 3 miles offshore. No clearance needed, lots of care.|0.6671,0.4791
chart|21|Around Garrison there's a fuzzy magenta ring. Inside it, Class E starts at...|700 ft above the ground|1,200 ft above the ground|the surface|Fuzzy side in = floor drops to 700.|0.2498,0.5698
chart|21|Garrison airport is at about...|47°39'N, 101°26'W|47°39'N, 100°34'W|48°21'N, 101°26'W|North = up from the 47°30' line. West = left, numbers grow to the left.|0.2498,0.5698
chart|21|Devils Lake West MOA. Flying visually, you...|may enter, with extreme caution|need a clearance|can never enter|Ask Flight Service or ATC if it's active.|0.9264,0.5698
chart|21|Minot's Class D goes up to...|4,200 ft above sea level|420 ft|42,000 ft|[42].|0.302,0.0251
chart|22|Coeur d'Alene (COE). Who do you call for traffic calls?|122.8, the C in the circle|135.075|108.8|135.075 is the weather robot. 108.8 is the VOR.|0.1762,0.5558
chart|22|Shoshone County airport is at about...|47°33'N, 116°11'W|47°33'N, 115°49'W|48°27'N, 116°11'W|Count ticks: each is one minute.|0.64,0.7625
chart|22|"RP 10" at St. Maries means...|right turns for runway 10|runway 10 is closed|pattern at 10,000 ft|RP = right pattern.|0.3161,0.9069
chart|22|Dashed magenta line says 14°30'E. True course 090 becomes magnetic...|about 075|about 105|090|East is least: subtract.|0.9284,0.5165
chart|22|Magee (S77) is an open circle, not filled in. Its runway is...|not paved|very long|closed|Filled in with a line = paved. Little ticks around it = fuel and services.|0.591,0.5193
chart|22|Big blue 7 with a small 4. That says...|highest thing in this box: about 7,400 ft|7.4 miles wide|runway 74|Maximum elevation figure, above sea level.|0.6242,0.1305
chart|23|Savannah's outer Class C ring starts at...|1,300 ft above sea level|4,100 ft|the ground|41 over 13. The inner ring says SFC.|0.6125,0.7869
chart|23|Plantation airport to Statesboro airport, using the scale on top. About...|12 nautical miles|6 nautical miles|25 nautical miles|Lay paper on it, mark both, slide to the scale. Use nautical, not statute!|0.346,0.4489
chart|23|Those 12 miles at 90 knots take...|8 minutes|12 minutes|5 minutes|12 ÷ 90 × 60.|0.2155,0.5724
chart|23|Tower southwest of Savannah: 1545 (1532). It stands how tall?|1,532 ft above the ground|1,545 ft above the ground|3,077 ft|Brackets = above ground. The other = above sea level.|0.6069,0.9262
chart|23|Bulldog C MOA leaves out the air...|at and below 1,500 ft above ground|above 1,500 ft|over towns|It's printed right under the name.|0.2076,0.3102
chart|23|Star before the L at Plantation (*L) means the runway lights...|have limits, look them up|are extra bright|don't exist|Often you click them on by radio, or they're only on part of the night.|0.3895,0.4124
chart|24|Commerce airport's common frequency?|122.9|118.35|109.0|The one beside the circled C.|0.478,0.3626
chart|24|Sulphur Springs VOR. Tune...|109.0|118.35|123.075|Blue box with the Morse code. 118.35 is airport weather.|0.7657,0.365
chart|24|Majors (GVT), 118.65 with a star. When the tower goes home you...|announce on that same frequency|can't land|switch to 121.5|It has the circled C, so it doubles as the CTAF.|0.3286,0.5989
chart|25|The nav station at Dallas/Fort Worth is a...|VOR/DME|plain VOR|VORTAC|The Maverick box. Hexagon in a square = VOR/DME.|0.5417,0.5882
chart|25|Those Cedar Hill towers near area 8 top out at 2,549 ft. Over a city, lowest legal height above them is...|3,549 ft|3,049 ft|2,549 ft|1,000 ft above anything within 2,000 ft sideways.|0.5591,0.7839
chart|25|Dallas Love Field: 110 over SFC. That's Class B from...|the ground to 11,000 ft|1,100 to 11,000 ft|11,000 ft up|SFC = surface.|0.6868,0.523
chart|25|"NO SVFR" at Dallas/Fort Worth means...|no special VFR for you|no radio|no small planes|Bad weather? Special permission isn't given here.|0.4779,0.4822
chart|25|Class B starts over Dallas Executive at...|3,000 ft above sea level|the ground|11,000 ft|110 over 30. Under it is Dallas Executive's own Class D.|0.6346,0.7391
chart|25|The 30-mile magenta ring "MODE C". Inside it you need...|altitude transponder and ADS-B Out|a co-pilot|an instrument rating|From the ground up to 10,000 ft. Outside the blue rings too.|0.266,0.8002
chart|26|Leaving Cooperstown, staying at or below 700 ft above ground, daytime. You need...|1 mile, clear of clouds|3 miles, clear of clouds|1 mile and 5-1-2|Under the Class E floor it's still Class G.|0.8497,0.2883
chart|26|R-5402 is a restricted area, active. You...|need permission from who runs it|can cross with care|just call 121.5|Phone number is right there on the chart.|0.446,0.1127
chart|26|Jamestown airport's own airspace at the ground?|Class E|Class D|Class G|Dashed magenta to the surface. No tower.|0.4134,0.666
chart|26|Barnes County airport is at about...|46°56'N, 98°01'W|46°56'N, 99°01'W|47°04'N, 98°01'W|Just under the 47° line, just left of 98°.|0.9092,0.6631
chart|26|Jamestown to Cooperstown: true course about 038. Variation is 5° east. Magnetic?|033|043|218|East is least: 38 − 5.|0.6197,0.4748
chart|26|That trip is 38 miles. Groundspeed 114 knots. Time?|20 minutes|38 minutes|14 minutes|38 ÷ 114 × 60.|0.6197,0.4748
chart|78|Leaving Onawa (K36) by day, low, visual. Minimum weather?|1 mile, clear of clouds|3 miles and 5-1-2|nothing at all|No magenta ring around it, so Class G near the ground.|0.6849,0.6749
chart|78|Sioux City's Class D top?|3,600 ft above sea level|360 ft|1,098 ft|[36]. 1098 is the field elevation.|0.4827,0.3269
chart|78|Tall towers north of Sioux City: 3370 (2000). To clear by 1,000 ft, fly at...|4,370 ft|3,000 ft|3,370 ft|Use the big number, sea level, because your altimeter does.|0.5732,0.1819
chart|78|Pender: 1345 *L 36 122.9. Runway length?|3,600 ft|1,345 ft|12,290 ft|Elevation, lights, length in hundreds, frequency.|0.1182,0.6151
chart|78|Magenta fuzz around Pender. Class E floor there?|700 ft above ground|1,200 ft above ground|the surface|Outside the ring it's usually 1,200.|0.1427,0.5879
apt|52|Lincoln, tower closed for the night. You talk on...|118.5|122.95|121.9|CTAF 118.5. Same as tower.|0.1976,0.4817
apt|52|Coming to Lincoln from the west at noon. First call?|Approach on 124.0|Center on 128.75|Tower on 118.5|Class C: approach first. 124.0 covers 180° to 359°.|0.3458,0.5079
apt|52|Loup City Municipal lies...|1 mile northwest of town|4 miles northwest of town|1 mile southeast of town|"1 NW" is from the town to the field.|0.2865,0.6564
apt|52|Landing on Lincoln runway 32, you may use...|7,816 ft|8,649 ft|8,286 ft|LDA = landing distance. The threshold is moved in.|0.5207,0.3601
apt|52|Lincoln pattern height for small planes?|2,219 ft above sea level|1,219 ft above sea level|3,000 ft above sea level|1,000 above the 1,219 ft field.|0.247,0.4007
apt|31|Runway 01 at Coeur d'Alene: "Rgt tfc" means...|right-hand pattern|heavy traffic|turn right after landing|Unless told, it's left.|0.456,0.1718
apt|31|Robot weather at Coeur d'Alene is on...|135.075|122.8|132.1|AWOS-3. There's a phone number too.|0.2088,0.3923
apt|31|Longest runway at Coeur d'Alene?|05-23, 7,400 ft|01-19, 5,400 ft|05-23, 5,400 ft|H = hard surface. 7400 long, 100 wide.|0.2384,0.1065
apt|47|Two-bar VASI. Picture D, all red. You're...|below the path|above the path|on the path|"Red over white, you're all right." All red: climb a bit.|
apt|47|Which picture is perfect?|A|B|C|Red on top, white below.|
apt|47|Picture C, all white. You're...|too high|too low|just right|White, white, you're out of sight.|
apt|48|The part marked A, arrows before the threshold. Use it for...|taxi and takeoff|landing|taxi and landing|Displaced threshold.|
apt|48|Area E, big yellow chevrons. You may...|not taxi, take off or land there|taxi only|land in an emergency only|A blast pad or stopway. May not hold your weight.|
apt|48|Runway with X's at C is...|closed|for helicopters|the crosswind runway|Never use it.|
apt|50|Landing to the north here, turns are to the...|left|right|either|The L's foot shows where base leg is. South L points west.|
apt|50|Landing to the south here, turns are to the...|right|left|either|The north L points west too, so it's a right-hand pattern.|
apt|50|You land north. The wind cone says crosswind from the...|left|right|rear|Tail of the sock points southeast, so wind is from the northwest.|
apt|64|Which letter is the lane for cars?|C|A|E|White lines on the ramp. The zipper edge means the same.|0.7396,0.2572
apt|64|A, red box with 19 painted on the ground. It means...|runway 19 ahead, hold|taxiway 19|19 feet wide|Red = runway. Get your clearance.|0.4075,0.2001
apt|64|Marking D sits ON the runway. It's for...|holding short of the crossing runway|parking|displaced threshold|When told to land and hold short, stop here.|0.3691,0.7285
apt|64|Double solid yellow at F. You...|don't cross it|cross with care|park beside it|Taxiway edge. Off it is not for planes. Dashed means you may cross.|0.5999,0.6542
apt|65|Which sign tells you that you're ON runway 22?|F|A|J|Yellow on black: "you are here".|
apt|65|Which sign shows how much runway is left?|L|E|K|White number on black. 4 = 4,000 ft.|
apt|65|Sign D means...|no entry|hold for ILS|hot spot|Red circle and bar.|
apt|65|Sign J, "22 →", yellow with black letters...|the way to runway 22|you're on runway 22|22 parking spots|Black on yellow: directions.|
apt|65|Leaving the runway you see sign G on its back. Once past it you're...|clear of the runway|on the runway|at the gate|It matches the hold lines painted on the ground.|
apt|9|Taxi, wind from A (front left). Hold the...|left aileron up|right aileron up|elevator down|Turn into it: climb into the wind.|
apt|9|Taxi, wind from C (behind left). Hold...|left aileron down, elevator down|left aileron up, elevator up|right aileron down, elevator up|Dive away from it, so it can't lift the tail or wing.|
apt|9|Taxi, wind from B (front right)...|right aileron up|left aileron up|right aileron down|Yoke toward the wind.|
apt|9|Taxi, wind from D (behind right)...|right aileron down, elevator down|right aileron up, elevator up|left aileron down, elevator up|Quartering tailwind is the worst one.|
apt|62|Rectangular course. Where does bank go from steep to medium?|corner 3|corner 1|corner 2|You enter the turn with a tailwind, fastest, and leave it slower.|
apt|66|S-turns. Where's your bank steepest?|just after 1 and just before 6|at 3 and 4|at 2 only|That's flying downwind, fastest over the ground.|
wxpaper|12|Which airports are below visual limits (under 1,000 ft or 3 miles)?|Chicago (KMDW) and New York (KJFK)|KINK and KBOI|only KLAX|KMDW: 700 ft ceiling. KJFK: half a mile in fog.|
wxpaper|12|KINK wind?|from 110° at 12, gusts 18|from 180° at 11|12 knots, gusts 110|11012G18KT. True direction on paper.|
wxpaper|12|KMDW remark RAB35 means...|rain began 35 past the hour|rain above 3,500 ft|35 mm of rain|B = began, E = ended.|
wxpaper|12|KLAX has SCT007. Is that a ceiling?|no, only broken or overcast count|yes, 700 ft|yes, 7,000 ft|So KLAX is still visual: 6 miles, no ceiling.|
wxpaper|14|This pilot found ice where?|7,200 to 8,900 ft|1,800 to 5,500 ft|above 12,000 ft|IC LGT-MOD RIME 072-089. Light to moderate.|
wxpaper|14|How thick is the space between the two cloud layers?|1,700 ft|5,500 ft|3,700 ft|First tops 5,500, next starts 7,200.|
wxpaper|14|Wind and temperature at the plane?|080° at 21, minus 7°C|021° at 80, plus 7°C|080° at 7, minus 21°C|WV 08021, TA M7.|
wxpaper|15|At KMEM, between 1000Z and 1200Z visibility becomes...|3 miles in mist|half a mile|over 6 miles|BECMG 1310/1312 ... 3SM BR.|
wxpaper|15|KMEM from 1600Z on the 13th: wind?|variable at 6 knots|from 060°|calm|VRB06KT.|
wxpaper|15|The only cloud TYPE a TAF ever names is...|cumulonimbus (CB)|stratus|fog banks|Thunderstorm cloud. That's the one that matters.|
wxpaper|15|KOKC valid "0512/0618" covers...|12Z on the 5th to 18Z on the 6th|5:12 to 6:18 pm|May 12 to June 18|Day, hour / day, hour. 30 hours.|
wxpaper|15|KOKC from 1600Z on the 5th. Sky?|clear, over 6 miles|broken at 3,000|overcast 800|P6SM SKC.|
wxpaper|19|Top map, red outline over the Carolinas. Expect...|below 1,000 ft or 3 miles|strong turbulence|clear skies|Red solid = instrument weather. No visual flying.|0.8,0.2915
wxpaper|19|Blue zigzag line is where...|it's freezing at the ground|a cold front is|the jet stream is|North of it, freezing from the ground up.|0.4077,0.1435
wxpaper|19|Light-blue scallops mean...|marginal: 1,000 to 3,000 ft, 3 to 5 miles|thunderstorms|snow|Marginal VFR.|0.7923,0.219
wxpaper|19|Hat symbol over "180 /" inside yellow dashes...|moderate bumps, ground to 18,000 ft|severe ice at 1,800 ft|wind from 180°|Two hats would be severe.|0.2615,0.2281
tables|3|What does altimeter 1 say?|10,500 ft|1,500 ft|15,000 ft|Thin little hand: tens of thousands. Fat one: thousands. Long one: hundreds.|
tables|3|Altimeter 2?|14,500 ft|4,500 ft|1,450 ft|Tens of thousands hand is past 1.|
tables|3|Altimeter 3?|9,500 ft|950 ft|10,950 ft|Fat hand halfway between 9 and 0.|
tables|4|Yellow arc on this dial?|165 to 208 knots|100 to 165 knots|60 to 100 knots|Smooth air only.|
tables|4|Fastest with full flaps on this dial?|100 knots|165 knots|208 knots|Top of the white arc.|
graphs|40|15°C at sea level, 2,700 lb, no wind. Distance to clear 50 ft?|about 1,400 ft|about 800 ft|about 2,300 ft|Up, over, follow the slopes at each reference line.|0.933,0.7233
graphs|40|7°C, 4,000 ft, 2,800 lb, no wind. Distance to clear 50 ft?|about 1,750 ft|about 1,100 ft|about 2,600 ft|1,100 is the ground roll. Trap! Finish the last panel.|0.933,0.6837
graphs|40|100°F, 2,000 ft, 2,750 lb, no wind. Ground roll?|about 1,150 ft|about 500 ft|about 1,900 ft|For ground roll, skip the obstacle panel.|0.7294,0.7381
graphs|40|90°F, 2,000 ft, 2,500 lb, 20 kt headwind. Ground roll?|about 650 ft|about 1,250 ft|about 1,700 ft|Lighter plus headwind: both slide you down.|0.7885,0.7913
graphs|37|32°F, 8,000 ft, 2,600 lb, 20 kt headwind. Total to land over 50 ft?|about 1,400 ft|about 900 ft|about 2,000 ft|900 is just the roll.|0.9081,0.6915
graphs|37|Standard temp, 10,000 ft, 2,400 lb, no wind. Total over 50 ft?|about 1,925 ft|about 1,200 ft|about 2,700 ft|Where the 10,000 line meets ISA, then right.|0.9081,0.589
graphs|72|At point C she's at the edge both ways: stall and break. That speed is...|maneuvering speed|stall speed|never exceed|Slower: she stalls first. Faster: she can bend.|0.5648,0.1769
graphs|72|80 mph, you pull 2 g. What happens?|she stalls|she bends|nothing|Above the dashed curve on the left = stalled.|0.4086,0.3917
graphs|72|The yellow part is for...|smooth air only|landing|climbing|Caution range, 160 up to never exceed.|0.7539,0.4881
graphs|72|The vertical line from E to F is...|never exceed speed|best glide|stall speed|Past it: structural damage.|0.8218,0.4881
load|60|How far must you slide the 500 lb box to balance the plank?|1 inch left|1 inch right|4.5 inches right|Left 7,500. Right 3,000 + 5,000 = 8,000. Missing 500 ÷ 500 lb.|
load|32|Front 425 lb, back 300 lb, main tanks full (44 gal). Fix it by...|draining 9 gallons|draining 12 gallons|moving 12 gallons to the other tanks|3,004 lb is 54 over the 2,950 max. 54 ÷ 6 = 9.|
load|34|Empty 1,350, front 250, back 400, fuel 30 gal, oil 15 lb. Most baggage you can add?|105 lb|120 lb|180 lb|2,300 minus 2,195. The limit of the bay is 120 too.|0.6183,0.6013
load|34|Empty 1,350, front 340, back 310, bags 45, oil 15. Most fuel?|40 gallons|48 gallons|32 gallons|240 lb left ÷ 6.|0.6183,0.6013
load|34|2,033 lb at moment 79.2. Where's that dot?|inside normal category|out the front|too heavy|Up at 2,033, across to 79. Between the red lines.|0.5274,0.7064
vor|28|Dial 5: 210 on top, TO, needle centered. You're on the...|030 radial|210 radial|120 radial|TO means the station is ahead. Radials point out, so flip it.|0.5047,0.4726
vor|28|Dial 2: 210 on top, FROM, centered. You're...|southwest of it, on the 210 radial|northeast of it|right on top of it|FROM means no flipping.|0.5047,0.156
vor|28|Dial 8: 030, TO, centered. Radial?|210|030|300|You're southwest, flying northeast to it.|0.5047,0.7892
vor|28|Dial 9: 030, FROM, centered. Radial?|030|210|120|FROM: what you see is what you're on.|0.8451,0.7892
vor|28|Dial 1: flying 210, TO, needle right. To get back on course, turn...|right|left|around|Fly toward the needle.|0.1718,0.156
vor|28|Dial 4: flying 210, TO, needle left...|turn left|turn right|you're on course|Same rule: chase the needle, as long as heading matches the dial.|0.1718,0.4726
vor|28|Dial 3: no TO, no FROM, needle off. Tuned and working. You're...|off to the side, near 90° from the course|on course|over the runway|Or passing over, or too far for a signal. Check the Morse code.|0.8421,0.156
`;
