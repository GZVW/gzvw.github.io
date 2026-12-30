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
.hm-wissel{display:flex;justify-content:center;gap:6px;margin-top:10px}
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
    if(error)return alert("Uitloggen is niet gelukt. Controleer je internet en probeer het opnieuw.");
    try{localStorage.setItem("hm-ongelezen",0)}catch(e){}
    location.replace(basis);
  };
  // In de beheervensters: bovenin snel wisselen tussen de onderdelen
  const oud=/\/admin\.html$/.test(location.pathname)&&document.querySelector("header a");
  if(oud){
    const hier=location.pathname.includes("/clubrecords/")?"records":new URLSearchParams(location.search).get("v")||location.hash.slice(1)||"bedragen";
    const w=document.createElement("nav");w.className="hm-wissel";w.setAttribute("aria-label","Beheer");
    w.innerHTML=[["personen","Leden"],["wedstrijden","Wedstrijden"],["bedragen","Bedragen"],["records","Records"]].map(([v,n])=>
      `<a href="${basis}${v==="records"?"clubrecords/admin.html":"wedstrijdkosten/admin.html?v="+v}"${v===hier?' aria-current="page"':""}>${n}</a>`).join("");
    oud.replaceWith(w);
  }
  // In de apps: geen uitlogknop als er niemand is ingelogd
  if(typeof sb!=="undefined"){uit.hidden=true;sb.auth.onAuthStateChange((ev,s)=>{uit.hidden=!s})}
  window.HMenu={
    toon(aan){nav.hidden=!aan;document.body.classList.toggle("hm-aan",aan)},
    actief(id){nav.querySelectorAll("a").forEach(a=>a.dataset.p===id?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"))},
    ongelezen(n){try{localStorage.setItem("hm-ongelezen",n)}catch(e){}tel(n)}
  };
  function tel(n){const b=nav.querySelector(".hm-tel");b.hidden=!n;b.textContent=n>9?"9+":n;nav.querySelector('[data-p=meldingen]').setAttribute("aria-label",n?`Meldingen, ${n} nieuw`:"Meldingen")}
  let n=0;try{n=+localStorage.getItem("hm-ongelezen")||0}catch(e){}
  tel(n);HMenu.toon(true);
})();
