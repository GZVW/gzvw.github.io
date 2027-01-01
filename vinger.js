// Inloggen met vingerafdruk, gezicht of de pincode van het toestel (passkey).
// De vingerafdruk zelf blijft op het toestel. Supabase krijgt alleen een openbare sleutel.
const HVinger=(()=>{
  const el=id=>document.getElementById(id),SLEUTEL="hm-vinger"; // "ja" = op dit toestel ingesteld, "nee" = kaart weggeklikt
  const lees=()=>{try{return localStorage.getItem(SLEUTEL)}catch(e){return null}},zet=v=>{try{localStorage.setItem(SLEUTEL,v)}catch(e){}};
  const kan=(async()=>{try{return !!window.PublicKeyCredential&&await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()}catch(e){return false}})();
  const gestopt=e=>/NotAllowed|Abort/i.test([e.name,e.code,e.originalError?.name,e.cause?.name].join(" "))||/not allowed|timed out|abort/i.test(e.message||"");
  const tekst=e=>{
    const c=String(e.code||"");
    if(c==="passkey_disabled"||e.status===404)return"Inloggen met vingerafdruk staat nog uit. Meld dit bij de beheerder.";
    if(c==="webauthn_credential_exists"||/InvalidState|already registered|PREVIOUSLY_REGISTERED/i.test(`${e.name} ${c} ${e.message}`))return"Dit toestel is al ingesteld.";
    if(c==="webauthn_credential_not_found")return"Dit toestel is niet meer gekoppeld. Log in met je wachtwoord en stel het opnieuw in bij Profiel.";
    if(c==="too_many_passkeys")return"Je hebt al veel toestellen ingesteld. Verwijder er eerst een.";
    if(c.startsWith("webauthn_challenge"))return"Dat duurde te lang. Probeer het opnieuw.";
    if(gestopt(e))return"Gestopt. Probeer het opnieuw, of gebruik je wachtwoord.";
    return fout(e);
  };
  async function stelIn(knop,msg){
    knop.disabled=true;msg.textContent="";
    HMenu.pauze(true);
    const {error}=await sb.auth.registerPasskey();setTimeout(()=>HMenu.pauze(false),1500);
    knop.disabled=false;
    if(error){if(tekst(error).startsWith("Dit toestel is al"))zet("ja");meld(msg,tekst(error));return false}
    zet("ja");return true;
  }
  async function login(){
    const k=el("vingerKnop"),msg=el("loginMsg");k.disabled=true;msg.textContent="";
    const {error}=await sb.auth.signInWithPasskey();
    k.disabled=false;
    if(error)return meld(msg,tekst(error));
    zet("ja");
  }
  async function lijst(){
    const wie=gebruiker?.id,{data,error}=await sb.auth.passkey.list();
    if(!gebruiker||gebruiker.id!==wie)return;
    const l=error?[]:data||[];
    el("vingerLijst").innerHTML=l.length?`<div class="lijst">${l.map(p=>`<div class="rij twee"><div><b>${esc(p.friendly_name||"Toestel")}</b><small>Ingesteld op ${datumNL(p.created_at)}${p.last_used_at?", laatst gebruikt op "+datumNL(p.last_used_at):""}</small></div><button type="button" class="link" data-p="${esc(p.id)}">Verwijderen</button></div>`).join("")}</div>`:"";
    if(error)meld(el("vingerMsg"),tekst(error));
  }
  el("vingerKnop").onclick=login;
  el("vingerNieuw").onclick=async()=>{if(await stelIn(el("vingerNieuw"),el("vingerMsg"))){await lijst();meld(el("vingerMsg"),"Gelukt. De volgende keer kun je zo inloggen.",true)}};
  el("vingerLijst").onclick=async e=>{
    const id=e.target.dataset.p;if(!id||!confirm("Dit toestel verwijderen? Je kunt er dan niet meer mee inloggen met je vingerafdruk of gezicht."))return;
    e.target.disabled=true;
    const {error}=await sb.auth.passkey.delete({passkeyId:id});
    if(error){e.target.disabled=false;return meld(el("vingerMsg"),tekst(error))}
    try{localStorage.removeItem(SLEUTEL)}catch(x){}
    await lijst();meld(el("vingerMsg"),"Verwijderd.",true);
  };
  el("vingerKaart").onclick=async e=>{
    const k=e.target.closest("[data-v]");if(!k)return;
    if(k.dataset.v==="nee"){zet("nee");el("vingerKaart").hidden=true;return}
    if(await stelIn(k,el("kaartMsg"))){el("kaartTekst").textContent="Gelukt. De volgende keer kun je zo inloggen.";el("kaartKnoppen").hidden=true;el("kaartMsg").textContent=""}
  };
  return{
    async login(aan){el("vingerLogin").hidden=!aan||!(await kan)},
    async home(){el("vingerKaart").hidden=!!lees()&&!el("kaartKnoppen").hidden||!(await kan)},
    async profiel(){const k=await kan;el("vingerNieuw").hidden=!k;el("vingerNiet").hidden=k;lijst()},
    wis(){el("vingerLijst").innerHTML="";el("vingerMsg").textContent=el("kaartMsg").textContent="";el("vingerKaart").hidden=true}
  };
})();
