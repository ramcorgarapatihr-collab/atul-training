/* ===== About us page (trainer can edit) + RAMCOR banner page name =====
   The text is saved in about.json in the same GitHub repo, so every employee sees the trainer's latest version. */
(function(){
"use strict";
var REPO={owner:"ramcorgarapatihr-collab",repo:"atul-training",file:"about.json"};
var CK="ramcor_about_cache";
var DEF={
 title:"About Ramcor",
 intro:"Ramcor’s sales team represents Atul Auto three-wheelers across Andhra Pradesh. This portal is our shared training hub.",
 story:"We sell passenger and cargo three-wheelers in petrol, CNG and electric.\n\nEvery team member learns the full Atul range, knows how it compares with other brands, and keeps improving through stage quizzes and monthly milestones.",
 points:[
  {h:"Know the range",t:"Study every Atul passenger and cargo model, with photos, specs and talking points."},
  {h:"Know the market",t:"Compare Atul with TVS, Bajaj, Greaves, Mahindra and Piaggio so you can answer every customer question."},
  {h:"Grow every month",t:"Take stage quizzes, follow milestones and learn from the month’s top performers."}
 ],
 address:"",phone:"",email:""};
var data=null,editing=false,msg="",busy=false,lastFetch=0,lastTrainer=false;
function $(i){return document.getElementById(i)}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function ls(k){try{return localStorage.getItem(k)}catch(e){return null}}
function lset(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function isTrainer(){try{return typeof trainer!=="undefined"&&trainer===true}catch(e){return false}}
function tok(){try{return typeof ghTok==="function"?ghTok():""}catch(e){return ""}}
function merge(d){var o=Object.assign({},DEF);if(d&&typeof d==="object"){["title","intro","story","address","phone","email"].forEach(function(k){if(typeof d[k]==="string")o[k]=d[k]});
 if(Array.isArray(d.points))o.points=d.points.filter(function(p){return p&&p.h}).map(function(p){return{h:String(p.h),t:String(p.t||"")}})}return o}
function cur(){return data||merge(null)}

/* ---------- load ---------- */
async function load(force){
 if(!force&&Date.now()-lastFetch<45000)return;lastFetch=Date.now();
 var urls=["https://raw.githubusercontent.com/"+REPO.owner+"/"+REPO.repo+"/HEAD/"+REPO.file+"?t="+Date.now(),REPO.file+"?t="+Date.now()];
 for(var i=0;i<urls.length;i++){
  try{var r=await fetch(urls[i],{cache:"no-store"});if(!r.ok)continue;var d=await r.json();
   if(d&&typeof d==="object"){lset(CK,JSON.stringify(d));data=merge(d);if(!editing)render();return}}catch(e){}}}

/* ---------- view ---------- */
function paras(s){return String(s||"").split(/\n\s*\n/).map(function(p){return p.trim()}).filter(Boolean).map(function(p){return "<p>"+esc(p).replace(/\n/g,"<br>")+"</p>"}).join("")}
function drawView(){
 var d=cur(),box=$("abt"),tr=isTrainer();
 var hasC=d.address||d.phone||d.email;
 var c="";
 if(hasC){c="<aside class=\"ab-card ab-contact\"><h3>Contact us</h3><dl>"
  +(d.address?"<div><dt>Address</dt><dd>"+esc(d.address).replace(/\n/g,"<br>")+"</dd></div>":"")
  +(d.phone?"<div><dt>Phone</dt><dd><a href=\"tel:"+esc(d.phone.replace(/[^\d+]/g,""))+"\">"+esc(d.phone)+"</a></dd></div>":"")
  +(d.email?"<div><dt>Email</dt><dd><a href=\"mailto:"+esc(d.email)+"\">"+esc(d.email)+"</a></dd></div>":"")
  +"</dl></aside>"}
 box.innerHTML="<div class=\"ab-hero\"><span class=\"ab-eb\">About us</span><h2>"+esc(d.title)+"</h2><p class=\"ab-intro\">"+esc(d.intro)+"</p>"
 +(tr?"<div class=\"ab-bar\"><button class=\"btn\" id=\"ab-edit\">✏️ Edit about us</button><span class=\"ab-msg\">"+esc(msg)+"</span></div>"+(hasC?"":"<div class=\"ab-hint\">Tip: tap <b>Edit about us</b> to add your address, phone and email.</div>"):"")+"</div>"
 +"<div class=\"ab-grid"+(hasC?"":" one")+"\"><div class=\"ab-card ab-story\">"+(paras(d.story)||"<p>&nbsp;</p>")+"</div>"+c+"</div>"
 +(d.points.length?"<h3 class=\"ab-h3\">What this portal gives you</h3><div class=\"ab-pts\">"+d.points.map(function(p,i){return "<article class=\"ab-pt\"><i>"+(i+1)+"</i><h4>"+esc(p.h)+"</h4>"+(p.t?"<p>"+esc(p.t)+"</p>":"")+"</article>"}).join("")+"</div>":"");
 var b=$("ab-edit");if(b)b.onclick=function(){editing=true;msg="";render()}}

/* ---------- editor (trainer) ---------- */
function drawEdit(){
 var d=cur(),box=$("abt");
 box.innerHTML="<div class=\"ab-hero\"><span class=\"ab-eb\">Editing</span><h2>Edit about us</h2><p class=\"ab-intro\">Changes are saved for every employee. Leave a blank line between paragraphs.</p></div>"
 +"<div class=\"ab-ed\" style=\"margin-top:20px\">"
 +"<label>Page heading<input id=\"ab-t\" maxlength=\"80\" value=\""+esc(d.title)+"\"></label>"
 +"<label>Short introduction<textarea id=\"ab-i\" maxlength=\"400\" style=\"min-height:84px\">"+esc(d.intro)+"</textarea></label>"
 +"<label>Our story<textarea id=\"ab-s\" maxlength=\"4000\" style=\"min-height:170px\">"+esc(d.story)+"</textarea></label>"
 +"<label>Highlight cards<textarea id=\"ab-p\" maxlength=\"2000\" style=\"min-height:140px\">"+esc(d.points.map(function(p){return p.h+" | "+p.t}).join("\n"))+"</textarea><small>One card per line. Write the title, then a | symbol, then the text. Example: Know the range | Study every Atul model.</small></label>"
 +"<div class=\"two\"><label>Phone<input id=\"ab-ph\" maxlength=\"40\" value=\""+esc(d.phone)+"\" inputmode=\"tel\"></label><label>Email<input id=\"ab-em\" maxlength=\"80\" value=\""+esc(d.email)+"\" inputmode=\"email\"></label></div>"
 +"<label>Address<textarea id=\"ab-ad\" maxlength=\"300\" style=\"min-height:84px\">"+esc(d.address)+"</textarea></label>"
 +"<div class=\"ab-bar\"><button class=\"btn\" id=\"ab-save\">Save and publish</button><button class=\"btn nv\" id=\"ab-cancel\">Cancel</button><button class=\"btn sm nv\" id=\"ab-reset\" title=\"Fill the form with the original text\">Use original text</button><span class=\"ab-msg\" id=\"ab-m\">"+esc(msg)+"</span></div></div>";
 $("ab-cancel").onclick=function(){editing=false;msg="";render()};
 $("ab-reset").onclick=function(){var D=merge(null);$("ab-t").value=D.title;$("ab-i").value=D.intro;$("ab-s").value=D.story;$("ab-p").value=D.points.map(function(p){return p.h+" | "+p.t}).join("\n");$("ab-ph").value="";$("ab-em").value="";$("ab-ad").value="";$("ab-m").textContent="Original text filled in. Tap Save and publish to keep it."};
 $("ab-save").onclick=save}
async function save(){
 if(busy)return;var m=$("ab-m");
 var title=$("ab-t").value.trim();if(!title){m.textContent="Enter a page heading.";return}
 if(!tok()){m.textContent="⚠ Paste your GitHub token first (Trainer area, Monthly sales box, one time).";return}
 var pts=$("ab-p").value.split("\n").map(function(l){return l.trim()}).filter(Boolean).slice(0,12).map(function(l){var k=l.indexOf("|");return k<0?{h:l,t:""}:{h:l.slice(0,k).trim(),t:l.slice(k+1).trim()}}).filter(function(p){return p.h});
 var d={title:title,intro:$("ab-i").value.trim(),story:$("ab-s").value.trim(),points:pts,address:$("ab-ad").value.trim(),phone:$("ab-ph").value.trim(),email:$("ab-em").value.trim(),updated:Date.now()};
 busy=true;$("ab-save").disabled=true;m.textContent="Saving…";
 try{var p=await ghPut(REPO.file,JSON.stringify(d,null,1),"Update About us");
  if(!p.ok)throw{code:p.code};
  lset(CK,JSON.stringify(d));data=merge(d);editing=false;msg="✅ Saved. Every employee will see it within a minute.";busy=false;render()
 }catch(e){busy=false;var b=$("ab-save");if(b)b.disabled=false;var mm=$("ab-m");if(mm)mm.textContent=(typeof ghErr==="function"&&e&&e.code)?ghErr(e.code):"❌ Could not save. Check your internet and try again."}}
function render(){var box=$("abt");if(!box)return;if(editing&&!isTrainer())editing=false;if(editing)drawEdit();else drawView()}

/* ---------- trainer area shortcut card ---------- */
function mountCard(){
 var tr=$("tr");if(!tr||!tr.querySelector(".sticky")||$("abmgr"))return;
 var c=document.createElement("div");c.id="abmgr";c.className="tp";
 c.innerHTML="<h3>About us page</h3><p class=\"note\">Edit the About us page that every employee sees: story, highlights and contact details.</p><button class=\"btn nv\" id=\"abgo\">✏️ Edit about us</button>";
 var after=$("empmgr")||tr.querySelector(".tp");
 if(after&&after.nextSibling)tr.insertBefore(c,after.nextSibling);else tr.appendChild(c);
 $("abgo").onclick=function(){editing=true;msg="";render();location.hash="about"}}

function init(){
 try{if(typeof VW!=="undefined"&&VW.indexOf("about")<0)VW.push("about")}catch(e){}
 try{data=merge(JSON.parse(ls(CK)||"null"))}catch(e){data=null}
 lastTrainer=isTrainer();render();
 if(location.hash==="#about"&&typeof route==="function")try{route()}catch(e){}
 load(true);
 window.addEventListener("load",function(){if(location.hash==="#about")window.scrollTo(0,0)});
 window.addEventListener("hashchange",function(){if(location.hash==="#about"){render();load()}});
 document.addEventListener("visibilitychange",function(){if(!document.hidden)load()});
 var t=$("tr");if(t)new MutationObserver(function(){mountCard();var n=isTrainer();if(n!==lastTrainer){lastTrainer=n;if(!n)editing=false;render()}}).observe(t,{childList:true});
 mountCard()}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
