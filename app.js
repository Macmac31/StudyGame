const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){toast("Storage is full or blocked")}};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const day=(n=0)=>new Date(Date.now()-n*864e5).toDateString();
let installer=null;

// ---- one local player, saved on this device (no accounts, no login) ----
let P=get("sg_player",null);
if(!P){ // bring over progress from an old local account, if there was one
  const all=get("sg_users",{}),cur=localStorage.getItem("sg_cur")||sessionStorage.getItem("sg_cur");
  const o=all[cur]||Object.values(all).sort((a,b)=>(b.xp||0)-(a.xp||0))[0];
  P=o?{n:o.n||"Player",img:o.img,xp:o.xp,dailyXP:o.dailyXP,streak:o.streak,rounds:o.rounds,bonus:o.bonus,goal:o.goal,date:o.date}:{n:"Player"};
}
function save(){Object.assign(P,{xp:S.xp,dailyXP:S.dailyXP,streak:S.streak,rounds:S.rounds,bonus:S.bonus,date:day()});if(S.bonus)P.goal=day();put("sg_player",P)}
function load(){const today=P.date===day();
  Object.assign(S,{xp:P.xp||0,rounds:P.rounds||0,dailyXP:today?P.dailyXP||0:0,bonus:today?P.bonus||0:0,streak:[day(),day(1)].includes(P.goal)?P.streak||0:0,started:false});avatar();daily()}
function avatar(){$(".avatar").innerHTML=P.img?`<img src="${P.img}" alt="">`:`<b>${esc((P.n||"P")[0].toUpperCase())}</b>`;$("#whoName").textContent=P.n}

function setTheme(k){const H=document.documentElement;k==="system"?localStorage.removeItem("sg_theme"):localStorage.setItem("sg_theme",k);H.dataset.theme=k==="system"?(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light"):k;markSettings()}
function accent(c){document.documentElement.style.setProperty("--green",c);localStorage.setItem("sg_accent",c);markSettings()}
function markSettings(){const th=localStorage.getItem("sg_theme")||"system",ac=(localStorage.getItem("sg_accent")||"#315f53").toLowerCase();$$("[data-th]").forEach(b=>b.classList.toggle("on",b.dataset.th===th));$$("[data-ac]").forEach(b=>b.classList.toggle("on",b.dataset.ac===ac))}
profile=function(){const acc=S.answered?Math.round(S.correct/S.answered*100)+"%":"–";
  const date=new Date().toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"}).toUpperCase();
  const stats=[["Total XP",S.xp,"bolt","gold"],["Day streak",S.streak,"flame","coral"],["Rounds played",S.rounds,"target","purple"],["Accuracy",acc,"check","green"]];
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
  $("#main").innerHTML=`<div class="head"><div><div class="eyebrow">${date}</div><h1>Settings</h1><p>Study Game · saved on this device</p></div>${pill()}</div>
  <div class="grid3" style="margin-top:1.2rem">${stats.map(x=>`<div class="panel stat"><span class="mi ${x[3]}">${ic(x[2],16)}</span><small>${x[0]}</small><b>${x[1]}</b></div>`).join("")}</div>
  <div class="set"><div class="card"><h3>Profile</h3><p class="mut">Shown in the top bar</p>
    <div class="banner">${P.img?`<img class="pic" src="${P.img}" alt="">`:`<div class="pic ph">${esc((P.n||"P")[0].toUpperCase())}</div>`}<div><h2>${esc(P.n)}</h2><p class="mut">Student</p>
      <div class="row"><label class="btn ghost sm">Change photo<input type="file" id="pf" accept="image/*" hidden></label>${P.img?'<button class="btn danger sm" id="rmpic">Remove</button>':""}</div></div></div>
    <form class="f" id="prof"><label>Display name<input name="n" value="${esc(P.n)}" required maxlength="30"></label>
      <div class="row end"><button class="btn">Save name</button></div></form></div>
  <div class="setcol"><div class="card"><h3>Appearance</h3><p class="mut">Saved on this device</p>
    <div class="themes">${[["light","l"],["dark","d"],["system","s"]].map(([k,c])=>`<button class="tile" data-th="${k}"><div class="pv ${c}"><i></i><span></span><span></span></div>${k[0].toUpperCase()+k.slice(1)}</button>`).join("")}</div>
    <h3 style="margin-top:1.4rem">Accent colour</h3>
    <div class="swatches">${["#7b2ff2","#9c4a1f","#315f53","#3b5bdb","#1f7a8c","#4b4b5a"].map(c=>`<button class="sw" data-ac="${c}" style="--c:${c}" aria-label="Accent ${c}"></button>`).join("")}</div>
    <div class="row"><button class="btn ghost sm" id="inst">Install app</button></div>
    ${ios?'<p class="mut" style="margin-top:.6rem">On iPhone: tap Share, then Add to Home Screen.</p>':""}</div>
  <div class="card"><h3>Keyboard and mouse</h3><p class="mut">Blocks right-click and shortcuts such as Ctrl+I, Ctrl+U, Ctrl+S, F12 and Alt+arrows while you study. Typing, Tab and Enter still work, and right-click still works in text boxes so you can paste.</p>
    <div class="row"><button class="btn ghost sm" id="shortTog" role="switch" aria-checked="true">${typeof sgShortLabel==="function"?sgShortLabel():"Shortcut blocking: On"}</button><button class="btn ghost sm" id="focusBtn">Focus mode</button></div>
    <p class="mut" style="margin-top:.6rem">Browsers never let a website block Ctrl+W, Ctrl+T, Ctrl+N or Alt+F4, so you'll get a confirmation if you try to leave mid-round. Focus mode (Chrome/Edge) goes fullscreen and asks the browser to capture those keys too.</p></div>
  <div class="card"><h3>Progress</h3><p class="mut">XP, streak and rounds are saved on this device only.</p>
    <div class="row"><button class="btn danger sm" id="reset">Reset progress</button></div></div></div></div>`;
  markSettings();
  $$("[data-th]").forEach(b=>b.onclick=()=>setTheme(b.dataset.th));$$("[data-ac]").forEach(b=>b.onclick=()=>accent(b.dataset.ac));
  $("#inst").onclick=()=>sgInstall();
  $("#prof").onsubmit=e=>{e.preventDefault();P.n=e.target.elements.n.value.trim()||P.n;save();avatar();toast("Name saved");profile()};
  $("#pf").onchange=e=>{const file=e.target.files[0];if(!file)return;const img=new Image();img.onload=()=>{const c=document.createElement("canvas"),m=Math.min(img.width,img.height);c.width=c.height=200;c.getContext("2d").drawImage(img,(img.width-m)/2,(img.height-m)/2,m,m,0,0,200,200);P.img=c.toDataURL("image/jpeg",.85);save();avatar();profile()};img.src=URL.createObjectURL(file)};
  const rm=$("#rmpic");if(rm)rm.onclick=()=>{delete P.img;save();avatar();profile()};
  $("#reset").onclick=()=>{if(!confirm("Reset all XP, streak and rounds on this device?"))return;
    P={n:P.n,img:P.img};Object.assign(S,{xp:0,dailyXP:0,streak:0,rounds:0,bonus:0,correct:0,answered:0,lives:3,started:false});put("sg_player",P);daily();toast("Progress reset");profile()};
};

// header buttons
$$(".top .r").forEach(box=>{const b=document.createElement("button");b.className="tt";b.innerHTML=ic("sun",18);b.title="Light or dark mode";b.setAttribute("aria-label","Light or dark mode");b.onclick=()=>setTheme(document.documentElement.dataset.theme==="dark"?"light":"dark");box.prepend(b)});
const chip=$(".chip");chip.onclick=()=>setView("profile");chip.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setView("profile")}};
document.addEventListener("click",()=>setTimeout(save,0));
addEventListener("pagehide",save);document.addEventListener("visibilitychange",()=>{if(document.hidden)save()});
$$(".modecard [data-mode]").forEach(b=>b.onclick=()=>setTheme(b.dataset.mode));
$("#mtheme").onclick=()=>setTheme(document.documentElement.dataset.theme==="dark"?"light":"dark");
$("#newRound").onclick=()=>setView("practice");
$("#collapse").onclick=()=>{const m=$("#app").classList.toggle("side-min");localStorage.setItem("sg_min",m?"1":"")};
if(localStorage.getItem("sg_min"))$("#app").classList.add("side-min");
if(localStorage.getItem("sg_accent"))accent(localStorage.getItem("sg_accent"));
load();
const sp=$("#splash"),end=()=>{sp.style.opacity=0;setTimeout(()=>sp.remove(),800)};sp.onclick=end;setTimeout(end,2600);
if("serviceWorker" in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("sw.js");