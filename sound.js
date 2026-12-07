/* Sound effects: synthesized with the Web Audio API (no audio files). Every sound is tied to what the person just did. */
(function(){
var KEY="sfx",on=true;try{on=localStorage.getItem(KEY)!=="0"}catch(e){}
var AC=window.AudioContext||window.webkitAudioContext,ctx=null,master=null,nbuf=null,last={},log=[],btn=null;
function init(){if(ctx||!AC)return ctx;try{ctx=new AC();var comp=ctx.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=6;master=ctx.createGain();master.gain.value=.85;master.connect(comp);comp.connect(ctx.destination)}catch(e){ctx=null}return ctx}
function unlock(){var c=init();if(c&&c.state==="suspended"){try{c.resume().catch(function(){})}catch(e){}}}
["pointerdown","touchend","keydown","click"].forEach(function(ev){document.addEventListener(ev,unlock,{capture:true,passive:true})});
/* building blocks */
function tone(f,t0,d,o){o=o||{};var c=ctx,osc=c.createOscillator(),g=c.createGain(),t=c.currentTime+t0,v=o.v==null?.2:o.v,a=o.a||.006;
 osc.type=o.type||"sine";osc.frequency.setValueAtTime(f,t);if(o.to)osc.frequency.exponentialRampToValueAtTime(o.to,t+d);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);if(o.hold)g.gain.setValueAtTime(v,t+d*o.hold);g.gain.exponentialRampToValueAtTime(.0001,t+d);
 if(o.lp){var lf=c.createBiquadFilter();lf.type="lowpass";lf.frequency.value=o.lp;osc.connect(lf);lf.connect(g)}else osc.connect(g);
 g.connect(master);osc.start(t);osc.stop(t+d+.03)}
function nb(){if(!nbuf){var len=ctx.sampleRate,b=ctx.createBuffer(1,len,ctx.sampleRate),d=b.getChannelData(0);for(var i=0;i<len;i++)d[i]=Math.random()*2-1;nbuf=b}return nbuf}
function noise(t0,d,o){o=o||{};var c=ctx,s=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter(),t=c.currentTime+t0,v=o.v||.1;
 s.buffer=nb();s.loop=true;f.type=o.type||"bandpass";f.frequency.setValueAtTime(o.f||1000,t);if(o.to)f.frequency.exponentialRampToValueAtTime(o.to,t+d);f.Q.value=o.q||1;
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+(o.a||.01));g.gain.exponentialRampToValueAtTime(.0001,t+d);
 s.connect(f);f.connect(g);g.connect(master);s.start(t);s.stop(t+d+.03)}
/* glockenspiel / bell: a note plus two overtones that ring out */
function bell(f,t0,d,v){tone(f,t0,d,{v:v});tone(f*2.01,t0,d*.6,{v:v*.35});tone(f*3.02,t0,d*.35,{v:v*.15})}
/* rubber-bulb auto horn (Atul "pom pom") */
function honk(f,t0,d,v){tone(f,t0,d,{type:"sawtooth",v:v,to:f*.92,lp:1100,hold:.7});tone(f*2,t0,d,{type:"square",v:v*.25,lp:900,hold:.7})}
function applause(t0,d,v){for(var i=0;i<Math.round(d*20);i++){var at=Math.random()*d,env=Math.sin(Math.PI*Math.min(1,at/d));noise(t0+at,.05+Math.random()*.03,{f:1400+Math.random()*2600,q:.7,v:v*(.15+env)*(.4+Math.random()*.6),a:.004})}}
function cheer(t0,d,v){noise(t0,d,{f:700,to:1700,q:.55,v:v,a:d*.35});noise(t0+.05,d*.9,{f:1500,to:2600,q:.8,v:v*.6,a:d*.4})}
function sparkle(t0,n){for(var i=0;i<n;i++)tone(2200+Math.random()*2600,t0+i*.07+Math.random()*.03,.18,{v:.04})}
function pops(t0,n,gap){for(var i=0;i<n;i++){var t=t0+i*gap;noise(t,.07,{f:2600,to:900,q:.7,v:.16,a:.002});tone(240,t,.1,{v:.13,to:70})}}
function whistle(t0,d,f1,f2,v){tone(f1,t0,d,{v:v,to:f2,a:.03})}
function boom(t0){tone(95,t0,.55,{v:.3,to:34});noise(t0,.4,{type:"lowpass",f:420,q:.7,v:.18,a:.004})}
function crash(t0,d,v){noise(t0,d,{type:"highpass",f:5200,q:.5,v:v,a:.004});noise(t0,d*.6,{f:7800,q:.6,v:v*.5,a:.004})}
function roll(t0,d,v){var n=30;for(var i=0;i<n;i++){var k=i/n,t=t0+d*Math.pow(k,.75);noise(t,.055,{f:240,q:.5,v:v*(.35+.65*k),a:.003})}}
var N={C4:262,D4:294,E4:330,G4:392,B4:494,C5:523,D5:587,E5:659,G5:784,A5:880,C6:1047,E6:1319,G6:1568};
/* big brass-style fanfare: ta-ta-ta-TAAA */
function fan(t0){var o={type:"triangle",v:.17,hold:.55};tone(N.G4,t0,.12,o);tone(N.G4,t0+.14,.12,o);tone(N.G4,t0+.28,.12,o);
 tone(N.C5,t0+.42,.6,{type:"triangle",v:.21,hold:.7});tone(N.E5,t0+.42,.6,{type:"triangle",v:.14,hold:.7});tone(N.G5,t0+.42,.6,{v:.12,hold:.7});tone(N.C4,t0+.42,.6,{type:"square",v:.035,lp:900,hold:.7})}
/* sad trombone "wah wah wah waaah" */
function wah(f0,f1,t0,d){tone(f0,t0,d,{type:"sawtooth",v:.11,to:f1,lp:900,hold:.7})}
var defs={
 /* taps and choices */
 click:function(){tone(1500,0,.035,{type:"triangle",v:.1,to:800});noise(0,.018,{f:3500,q:2,v:.03})},
 select:function(){tone(520,0,.07,{v:.15,to:880});tone(1040,.055,.1,{v:.13})},
 deselect:function(){tone(880,0,.06,{v:.12,to:520});tone(520,.05,.09,{v:.1})},
 next:function(){noise(0,.14,{f:1500,to:3600,q:.7,v:.07,a:.02});tone(900,.1,.05,{type:"triangle",v:.09})},
 play:function(){noise(0,.05,{type:"highpass",f:2600,v:.2,a:.002});tone(180,0,.06,{type:"square",v:.06,lp:600});bell(N.E5,.12,.4,.09);bell(N.A5,.2,.45,.09)},
 open:function(){tone(300,0,.11,{type:"triangle",v:.13,to:760});noise(0,.1,{f:1200,to:3000,q:.8,v:.04})},
 close:function(){tone(760,0,.1,{type:"triangle",v:.11,to:300})},
 /* each page has its own character */
 page:function(){noise(0,.26,{f:300,to:2400,q:.9,v:.1,a:.06});tone(420,0,.2,{v:.045,to:860})},
 page_home:function(){bell(N.C5,0,.55,.09);bell(N.E5,.09,.55,.09);bell(N.G5,.18,.7,.1)},
 page_atul:function(){noise(0,.34,{type:"lowpass",f:220,q:1,v:.05,a:.05});honk(380,0,.12,.16);honk(380,.17,.18,.16)},
 page_rivals:function(){noise(0,.08,{type:"highpass",f:4500,v:.09,a:.003});bell(660,0,.4,.09);noise(.1,.08,{type:"highpass",f:4500,v:.09,a:.003});bell(880,.1,.5,.09)},
 page_quiz:function(){bell(392,0,.28,.09);bell(494,.1,.28,.09);bell(587,.2,.28,.09);bell(784,.32,.6,.11)},
 page_videos:function(){noise(0,.05,{type:"highpass",f:2600,v:.18,a:.002});tone(170,0,.06,{type:"square",v:.05,lp:600});tone(N.E5,.14,.12,{v:.08});tone(N.A5,.22,.3,{v:.09})},
 page_resources:function(){noise(0,.13,{f:2800,to:900,q:.7,v:.08,a:.02});noise(.11,.15,{f:3300,to:1000,q:.7,v:.07,a:.02})},
 page_about:function(){bell(N.G5,0,.5,.08);bell(N.C5*2,.1,.55,.09);bell(N.E5*2,.2,.8,.1);tone(N.C5,0,.3,{type:"triangle",v:.04})},
 page_trainer:function(){noise(0,.02,{type:"highpass",f:4200,v:.12,a:.002});noise(.07,.02,{type:"highpass",f:4200,v:.12,a:.002});tone(150,.08,.1,{type:"square",v:.04,lp:500});bell(N.G5,.16,.5,.08)},
 /* quiz */
 start:function(){tone(660,0,.09,{type:"square",v:.06,lp:2200});tone(660,.2,.09,{type:"square",v:.06,lp:2200});tone(1320,.4,.38,{type:"square",v:.08,lp:3200,hold:.5});bell(N.E6,.4,.5,.06)},
 correct:function(){bell(N.G5,0,.5,.14);bell(N.C6,.08,.6,.16);bell(N.G6,.16,.5,.07)},
 wrong:function(){tone(196,0,.14,{type:"square",v:.085,lp:650});tone(147,.17,.32,{type:"square",v:.085,lp:650})},
 fail:function(){wah(233,220,0,.28);wah(220,208,.3,.28);wah(208,196,.6,.28);wah(196,147,.9,.75)},
 stageup:function(){[N.C5,N.E5,N.G5,N.C6,N.E6,N.G6].forEach(function(f,i){bell(f,i*.07,.5,.11)});bell(N.C5,.5,1,.1);bell(N.G5,.5,1,.09);bell(N.C6,.5,1,.09);sparkle(.55,8)},
 win:function(){fan(0);sparkle(.55,8);applause(.5,1.2,.05)},
 perfect:function(){whistle(0,.45,500,2600,.07);boom(.45);for(var i=0;i<10;i++)noise(.5+Math.random()*.5,.05,{type:"highpass",f:3500,v:.07,a:.002});fan(.5);sparkle(1.1,10);applause(.9,1.5,.06)},
 champion:function(){roll(0,1,.16);crash(1,1.5,.14);fan(1);bell(N.C6,1.5,1.2,.1);bell(N.E6,1.55,1.2,.08);cheer(1,2.4,.07);applause(1.1,2.6,.07);sparkle(1.4,12)},
 /* milestone celebration: party poppers, whistle, happy jingle, crowd cheer */
 milestone:function(){pops(0,3,.13);whistle(.45,.4,700,2400,.05);[N.C5,N.E5,N.G5,N.C6,N.G5,N.C6,N.E6,N.G6].forEach(function(f,i){bell(f,.5+i*.1,.55,.1)});bell(N.C5,1.35,1.2,.09);bell(N.G5,1.35,1.2,.08);bell(N.C6,1.35,1.2,.08);cheer(.6,2,.06);applause(.7,2.2,.06);sparkle(1.1,12);pops(1.6,2,.2)},
 chime:function(){bell(N.E6,0,.5,.1);bell(N.G6,.08,.5,.09)},
 pop:function(){pops(0,1,0);sparkle(.05,5)},
 /* feedback */
 success:function(){bell(N.E5,0,.35,.12);bell(988,.09,.55,.14)},
 error:function(){tone(300,0,.16,{type:"sawtooth",v:.09,to:220,lp:800});tone(240,.14,.22,{type:"sawtooth",v:.09,to:170,lp:800})},
 unlock:function(){noise(0,.02,{type:"highpass",f:4200,v:.12,a:.002});noise(.07,.02,{type:"highpass",f:4200,v:.12,a:.002});tone(140,.08,.1,{type:"square",v:.04,lp:500});bell(N.G5,.16,.45,.1);bell(N.C6,.26,.6,.11)},
 denied:function(){tone(170,0,.13,{type:"square",v:.09,lp:550});tone(170,.17,.13,{type:"square",v:.09,lp:550});tone(120,.34,.3,{type:"square",v:.09,lp:450})}
};
function render(){if(!btn)return;btn.textContent=on?"🔊":"🔇";btn.setAttribute("aria-pressed",String(on));btn.title=on?"Sound on (tap to mute)":"Sound off (tap to turn on)"}
function play(n){var k=defs[n]?n:(String(n).indexOf("page_")===0?"page":"");if(!on||!k)return;var c=init();if(!c)return;var now=performance.now(),gap=(k==="click"||k==="select"||k==="deselect")?35:120;if(last[k]&&now-last[k]<gap)return;last[k]=now;
 log.push(String(n));if(log.length>40)log.shift();
 var run=function(){try{defs[k]()}catch(e){}};
 if(c.state==="running")run();else{try{c.resume().then(function(){if(performance.now()-now<500)run()}).catch(function(){})}catch(e){}}}
function ui(){if(btn)return;btn=document.createElement("button");btn.id="snd";btn.type="button";btn.setAttribute("aria-label","Sound effects on or off");
 btn.onclick=function(e){e.stopPropagation();on=!on;try{localStorage.setItem(KEY,on?"1":"0")}catch(x){}render();if(on)play("select")};render();
 var nav=document.querySelector("nav");if(nav)nav.appendChild(btn);else if(document.body){btn.className="fx";document.body.appendChild(btn)}}
/* generic hooks: clicks, selections, dialogs */
document.addEventListener("click",function(e){var t=e.target;if(!on||!t||!t.closest)return;
 var el=t.closest("button,a,summary,[role=button],[role=tab],input[type=checkbox],input[type=radio],[onclick]");
 if(!el||el.disabled||el.id==="snd"||el.classList.contains("opt"))return;
 if(el.tagName==="A"&&(el.getAttribute("href")||"").charAt(0)==="#"&&!el.hasAttribute("onclick"))return;
 if(el.id==="nx"){play("next");return}
 if(el.closest(".vcard")){play("play");return}
 if(el.matches("input[type=checkbox]")){play(el.checked?"select":"deselect");return}
 if(el.matches("input[type=radio],.chip,[role=tab],[aria-pressed]")||el.closest(".chips,.dots"))play("select");else play("click")},true);
document.addEventListener("change",function(e){if(e.target&&e.target.tagName==="SELECT")play("select")},true);
document.addEventListener("close",function(e){if(e.target&&e.target.tagName==="DIALOG")play("close")},true);
try{var sm=HTMLDialogElement.prototype.showModal;HTMLDialogElement.prototype.showModal=function(){var r=sm.apply(this,arguments);play("open");return r}}catch(e){}
window.SFX={play:play,log:log,_run:function(n){init();return defs[n]()},_names:function(){return Object.keys(defs)},isOn:function(){return on},set:function(v){on=!!v;render()}};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",ui);else ui();
})();
