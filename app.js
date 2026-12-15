const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){toast("Storage is full or blocked")}};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const users=()=>get("sg_users",{});
const day=(n=0)=>new Date(Date.now()-n*864e5).toDateString();
let U=null,me=null,installer=null;
async function hash(p,salt){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(salt+p));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}
function save(){if(!U)return;const all=users();Object.assign(me,{xp:S.xp,dailyXP:S.dailyXP,streak:S.streak,rounds:S.rounds,bonus:S.bonus,date:day()});if(S.bonus)me.goal=day();all[U]=me;put("sg_users",all)}
function load(u){U=u;me=users()[u];const today=me.date===day();
  Object.assign(S,{xp:me.xp||0,rounds:me.rounds||0,dailyXP:today?me.dailyXP:0,bonus:today?me.bonus:0,streak:[day(),day(1)].includes(me.goal)?me.streak:0,started:false});avatar();daily()}
function avatar(){$(".avatar").innerHTML=me.img?`<img src="${me.img}" alt="">`:`<b>${esc(me.n[0].toUpperCase())}</b>`;$("#whoName").textContent=me.n}
function signIn(u,keep){(keep?localStorage:sessionStorage).setItem("sg_cur",u);load(u);$("#ov").innerHTML="";showApp("learn")}
function logout(){save();localStorage.removeItem("sg_cur");sessionStorage.removeItem("sg_cur");location.href=location.pathname}
function auth(mode,name=""){const up=mode==="up";
  $("#ov").innerHTML=`<div class="auth"><div class="ah"><img src="icon-512.png" alt="Study Game"><h2>Make studying your favorite game</h2></div><div class="af"><h2>${up?"Create account":"Log in"}</h2>
  <form class="f">${up?'<label>Full name<input name="n" required maxlength="60"></label>':""}<label>Username<input name="u" value="${esc(name)}" required pattern="[A-Za-z0-9_.]{3,20}" title="3–20 letters, numbers, _ or ." autocomplete="username"></label>
  <label>Password<input name="p" type="password" required minlength="6"></label><label style="display:flex"><input type="checkbox" name="show"> Show password</label><label style="display:flex"><input type="checkbox" name="keep" checked> Keep me signed in</label><div class="err"></div><button class="btn">${up?"Sign up":"Log in"}</button></form>
  <div class="row"><button class="link" id="swap">${up?"I already have an account":"Create an account"}</button><button class="link" id="back">Back to home</button></div></div></div>`;
  const f=$("#ov form"),err=t=>$(".err").textContent=t;
  f.elements.show.onchange=e=>f.elements.p.type=e.target.checked?"text":"password";
  $("#swap").onclick=()=>auth(up?"in":"up");$("#back").onclick=()=>$("#ov").innerHTML="";
  f.onsubmit=async e=>{e.preventDefault();const u=f.elements.u.value.trim().toLowerCase(),p=f.elements.p.value,all=users();
    if(up){if(Object.hasOwn(all,u))return err("That username is taken.");const salt=String(crypto.getRandomValues(new Uint32Array(2)));all[u]={n:f.elements.n.value.trim()||u,salt,hash:await hash(p,salt)};put("sg_users",all)}
    else if(!Object.hasOwn(all,u)||all[u].hash!==await hash(p,all[u].salt))return err("Wrong username or password on this device.");
    signIn(u,f.elements.keep.checked)};
}
function setTheme(k){const H=document.documentElement;k==="system"?localStorage.removeItem("sg_theme"):localStorage.setItem("sg_theme",k);H.dataset.theme=k==="system"?(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light"):k;markSettings()}
function accent(c){document.documentElement.style.setProperty("--green",c);localStorage.setItem("sg_accent",c);markSettings()}
function markSettings(){const th=localStorage.getItem("sg_theme")||"system",ac=(localStorage.getItem("sg_accent")||"#315f53").toLowerCase();$$("[data-th]").forEach(b=>b.classList.toggle("on",b.dataset.th===th));$$("[data-ac]").forEach(b=>b.classList.toggle("on",b.dataset.ac===ac))}
profile=function(){const acc=S.answered?Math.round(S.correct/S.answered*100)+"%":"–";
  const date=new Date().toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"}).toUpperCase();
  const stats=[["Total XP",S.xp,"bolt","gold"],["Day streak",S.streak,"flame","coral"],["Rounds played",S.rounds,"target","purple"],["Accuracy",acc,"check","green"]];
  const pw=(n,l,ph,req=1)=>`<label>${l}<div class="pwf"><input name="${n}" type="password" ${req?"required":""} ${ph?`placeholder="${ph}" minlength="6"`:""} autocomplete="${n==="cur"?"current-password":"new-password"}"><button type="button" class="showbtn">Show</button></div></label>`;
  $("#main").innerHTML=`<div class="head"><div><div class="eyebrow">${date}</div><h1>Settings</h1><p>Study Game · @${esc(U)}</p></div>${pill()}</div>
  <div class="grid3" style="margin-top:1.2rem">${stats.map(x=>`<div class="panel stat"><span class="mi ${x[3]}">${ic(x[2],16)}</span><small>${x[0]}</small><b>${x[1]}</b></div>`).join("")}</div>
  <div class="set"><div class="card"><h3>Profile</h3><p class="mut">How others see you in Study Game</p>
    <div class="row end" style="margin-top:0"><button class="btn ghost sm" id="qr">My QR code</button></div>
    <div class="banner">${me.img?`<img class="pic" src="${me.img}" alt="">`:`<div class="pic ph">${esc(me.n[0].toUpperCase())}</div>`}<div><h2>${esc(me.n)}</h2><p class="mut">Student · @${esc(U)}</p>
      <div class="row"><label class="btn ghost sm">Change photo<input type="file" id="pf" accept="image/*" hidden></label>${me.img?'<button class="btn danger sm" id="rmpic">Remove</button>':""}</div></div></div>
    <form class="f" id="prof"><div class="grid2"><label>Full name<input name="n" value="${esc(me.n)}" required maxlength="60"></label><label>Email<input name="email" type="email" value="${esc(me.email)}" placeholder="you@example.com"></label></div>
      <div class="row end"><button class="btn">Save profile</button></div></form></div>
  <div class="setcol"><div class="card"><h3>Password</h3>
    <form class="f" id="pw">${pw("cur","Current password","",1)}${pw("p","New password","At least 6 characters")}<div class="meter"><i id="meter"></i></div>${pw("p2","Repeat new password","")}<div class="row end"><button class="btn">Change password</button></div></form></div>
  <div class="card"><h3>Appearance</h3><p class="mut">Saved on this device</p>
    <div class="themes">${[["light","l"],["dark","d"],["system","s"]].map(([k,c])=>`<button class="tile" data-th="${k}"><div class="pv ${c}"><i></i><span></span><span></span></div>${k[0].toUpperCase()+k.slice(1)}</button>`).join("")}</div>
    <h3 style="margin-top:1.4rem">Accent colour</h3>
    <div class="swatches">${["#7b2ff2","#9c4a1f","#315f53","#3b5bdb","#1f7a8c","#4b4b5a"].map(c=>`<button class="sw" data-ac="${c}" style="--c:${c}" aria-label="Accent ${c}"></button>`).join("")}</div>
    <div class="row"><button class="btn ghost sm" id="inst">Install app</button></div></div></div></div>`;
  markSettings();
  $$("[data-th]").forEach(b=>b.onclick=()=>setTheme(b.dataset.th));$$("[data-ac]").forEach(b=>b.onclick=()=>accent(b.dataset.ac));
  $$(".showbtn").forEach(b=>b.onclick=()=>{const i=b.previousElementSibling,show=i.type==="password";i.type=show?"text":"password";b.textContent=show?"Hide":"Show"});
  $("#pw").elements.p.oninput=e=>{const v=e.target.value,n=(v.length>=6)+(v.length>=10)+(/[a-z]/.test(v)&&/[A-Z]/.test(v))+(/\d/.test(v))+(/[^A-Za-z0-9]/.test(v)),m=$("#meter");m.style.width=Math.min(n,4)*25+"%";m.style.background=n<=1?"var(--bad)":n<=2?"#d9a441":"#3f8a4f"};
  $("#qr").onclick=qr;
  $("#inst").onclick=()=>installer?installer.prompt():toast("Use your browser menu: Add to Home screen");
  $("#prof").onsubmit=e=>{e.preventDefault();const f=e.target.elements;me.n=f.n.value.trim()||me.n;me.email=f.email.value;save();avatar();toast("Profile saved");profile()};
  $("#pw").onsubmit=async e=>{e.preventDefault();const f=e.target.elements;if(await hash(f.cur.value,me.salt)!==me.hash)return toast("Current password is wrong");if(f.p.value!==f.p2.value)return toast("New passwords do not match");me.hash=await hash(f.p.value,me.salt);save();e.target.reset();$("#meter").style.width=0;toast("Password changed")};
  $("#pf").onchange=e=>{const file=e.target.files[0];if(!file)return;const img=new Image();img.onload=()=>{const c=document.createElement("canvas"),m=Math.min(img.width,img.height);c.width=c.height=200;c.getContext("2d").drawImage(img,(img.width-m)/2,(img.height-m)/2,m,m,0,0,200,200);me.img=c.toDataURL("image/jpeg",.85);save();avatar();profile()};img.src=URL.createObjectURL(file)};
  const rm=$("#rmpic");if(rm)rm.onclick=()=>{delete me.img;save();avatar();profile()};
};
function qr(){if(!window.qrcode)return toast("QR library did not load. Check your internet.");
  const q=qrcode(0,"M");q.addData(location.origin+location.pathname+"?u="+encodeURIComponent(U));q.make();const src=q.createDataURL(10,40);
  $("#ov").innerHTML=`<div class="modal"><div class="card"><img src="${src}" alt="QR code"><b>${esc(me.n)}</b><p>Scan to open the login for @${esc(U)}</p><div class="row" style="justify-content:center"><a class="btn sm" download="qr-${esc(U)}.gif" href="${src}">Download</a><button class="btn ghost sm" id="x">Close</button></div></div></div>`;
  $("#x").onclick=()=>$("#ov").innerHTML="";}
board=function(){const rows=Object.entries(users()).sort((a,b)=>(b[1].xp||0)-(a[1].xp||0));
  $("#main").innerHTML=`<div class="head"><div><h1>Leaderboard</h1><p>Accounts on this device.</p></div>${pill()}</div><div class="panel list" style="margin-top:1.2rem">${rows.map(([k,a],i)=>`<div class="li ${k===U?"me":""}"><span class="rk">#${i+1}</span>${esc(a.n)}<span class="xp">${a.xp||0} XP</span></div>`).join("")}</div>`};
const openApp=showApp;showApp=v=>U?openApp(v):auth("in");
// header buttons
$$(".top .r").forEach(box=>{const b=document.createElement("button");b.className="tt";b.innerHTML=ic("sun",18);b.title="Light or dark mode";b.onclick=()=>setTheme(document.documentElement.dataset.theme==="dark"?"light":"dark");box.prepend(b)});
const li=document.createElement("button");li.className="btn ghost sm";li.textContent="Log in";li.onclick=()=>showApp("learn");$(".top .r .btn:last-child").before(li);
$(".chip").onclick=e=>{e.stopPropagation();if($(".um"))return $(".um").remove();const m=document.createElement("div");m.className="um card";m.innerHTML=`<b>${esc(me.n)}</b><button class="link">Settings</button><button class="link">Log out</button>`;const [a,b]=m.querySelectorAll("button");a.onclick=()=>setView("profile");b.onclick=logout;document.body.append(m)};
document.addEventListener("click",()=>{$(".um")?.remove();setTimeout(save,0)});
$$(".modecard [data-mode]").forEach(b=>b.onclick=()=>setTheme(b.dataset.mode));
$("#mtheme").onclick=()=>setTheme(document.documentElement.dataset.theme==="dark"?"light":"dark");
$("#signout").onclick=logout;$("#newRound").onclick=()=>setView("practice");
$("#collapse").onclick=()=>{const m=$("#app").classList.toggle("side-min");localStorage.setItem("sg_min",m?"1":"")};
if(localStorage.getItem("sg_min"))$("#app").classList.add("side-min");
addEventListener("beforeinstallprompt",e=>{e.preventDefault();installer=e});
if(localStorage.getItem("sg_accent"))accent(localStorage.getItem("sg_accent"));
const want=new URLSearchParams(location.search).get("u");
let cur=localStorage.getItem("sg_cur")||sessionStorage.getItem("sg_cur");
if(want&&want!==cur)cur=null;
if(cur&&Object.hasOwn(users(),cur)){load(cur)}else if(want)auth("in",want);
const sp=$("#splash"),end=()=>{sp.style.opacity=0;setTimeout(()=>sp.remove(),800)};sp.onclick=end;setTimeout(end,2600);
if("serviceWorker" in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("sw.js");