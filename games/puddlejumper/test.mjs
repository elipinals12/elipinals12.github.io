// an autopilot flies every mission, and the plane's key speeds are checked. run: node test.mjs
import * as F from './js/fdm.js';
import * as M from './js/missions.js';
import fs from 'node:fs';
import { SKILLS, BANK } from './js/skills.js';
import { MINIS } from './js/minis.js';
let bad=0;const check=(ok,t)=>{if(!ok){bad++;console.log('FAIL',t)}};
const {clamp}=F, R=F.D2R;
// envelope facts
{ let vs={};for(const fl of [0,3]){const s=F.newState({y:900,V:45,thr:0,flaps:fl});let k;for(let i=0;i<120*60&&!s.stalled;i++){const t=F.tele(s);F.step(s,{pitch:clamp((-t.fpm)/300+.0,-1,1),roll:0},1/120);k=F.tele(s).kt}vs[fl]=k.toFixed(1)}console.log('stall kt',vs);check(Math.abs(vs[0]-50)<2&&vs[3]<vs[0],'stall speed')
 let best=[];for(let kt=50;kt<=90;kt+=4){const V=kt/F.KT,q=.5*1.225*V*V*F.P.S,CL=F.P.m*9.81/q,cd=F.P.CD0+.012+F.P.k*CL*CL;best.push(kt+':'+(CL/cd).toFixed(1))}console.log('glide',best.join(' '))
 best=[];for(let kt=55;kt<=95;kt+=5){const V=kt/F.KT,q=.5*1.225*V*V*F.P.S,CL=F.P.m*9.81/q,D=q*(F.P.CD0+F.P.k*CL*CL);best.push(kt+':'+((Math.min(2300,85000/V)-D)*V/(F.P.m*9.81)*196.85).toFixed(0))}console.log('climb fpm',best.join(' '))}
// simple human-ish autopilot
function fly(id,S){const m=M.start(id,S),s=m.s;let c={pitch:0,roll:0},n=0,integ=0;
 const pitchTo=d=>c.pitch=clamp((d*R-s.th)*8,-1,1), rollTo=d=>c.roll=clamp((d*R-s.phi)*4,-1,1);
 const vsTo=f=>pitchTo(clamp((s.gam+s.a*Math.cos(s.phi))/R+(f-m.t.fpm)/150,-12,18));
 const altTo=a=>vsTo(clamp((a-m.t.ft)*6,-700,700));
 const hdgTo=h=>{let d=((h-m.t.hdg+540)%360)-180;rollTo(clamp(d*1.3,-30,30))};
 const spd=k=>s.thr=clamp(s.thr+((k-m.t.kt)*.03-((s.V-(s.pv??s.V))*120)*.05)*.02,0,1);
 while(!m.done&&n<120*900){ if(n%2==0){const g=m.steps[m.i].goal,t=m.t; s.brake=false;
  if(/turn right to 090/.test(g)){let d=90-t.hdg;rollTo(clamp(d*1.3,-14,14));altTo(2500);spd(56)}
  else if(/fly the approach/.test(g)){vsTo(-330);spd(65);rollTo(0)}
  else if(/full power → climb/.test(g)){s.thr=1;rollTo(0);pitchTo(clamp(s.th/R+(t.kt-62)*.2,2,12))}
  else if(/flaps to 0/.test(g)){s.thr=1;pitchTo(clamp(s.th/R+(t.kt-72)*.25,2,12));if(n%360==0&&t.kt>64)s.flaps=Math.max(0,s.flaps-1)}
  else if(/circle the tree/.test(g)){const dx=s.x-m.pole.x,dz=s.z-m.pole.z,d=Math.hypot(dx,dz),e=d-m.pole.r,vx=s.V*Math.sin(s.psi)+s.wind[0],vz=-s.V*Math.cos(s.psi)+s.wind[1],gs=Math.hypot(vx,vz),trk=Math.atan2(vx,-vz),want=Math.atan2(dx,-dz)+Math.PI/2+clamp(e/250,-.6,.6),er=Math.atan2(Math.sin(want-trk),Math.cos(want-trk));rollTo(clamp(Math.atan(gs*gs/9.81/m.pole.r)/R+er*60,-10,50));altTo(900);spd(90)}
  else if(/heading 360/.test(g)){hdgTo(0);altTo(3000);spd(95)}
  else if(/to heading (\d+)/.test(g)){hdgTo(+g.match(/heading (\d+)/)[1]);altTo(/270/.test(g)?t.ft:3000);spd(95)}
  else if(/climb to 3300/.test(g)){hdgTo(90);altTo(3300);spd(90)}
  else if(/power idle → wings/.test(g)){s.thr=0;rollTo(0);if(Math.abs(t.bank)<15)pitchTo(4);else c.pitch=0}
  else if(/nose down → wings level/.test(g)){s.thr=1;rollTo(0);pitchTo(t.kt<70?-3:2)}
  else if(/1500 ft, fast/.test(g)){s.thr=0;rollTo(38);pitchTo(clamp(s.th/R+(t.kt-120)*.2,-20,5))}
  else if(/level at 1500/.test(g)){rollTo(0);altTo(1500);spd(95)}
  else if(/lets go/.test(g)){s.thr=1;c.pitch=.35;rollTo(0)}
  else if(/rings/.test(g)){const G=m.gates[m.gi];if(G){hdgTo(Math.atan2(G.x-s.x,-(G.z-s.z))/R);altTo(G.y*3.28084);spd(95)}}
  else if(/ft at/.test(g)){const [,a,k]=g.match(/(\d+) ft at (\d+)/);altTo(+a);spd(+k);rollTo(0)}
  else if(/all the way up/.test(g)){s.thr=1}
  else if(/55 knots/.test(g)){s.thr=1;c.roll=clamp(-(s.x*.02+s.psi*3),-1,1);pitchTo(t.kt>55?8:0)}
  else if(/climb at 74|reach 800|climb to/.test(g)){s.thr=1;hdgTo(0);pitchTo(clamp(s.th/R+(t.kt-74)*.25,2,14))}
  else if(/45°/.test(g)){const d=/left/.test(g)?-1:1;rollTo(m.v.turn>5.95?0:45*d);altTo(m.v.alt);spd(100)}
  else if(/idle power/.test(g)){s.thr=0;altTo(m.v.top||3000);rollTo(0)}
  else if(/until she stalls/.test(g)){c.pitch=.6;rollTo(0)}
  else if(/fly away/.test(g)){s.thr=1;rollTo(0);t.aoa>10?c.pitch=-1:(t.kt>58?pitchTo(6):pitchTo(-6))}
  else if(/settle down/.test(g)){altTo(3000);s.thr=.6;rollTo(0)}
  else if(/66/.test(g)){pitchTo(clamp(s.th/R+(t.kt-66)*.25,-8,8));hdgTo(Math.atan2(-s.x,s.z-330)/R)}
  else if(/glide to/.test(g)){const d=s.z-400,ang=Math.atan2(s.y,d)/R;hdgTo(d>300?Math.atan2(-s.x,d*.6)/R:0);if(ang>9&&n%240==0)s.flaps=Math.min(3,s.flaps+1);if(s.y<9)vsTo(-60-s.y*30);else pitchTo(clamp(s.th/R+(t.kt-66)*.25,-10,8))}
  else if(/big|ring south/.test(g)){const north=s.z>5200||m.v.nb;if(north)m.v.nb=1;const tx=m.v.nb?0:2500,tz=m.v.nb?4000:6500;hdgTo(m.v.nb&&s.z>4000?Math.atan2(-s.x*1.5,s.z-4000)/R:Math.atan2(tx-s.x,s.z-tz)/R);if(s.z<3900)m.v.nb=0;altTo(m.v.nb?700:1000);spd(80)}
  else if(/ride the lights/.test(g)){s.flaps=2;hdgTo(clamp(-s.x*.12,-25,25));const des=(s.z-330)*Math.tan(3*R);vsTo(clamp(-s.V*Math.sin(3*R)*196.85+(des-s.y)*20,-800,0));spd(65)}
  else if(/touch softly/.test(g)){s.thr=s.y>8?.15:0;hdgTo(clamp(-s.x*.3,-8,8));vsTo(s.y>8?-350:-60-s.y*28)}
  else if(/stop/.test(g)){s.brake=true;c.pitch=0;c.roll=0;s.thr=0}
  }
  if(m.dead)s.thr=0; s.pv=s.V;F.step(s,c,1/120);M.tickMission(m,1/120);n++}
 check(m.done&&!m.failed&&M.score(m)>=.6,id+(S?' strict':''));
 console.log(id,S?'strict':'learn',m.done?'done':'TIMEOUT@'+m.steps[m.i]?.goal,m.failed||'ok',(m.time|0)+'s','score',M.score(m).toFixed(2),m.note,m.slips.map(x=>x.text).join('|'), m.failed?JSON.stringify(s.touch):'')}
for(const id of Object.keys(M.MISSIONS))for(const S of id=='checkride'?[true]:[false,true])fly(id,S);

check(new Set(BANK.map(q=>q.id)).size===BANK.length,'question ids unique');
for(const k of SKILLS){check(k.needs.every(n=>SKILLS.some(x=>x.id===n)),k.id+' needs');check(k.id==='checkride'||BANK.filter(q=>q.skill===k.id).length>=4,k.id+' questions')}
for(const k of SKILLS)check(k.kind==='paper'||(k.kind==='fly'?M.MISSIONS[k.id]:MINIS[k.id]),k.id+' exists');
for(const q of BANK)check(q.q&&q.a&&q.why&&q.wrong.length===2&&new Set([q.a,...q.wrong]).size===3,'question shape: '+q.q);
// every knowledge + risk item in the FAA private pilot test standards (acs.json, FAA-S-ACS-6C, land airplanes) needs a question
{const A=JSON.parse(fs.readFileSync(new URL('./acs.json',import.meta.url))),K=Object.keys(A),hit=new Set();
 for(const q of BANK)for(const t of q.acs||[]){const m=K.filter(k=>t[0]==='~'?A[k].toLowerCase().startsWith(t.slice(1).toLowerCase()):new RegExp('^'+t.replace(/\./g,'\\.').replace(/\*/g,'[A-Z]')+'$').test(k));check(m.length,'tag matches nothing: '+t);m.forEach(k=>hit.add(k))}
 const parent=k=>K.some(j=>j!==k&&j.startsWith(k)&&/[a-z]$/.test(j)),leaf=K.filter(k=>!parent(k)),miss=leaf.filter(k=>!hit.has(k));
 console.log(`FAA items covered: ${leaf.length-miss.length} / ${leaf.length}, questions: ${BANK.length}`);miss.forEach(k=>check(0,'no question for '+k+' '+A[k]))}
// real FAA figures: pictures exist, table math matches the FAA's own sample test answers, random questions never break
{const P=await import('./js/papers.js'),{D}=await import('./js/figdata.js'),{cdi}=await import('./js/vor.js'),near=(a,b,t,n)=>check(Math.abs(a-b)<=t,n+' '+a);
 const figs=new Set([...P.STATIC,...P.FINDS,...Object.values(P.GEN).map(f=>f())].flatMap(q=>q.fig));for(const f of figs)check(fs.existsSync(new URL(`./fig/${f}.webp`,import.meta.url))&&D.size[f],'figure '+f);
 near(P.landing(5000,0,true,false,0),545,1,'sample 23');near(P.landing(5000,8,false,false,1),956,1,'sample 24');near(P.cruise(6500,2,'mp'),21,.06,'sample 25');near(P.densAlt(3000,50)-P.densAlt(3000,35),1000,1,'sample 44');const w=P.windOf(D.winds.STL[3]);check(w.d===230&&w.v===39,'sample 12');const h=P.windOf('730649');check(h.d===230&&h.v===106&&h.t===-49,'wind over 100 kt');
 // figure 28, all nine dials: [radial, dial, flag, needle side]
 for(const [r,o,f,s] of [[210,210,'FROM',0],[30,210,'TO',0],[210,30,'TO',0],[30,30,'FROM',0],[37,210,'TO',1],[23,210,'TO',-1],[217,210,'FROM',-1],[120,210,'',null]]){const c=cdi(r,o);check(c.flag===f&&(s===null||Math.sign(Math.round(c.n*100))===s),'vor '+[r,o,JSON.stringify(c)])}
 for(const [k,f] of Object.entries(P.GEN))for(let i=0;i<2000;i++){const q=f();if(/NaN|undefined|Infinity/.test(JSON.stringify(q))||!q.a||new Set([q.a,...q.wrong]).size!==3||[...(q.mark?.path||[]),...(q.mark?.at?[q.mark.at]:[])].some(p=>p.some(v=>!(v>=0&&v<=1)))){check(0,'bad '+k+' '+JSON.stringify(q));break}}
 const N={pick:(n,[s])=>BANK.filter(q=>q.skill===s).slice(0,n)};for(const s of P.PAPERS)check(P.paperSet(N,s,7).length===7,'set '+s);
 const {ORAL}=await import('./js/oral.js');for(const o of ORAL)check(o.q&&o.pts.length>=3,'oral '+o.q);console.log(`figures: ${figs.size}, on them: ${P.STATIC.length} questions + ${P.FINDS.length} hunts + ${Object.keys(P.GEN).length} generators, oral: ${ORAL.length}`)}
// play the VOR toy start to finish with a robot hand
{const {vor,cdi}=await import('./js/vor.js');const real=globalThis.setTimeout,Q=[];globalThis.setTimeout=f=>Q.push(f);const noop=()=>{},g=new Proxy({},{get:()=>noop,set:()=>true}),W=1100,H=680,r=Math.min(W*.22,(H-285)*.47),A=[W*.28,233+r],B=[W*.72,233+r];
 for(const S of [false,true]){let end=null,ch=null,said='';const k={t:0,say:s=>said=s,good:noop,bad:noop,blip:noop,bar:noop,text:noop,choices:(l,f)=>ch=l.length?f:null,end:v=>end=v};vor(k,S);let a=0,n=0;
  while(end===null&&n++<60000){k.t+=1/60;if(Q.length){k.down=false;k.draw(g,W,H,1/60);Q.shift()();continue}
   if(ch){ch(/needle is right/.test(said)?1:0);continue}
   const e=k.eq(),dial=+e[0][2],fog=/^Fog/.test(said);k.press=!k.down;k.down=true;
   if(fog){const c=e[2][0];if(!(c==='FROM'&&Math.abs(k.nx)<.12))a+=.002;k.x=B[0]+r*.7*Math.cos(a);k.y=B[1]+r*.7*Math.sin(a)}
   else{const to=/TO the station/.test(said),R=(dial+(to?180:0))*Math.PI/180;if(k.press){k.x=A[0];k.y=A[1]}else{k.x=A[0]+Math.sin(R)*r*.6;k.y=A[1]-Math.cos(R)*r*.6}}
   k.draw(g,W,H,1/60);k.press=false}
  check(end!==null&&end>=.8,'vor playthrough '+S+' '+end)}
 globalThis.setTimeout=real}
console.log(bad?bad+' failed':'all good');process.exit(bad?1:0);
