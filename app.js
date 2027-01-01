const sb=supabase.createClient(CONFIG.SUPABASE_URL,CONFIG.SUPABASE_ANON_KEY,{auth:{experimental:{passkey:true}}});
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const euro=n=>new Intl.NumberFormat("nl-NL",{style:"currency",currency:"EUR"}).format(n);
const MND=["januari","februari","maart","april","mei","juni","juli","augustus","september","oktober","november","december"];
const DAG=["zo","ma","di","wo","do","vr","za"];
const hoofd=s=>s.replace(/^./,c=>c.toUpperCase());
const datumNL=d=>{if(!d)return"";const [j,m,g]=d.slice(0,10).split("-");return `${+g} ${MND[m-1].slice(0,3)} ${j}`};
const vandaag=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
const svg=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;

/* ---- De blokken op Home ----
   Nieuwe app erbij? Voeg hier een regel toe: naam, adres, icoon en eventueel info.
   Lege blokken vullen het scherm automatisch aan tot AANTAL. */
const AANTAL=6;
const APPS=[
  {naam:"Clubrecords",url:"clubrecords/",icoon:'<circle cx="12" cy="14" r="7.300"/><path d="M12 14V9.800M9.500 3h5M12 3v3.700M18 7l1.500-1.500"/>',info:()=>{
    if(!D.records)return"Niet geladen";
    const r=D.records.filter(x=>x.datum).sort((a,b)=>b.datum.localeCompare(a.datum))[0];
    return r?`Nieuwste: ${r.afstand}m ${r.slag.toLowerCase()}, ${r.naam}`:`${D.records.length} records`}},
  {naam:"Wedstrijdkosten",url:"wedstrijdkosten/",icoon:'<circle cx="12" cy="12" r="9"/><path d="M15.500 8.300a4.600 4.600 0 1 0 0 7.400M6.800 10.800h5.700M6.800 13.200h5.700"/>',info:()=>{
    if(!D.kosten)return"Niet geladen";
    if(!D.personen.length)return"Nog niet aan jou gekoppeld";
    const m=vandaag().slice(0,7);
    return "Deze maand: "+euro(D.kosten.filter(k=>k.w.datum.startsWith(m)).reduce((s,k)=>s+Math.round(k.bedrag*100),0)/100)}},
  {naam:"Mijn tijden",url:"#tijden",icoon:'<path d="M3.500 20.500h17M6 17v-4M11 17V9M16 17V4.500"/><path d="m13.500 7 2.500-2.500L18.500 7"/>',info:()=>{
    if(!D.personen.length)return"Nog niet aan jou gekoppeld";
    return D.tijden?.length?`${D.tijden.length} ${D.tijden.length===1?"tijd":"tijden"} bewaard`:"Je persoonlijke records"}}
];
// Beheerblokken: mag = de rechten waarmee iemand dit blok ziet. Zonder rechten in de lijst: alleen de hoofdbeheerder.
const leden='<circle cx="9" cy="8" r="3.800"/><path d="M2.500 20c.3-4 2.800-5.800 6.500-5.800s6.200 1.800 6.500 5.800M15.500 4.600a3.600 3.600 0 0 1 0 6.800M18 14.800c2.200.7 3.400 2.400 3.600 5.200"/>';
const kalender='<rect x="3.500" y="5" width="17" height="15.500" rx="2"/><path d="M3.500 10h17M8 2.800V7M16 2.800V7M12 12.800v5M9.500 15.300h5"/>';
const BEHEER=[
  {naam:"Leden",url:"wedstrijdkosten/admin.html?v=personen",icoon:leden,let:()=>D.aanvragen>0,info:()=>D.aanvragen?`${D.aanvragen} ${D.aanvragen===1?"aanvraag wacht":"aanvragen wachten"} op jou`:"Naam en mailadres koppelen",mag:["leden","aanvragen","toekennen"]},
  {naam:"Wedstrijden",url:"wedstrijdkosten/admin.html?v=wedstrijden",icoon:kalender,info:()=>"Komen in ieders agenda",mag:["wedstrijden"]},
  {naam:"Bedragen",url:"wedstrijdkosten/admin.html?v=bedragen",icoon:APPS[1].icoon,info:()=>"Kosten per wedstrijd of persoon",mag:["bedragen","bedragen_zien"]},
  {naam:"Clubrecords",url:"clubrecords/admin.html",icoon:APPS[0].icoon,info:()=>"Toevoegen en wijzigen",mag:["records"]},
  {naam:"Rollen en machtigingen",url:"wedstrijdkosten/admin.html?v=functies",icoon:'<path d="M12 2.800 4.500 5.800v5.700c0 4.700 3.100 8 7.500 9.700 4.400-1.700 7.500-5 7.500-9.700V5.800z"/><path d="m8.500 11.800 2.500 2.500 4.500-4.800"/>',info:()=>"Wie mag wat?",mag:["rollen"]}
];
const mag=r=>!!D.rechten&&(D.rechten.hoofd||D.rechten.rechten.includes(r));

const LEEG=()=>({personen:[],records:null,kosten:null,agenda:null,meldingen:null,tijden:null,gezien:"",admin:false,hoofd:false,rechten:null,status:null,aanvragen:0});
let D=LEEG(),gebruiker=null,klaar=false,geladenOp=0,modus="in",herstel=/type=recovery/.test(location.hash);
// Zonder gekozen pagina in het adres (app geopend of net ingelogd) begint het portaal op het scherm dat iemand bij Profiel koos
let begin=!/^#(home|zoeken|agenda|meldingen|profiel|tijden)$/.test(location.hash),straks=null;
const THUIS=location.origin+location.pathname.replace(/index\.html$/,"");

/* ---- Inloggen ---- */
function meld(el,tekst,goed){el.className=goed?"ok":"err";el.textContent=tekst}
function fout(e){
  const m=(e.message||"").toLowerCase(),c=String(e.code||"");
  if(c==="invalid_credentials"||m.includes("invalid login"))return"Mailadres of wachtwoord klopt niet.";
  if(c==="email_not_confirmed"||m.includes("not confirmed"))return"Bevestig eerst je mailadres via de link in de mail.";
  if(m.includes("database error saving"))return"Je account kon niet worden aangemaakt. Controleer je naam en mailadres, of vraag het een beheerder.";
  if(c==="signup_disabled"||m.includes("signups not allowed"))return"Accounts aanmaken staat nog uit. Meld dit bij de beheerder.";
  if(c==="email_address_not_authorized"||m.includes("not authorized")||m.includes("error sending"))return"De mail kon niet worden verstuurd. Meld dit bij de beheerder.";
  if(c.startsWith("over_")||m.includes("rate limit")||m.includes("security purposes"))return"Te veel pogingen. Wacht even en probeer het opnieuw.";
  if(c==="weak_password")return"Kies een sterker wachtwoord van minstens 8 tekens.";
  if(c==="same_password")return"Kies een ander wachtwoord dan je huidige.";
  if(c==="reauthentication_needed")return"Log eerst uit en weer in, en wijzig dan je wachtwoord.";
  if(m.includes("failed to fetch")||m.includes("load failed")||m.includes("networkerror"))return"Geen verbinding. Controleer je internet en probeer het opnieuw.";
  return"Er ging iets mis: "+e.message;
}
// Voor- en achternaam zijn verplicht; alleen spaties telt niet
function leesNaam(voor,achter,msg){
  const v=$(voor).value.trim().replace(/\s+/g," "),a=$(achter).value.trim().replace(/\s+/g," ");
  if(v&&a)return v+" "+a;
  meld(msg,`Vul ook ${v?"de achternaam":"de voornaam"} in.`);$(v?achter:voor).focus();return null;
}
function zetModus(m){
  modus=m;
  $("loginTitel").textContent={in:"Inloggen",nieuw:"Account aanmaken",vergeten:"Wachtwoord vergeten"}[m];
  $("uitleg").textContent={in:"Je logt één keer in voor alle apps van de club.",nieuw:"Een beheerder keurt je aanvraag goed. Daarna zie je de gegevens die bij je naam horen.",vergeten:"Je krijgt een mail met een link om een nieuw wachtwoord te kiezen."}[m];
  $("naamVeld").hidden=m!=="nieuw";$("voornaam").required=$("achternaam").required=m==="nieuw";$("opnieuw").hidden=true;
  $("wwVeld").hidden=m==="vergeten";$("ww").required=m!=="vergeten";
  $("ww").autocomplete=m==="nieuw"?"new-password":"current-password";
  $("wwLabel").textContent=m==="nieuw"?"Kies een wachtwoord (minstens 8 tekens)":"Wachtwoord";
  $("loginKnop").textContent={in:"Inloggen",nieuw:"Account aanmaken",vergeten:"Stuur herstelmail"}[m];
  document.querySelectorAll(".links [data-m]").forEach(b=>b.hidden=b.dataset.m===m);
  $("loginMsg").textContent="";HVinger.login(m==="in");
}
document.querySelector(".links").onclick=e=>{if(e.target.dataset.m)zetModus(e.target.dataset.m)};
$("loginBox").onsubmit=async e=>{
  e.preventDefault();
  const msg=$("loginMsg"),email=$("email").value.trim().toLowerCase(),password=$("ww").value;
  msg.textContent="";
  $("opnieuw").hidden=true;
  const naam=modus==="nieuw"?leesNaam("voornaam","achternaam",msg):"";if(naam===null)return;
  if(modus==="nieuw"&&password.length<8)return meld(msg,"Kies een wachtwoord van minstens 8 tekens.");
  $("loginKnop").disabled=true;
  try{
    if(modus==="in"){
      const {error}=await sb.auth.signInWithPassword({email,password});
      if(error){$("opnieuw").hidden=!(error.code==="email_not_confirmed"||/not confirmed/i.test(error.message));return meld(msg,fout(error))}
      $("ww").value="";
    }else if(modus==="nieuw"){
      const {data,error}=await sb.auth.signUp({email,password,options:{emailRedirectTo:THUIS,data:{naam}}});
      if(error)return meld(msg,fout(error));
      if(data.user?.identities&&!data.user.identities.length)return meld(msg,"Er bestaat al een account met dit mailadres. Log in, of kies Wachtwoord vergeten.");
      $("ww").value="";
      if(!data.session)$("opnieuw").hidden=false,meld(msg,"Bijna klaar. Klik op de link in de mail die je zo krijgt. Daarna gaat je aanvraag naar de beheerder.",true);
    }else{
      const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:THUIS});
      if(error)return meld(msg,fout(error));
      meld(msg,"Als dit mailadres een account heeft, krijg je zo een mail met een link.",true);
    }
  }finally{$("loginKnop").disabled=false}
};
$("opnieuw").onclick=async()=>{
  const email=$("email").value.trim().toLowerCase(),msg=$("loginMsg");$("opnieuw").disabled=true;
  const {error}=await sb.auth.resend({type:"signup",email,options:{emailRedirectTo:THUIS}});
  $("opnieuw").disabled=false;
  error?meld(msg,fout(error)):meld(msg,"Er is een nieuwe mail onderweg. Gebruik de link in de nieuwste mail; oudere links werken niet meer.",true);
};
$("herstelBox").onsubmit=async e=>{
  e.preventDefault();
  const {data,error}=await sb.auth.updateUser({password:$("ww2").value});
  if(error)return meld($("herstelMsg"),fout(error));
  $("ww2").value="";herstel=false;history.replaceState(null,"",THUIS);
  toon({user:data.user});
};
$("wwForm").onsubmit=async e=>{
  e.preventDefault();
  const {error}=await sb.auth.updateUser({password:$("ww3").value});
  if(error)return meld($("wwMsg"),fout(error));
  $("ww3").value="";meld($("wwMsg"),"Je nieuwe wachtwoord is opgeslagen. Het geldt voor alle apps.",true);
};

function toon(sessie){
  const binnen=!!sessie&&!herstel;
  $("loginBox").hidden=!!sessie;$("herstelBox").hidden=!(sessie&&herstel);$("wachtBox").hidden=true;
  $("inhoud").hidden=!binnen;HMenu.toon(binnen);
  if(!sessie){HInstall.binnen(false);HVinger.wis();begin=true;straks=null;gebruiker=null;if(schuift)schuifAan(false);$("schuifKnop").hidden=true;klaar=false;D=LEEG();$("hoi").textContent="";$("zoek").value="";HMenu.ongelezen(0);
    ["blokken","blokLet","zoekUit","agendaUit","meldUit","gegevens","mijnRecords","tijdUit"].forEach(i=>$(i).innerHTML="");$("startMsg").textContent=$("tijdMsg").textContent=$("wwMsg").textContent=$("backupMsg").textContent=$("herstelStatus").textContent="";wisHerstel();$("herstelBestand").value="";return}
  if(binnen&&gebruiker?.id!==sessie.user.id){gebruiker=sessie.user;klaar=false;D=LEEG();if(begin&&naarBegin())return;if(pagina()==="profiel")HVinger.profiel();render();laad()}
}

/* ---- Gegevens ophalen ---- */
async function alles(tabel,kolommen,filter=q=>q){ // ook boven de 1000 regels
  const uit=[];
  for(let i=0;;i+=1000){
    const {data,error}=await filter(sb.from(tabel).select(kolommen)).order("id").range(i,i+999);
    if(error)throw error;
    uit.push(...data);if(data.length<1000)return uit;
  }
}
const pak=async q=>{const {data,error}=await q;if(error)throw error;return data};
async function haalRechten(){
  const {data,error}=await sb.rpc("hm_mijn_rechten");if(!error)return data;
  if(error.code!=="PGRST202")throw error;
  // Zolang functies.sql niet is uitgevoerd: de oude rollen
  const rol=await pak(sb.rpc("hm_mijn_rol")),alle=["leden","leden_mail","leden_weg","tijden","aanvragen","wedstrijden","bedragen","records","backup"];
  return {hoofd:rol==="hoofd",oud:true,functie:rol==="semi"?"Semi-beheerder":rol==="beheerder"?"Beheerder":null,rechten:rol==="lid"?[]:rol==="semi"?[...alle,"gewoon"]:alle};
}
async function laad(){
  const uid=gebruiker.id,N=LEEG();geladenOp=Date.now();
  let pakTijden;
  const eigen=async()=>{
    const ids=await pak(sb.rpc("wk_mijn_personen"));
    if(!ids.length){N.kosten=[];return}
    // Filter op eigen personen: een beheerder mag anders alles zien
    pakTijden=alles("hm_tijden","*",q=>q.in("persoon_id",ids)).then(r=>N.tijden=r,()=>{}); // null zolang de tabel er niet is
    [N.personen,N.kosten]=await Promise.all([
      pak(sb.from("wk_personen").select("id,naam").in("id",ids).order("naam")),
      pak(sb.from("wk_kosten").select("bedrag,w:wk_wedstrijden(datum)").in("persoon_id",ids))]);
  };
  await Promise.allSettled([
    eigen(),
    alles("records","*").then(r=>N.records=r),
    alles("wk_wedstrijden","*").then(r=>N.agenda=r),
    pak(sb.rpc("is_admin")).then(r=>{N.admin=r===true;if(gebruiker?.id===uid)HMenu.rol(N.admin)}),
    pak(sb.rpc("hm_mijn_status")).then(r=>N.status=r),
    pak(sb.rpc("hm_aanvragen_lijst")).then(r=>N.aanvragen=r.filter(x=>!x.afgewezen).length),
    haalRechten().then(r=>{N.rechten=r;N.hoofd=r.hoofd;if(gebruiker?.id===uid)HMenu.bewaarTijd(r)}),
    Promise.all([pak(sb.from("hm_meldingen").select("id,soort,titel,tekst,gemaakt").order("gemaakt",{ascending:false}).limit(50)),
      pak(sb.from("hm_gezien").select("tot").maybeSingle())]).then(([m,g])=>{N.meldingen=m;N.gezien=g?.tot||gebruiker.created_at})
  ]);
  await pakTijden;
  if(gebruiker?.id!==uid)return;
  D=N;klaar=true;
  // Een beheerscherm pas openen als zeker is dat iemand daar nog bij mag
  if(straks&&pagina()==="home"&&!["wacht","afgewezen","geen"].includes(D.status)&&schermen().some(([w])=>w===straks)){const s=straks;straks=null;location.replace(s);return}
  straks=null;render();
}
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&gebruiker&&Date.now()-geladenOp>60000)laad()});

/* ---- Wachten op goedkeuring ---- */
function wachten(){
  $("hoi").textContent="";
  $("wachtTitel").textContent={wacht:"Wacht op goedkeuring",afgewezen:"Aanvraag niet goedgekeurd",geen:"Vraag toegang aan"}[D.status];
  $("wachtTekst").textContent={wacht:"Je aanvraag staat klaar bij de beheerder. Na goedkeuring zie je hier de apps en je eigen gegevens.",
    afgewezen:"Denk je dat dit niet klopt? Neem dan contact op met een beheerder.",geen:"Je account is nog niet aan een zwemmer gekoppeld. Vul je naam in, dan kan een beheerder je toegang geven."}[D.status];
  $("vraagVeld").hidden=D.status!=="geen";$("vraagVoor").required=$("vraagAchter").required=D.status==="geen";
  $("wachtKnop").textContent=D.status==="geen"?"Aanvragen":"Opnieuw controleren";
}
$("wachtBox").onsubmit=async e=>{
  e.preventDefault();$("wachtMsg").textContent="";
  const naam=D.status==="geen"?leesNaam("vraagVoor","vraagAchter",$("wachtMsg")):"";if(naam===null)return;
  $("wachtKnop").disabled=true;
  try{
    if(D.status==="geen"){const {error}=await sb.rpc("hm_vraag_aan",{p_naam:naam});if(error)return meld($("wachtMsg"),fout(error))}
    const was=D.status;await laad();
    if(D.status===was&&was==="wacht")meld($("wachtMsg"),"Nog niet goedgekeurd. Probeer het later opnieuw.",true);
  }finally{$("wachtKnop").disabled=false}
};
$("wachtUit").onclick=()=>sb.auth.signOut({scope:"local"});

/* ---- Pagina's ---- */
const PAGINAS=["home","zoeken","agenda","meldingen","profiel","tijden"];
const pagina=()=>{const p=location.hash.slice(1);return PAGINAS.includes(p)?p:"home"};
const wacht=()=>`<p class="leegtekst">${klaar?"Dit kon niet worden geladen. Probeer het later opnieuw.":"Laden..."}</p>`;
const voornamen=()=>{const v=D.personen.map(p=>p.naam.trim().split(/\s+/)[0]);return v.length>2?"":v.join(" en ")};

function render(){
  if(!gebruiker)return;
  const dicht=["wacht","afgewezen","geen"].includes(D.status);
  $("wachtBox").hidden=!dicht;$("inhoud").hidden=dicht;HMenu.toon(!dicht);
  if(dicht)return wachten();
  const p=pagina();
  PAGINAS.forEach(x=>$("p-"+x).hidden=x!==p);HMenu.actief(p==="tijden"?"home":p);
  $("hoi").textContent=("Hoi "+voornamen()).trim();
  if(klaar)HMenu.ongelezen(nieuw().length);
  ({home,zoeken,agenda,meldingen,profiel,tijden})[p]();
  if(klaar&&p==="home")HInstall.binnen(true);
}
addEventListener("hashchange",()=>{if(schuift)schuifAan(false);if(pagina()==="profiel"&&gebruiker)HVinger.profiel();render();scrollTo(0,0)});

function blokLijst(){
  const r=D.rechten,b=r?BEHEER.filter(x=>x.mag.length?x.mag.some(mag):r.hoofd&&!r.oud):[];
  if(!b.length)return APPS;
  // Een hoofdbeheerder ziet alleen het beheer; een functie ziet de gewone blokken erbij als dat recht aan staat
  return !r.hoofd&&r.rechten.includes("gewoon")?[...APPS,...b.map(x=>x.naam==="Clubrecords"?{...x,naam:"Records beheren"}:x)]:b;
}
// Schermen waarop het portaal kan beginnen: [waarde, naam]
const schermen=()=>[["home","Home"],...blokLijst().map(a=>[a.url.replace(/^#/,""),a.naam]),["agenda","Agenda"],["zoeken","Zoeken"],["meldingen","Meldingen"]];
function naarBegin(){ // true: er wordt een andere app geopend
  begin=false;const k=gebruiker.user_metadata?.start;
  if(["agenda","zoeken","meldingen","tijden"].includes(k))history.replaceState(null,"",location.pathname+"#"+k);
  else if(["clubrecords/","wedstrijdkosten/"].includes(k)){location.replace(k);return true}
  else if(BEHEER.some(b=>b.url===k))straks=k;
}
// Ieders eigen volgorde (bij het account bewaard). Een nieuw blok komt achteraan.
function opVolgorde(lijst){
  const v=gebruiker.user_metadata?.blokken;if(!Array.isArray(v))return lijst;
  const plek=b=>{const i=v.indexOf(b.url);return i<0?v.length:i};
  return lijst.map((b,i)=>[b,i]).sort(([a,i],[b,j])=>plek(a)-plek(b)||i-j).map(([b])=>b);
}
// Blokken die iemand zelf van Home heeft gehaald; bij Blokken verplaatsen zijn ze terug te zetten
const wegLijst=()=>{const w=gebruiker.user_metadata?.blokken_weg;return Array.isArray(w)?w:[]};
function home(){
  if(schuift)return; // niet opnieuw tekenen terwijl iemand de blokken verplaatst
  const alle=klaar?opVolgorde(blokLijst()):[],weg=wegLijst(),apps=alle.filter(a=>!weg.includes(a.url));if(klaar)HVinger.home();
  $("schuifKnop").hidden=alle.length<2;
  // Een weggehaald blok dat aandacht nodig heeft (zoals een aanvraag) blijft zo toch zichtbaar
  $("blokLet").innerHTML=alle.filter(a=>weg.includes(a.url)&&a.let?.()).map(a=>`<a class="vak" href="${a.url}"><b>${esc(a.naam)}</b>: ${esc(a.info())}</a>`).join("")
    +(alle.length&&!apps.length?'<p class="leegtekst">Je hebt alle blokken weggehaald. Tik op Blokken verplaatsen om ze terug te zetten.</p>':"");
  $("blokken").innerHTML=apps.map(a=>`<a class="blok${a.let?.()?" attentie":""}" href="${a.url}">${svg(a.icoon)}<b>${esc(a.naam)}</b><small>${esc(a.info())}</small></a>`).join("")
    +'<div class="blok leeg" aria-hidden="true"></div>'.repeat(Math.max(apps.length%2,AANTAL-apps.length));
}
/* ---- Blokken verplaatsen ---- */
let schuift=false,sleep=null;
const PIJL={terug:'<path d="M15 5l-7 7 7 7"/>',verder:'<path d="M9 5l7 7-7 7"/>'};
const schuifBlokken=()=>[...$("blokken").querySelectorAll("[data-blok]")];
let schuifWeg=[]; // adressen van de weggehaalde blokken tijdens het aanpassen
function tekenWeg(){
  const l=schuifWeg.map(u=>blokLijst().find(b=>b.url===u)).filter(Boolean);
  $("wegVak").hidden=false;
  $("wegLijst").innerHTML=l.length?`<div class="lijst">${l.map(a=>`<div class="rij">${svg(a.icoon)}<b>${esc(a.naam)}</b><button type="button" class="link" data-terug="${esc(a.url)}" aria-label="${esc(a.naam)} terugzetten">Terugzetten</button></div>`).join("")}</div>`:'<p class="leegtekst">Nog niets weggehaald. Tik op het minnetje om een blok van Home te halen.</p>';
}
const schuifBlok=a=>`<div class="blok schuifblok" data-blok="${esc(a.url)}" data-naam="${esc(a.naam)}"><button type="button" class="min" data-min aria-label="${esc(a.naam)} weghalen">${svg('<path d="M6 12h12"/>')}</button>${svg(a.icoon)}<span class="pijlen"><button type="button" data-pijl="-1" aria-label="${esc(a.naam)} een plek terug">${svg(PIJL.terug)}</button><button type="button" data-pijl="1" aria-label="${esc(a.naam)} een plek verder">${svg(PIJL.verder)}</button></span><b>${esc(a.naam)}</b></div>`;
function tekenSchuif(lijst){$("blokken").innerHTML=lijst.map(schuifBlok).join("");pijlen();tekenWeg()}
function pijlen(){const l=schuifBlokken();l.forEach((b,i)=>{b.querySelector('[data-pijl="-1"]').disabled=!i;b.querySelector('[data-pijl="1"]').disabled=i===l.length-1})}
function zegPlek(b){const l=schuifBlokken();$("schuifMsg").className="stil";$("schuifMsg").textContent=`${b.dataset.naam} staat nu op plek ${l.indexOf(b)+1} van ${l.length}.`}
function schuifAan(aan){
  stopWacht();schuift=aan;sleep=null;$("schuifBalk").hidden=$("schuifUitleg").hidden=!aan;$("schuifKnop").hidden=aan;$("schuifMsg").textContent="";
  ["schuifKlaar","schuifStandaard","schuifStop"].forEach(i=>$(i).disabled=false);
  $("wegVak").hidden=true;$("blokLet").innerHTML="";
  if(aan){schuifWeg=[...wegLijst()];tekenSchuif(opVolgorde(blokLijst()).filter(b=>!schuifWeg.includes(b.url)))}else if(gebruiker)home();
}
function verzet(b,doel){ // zet b op de plek van doel
  const l=schuifBlokken();l.indexOf(b)<l.indexOf(doel)?doel.after(b):doel.before(b);pijlen();
}
$("schuifKnop").onclick=()=>{schuifAan(true);scrollTo(0,0)};
$("schuifStop").onclick=()=>schuifAan(false);
$("schuifStandaard").onclick=()=>{schuifWeg=[];tekenSchuif(blokLijst());$("schuifMsg").className="stil";$("schuifMsg").textContent="Alle blokken staan weer op de gewone plek. Tik op Klaar om te bewaren."};
$("schuifKlaar").onclick=async()=>{
  const nu=schuifBlokken().map(b=>b.dataset.blok),std=blokLijst().map(b=>b.url),knoppen=["schuifKlaar","schuifStandaard","schuifStop"];
  knoppen.forEach(i=>$(i).disabled=true);
  const {data,error}=await sb.auth.updateUser({data:{blokken:nu.join()===std.join()?null:nu,blokken_weg:schuifWeg.length?schuifWeg:null}});
  if(!schuift)return;
  if(error){knoppen.forEach(i=>$(i).disabled=false);return meld($("schuifMsg"),fout(error))}
  gebruiker=data.user;schuifAan(false);
};
$("blokken").addEventListener("click",e=>{
  const min=e.target.closest("[data-min]");
  if(min){
    const b=min.closest("[data-blok]"),l=schuifBlokken(),buur=l[l.indexOf(b)+1]||l[l.indexOf(b)-1];
    schuifWeg.push(b.dataset.blok);b.remove();pijlen();tekenWeg();
    $("schuifMsg").className="stil";$("schuifMsg").textContent=`${b.dataset.naam} is weggehaald. Je vindt het onderaan terug.`;
    buur?.querySelector("[data-min]").focus({preventScroll:true});return;
  }
  const k=e.target.closest("[data-pijl]");if(!k)return;
  const b=k.closest("[data-blok]"),l=schuifBlokken(),doel=l[l.indexOf(b)+ +k.dataset.pijl];if(!doel)return;
  verzet(b,doel);zegPlek(b);(k.disabled?b.querySelector("[data-pijl]:not(:disabled)"):k)?.focus();
});
$("wegLijst").onclick=e=>{
  const u=e.target.dataset.terug,a=u&&blokLijst().find(b=>b.url===u);if(!a)return;
  schuifWeg=schuifWeg.filter(x=>x!==u);$("blokken").insertAdjacentHTML("beforeend",schuifBlok(a));pijlen();tekenWeg();
  $("schuifMsg").className="stil";$("schuifMsg").textContent=`${a.naam} staat weer op Home, op de laatste plek.`;
};
// Slepen met vinger of muis
function volg(){
  if(!sleep)return;const {b,x,y}=sleep;
  b.style.transform="";const r=b.getBoundingClientRect();
  b.style.transform=`translate(${x-sleep.dx-r.left}px,${y-sleep.dy-r.top}px) scale(1.04)`;
}
// Met de vinger eerst even vasthouden, zodat vegen gewoon blijft scrollen. Met de muis meteen.
let wachtOp=null;
const stopWacht=()=>{if(wachtOp){clearTimeout(wachtOp.t);wachtOp=null}};
function pakOp(b,e){
  const r=b.getBoundingClientRect();stopWacht();
  sleep={b,id:e.pointerId,x:e.clientX,y:e.clientY,dx:e.clientX-r.left,dy:e.clientY-r.top,begin:schuifBlokken().indexOf(b)};
  b.classList.add("sleept");try{navigator.vibrate?.(15)}catch(x){}
  const rol=()=>{ // schuift de pagina mee bij de boven- of onderrand
    if(!sleep)return;const h=innerHeight-150,s=sleep.y<70?-8:sleep.y>h?8:0;if(s){scrollBy(0,s);volg()}requestAnimationFrame(rol)};
  requestAnimationFrame(rol);
}
$("blokken").addEventListener("pointerdown",e=>{
  const b=e.target.closest("[data-blok]");if(!schuift||sleep||wachtOp||!b||e.target.closest("button")||e.button)return;
  if(e.pointerType==="mouse"){e.preventDefault();return pakOp(b,e)}
  wachtOp={id:e.pointerId,x:e.clientX,y:e.clientY,t:setTimeout(()=>{if(schuift)pakOp(b,e)},220)};
});
$("blokken").addEventListener("touchmove",e=>{if(sleep&&e.cancelable)e.preventDefault()},{passive:false});
$("blokken").addEventListener("contextmenu",e=>{if(schuift)e.preventDefault()});
addEventListener("pointermove",e=>{
  if(wachtOp&&e.pointerId===wachtOp.id&&Math.hypot(e.clientX-wachtOp.x,e.clientY-wachtOp.y)>8)stopWacht();
  if(!sleep||e.pointerId!==sleep.id)return;
  sleep.x=e.clientX;sleep.y=e.clientY;
  const doel=schuifBlokken().find(d=>{if(d===sleep.b)return false;const r=d.getBoundingClientRect(),m=.2;
    return sleep.x>r.left+r.width*m&&sleep.x<r.right-r.width*m&&sleep.y>r.top+r.height*m&&sleep.y<r.bottom-r.height*m});
  if(doel)verzet(sleep.b,doel);
  volg();
});
function laatLos(e){
  if(wachtOp&&e.pointerId===wachtOp.id)stopWacht();
  if(!sleep||e.pointerId!==sleep.id)return;
  const {b,begin}=sleep;sleep=null;b.classList.remove("sleept");b.style.transform="";
  if(schuifBlokken().indexOf(b)!==begin)zegPlek(b);
}
addEventListener("pointerup",laatLos);addEventListener("pointercancel",laatLos);

const recordRij=(r,naam=true)=>`<div class="rij twee"><div><b>${esc(r.afstand)}m ${esc(r.slag.toLowerCase())}</b><small>${naam?esc(r.naam)+"<br>":""}${esc(r.categorie)}, ${esc(r.baan)}${r.datum?", "+datumNL(r.datum):""}</small></div><div class="r">${esc(r.tijd)}</div></div>`;
const isSpond=u=>/^https:\/\/[a-z0-9.-]*spond[a-z0-9.-]*(\/|$)/i.test(u||"");
const wedstrijdRij=w=>`<div class="rij"><div class="dag"><b>${+w.datum.slice(8)}</b><small>${DAG[new Date(w.datum+"T12:00").getDay()]}</small></div><div><b>${esc(w.naam)}</b>${w.plaats?`<small>${esc(w.plaats)}</small>`:""}${w.datum>=vandaag()&&isSpond(w.spond_link)?`<a class="spond" href="${esc(w.spond_link)}" target="_blank" rel="noopener noreferrer">Aanmelden in Spond</a>`:""}</div></div>`;

function zoeken(){
  const w=$("zoek").value.toLowerCase().trim().split(/\s+/).filter(Boolean),uit=$("zoekUit");
  if(!D.records&&!D.agenda){uit.innerHTML=wacht();return}
  if(!w.length){uit.innerHTML='<p class="leegtekst">Bijvoorbeeld: 100 rugslag, een naam of een wedstrijd.</p>';return}
  // Een getal zoekt op de precieze afstand of het jaartal, zodat 50 niet ook 1500 vindt
  const past=(t,tekst,getallen)=>/^\d+m?$/.test(t)?getallen.includes(parseInt(t,10)):tekst.includes(t);
  const jaar=d=>d?+d.slice(0,4):0;
  const r=(D.records||[]).filter(x=>w.every(t=>past(t,`${x.naam} ${x.slag} ${x.categorie} ${x.plaats||""}`.toLowerCase(),[+x.afstand,jaar(x.datum)])))
    .sort((a,b)=>a.afstand-b.afstand||a.slag.localeCompare(b.slag)||a.categorie.localeCompare(b.categorie));
  const a=(D.agenda||[]).filter(x=>w.every(t=>past(t,`${x.naam} ${x.plaats||""}`.toLowerCase(),[jaar(x.datum),...(x.naam.match(/\d+/g)||[]).map(Number)]))).sort((x,y)=>y.datum.localeCompare(x.datum));
  uit.innerHTML=(a.length?`<h3>Wedstrijden</h3><div class="lijst">${a.slice(0,20).map(x=>`<div class="rij twee"><div><b>${esc(x.naam)}</b><small>${datumNL(x.datum)}${x.plaats?", "+esc(x.plaats):""}</small></div></div>`).join("")}</div>`:"")
    +(r.length?`<h3>Clubrecords (${r.length})</h3><div class="lijst">${r.slice(0,50).map(x=>recordRij(x)).join("")}</div>${r.length>50?'<p class="leegtekst">Je ziet de eerste 50. Typ meer om preciezer te zoeken.</p>':""}`:"")
    ||'<p class="leegtekst">Niets gevonden.</p>';
}
$("zoek").oninput=zoeken;

function perMaand(lijst){
  const m=new Map();lijst.forEach(w=>{const k=w.datum.slice(0,7);m.has(k)||m.set(k,[]);m.get(k).push(w)});
  return [...m].map(([k,r])=>`<h3>${hoofd(MND[k.slice(5)-1])} ${k.slice(0,4)}</h3><div class="lijst">${r.map(wedstrijdRij).join("")}</div>`).join("");
}
function agenda(){
  if(!D.agenda){$("agendaUit").innerHTML=wacht();return}
  const t=vandaag(),op=(a,b)=>a.datum.localeCompare(b.datum)||a.id-b.id;
  const komt=D.agenda.filter(w=>w.datum>=t).sort(op),was=D.agenda.filter(w=>w.datum<t).sort((a,b)=>op(b,a));
  $("agendaUit").innerHTML=(komt.length?perMaand(komt):'<p class="leegtekst">Er staan nog geen komende wedstrijden in.</p>')
    +(was.length?`<details><summary>Geweest (${was.length})</summary>${perMaand(was)}</details>`:"");
}

const nieuw=()=>(D.meldingen||[]).filter(m=>Date.parse(m.gemaakt)>Date.parse(D.gezien));
async function meldingen(){
  if(!D.meldingen){$("meldUit").innerHTML=wacht();return}
  const n=new Set(nieuw().map(m=>m.id));
  $("meldUit").innerHTML=D.meldingen.length?`<div class="lijst">${D.meldingen.map(m=>`<div class="rij metknop ${n.has(m.id)?"nieuw":""}"><a href="${m.soort==="kosten"?"wedstrijdkosten/":"clubrecords/"}"><b>${esc(m.titel)}</b><small>${esc(m.tekst)}</small><small>${datumNL(new Date(m.gemaakt).toLocaleDateString("sv"))}</small></a><button type="button" class="kruis" data-weg="${m.id}" aria-label="Verwijder melding: ${esc(m.titel)}, ${esc(m.tekst)}">${svg('<path d="M6 6l12 12M18 6 6 18"/>')}</button></div>`).join("")}</div><p id="meldMsg" role="status"></p><button type="button" class="link" data-weg="alle">Alle meldingen verwijderen</button>`
    :'<p class="leegtekst">Geen meldingen. Nieuwe clubrecords en nieuwe kosten verschijnen hier.</p>';
  if(!n.size)return;
  const tot=D.meldingen[0].gemaakt,{error}=await sb.from("hm_gezien").upsert({user_id:gebruiker.id,tot});
  if(!error){D.gezien=tot;HMenu.ongelezen(0)}
}

$("meldUit").onclick=async e=>{
  const k=e.target.closest("[data-weg]");if(!k)return;
  const alle=k.dataset.weg==="alle",id=alle?null:+k.dataset.weg;
  if(alle&&!confirm("Alle meldingen verwijderen? Dit geldt alleen voor jou."))return;
  k.disabled=true;
  const {error}=await sb.rpc("hm_wis_meldingen",{p_id:id});
  if(error){k.disabled=false;return meld($("meldMsg"),error.code==="PGRST202"?"Verwijderen kan nog niet. Voer eerst rollen-en-meldingen.sql uit in Supabase.":fout(error))}
  if(!D.meldingen)return;
  D.meldingen=alle?[]:D.meldingen.filter(m=>m.id!==id);
  HMenu.ongelezen(nieuw().length);meldingen();
};

const norm=s=>" "+String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim()+" ";
function profiel(){
  $("backupVak").hidden=!mag("backup");$("herstelVak").hidden=!D.hoofd;if(mag("backup"))toonLaatst();
  $("wwUser").value=gebruiker.email;
  $("startVak").hidden=!klaar;
  if(klaar){const l=schermen(),k=gebruiker.user_metadata?.start;$("startKeuze").innerHTML=l.map(([w,n])=>`<option value="${esc(w)}">${esc(n)}</option>`).join("");$("startKeuze").value=l.some(([w])=>w===k)?k:"home"}
  $("gegevens").innerHTML=`<div><dt>Naam</dt><dd>${klaar?D.personen.map(p=>esc(p.naam)).join("<br>")||"Nog niet gekoppeld<small>Vraag een beheerder om je mailadres te koppelen.</small>":"Laden..."}</dd></div>
    <div><dt>Mailadres</dt><dd>${esc(gebruiker.email)}</dd></div>${D.hoofd||D.rechten?.functie?`<div><dt>Rol</dt><dd>${D.hoofd?"Hoofdbeheerder":esc(D.rechten.functie)}</dd></div>`:""}
    <p class="stil">Klopt je naam of mailadres niet? Geef het door aan een beheerder.</p>`;
  if(!D.records){$("mijnRecords").innerHTML=wacht();return}
  const namen=D.personen.map(p=>norm(p.naam)),r=D.records.filter(x=>namen.some(n=>norm(x.naam).includes(n))).sort((a,b)=>String(b.datum||"").localeCompare(String(a.datum||"")));
  $("mijnRecords").innerHTML=r.length?`<div class="lijst">${r.map(x=>recordRij(x,namen.length>1)).join("")}</div>`:'<p class="leegtekst">Er staan geen clubrecords op jouw naam.</p>';
}

$("startKeuze").onchange=async()=>{
  const s=$("startKeuze"),msg=$("startMsg"),start=s.value,was=gebruiker.user_metadata?.start;s.disabled=true;msg.textContent="";
  const {data,error}=await sb.auth.updateUser({data:{start}});
  s.disabled=false;
  if(error){s.value=schermen().some(([w])=>w===was)?was:"home";return meld(msg,fout(error))}
  gebruiker=data.user;meld(msg,`Opgeslagen. Het portaal opent voortaan met ${s.selectedOptions[0].textContent}.`,true);
};

/* ---- Mijn tijden ---- */
const SLAGEN=["Vrije slag","Rugslag","Schoolslag","Vlinderslag","Wisselslag"];
const inHonderdsten=t=>{const m=/^(\d+):(\d{2})\.(\d{2})$/.exec(String(t).trim());return m?m[1]*6000+m[2]*100+ +m[3]:NaN};
const alsTijd=h=>`${Math.floor(h/6000)}:${String(Math.floor(h/100)%60).padStart(2,"0")}.${String(h%100).padStart(2,"0")}`;
// Leest 1:10.20, 1.10,20 en 33,15; geeft honderdsten of NaN
function leesTijd(s){
  const m=/^(?:(\d{1,2})[:.,\s])?(\d{1,2})[:.,](\d{1,2})$/.exec(s.trim());if(!m||(m[1]!==undefined&&+m[2]>59))return NaN;
  const h=(+(m[1]||0))*6000+ +m[2]*100+ +m[3].padEnd(2,"0");return h>0&&h<600000?h:NaN;
}
const verschil=h=>(h/100).toFixed(2).replace(".",",")+" sec";
let tijdWie=null;
const catSleutel=()=>"hm-categorie-"+tijdWie;
function gekozenCat(){
  let c=null;try{c=localStorage.getItem(catSleutel())}catch(e){}
  return c??(D.tijden||[]).filter(t=>t.persoon_id===tijdWie&&t.categorie).sort((a,b)=>b.id-a.id)[0]?.categorie??"";
}
function tijden(){
  const leeg=!klaar?"Laden...":!D.personen.length?"Je account is nog niet aan een zwemmer gekoppeld. Vraag een beheerder om je te koppelen.":!D.tijden?"Mijn tijden is nog niet beschikbaar. Vraag het een beheerder.":"";
  $("tijdLeeg").hidden=!leeg;$("tijdLeeg").textContent=leeg;$("tijdVak").hidden=!!leeg;if(leeg)return;
  if(!D.personen.some(p=>p.id===tijdWie))tijdWie=D.personen[0].id;
  $("tijdWieVeld").hidden=D.personen.length<2;
  $("tijdWie").innerHTML=D.personen.map(p=>`<option value="${p.id}">${esc(p.naam)}</option>`).join("");$("tijdWie").value=tijdWie;
  const cat=gekozenCat(),cats=[...new Set([...(D.records||[]).filter(r=>!/estafette/i.test(r.slag)).map(r=>r.categorie),...(cat?[cat]:[])])].sort((a,b)=>a.localeCompare(b,"nl",{numeric:true}));
  $("tijdCat").innerHTML='<option value="">Kies je categorie</option>'+cats.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join("");$("tijdCat").value=cat;
  $("tDatum").max=vandaag();if(!$("tDatum").value)$("tDatum").value=vandaag();
  $("tPlaatsen").innerHTML=[...new Set((D.agenda||[]).filter(w=>w.datum<=vandaag()).map(w=>w.naam))].map(n=>`<option value="${esc(n)}">`).join("");
  const g=new Map();
  D.tijden.filter(t=>t.persoon_id===tijdWie).forEach(t=>{const k=t.baan+"|"+t.slag+"|"+t.afstand;g.has(k)||g.set(k,[]);g.get(k).push(t)});
  if(!g.size){$("tijdUit").innerHTML='<p class="leegtekst">Nog geen tijden. Voeg je eerste tijd toe.</p>';return}
  const groepen=[...g.values()].map(l=>l.sort((a,b)=>inHonderdsten(a.tijd)-inHonderdsten(b.tijd)||a.datum.localeCompare(b.datum)))
    .sort((a,b)=>SLAGEN.indexOf(a[0].slag)-SLAGEN.indexOf(b[0].slag)||a[0].afstand-b[0].afstand);
  const open=new Set([...document.querySelectorAll("#tijdUit details[open]")].map(d=>d.dataset.k));
  $("tijdUit").innerHTML=["25m","50m"].map(baan=>{
    const r=groepen.filter(l=>l[0].baan===baan);if(!r.length)return"";
    return `<h3>${baan.slice(0,2)}-meterbad</h3><div class="lijst">${r.map(l=>{
      const b=l[0],h=inHonderdsten(b.tijd),k=[b.baan,b.slag,b.afstand].join("|");let c="",top=false;
      if(cat){
        const cr=(D.records||[]).filter(x=>x.categorie===cat&&x.baan===b.baan&&x.slag===b.slag&&+x.afstand===b.afstand&&!Number.isNaN(inHonderdsten(x.tijd))).sort((x,y)=>inHonderdsten(x.tijd)-inHonderdsten(y.tijd))[0];
        if(!cr)c="Nog geen clubrecord in deze categorie";
        else{const d=h-inHonderdsten(cr.tijd);top=d<=0;c=d>0?`Nog ${verschil(d)} tot het clubrecord (${cr.tijd})`:d===0?"Gelijk aan het clubrecord":`${verschil(-d)} sneller dan het clubrecord (${cr.tijd}). Geef het door aan een beheerder.`}
      }
      return `<details class="pr" data-k="${esc(k)}" ${open.has(k)?"open":""}><summary><div><b>${b.afstand}m ${esc(b.slag.toLowerCase())}</b><small>${datumNL(b.datum)}${b.plaats?", "+esc(b.plaats):""}${l.length>1?` · ${l.length} tijden`:""}</small>${c?`<small class="${top?"top":""}">${esc(c)}</small>`:""}</div><div class="r">${esc(b.tijd)}</div></summary>
        ${[...l].sort((x,y)=>y.datum.localeCompare(x.datum)||y.id-x.id).map(t=>`<div class="rij metknop"><a><b>${esc(t.tijd)}${t===b?" (beste)":""}</b><small>${datumNL(t.datum)}${t.plaats?", "+esc(t.plaats):""}</small></a><button type="button" class="kruis" data-t="${t.id}" aria-label="Verwijder ${esc(t.tijd)} van ${datumNL(t.datum)}">${svg('<path d="M6 6l12 12M18 6 6 18"/>')}</button></div>`).join("")}</details>`}).join("")}</div>`}).join("");
}
$("tijdWie").onchange=()=>{tijdWie=+$("tijdWie").value;$("tijdMsg").textContent="";tijden()};
$("tijdCat").onchange=()=>{try{localStorage.setItem(catSleutel(),$("tijdCat").value)}catch(e){}
  const c=$("tijdCat").value;tijden();if($("tijdCat").value!==c){$("tijdCat").value=c}};
$("tijdForm").onsubmit=async e=>{
  e.preventDefault();const msg=$("tijdMsg"),h=leesTijd($("tTijd").value),knop=e.submitter||$("tijdForm").querySelector("button");msg.textContent="";
  if(Number.isNaN(h))return meld(msg,"Schrijf de tijd als 33,15 of 1.10,20.");
  if($("tDatum").value>vandaag())return meld(msg,"De datum ligt in de toekomst.");
  const rij={persoon_id:tijdWie,categorie:$("tijdCat").value||null,baan:$("tBaan").value,slag:$("tSlag").value,afstand:+$("tAfstand").value,tijd:alsTijd(h),datum:$("tDatum").value,plaats:$("tPlaats").value.trim()||null};
  const oud=D.tijden.filter(t=>t.persoon_id===tijdWie&&t.baan===rij.baan&&t.slag===rij.slag&&t.afstand===rij.afstand).map(t=>inHonderdsten(t.tijd)),beste=Math.min(...oud);
  knop.disabled=true;
  const {data,error}=await sb.from("hm_tijden").insert(rij).select().single();knop.disabled=false;
  if(error)return meld(msg,error.code==="23505"?"Deze tijd staat er al.":fout(error));
  D.tijden.push(data);$("tTijd").value="";tijden();
  meld(msg,`${rij.afstand}m ${rij.slag.toLowerCase()} in ${rij.tijd} is opgeslagen.`+(oud.length&&h<beste?` Een persoonlijk record, ${verschil(beste-h)} sneller!`:""),true);
};
$("tijdUit").onclick=async e=>{
  const k=e.target.closest("[data-t]");if(!k)return;
  const t=D.tijden.find(x=>x.id===+k.dataset.t);if(!t||!confirm(`${t.afstand}m ${t.slag.toLowerCase()} in ${t.tijd} van ${datumNL(t.datum)} verwijderen?`))return;
  k.disabled=true;
  const {error}=await sb.from("hm_tijden").delete().eq("id",t.id);
  if(error){k.disabled=false;return meld($("tijdMsg"),fout(error))}
  D.tijden=D.tijden.filter(x=>x!==t);$("tijdMsg").textContent="";tijden();
};

/* ---- Back-up (alleen beheerders) ---- */
function toonLaatst(){let d=null;try{d=localStorage.getItem("hm-backup")}catch(e){}
  $("backupLaatst").textContent=d?`Laatste back-up op dit apparaat: ${datumNL(d)}.`:"Op dit apparaat is nog geen back-up gemaakt."}
// Puntkomma's en een BOM, zodat Excel in het Nederlands het goed opent
function csv(koppen,rijen){
  const cel=v=>{v=v==null?"":String(v);
    if(/^[=+\-@\t\r]/.test(v))v="'"+v; // voorkomt dat een ingetypte naam in Excel als formule draait
    return /[;"\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  return "\ufeff"+[koppen,...rijen].map(r=>r.map(cel).join(";")).join("\r\n")+"\r\n";
}
function maakZip(bestanden){ // zip zonder compressie
  const tab=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
  const crc=b=>{let c=-1;for(const x of b)c=tab[(c^x)&255]^(c>>>8);return(c^-1)>>>0};
  const nu=new Date(),tijd=nu.getHours()<<11|nu.getMinutes()<<5|nu.getSeconds()>>1,dag=(nu.getFullYear()-1980)<<9|(nu.getMonth()+1)<<5|nu.getDate();
  const bytes=(...v)=>{const u=new Uint8Array(v.reduce((s,[,n])=>s+n,0)),d=new DataView(u.buffer);let p=0;for(const [x,n] of v){n===4?d.setUint32(p,x,true):d.setUint16(p,x,true);p+=n}return u};
  const enc=new TextEncoder(),delen=[],index=[];let plek=0;
  for(const [naam,tekst] of bestanden){
    const n=enc.encode(naam),b=enc.encode(tekst),kern=[[20,2],[0x800,2],[0,2],[tijd,2],[dag,2],[crc(b),4],[b.length,4],[b.length,4],[n.length,2],[0,2]];
    const kop=bytes([0x04034b50,4],...kern);
    delen.push(kop,n,b);
    index.push(bytes([0x02014b50,4],[20,2],...kern,[0,2],[0,2],[0,2],[0,4],[plek,4]),n);
    plek+=kop.length+n.length+b.length;
  }
  const lang=index.reduce((s,x)=>s+x.length,0);
  return new Blob([...delen,...index,bytes([0x06054b50,4],[0,2],[0,2],[bestanden.length,2],[bestanden.length,2],[lang,4],[plek,4],[0,2])],{type:"application/zip"});
}
async function maakBackup(naam){
    // Lukt één onderdeel niet, dan komt er geen back-up: een halve is erger dan geen
    const tijdenAlle=await alles("hm_tijden","*").catch(e=>{if(["42P01","PGRST205"].includes(e.code))return null;throw e}); // null: tabel bestaat nog niet
    const [leden,wedstrijden,kosten,records,bh]=await Promise.all([alles("wk_personen","*"),alles("wk_wedstrijden","*"),alles("wk_kosten","*"),alles("records","*"),pak(sb.from("hm_beheerders").select("*"))]);
    const functies=D.rechten?.oud?null:await pak(sb.from("hm_functies").select("*").order("id"));
    const L=new Map(leden.map(x=>[x.id,x])),R=new Map(bh.map(x=>[x.persoon_id,functies?functies.find(f=>f.id===x.functie_id)?.naam:x.semi===false?"beheerder":"semi-beheerder"])),W=new Map(wedstrijden.map(x=>[x.id,x]));
    const geld=n=>Number(n).toFixed(2).replace(".",","),op=k=>(a,b)=>String(a[k]||"").localeCompare(String(b[k]||""),"nl");
    const zip=maakZip([
      ["leden.csv",csv(["Naam","Mailadres","Rol","Niet in keuzelijsten"],[...leden].sort(op("naam")).map(p=>[p.naam,p.email,R.get(p.id)||"lid",p.verborgen?"ja":"nee"]))],
      ["wedstrijden.csv",csv(["Datum","Naam","Plaats"],[...wedstrijden].sort(op("datum")).map(w=>[w.datum,w.naam,w.plaats]))],
      ["bedragen.csv",csv(["Datum","Wedstrijd","Naam","Bedrag","Opmerking"],kosten.map(k=>({k,w:W.get(k.wedstrijd_id)||{},p:L.get(k.persoon_id)||{}})).sort((a,b)=>op("datum")(a.w,b.w)||op("naam")(a.p,b.p)).map(({k,w,p})=>[w.datum,w.naam,p.naam,geld(k.bedrag),k.opmerking]))],
      ["clubrecords.csv",csv(["Categorie","Baan","Slag","Afstand","Naam","Tijd","Datum","Plaats"],[...records].sort((a,b)=>op("categorie")(a,b)||op("baan")(a,b)||op("slag")(a,b)||a.afstand-b.afstand).map(r=>[r.categorie,r.baan,r.slag,r.afstand,r.naam,r.tijd,r.datum,r.plaats]))],
      ...(tijdenAlle?[["tijden.csv",csv(["Naam","Categorie","Baan","Slag","Afstand","Tijd","Datum","Wedstrijd of plaats"],tijdenAlle.map(t=>({t,p:L.get(t.persoon_id)||{}})).sort((a,b)=>op("naam")(a.p,b.p)||op("datum")(a.t,b.t)).map(({t,p})=>[p.naam,t.categorie,t.baan,t.slag,t.afstand,t.tijd,t.datum,t.plaats]))]]:[]),
      ["alles.json",JSON.stringify({gemaakt:new Date().toISOString(),wk_personen:leden,wk_wedstrijden:wedstrijden,wk_kosten:kosten,records,hm_beheerders:bh,...(functies?{hm_functies:functies}:{}),...(tijdenAlle?{hm_tijden:tijdenAlle}:{})},null,1)]
    ]);
    const a=document.createElement("a");a.href=URL.createObjectURL(zip);a.download=naam;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    return {wk_personen:leden.length,wk_wedstrijden:wedstrijden.length,wk_kosten:kosten.length,records:records.length};
}
$("backupKnop").onclick=async()=>{
  const msg=$("backupMsg"),knop=$("backupKnop");msg.textContent="";knop.disabled=true;knop.textContent="Bezig...";
  try{
    const n=await maakBackup(`gzvw-backup-${vandaag()}.zip`);
    try{localStorage.setItem("hm-backup",vandaag())}catch(e){}
    toonLaatst();meld(msg,`Klaar: ${tel(n)}.`,true);
  }catch(e){meld(msg,"De back-up is niet gemaakt. "+fout(e))}
  finally{knop.disabled=false;knop.textContent="Back-up downloaden"}
};
const SOORTEN=[["wk_personen","Leden","lid","leden"],["wk_wedstrijden","Wedstrijden","wedstrijd","wedstrijden"],["wk_kosten","Bedragen","bedrag","bedragen"],["records","Clubrecords","clubrecord","clubrecords"]];
const tel=n=>SOORTEN.map(([k,,een,meer])=>`${n[k]} ${n[k]===1?een:meer}`).join(", ").replace(/, ([^,]*)$/," en $1");

/* ---- Back-up terugzetten (alleen het hoofdaccount) ---- */
let herstelData=null;
async function leesUitZip(buf,zoek){
  const d=new DataView(buf),dec=new TextDecoder();let e=buf.byteLength-22;
  while(e>=0&&d.getUint32(e,true)!==0x06054b50)e--;
  if(e<0)throw Error("geen zip");
  let p=d.getUint32(e+16,true);
  for(let i=d.getUint16(e+10,true);i>0;i--){
    const methode=d.getUint16(p+10,true),lang=d.getUint32(p+20,true),n=d.getUint16(p+28,true),x=d.getUint16(p+30,true),c=d.getUint16(p+32,true),kop=d.getUint32(p+42,true);
    if(dec.decode(new Uint8Array(buf,p+46,n)).split("/").pop()===zoek){
      const s=kop+30+d.getUint16(kop+26,true)+d.getUint16(kop+28,true),deel=new Blob([new Uint8Array(buf,s,lang)]);
      return methode?new Response(deel.stream().pipeThrough(new DecompressionStream("deflate-raw"))).text():deel.text();
    }
    p+=46+n+x+c;
  }
  throw Error("bestand ontbreekt");
}
function wisHerstel(){herstelData=null;$("herstelUitleg").hidden=true;$("herstelWoord").value="";$("herstelKnop").disabled=true;$("herstelTabel").innerHTML=""}
$("herstelBestand").onchange=async()=>{
  const f=$("herstelBestand").files[0],msg=$("herstelStatus");wisHerstel();msg.textContent="";if(!f)return;
  let x;
  try{
    if(f.size>50e6)throw Error("te groot");
    x=JSON.parse(/\.json$/i.test(f.name)?await f.text():await leesUitZip(await f.arrayBuffer(),"alles.json"));
    if(![...SOORTEN.map(s=>s[0]),"hm_beheerders"].every(k=>Array.isArray(x[k]))||isNaN(Date.parse(x.gemaakt)))throw Error("onvolledig");
  }catch(e){return meld(msg,"Dit is geen geldige back-up van het portaal. Kies het zipbestand dat je hier hebt gedownload.")}
  try{
    const nu=await Promise.all(SOORTEN.map(async([k])=>{const {count,error}=await sb.from(k).select("id",{count:"exact",head:true});if(error)throw error;return count}));
    const m=new Date(x.gemaakt);
    $("herstelTabel").innerHTML=`<thead><tr><th></th><th>Nu</th><th>Back-up</th></tr></thead><tbody>${SOORTEN.map(([k,n],i)=>`<tr><td>${n}</td><td>${nu[i]}</td><td>${x[k].length}</td></tr>`).join("")}<tr><td>Gemaakt op</td><td colspan="2">${datumNL(m.toLocaleDateString("sv"))}, ${m.toLocaleTimeString("nl-NL",{hour:"2-digit",minute:"2-digit"})}</td></tr></tbody>`;
    herstelData=x;$("herstelUitleg").hidden=false;
  }catch(e){meld(msg,fout(e))}
};
$("herstelWoord").oninput=()=>{$("herstelKnop").disabled=!herstelData||$("herstelWoord").value.trim().toUpperCase()!=="HERSTELLEN"};
$("herstelKnop").onclick=async()=>{
  const msg=$("herstelStatus"),knop=$("herstelKnop"),d=herstelData;if(!d)return;
  msg.textContent="";knop.disabled=$("herstelBestand").disabled=true;knop.textContent="Bezig, sluit dit scherm niet...";
  try{
    try{await maakBackup(`gzvw-voor-herstel-${vandaag()}-${new Date().toTimeString().slice(0,5).replace(":","")}.zip`)}
    catch(e){return meld(msg,"Er is niets veranderd, want de back-up van nu kon niet worden gemaakt. "+fout(e))}
    const {data,error}=await sb.rpc("hm_herstel",{p_data:d});
    if(error)return meld(msg,error.code==="PGRST202"?"Er is niets veranderd. Voer eerst herstel.sql uit in Supabase.":/fetch|load failed|network/i.test(error.message||"")?"De verbinding viel weg. Controleer bij Leden en Records of de back-up is teruggezet voordat je het opnieuw probeert.":"Er is niets veranderd. "+fout(error));
    wisHerstel();$("herstelBestand").value="";
    await laad();meld(msg,`De back-up is teruggezet: ${tel(data)}.`,true);
  }finally{knop.textContent="Back-up terugzetten";$("herstelBestand").disabled=false;$("herstelWoord").oninput()}
};

/* ---- Start ---- */
if(HMenu.verlopen)$("verlopen").hidden=false;
HMenu.toon(false);zetModus(new URLSearchParams(location.search).has("nieuw")?"nieuw":"in");
if(/error_code=|error=access_denied/.test(location.hash))meld($("loginMsg"),"Deze link is verlopen of al gebruikt. Probeer in te loggen: is je mailadres nog niet bevestigd, dan kun je daar een nieuwe mail aanvragen.");
// setTimeout: geen Supabase-aanroepen binnen de melding zelf doen
sb.auth.onAuthStateChange((ev,s)=>{if(ev==="PASSWORD_RECOVERY")herstel=true;setTimeout(()=>toon(s),0)});
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js");
