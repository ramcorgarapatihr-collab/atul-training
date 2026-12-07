/* ===== Ramcor employee login gate =====
   Accounts live in employees.json in the same GitHub repo the site already syncs with.
   Passwords are never stored: only a random salt and a PBKDF2-SHA256 hash. */
(function(){
"use strict";
var REPO={owner:"ramcorgarapatihr-collab",repo:"atul-training",file:"employees.json"};
var SK="ramcor_session",CK="ramcor_emps_cache",TTL=12*3600*1000,ITER=120000;
var root=document.documentElement,enc=new TextEncoder();
var mode="emp",busy=false,fails=0,lockUntil=0;
function $(i){return document.getElementById(i)}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function ls(k){try{return localStorage.getItem(k)}catch(e){return null}}
function lset(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function ldel(k){try{localStorage.removeItem(k)}catch(e){}}
function normId(s){return String(s||"").trim().replace(/\s+/g,"").toUpperCase()}
function hex(b){return Array.prototype.map.call(new Uint8Array(b),function(x){return x.toString(16).padStart(2,"0")}).join("")}
function rnd(n){var a=new Uint8Array(n);crypto.getRandomValues(a);return a}
async function pbk(pw,salt){
 var k=await crypto.subtle.importKey("raw",enc.encode(pw),"PBKDF2",false,["deriveBits"]);
 return hex(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:enc.encode(salt),iterations:ITER},k,256))}
var canCrypto=!!(window.crypto&&crypto.subtle);

/* ---------- session ---------- */
function getSes(){try{var s=JSON.parse(ls(SK)||"null");return s&&s.exp>Date.now()?s:null}catch(e){return null}}
function setSes(s){s.exp=Date.now()+TTL;lset(SK,JSON.stringify(s))}
function say(t,ok){var m=$("gm");if(m){m.textContent=t||"";m.className="gmsg"+(ok?" ok":"")}}

/* ---------- fetch the employee list ---------- */
async function fetchUsers(){
 var urls=["https://raw.githubusercontent.com/"+REPO.owner+"/"+REPO.repo+"/HEAD/"+REPO.file+"?t="+Date.now(),REPO.file+"?t="+Date.now()];
 for(var i=0;i<urls.length;i++){
  try{var r=await fetch(urls[i],{cache:"no-store"});if(!r.ok)continue;var d=await r.json();
   if(d&&Array.isArray(d.users)){lset(CK,JSON.stringify(d));return d}}catch(e){}}
 return null}
function cached(){try{var d=JSON.parse(ls(CK)||"null");return d&&Array.isArray(d.users)?d:null}catch(e){return null}}

/* ---------- lock / unlock ---------- */
function lock(msg){
 root.classList.add("locked");setMode("emp");
 $("gpw").value="";$("gid").value=(getSes()||{}).id||$("gid").value;say(msg||"");
 var w=$("whoami");if(w)w.remove();
 setTimeout(function(){try{($("gid").value?$("gpw"):$("gid")).focus()}catch(e){}},60)}
function unlock(){root.classList.remove("locked");say("");$("gpw").value="";chip();prefill()}
function logout(msg){
 ldel(SK);
 try{if(typeof trainer!=="undefined")trainer=false}catch(e){}
 lock(msg||"You have signed out.");if(msg===undefined)say("You have signed out.",true)}
window.ramcorLogout=logout;

/* ---------- screen modes ---------- */
function setMode(m){
 mode=m;var t=m==="trn";
 $("gidw").hidden=t;$("gfoot").hidden=t;
 [["gte",!t],["gtt",t]].forEach(function(x){var b=$(x[0]);b.classList.toggle("on",x[1]);b.setAttribute("aria-selected",x[1]?"true":"false");b.tabIndex=x[1]?0:-1});
 $("gt").textContent=t?"Trainer sign in":"Training portal";
 $("gs").textContent=t?"Enter the trainer passcode to manage employee logins.":"Sign in with the Employee ID and password your trainer gave you.";
 $("gpl").textContent=t?"Trainer passcode":"Password";
 $("gpw").placeholder=t?"Trainer passcode":"Enter your password";
 $("gpw").autocomplete=t?"off":"current-password";
 say("")}

/* ---------- submit ---------- */
async function submit(e){
 e.preventDefault();if(busy)return;
 var now=Date.now();if(now<lockUntil){say("Too many tries. Wait "+Math.ceil((lockUntil-now)/1000)+" seconds.");return}
 if(!canCrypto){say("Open this site with https:// to sign in.");return}
 var pw=$("gpw").value;
 busy=true;$("gb").disabled=true;$("gb").textContent="Checking…";say("");
 try{
  if(mode==="trn")await trainerLogin(pw);else await empLogin(normId($("gid").value),pw);
 }catch(err){say("Something went wrong. Please try again.")}
 busy=false;$("gb").disabled=false;$("gb").textContent=mode==="trn"?"Open trainer area":"Sign in"}
function bad(msg){
 fails++;if(typeof SFX!=="undefined"&&SFX.play)try{SFX.play("denied")}catch(e){}
 if(fails>=5){fails=0;lockUntil=Date.now()+30000;say("Too many wrong tries. Please wait 30 seconds.")}else say(msg);
 var c=document.querySelector(".gcard");if(c&&c.animate)c.animate([{transform:"translateX(0)"},{transform:"translateX(-9px)"},{transform:"translateX(9px)"},{transform:"translateX(-5px)"},{transform:"translateX(0)"}],{duration:300})}
async function empLogin(id,pw){
 if(!id||!pw){say("Enter your Employee ID and password.");return}
 var d=await fetchUsers(),fromCache=false;
 if(!d){d=cached();fromCache=true}
 if(!d){say("Can’t reach the server. Check your internet and try again.");return}
 var u=d.users.find(function(x){return normId(x.id)===id});
 if(!u){bad("Wrong Employee ID or password.");return}
 var h=await pbk(pw,u.salt+":"+normId(u.id));
 if(h!==u.hash){bad("Wrong Employee ID or password.");return}
 fails=0;if(typeof SFX!=="undefined"&&SFX.play)try{SFX.play("unlock")}catch(e){}
 setSes({role:"emp",id:normId(u.id),name:u.name||normId(u.id),h:u.hash});
 unlock()}
async function trainerLogin(pw){
 if(!pw){say("Enter the trainer passcode.");return}
 if(typeof hash!=="function"||typeof S==="undefined"||!S.pin){say("Page is still loading. Try again in a moment.");return}
 var h=await hash(pw);
 if(h!==S.pin){bad("Wrong passcode.");return}
 fails=0;if(typeof SFX!=="undefined"&&SFX.play)try{SFX.play("unlock")}catch(e){}
 setSes({role:"trainer",id:"TRAINER",name:"Trainer"});
 unlock();
 /* open the Trainer area and sign in there too, so the passcode is asked only once */
 location.hash="trainer";var tries=0,t=setInterval(function(){
  var p=document.getElementById("pw"),b=document.getElementById("li");
  if(p&&b){clearInterval(t);p.value=pw;b.click()}else if(++tries>40)clearInterval(t)},150)}

/* ---------- top bar chip ---------- */
function chip(){
 var s=getSes(),nav=document.querySelector("nav");if(!s||!nav)return;
 var w=$("whoami");if(w)w.remove();
 w=document.createElement("button");w.id="whoami";w.type="button";w.title="Log out";
 w.innerHTML="<span aria-hidden=\"true\"><svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\"><circle cx=\"12\" cy=\"8\" r=\"4.6\" fill=\"#6fb1ff\"/><path d=\"M3.500 21c0-5 3.800-7.600 8.500-7.600s8.500 2.600 8.500 7.600z\" fill=\"#2f7be0\"/></svg></span><b>"+esc(s.name)+"</b><u>Log out</u>";
 w.setAttribute("aria-label","Signed in as "+s.name+". Log out");
 w.onclick=function(){logout()};nav.appendChild(w)}

/* ---------- quiz form: use the signed-in employee ---------- */
function prefill(){
 var s=getSes();if(!s||s.role!=="emp")return;
 var i=$("qi"),n=$("qn1");
 if(i&&!i.dataset.pf){i.dataset.pf="1";i.value=s.id;i.readOnly=true;i.title="Your Employee ID from your login"}
 if(n&&!n.dataset.pf){n.dataset.pf="1";if(!n.value)n.value=s.name}}

/* ---------- keep access in sync with the trainer's list ---------- */
async function recheck(){
 var s=getSes();if(!s||s.role!=="emp")return;
 var d=await fetchUsers();if(!d)return;
 var u=d.users.find(function(x){return normId(x.id)===s.id});
 if(!u||u.hash!==s.h)logout(u?"Your password was changed. Please sign in again.":"Your login was removed. Ask your trainer.")}

/* ---------- trainer: employee login manager ---------- */
var users=null,mgrMsg="",slip=null,mgrBusy=false;
function tok(){try{return typeof ghTok==="function"?ghTok():""}catch(e){return ""}}
function apiUrl(){return "https://api.github.com/repos/"+REPO.owner+"/"+REPO.repo+"/contents/"+REPO.file}
async function readRemote(){
 var r=await fetch(apiUrl()+"?t="+Date.now(),{headers:{Authorization:"Bearer "+tok(),Accept:"application/vnd.github.raw+json"},cache:"no-store"});
 if(r.status===404)return{users:[]};
 if(!r.ok)throw{code:r.status};
 var d=await r.json();if(!d||!Array.isArray(d.users))d={users:[]};return d}
async function change(fn,msg){
 if(!tok()){mgrMsg="⚠ Paste your GitHub token first (in the Monthly sales box below, one time).";drawMgr();return false}
 if(mgrBusy)return false;mgrBusy=true;mgrMsg="Saving…";drawMgr();
 try{
  var d=await readRemote(),res=fn(d);if(res===false){mgrBusy=false;drawMgr();return false}
  d.updated=Date.now();
  var p=await ghPut(REPO.file,JSON.stringify(d,null,1),msg);
  if(!p.ok)throw{code:p.code};
  users=d.users;lset(CK,JSON.stringify(d));mgrMsg="✅ Saved. Employees can sign in within a minute.";mgrBusy=false;drawMgr();return true
 }catch(e){mgrBusy=false;mgrMsg=(typeof ghErr==="function"&&e&&e.code)?ghErr(e.code):"❌ Could not save. Check your internet and try again.";drawMgr();return false}}
function genPw(){var c="abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789",a=rnd(8),s="";for(var i=0;i<8;i++)s+=c[a[i]%c.length];return s}
function siteUrl(){return location.origin+location.pathname.replace(/index\.html$/,"")}
function slipText(x){return "RAMCOR ATUL TRAINING\nSign in at: "+siteUrl()+"\nEmployee ID: "+x.id+"\nPassword: "+x.pw+"\n(Keep this private. Your trainer can reset it.)"}
async function copyText(t){try{await navigator.clipboard.writeText(t);return true}catch(e){var a=document.createElement("textarea");a.value=t;a.style.position="fixed";a.style.opacity="0";document.body.appendChild(a);a.select();var ok=false;try{ok=document.execCommand("copy")}catch(x){}a.remove();return ok}}
function drawMgr(){
 var box=$("empmgr");if(!box)return;
 var list=users||[];
 var rows=list.slice().sort(function(a,b){return String(a.id).localeCompare(String(b.id),undefined,{numeric:true})}).map(function(u){
  return "<tr><td>"+esc(u.id)+"</td><td>"+esc(u.name)+"</td><td>"+(u.created?new Date(u.created).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}):"-")+"</td><td class=\"ac\"><button class=\"btn sm nv\" data-rs=\""+esc(u.id)+"\">New password</button><button class=\"btn sm red\" data-rm=\""+esc(u.id)+"\">Remove</button></td></tr>"}).join("");
 var sl=slip?"<div class=\"slip\"><h4>Give this to "+esc(slip.name)+"</h4><dl><dt>Site</dt><dd style=\"font-size:14px\">"+esc(siteUrl())+"</dd><dt>Employee ID</dt><dd>"+esc(slip.id)+"</dd><dt>Password</dt><dd>"+esc(slip.pw)+"</dd></dl><div class=\"acts\"><button class=\"btn sm\" id=\"em-copy\">Copy</button><a class=\"btn sm nv\" id=\"em-wa\" target=\"_blank\" rel=\"noopener\" href=\"https://wa.me/?text="+encodeURIComponent(slipText(slip))+"\">Send on WhatsApp</a><button class=\"btn sm nv\" id=\"em-done\">Done</button></div><p class=\"note\" style=\"margin:8px 0 0\">This password is shown only now. It is stored as a one-way hash, so even you cannot read it later. Use “New password” if it is lost.</p></div>":"";
 box.innerHTML="<h3>Employee logins<span class=\"cnt\">"+(users?list.length:"…")+"</span></h3><p class=\"note\">Create a login for each employee. They must sign in with it to open this site. Give them the Employee ID and password.</p>"
 +"<div class=\"eg\"><label class=\"fld\">Employee ID<input id=\"em-id\" autocomplete=\"off\" placeholder=\"e.g. 3140\"></label><label class=\"fld\">Full name<input id=\"em-nm\" autocomplete=\"off\" placeholder=\"Employee name\"></label><label class=\"fld\">Password<div class=\"pwrow\"><input id=\"em-pw\" autocomplete=\"off\" placeholder=\"6+ characters\"><button type=\"button\" class=\"btn sm nv\" id=\"em-gen\" title=\"Generate a random password\">Generate</button></div></label><button class=\"btn nv\" id=\"em-add\">Create login</button></div>"
 +"<p class=\"msg\" id=\"em-msg\">"+esc(mgrMsg)+"</p>"+sl
 +(users===null?"<p class=\"note\">Loading employee list…</p>":list.length?"<div class=\"elist\"><table><thead><tr><th>Employee ID</th><th>Name</th><th>Created</th><th></th></tr></thead><tbody>"+rows+"</tbody></table></div>":"<p class=\"note\">No employee logins yet.</p>");
 var f=function(i){return $(i)};
 f("em-gen").onclick=function(){f("em-pw").value=genPw()};
 f("em-add").onclick=async function(){
  var id=normId(f("em-id").value),nm=f("em-nm").value.trim(),pw=f("em-pw").value;
  if(!/^[A-Z0-9_-]{2,20}$/.test(id)){mgrMsg="Employee ID: 2 to 20 letters, numbers, - or _ (no spaces).";drawMgr();restore(id,nm,pw);return}
  if(!nm){mgrMsg="Enter the employee’s name.";drawMgr();restore(id,nm,pw);return}
  if(pw.length<6){mgrMsg="Password must be at least 6 characters. Tap Generate for one.";drawMgr();restore(id,nm,pw);return}
  var salt=hex(rnd(16)),h=await pbk(pw,salt+":"+id),dup=false;
  var ok=await change(function(d){if(d.users.some(function(u){return normId(u.id)===id})){dup=true;mgrMsg="❌ Employee ID "+id+" already exists. Use “New password” on that row.";return false}
   d.users.push({id:id,name:nm,salt:salt,hash:h,created:Date.now()})},"Add employee login "+id);
  if(ok){slip={id:id,name:nm,pw:pw};drawMgr()}else if(dup){restore(id,nm,pw)}};
 function restore(id,nm,pw){f("em-id").value=id;f("em-nm").value=nm;f("em-pw").value=pw}
 var c=f("em-copy");if(c)c.onclick=async function(){var ok=await copyText(slipText(slip));c.textContent=ok?"Copied ✓":"Copy failed"};
 var dn=f("em-done");if(dn)dn.onclick=function(){slip=null;mgrMsg="";drawMgr()};
 box.querySelectorAll("[data-rs]").forEach(function(b){b.onclick=async function(){
  var id=b.dataset.rs,u=list.find(function(x){return x.id===id});if(!u)return;
  var pw=genPw(),salt=hex(rnd(16)),h=await pbk(pw,salt+":"+normId(id));
  var ok=await change(function(d){var t=d.users.find(function(x){return x.id===id});if(!t){mgrMsg="❌ That employee no longer exists.";return false}t.salt=salt;t.hash=h},"Reset password "+id);
  if(ok){slip={id:id,name:u.name,pw:pw};drawMgr()}}});
 box.querySelectorAll("[data-rm]").forEach(function(b){b.onclick=async function(){
  var id=b.dataset.rm;if(b.dataset.sure!=="1"){b.dataset.sure="1";b.textContent="Tap again to remove";setTimeout(function(){if(b.isConnected){b.dataset.sure="";b.textContent="Remove"}},3500);return}
  await change(function(d){d.users=d.users.filter(function(x){return x.id!==id})},"Remove employee login "+id)}})}
async function loadMgr(){
 if(!tok()){users=users||[];mgrMsg=mgrMsg||"⚠ Paste your GitHub token first (in the Monthly sales box below, one time) to create logins.";drawMgr();return}
 try{var d=await readRemote();users=d.users;if(mgrMsg.indexOf("⚠")===0)mgrMsg=""}catch(e){users=users||[];mgrMsg=(typeof ghErr==="function"&&e&&e.code)?ghErr(e.code):"❌ Could not load the list."}
 drawMgr()}
function mountMgr(){
 var tr=$("tr");if(!tr||!tr.querySelector(".sticky")){return}
 if($("empmgr"))return;
 var b=document.createElement("div");b.id="empmgr";b.className="tp";
 var first=tr.querySelector(".tp");if(first&&first.nextSibling)tr.insertBefore(b,first.nextSibling);else tr.appendChild(b);
 drawMgr();if(users===null)loadMgr()}

/* ---------- start ---------- */
function init(){
 $("gf").addEventListener("submit",submit);
 $("geye").onclick=function(){var p=$("gpw"),h=p.type==="password";p.type=h?"text":"password";this.textContent=h?"Hide":"Show";this.setAttribute("aria-label",h?"Hide password":"Show password")};
 function pick(m){if(mode===m)return;setMode(m);$("gpw").value="";setTimeout(function(){(m==="trn"?$("gpw"):$("gid")).focus()},30)}
 $("gte").onclick=function(){pick("emp")};$("gtt").onclick=function(){pick("trn")};
 [$("gte"),$("gtt")].forEach(function(b){b.addEventListener("keydown",function(e){if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();var m=mode==="emp"?"trn":"emp";pick(m);$(m==="emp"?"gte":"gtt").focus()}})});
 var s=getSes();
 if(s){root.classList.remove("locked");chip();prefill()}else{root.classList.add("locked");setTimeout(function(){$("gid").focus()},80)}
 var q=$("qz");if(q)new MutationObserver(prefill).observe(q,{childList:true,subtree:true});
 var t=$("tr");if(t)new MutationObserver(function(){mountMgr()}).observe(t,{childList:true});
 mountMgr();
 recheck();setInterval(recheck,5*60*1000);
 document.addEventListener("visibilitychange",function(){if(!document.hidden)recheck()});
 /* extend the 12 hour session while the site is in use */
 setInterval(function(){var s=getSes();if(s)setSes(s)},10*60*1000)}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
