// Zet het portaal als app op telefoon of computer.
// Android, Windows, Linux en ChromeOS: één knop (Chrome, Edge en verwante browsers).
// iPhone, iPad, Safari op de Mac en Firefox staan dat niet toe; daar laat het portaal de stappen zien.
const HInstall=(()=>{
  const ua=navigator.userAgent,el=id=>document.getElementById(id);
  const ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1),android=/Android/.test(ua),mobiel=ios||android;
  const firefox=/Firefox\//.test(ua),samsung=/SamsungBrowser/.test(ua),edge=/Edg\//.test(ua),chromium=!ios&&/Chrome\//.test(ua);
  const inApp=/FBAN|FBAV|Instagram|; wv\)|GSA\//.test(ua)||(ios&&!/Safari\//.test(ua));
  const macSafari=/Macintosh/.test(ua)&&!ios&&!chromium&&!firefox;
  const isApp=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
  const WAAR=mobiel?"je startscherm":"je computer",SLEUTEL="hm-installeer",WACHT=30*864e5;
  const lees=()=>{try{return localStorage.getItem(SLEUTEL)}catch(e){return null}},zet=v=>{try{localStorage.setItem(SLEUTEL,v)}catch(e){}};
  let vraag=null,binnen=false;

  const teken=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const DEEL=teken('<path d="M12 15V3.500M8 7l4-3.800L16 7M7.500 10.500H5.500v10h13v-10h-2"/>'),PLUS=teken('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.500 12h7"/>'),
    PUNT=teken('<path d="M12 5.500v.01M12 12v.01M12 18.500v.01" stroke-width="3.500"/>'),GOED=teken('<path d="m5 12.500 4.500 4.500L19 7.500"/>'),MENU=teken('<path d="M4 7h16M4 12h16M4 17h16"/>'),SCHERM=teken('<rect x="3.500" y="4.500" width="17" height="12" rx="2"/><path d="M9 20h6"/>');
  function stappen(){
    if(inApp)return{kop:"Open het portaal eerst in je browser",tekst:"Je bekijkt het nu binnen een andere app. Daar kan het niet.",kopieer:true,
      st:[[PUNT,"Tik op de knop met de drie puntjes of op het deelteken"],[SCHERM,`Kies <b>Openen in ${ios?"Safari":"Chrome"}</b> of <b>Openen in browser</b>`],[GOED,"Log in; dan krijg je deze uitleg vanzelf"]]};
    if(ios)return{st:[[DEEL,"Tik op het deelteken. Zie je dat niet? Tik dan eerst op de drie puntjes"],[PLUS,"Veeg iets omhoog en tik op <b>Zet op beginscherm</b>"],[GOED,"Tik op <b>Voeg toe</b>"]],na:"Open daarna GZVW op je beginscherm. Je logt daar nog één keer in."};
    if(macSafari)return{st:[[MENU,"Klik bovenaan het scherm op <b>Archief</b>"],[PLUS,"Kies <b>Voeg toe aan Dock</b>"],[GOED,"Klik op <b>Voeg toe</b>"]]};
    if(firefox&&!android)return{kop:"Open het portaal in Chrome of Edge",tekst:"Met Firefox kan dit niet. Met Chrome of Edge is het één knop.",kopieer:true,
      st:[[SCHERM,"Open <b>Chrome</b> of <b>Edge</b>"],[MENU,"Ga naar <b>gzvwportaal.nl</b> en log in"],[GOED,"Klik op <b>Ja, zet hem erop</b>"]]};
    if(android)return{st:[[samsung?MENU:PUNT,`Tik op de knop met de drie ${samsung?"streepjes onderin":"puntjes"}`],[PLUS,samsung?"Kies <b>Pagina toevoegen aan</b> en dan <b>Startscherm</b>":"Kies <b>Toevoegen aan startscherm</b> of <b>App installeren</b>"],[GOED,"Tik op <b>Installeren</b> of <b>Toevoegen</b>"]]};
    return{st:[[PUNT,"Klik rechtsboven op de drie puntjes"],[SCHERM,edge?"Kies <b>Apps</b> en dan <b>Deze site installeren als app</b>":"Kies <b>Casten, opslaan en delen</b> en dan <b>Pagina installeren als app</b>"],[GOED,"Klik op <b>Installeren</b>"]]};
  }
  const kop=(t,s)=>`<img src="icon-192.png?v=2" width="72" height="72" alt=""><h2 id="inTitel">${t}</h2>${s?`<p>${s}</p>`:""}`;
  const open=h=>{const d=el("installeer");d.innerHTML=h;if(!d.open)d.showModal()};
  function toon(vanzelf){
    const later=`<button type="button" class="link" data-i="later">Nu niet</button>${vanzelf?'<p class="tip">Je kunt het later altijd nog doen via <b>Profiel</b>.</p>':""}`;
    if(vraag)return open(kop(`Zet GZVW op ${WAAR}`,"Dan open je het portaal met één tik, net als een gewone app.")+'<button type="button" class="pil breed groot" data-i="ja">Ja, zet hem erop</button>'+later);
    const s=stappen();
    open(kop(s.kop||`Zet GZVW op ${WAAR}`,s.tekst||"Het zijn drie korte stappen.")+`<ol>${s.st.map(([i,t])=>`<li>${i}<span>${t}</span></li>`).join("")}</ol>${s.na?`<p>${s.na}</p>`:""}`
      +(s.kopieer?'<button type="button" class="pil breed groot" data-i="kopieer">Adres kopiëren</button>'+later:'<button type="button" class="pil breed groot" data-i="begrepen">Begrepen</button>'+later));
  }
  function gelukt(){
    zet("klaar");vraag=null;
    open(kop("Gelukt!",android?"GZVW staat op je startscherm of tussen je apps. Dat kan een minuutje duren.":"GZVW staat nu tussen je programma's. Open het voortaan daar.")+'<button type="button" class="pil breed groot" data-i="dicht">Klaar</button>');
  }
  // Vanzelf hooguit twee keer per toestel: na het inloggen en, als het niet is gelukt, na 30 dagen nog één keer.
  // Bewaard: het tijdstip van de eerste keer, of "klaar" als er niets meer gevraagd hoeft te worden
  function probeer(){
    if(!binnen||isApp()||el("installeer").open)return;
    const v=lees();
    if(v==="gezien")return zet(String(Date.now())); // van de vorige versie: vanaf nu 30 dagen
    if(v&&!(Date.now()-v>=WACHT))return;
    if(!vraag&&chromium&&!inApp)return; // de browser geeft zelf een seintje zodra het met één knop kan
    zet(v?"klaar":String(Date.now()));toon(true); // meteen onthouden, ook als iemand de pagina sluit zonder te kiezen
  }
  addEventListener("beforeinstallprompt",e=>{e.preventDefault();vraag=e;probeer()});
  addEventListener("appinstalled",gelukt);
  el("installeer").onclick=async e=>{
    const k=e.target.closest("[data-i]");if(!k)return;
    if(k.dataset.i==="kopieer"){try{await navigator.clipboard.writeText(location.origin);k.textContent="Gekopieerd"}catch(x){k.textContent="Typ: "+location.host}return}
    if(k.dataset.i==="begrepen")zet("klaar");
    if(k.dataset.i!=="ja"||!vraag)return el("installeer").close();
    const v=vraag;vraag=null;k.disabled=true;
    try{v.prompt();const {outcome}=await v.userChoice;if(outcome==="accepted"){if(lees()!=="klaar"){zet("klaar");k.textContent="Bezig..."}setTimeout(()=>{if(k.isConnected)gelukt()},8000)}else el("installeer").close()}
    catch(x){toon()}
  };
  el("installeerVak").hidden=isApp();el("installeerKnop").textContent=`Zet op ${WAAR}`;el("installeerKnop").onclick=()=>toon();
  return{binnen(aan){binnen=aan;if(aan)probeer();else if(el("installeer").open)el("installeer").close()}};
})();
