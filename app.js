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
function avatar(){$(".avatar").innerHTML=me.img?`<img src="${me.img}" alt="">`:`<b>${esc(me.n[0].toUpperCase())}</b>`}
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
function setTheme(k){const H=document.documentElement;k==="system"?localStorage.removeItem("sg_theme"):localStorage.setItem("sg_theme",k);H.dataset.theme=k==="system"?(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light"):k}
function accent(c){document.documentElement.style.setProperty("--green",c);localStorage.setItem("sg_accent",c)}
profile=function(){const acc=S.answered?Math.round(S.correct/S.answered*100)+"%":"–";
  $("#main").innerHTML=`<div class="head"><div><h1>Profile</h1><p>@${esc(U)}</p></div>${pill()}</div>
  <div class="grid3" style="margin-top:1.2rem">${[["Total XP",S.xp],["Day streak",S.streak],["Rounds",S.rounds],["This round",acc]].map(x=>`<div class="panel stat"><small>${x[0]}</small><b>${x[1]}</b></div>`).join("")}</div>
  <div class="acct"><div class="card">${me.img?`<img class="pic" src="${me.img}" alt="">`:""}<div class="row"><label class="btn ghost sm">Upload photo<input type="file" id="pf" accept="image/*" hidden></label><button class="btn sm" id="qr">My QR code</button></div>
  <form class="f" id="prof"><label>Full name<input name="n" value="${esc(me.n)}" required></label><label>Email<input name="email" type="email" value="${esc(me.email)}"></label><button class="btn">Save profile</button></form></div>
  <div class="card"><h3>Password</h3><form class="f" id="pw"><label>Current<input name="cur" type="password" required></label><label>New<input name="p" type="password" minlength="6" required></label><button class="btn">Change password</button></form></div>
  <div class="card"><h3>Appearance</h3><div class="row">${["light","dark","system"].map(k=>`<button class="btn ghost sm" data-th="${k}">${k}</button>`).join("")}</div><div class="row">${["#315f53","#7b2ff2","#3b5bdb","#9c4a1f","#4b4b5a"].map(c=>`<button class="sw" data-ac="${c}" style="--c:${c}" aria-label="Accent ${c}"></button>`).join("")}</div>
  <div class="row"><button class="btn sm" id="inst">Install app</button><button class="btn ghost sm" id="out">Log out</button></div></div></div>`;
  $$("[data-th]").forEach(b=>b.onclick=()=>setTheme(b.dataset.th));$$("[data-ac]").forEach(b=>b.onclick=()=>accent(b.dataset.ac));
  $("#out").onclick=logout;$("#qr").onclick=qr;
  $("#inst").onclick=()=>installer?installer.prompt():toast("Use your browser menu: Add to Home screen");
  $("#prof").onsubmit=e=>{e.preventDefault();const f=e.target.elements;me.n=f.n.value.trim()||me.n;me.email=f.email.value;save();avatar();toast("Profile saved")};
  $("#pw").onsubmit=async e=>{e.preventDefault();const f=e.target.elements;if(await hash(f.cur.value,me.salt)!==me.hash)return toast("Current password is wrong");me.hash=await hash(f.p.value,me.salt);save();e.target.reset();toast("Password changed")};
  $("#pf").onchange=e=>{const file=e.target.files[0];if(!file)return;const img=new Image();img.onload=()=>{const c=document.createElement("canvas"),m=Math.min(img.width,img.height);c.width=c.height=200;c.getContext("2d").drawImage(img,(img.width-m)/2,(img.height-m)/2,m,m,0,0,200,200);me.img=c.toDataURL("image/jpeg",.85);save();avatar();profile()};img.src=URL.createObjectURL(file)};
};
function qr(){if(!window.qrcode)return toast("QR library did not load. Check your internet.");
  const q=qrcode(0,"M");q.addData(location.origin+location.pathname+"?u="+encodeURIComponent(U));q.make();const src=q.createDataURL(10,40);
  $("#ov").innerHTML=`<div class="modal"><div class="card"><img src="${src}" alt="QR code"><b>${esc(me.n)}</b><p>Scan to open the login for @${esc(U)}</p><div class="row" style="justify-content:center"><a class="btn sm" download="qr-${esc(U)}.gif" href="${src}">Download</a><button class="btn ghost sm" id="x">Close</button></div></div></div>`;
  $("#x").onclick=()=>$("#ov").innerHTML="";}
board=function(){const rows=Object.entries(users()).sort((a,b)=>(b[1].xp||0)-(a[1].xp||0));
  $("#main").innerHTML=`<div class="head"><div><h1>Leaderboard</h1><p>Accounts on this device.</p></div>${pill()}</div><div class="panel list" style="margin-top:1.2rem">${rows.map(([k,a],i)=>`<div class="li ${k===U?"me":""}"><span class="rk">#${i+1}</span>${esc(a.n)}<span class="xp">${a.xp||0} XP</span></div>`).join("")}</div>`};
const openApp=showApp;showApp=v=>U?openApp(v):auth("in");
// header buttons
$$(".top .r, .app header>div:last-child").forEach(box=>{const b=document.createElement("button");b.className="tt";b.textContent="◐";b.title="Light or dark mode";b.onclick=()=>setTheme(document.documentElement.dataset.theme==="dark"?"light":"dark");box.prepend(b)});
const li=document.createElement("button");li.className="btn ghost sm";li.textContent="Log in";li.onclick=()=>showApp("learn");$(".top .r .btn:last-child").before(li);
$(".avatar").onclick=e=>{e.stopPropagation();if($(".um"))return $(".um").remove();const m=document.createElement("div");m.className="um card";m.innerHTML=`<b>${esc(me.n)}</b><button class="link">My profile</button><button class="link">Log out</button>`;const [a,b]=m.querySelectorAll("button");a.onclick=()=>setView("profile");b.onclick=logout;document.body.append(m)};
document.addEventListener("click",()=>{$(".um")?.remove();setTimeout(save,0)});
addEventListener("beforeinstallprompt",e=>{e.preventDefault();installer=e});
if(localStorage.getItem("sg_accent"))accent(localStorage.getItem("sg_accent"));
const want=new URLSearchParams(location.search).get("u");
let cur=localStorage.getItem("sg_cur")||sessionStorage.getItem("sg_cur");
if(want&&want!==cur)cur=null;
if(cur&&Object.hasOwn(users(),cur)){load(cur)}else if(want)auth("in",want);
const sp=$("#splash"),end=()=>{sp.style.opacity=0;setTimeout(()=>sp.remove(),800)};sp.onclick=end;setTimeout(end,2600);
if("serviceWorker" in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("sw.js");
