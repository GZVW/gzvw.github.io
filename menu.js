// Menubalk onderin. Wordt gebruikt door het hoofdmenu en door alle apps:
//   <script src="/menu.js"></script>
(()=>{
  // Niet te gebruiken binnen de pagina van een ander (tegen misleidende websites)
  if(window.top!==window.self){document.documentElement.style.display="none";return}
  const basis=new URL(".",document.currentScript.src).href;
  const ic=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const items=[
    ["home","Home",'<path d="M3.5 10.5 12 3.5l8.5 7V20a.8.8 0 0 1-.8.8H4.3a.8.8 0 0 1-.8-.8z"/>'],
    ["zoeken","Zoeken",'<circle cx="10.5" cy="10.5" r="6.8"/><path d="m15.6 15.6 5.2 5.2"/>'],
    ["agenda","Agenda",'<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 2.8V7M16 2.8V7"/>'],
    ["meldingen","Meldingen",'<path d="M5.5 17.5V11a6.5 6.5 0 0 1 13 0v6.5M3.5 17.5h17M10 20.8h4M12 4.5V2.8"/>'],
    ["profiel","Profiel",'<circle cx="12" cy="7.8" r="4.3"/><path d="M3.8 20.8c.4-4.300 3.800-6 8.200-6s7.800 1.700 8.200 6"/>']
  ];
  const css=document.createElement("style");
  css.textContent=`
@font-face{font-family:"Montserrat Menu";src:url("${basis}montserrat.woff2") format("woff2");font-weight:100 900;font-display:swap}
.hm-balk{position:fixed;z-index:50;left:0;right:0;bottom:0;background:#fff;border-top:1px solid #e4e4df;padding:6px 6px calc(6px + env(safe-area-inset-bottom))}
.hm-balk ul{list-style:none;margin:0 auto;padding:0;max-width:640px;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:2px}
.hm-balk a,.hm-balk button{box-sizing:border-box;width:100%;border:0;background:none;cursor:pointer;position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 2px 7px;border-radius:14px;color:#55564f;text-decoration:none;font:600 11px/1.2 "Montserrat Menu",system-ui,sans-serif}
.hm-balk svg{width:25px;height:25px;fill:none;stroke:#1c1c1a;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.hm-balk a[aria-current]{background:#d6e2ff;color:#3a36d6}
.hm-balk a[aria-current] svg{stroke:#3a36d6}
.hm-balk :focus-visible{outline:3px solid #3a36d6;outline-offset:-3px}
.hm-tel{position:absolute;top:4px;left:calc(50% + 5px);min-width:17px;height:17px;padding:0 4px;border-radius:9px;background:#c62828;color:#fff;font-size:10px;line-height:17px;text-align:center}
@media (max-width:399px){.hm-balk{padding-left:3px;padding-right:3px}.hm-balk ul{gap:0}.hm-balk a,.hm-balk button{font-size:min(10px,2.900vw);padding-left:0;padding-right:0}}
.hm-balk[hidden],.hm-balk li[hidden],.hm-tel[hidden]{display:none}
body.hm-aan{padding-bottom:calc(76px + env(safe-area-inset-bottom))}
body.hm-aan .balk{bottom:calc(82px + env(safe-area-inset-bottom))}
@media (prefers-color-scheme:dark){.hm-balk{background:#15191d;border-color:#2b3137}.hm-balk a,.hm-balk button{color:#b3b8bd}.hm-balk svg{stroke:#e9ebed}
.hm-balk a[aria-current]{background:#2b3566;color:#cdd6ff}.hm-balk a[aria-current] svg{stroke:#cdd6ff}}
.hm-let{position:fixed;z-index:60;left:12px;right:12px;bottom:calc(92px + env(safe-area-inset-bottom));max-width:480px;margin:0 auto;background:#0c1f34;color:#fff;border:1px solid #10bcf4;border-radius:16px;padding:14px 16px;display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;justify-content:space-between;font:600 15px/1.35 "Montserrat Menu",system-ui,sans-serif}
.hm-let button{width:auto;font:inherit;font-weight:700;border:0;border-radius:99px;background:#10bcf4;color:#0c1f34;padding:11px 18px;min-height:44px;cursor:pointer}
.hm-wissel{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:10px}
header .hm-wissel a{margin:0;padding:7px 13px;white-space:nowrap}
header .hm-wissel a[aria-current]{background:#fff;border-color:#fff;color:#0c1f34}
@media (max-width:399px){.hm-wissel{gap:4px;margin-left:-8px;margin-right:-8px}header .hm-wissel a{padding:7px 9px;font-size:min(.8rem,3.700vw)}}
@media print{.hm-balk{display:none}}`;
  document.head.append(css);
  const nav=document.createElement("nav");
  nav.className="hm-balk";nav.setAttribute("aria-label","Hoofdmenu");
  nav.innerHTML="<ul>"+items.map(([id,naam,p])=>`<li><a href="${basis}#${id}" data-p="${id}">${ic(p)}<span>${naam}</span>${id==="meldingen"?'<b class="hm-tel" hidden></b>':""}</a></li>`).join("")+`<li id="hm-uit"><button type="button">${ic('<path d="M14 3.800H5.300a.8.8 0 0 0-.8.8v14.800c0 .4.400.8.8.8H14M10 12h10.500M17 8.500l3.500 3.500-3.500 3.500"/>')}<span>Uitloggen</span></button></li></ul>`;
  document.body.append(nav);
  const uit=nav.querySelector("#hm-uit");
  uit.firstChild.onclick=async()=>{
    // Een pagina met niet-opgeslagen invoer kan dit tegenhouden
    if(!dispatchEvent(new Event("hm-uitloggen",{cancelable:true})))return;
    const {error}=await sb.auth.signOut({scope:"local"});
    if(!error)wisRol();
    if(error)return alert("Uitloggen is niet gelukt. Controleer je internet en probeer het opnieuw.");
    try{localStorage.setItem("hm-ongelezen",0)}catch(e){}
    location.replace(basis);
  };
  // In de beheervensters: bovenin snel wisselen tussen de onderdelen
  const oud=/\/admin\.html$/.test(location.pathname)&&document.querySelector("header a");
  if(oud){
    const hier=location.pathname.includes("/clubrecords/")?"records":new URLSearchParams(location.search).get("v")||location.hash.slice(1)||"bedragen";
    const w=document.createElement("nav");w.className="hm-wissel";w.setAttribute("aria-label","Beheer");
    // Alleen de onderdelen waar iemand recht op heeft; onthouden, zodat de knoppen niet verspringen
    const teken=r=>w.innerHTML=[["personen","Leden",["leden","aanvragen","toekennen"]],["wedstrijden","Wedstrijden",["wedstrijden"]],["bedragen","Bedragen",["bedragen","bedragen_zien"]],["records","Records",["records"]],["functies","Rollen en machtigingen",["rollen"]]]
      .filter(([v,,m])=>v===hier||(r?r.hoofd||m.some(x=>r.rechten.includes(x)):v!=="functies")).map(([v,n])=>
      `<a href="${basis}${v==="records"?"clubrecords/admin.html":"wedstrijdkosten/admin.html?v="+v}"${v===hier?' aria-current="page"':""}>${n}</a>`).join("");
    let r=null;try{r=JSON.parse(localStorage.getItem("hm-rechten"))}catch(e){}
    teken(r);oud.replaceWith(w);
    if(typeof sb!=="undefined")sb.rpc("hm_mijn_rechten").then(({data,error})=>{if(error)return;teken(data);bewaarTijd(data);try{localStorage.setItem("hm-rechten",JSON.stringify(data))}catch(e){}},()=>{});
  }
  // In de apps: geen uitlogknop als er niemand is ingelogd
  if(typeof sb!=="undefined"){uit.hidden=true;sb.auth.onAuthStateChange((ev,s)=>{uit.hidden=!s})}
  /* Automatisch uitloggen als het portaal een tijd niet is gebruikt. De tijd stel je in bij Rollen en machtigingen;
     dit geldt alleen zolang die nog niet bekend is: */
  const UITLOG={beheer:30*6e4,lid:7*864e5}; // beheerder na 30 minuten, lid na 7 dagen
  const doos=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}return null};
  function wisRol(){doos("hm-rol",null);doos("hm-rechten",null);doos("hm-uitlog",null);doos("hm-verlaten",null);doos("hm-actief",null)}
  const inlog=()=>{try{return Object.keys(localStorage).filter(k=>/^sb-.+-auth-token$/.test(k))}catch(e){return[]}};
  const minuten=()=>{const v=doos("hm-uitlog");return v===null||v===""||!(+v>=0)?null:+v};
  const bewaarTijd=r=>{if(Number.isInteger(r?.uitlog))doos("hm-uitlog",r.uitlog)};
  // Bij 0 minuten logt het verlaten van de app uit; blijft de app open liggen, dan na 30 minuten
  const grens=()=>minuten()!==null?(minuten()||30)*6e4:UITLOG[doos("hm-rol")||(/\/admin\.html$/.test(location.pathname)?"beheer":"lid")];
  let vorige=0,bezigUit=false,let1=null;
  function actief(){const t=Date.now();if(t-vorige>5000){vorige=t;doos("hm-actief",t)}}
  async function verloopt(){
    if(bezigUit)return;bezigUit=true;
    try{sessionStorage.setItem("hm-verlopen",1)}catch(e){}
    // Ook zonder internet moet dit toestel uitgelogd zijn
    if(typeof sb!=="undefined")try{await Promise.race([sb.auth.signOut({scope:"local"}),new Promise(r=>setTimeout(r,3000))])}catch(e){}
    inlog().forEach(k=>doos(k,null));wisRol();
    location.replace(basis+"?uit");
  }
  function controleer(){
    if(bezigUit||!inlog().length){let1?.remove();let1=null;return}
    const t=+doos("hm-actief");if(!t||t>Date.now()+6e4)return actief();
    const over=grens()-(Date.now()-t);
    if(over<=0)return verloopt();
    if(over>Math.min(6e4,grens()/4)){let1?.remove();let1=null}
    else if(!let1&&!document.hidden){
      let1=document.createElement("div");let1.className="hm-let";let1.setAttribute("role","alert");
      let1.innerHTML='<span>Ben je er nog? Je wordt zo uitgelogd.</span><button type="button">Ik ben er nog</button>';
      let1.querySelector("button").onclick=()=>{vorige=0;actief();let1?.remove();let1=null};document.body.append(let1);
    }
  }
  const oudeInlog=inlog().length>0;let pauze=false;
  // De app was verlaten en gaat nu weer open. Binnen het portaal doorklikken of verversen telt niet als verlaten.
  const verlaten=+doos("hm-verlaten");doos("hm-verlaten",null);
  const soort=performance.getEntriesByType("navigation")[0]?.type,intern=Date.now()-verlaten<30000&&(soort==="reload"||document.referrer.startsWith(location.origin+"/"));
  if(oudeInlog&&minuten()===0&&verlaten&&!intern)verloopt();else controleer();
  const verlopen=(()=>{try{const v=sessionStorage.getItem("hm-verlopen");if(!bezigUit)sessionStorage.removeItem("hm-verlopen");return !!v&&!oudeInlog}catch(e){return false}})();
  if(!bezigUit){
    if(oudeInlog)actief();
    ["pointerdown","keydown","wheel","touchmove"].forEach(x=>addEventListener(x,()=>{controleer();if(!bezigUit&&!let1)actief()},{passive:true,capture:true}));
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)controleer()});
    setInterval(controleer,5000);
    // 0 minuten: uitloggen zodra iemand de app verlaat. Niet bij het wisselen tussen pagina's van het portaal of het kiezen van een bestand.
    document.addEventListener("click",e=>{if(e.target.type==="file")pauze=true},true);
    ["change","cancel"].forEach(x=>document.addEventListener(x,e=>{if(e.target.type==="file")setTimeout(()=>{pauze=false},1500)},true));
    document.addEventListener("visibilitychange",()=>{
      if(minuten()!==0||!inlog().length)return;
      if(!document.hidden){if(pauze)setTimeout(()=>{pauze=false},1500);else if(doos("hm-verlaten"))verloopt();return}
      if(pauze)return;
      doos("hm-verlaten",Date.now());
      setTimeout(()=>{if(document.hidden&&!pauze)verloopt()},400); // gaat iemand naar een andere pagina van het portaal, dan gebeurt dit niet
    });
    // Een app die rechtstreeks is geopend, vraagt zelf of iemand beheerder is
    if(typeof sb!=="undefined"&&oudeInlog&&!doos("hm-rol"))sb.rpc("is_admin").then(({data,error})=>{if(!error)HMenu.rol(data===true)},()=>{});
    if(typeof sb!=="undefined"&&oudeInlog&&!oud&&minuten()===null)sb.rpc("hm_mijn_rechten").then(({data,error})=>{if(!error)bewaarTijd(data)},()=>{});
  }
  window.HMenu={
    verlopen,bewaarTijd,
    pauze(aan){pauze=aan}, // tijdens het vragen om een vingerafdruk
    rol(beheer){doos("hm-rol",beheer?"beheer":"lid")},
    toon(aan){nav.hidden=!aan;document.body.classList.toggle("hm-aan",aan)},
    actief(id){nav.querySelectorAll("a").forEach(a=>a.dataset.p===id?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"))},
    ongelezen(n){try{localStorage.setItem("hm-ongelezen",n)}catch(e){}tel(n)}
  };
  function tel(n){const b=nav.querySelector(".hm-tel");b.hidden=!n;b.textContent=n>9?"9+":n;nav.querySelector('[data-p=meldingen]').setAttribute("aria-label",n?`Meldingen, ${n} nieuw`:"Meldingen")}
  let n=0;try{n=+localStorage.getItem("hm-ongelezen")||0}catch(e){}
  tel(n);HMenu.toon(true);

  // Geïnstalleerde app op telefoon of tablet: na een minuut weg opent hij weer op het beginscherm.
  // Niet als iemand iets aan het invullen is of een bestand kiest.
  if((matchMedia("(display-mode: standalone)").matches||navigator.standalone===true)&&matchMedia("(pointer: coarse)").matches){
    let bezig=false;
    const weg=v=>{try{if(v===undefined)return +localStorage.getItem("hm-weg")||0;v?localStorage.setItem("hm-weg",v):localStorage.removeItem("hm-weg")}catch(e){}return 0};
    const kijk=()=>{
      const t=weg();weg(0);
      if(!t||Date.now()-t<60000||bezig||nav.hidden||document.querySelector("dialog[open]")||/=/.test(location.hash))return;
      location.replace(basis);
    };
    ["input","change"].forEach(x=>document.addEventListener(x,e=>{if(e.target.type!=="search")bezig=true},true));
    document.addEventListener("click",e=>{if(e.target.type==="file")bezig=true},true);
    addEventListener("hashchange",()=>{bezig=false});
    document.addEventListener("visibilitychange",()=>document.hidden?weg(Date.now()):kijk());
    if(!document.hidden)kijk();
  }
})();
