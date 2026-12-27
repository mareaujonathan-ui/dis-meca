// Relie Dis Méca à l'IA choisie. Aucun serveur intermédiaire : le téléphone parle directement au fournisseur.
// Chaque fournisseur a : aide (page des clés), modeles() et envoyer(). Pour en ajouter un, copier un bloc.
window.IA=(()=>{
const lire=(k,d)=>{try{return JSON.parse(localStorage.getItem('dm-'+k))??d}catch{return d}},ecrire=(k,v)=>localStorage.setItem('dm-'+k,JSON.stringify(v));
let reg=lire('ia',{choix:'claude',f:{}});
const conf=n=>reg.f[n]||(reg.f[n]={cle:'',modele:'',url:''});
const appel=async(url,o)=>{
  let r;try{r=await fetch(url,o)}catch(e){if(e.name==='AbortError')throw e;throw{code:navigator.onLine?'bloque':'reseau'}}
  const j=await r.json().catch(()=>({}));
  if(!r.ok)throw{code:r.status===401||r.status===403?'cle':r.status===402?'credit':r.status===429?'limite':r.status===404?'modele':'erreur',detail:String(j.error?.message||j.message||r.status).slice(0,200)};
  return j};
const poste=(url,h,b,signal)=>appel(url,{method:'POST',headers:{'content-type':'application/json',...h},body:JSON.stringify(b),signal});
const b64=b=>new Promise((ok,non)=>{const f=new FileReader();f.onload=()=>ok(f.result.split(',')[1]);f.onerror=non;f.readAsDataURL(b)});
const src=a=>[...new Map(a.filter(x=>/^https?:/.test(x?.url||'')).map(x=>[x.url,{url:x.url,title:x.title||x.url}])).values()];
const bearer=c=>c.cle?{authorization:'Bearer '+c.cle}:{};
// Format « chat/completions », commun à OpenRouter, Mistral et aux serveurs compatibles
const chat=(base,web)=>async(c,d)=>{
  const u=base||c.url.replace(/\/+$/,'');
  const j=await poste(u+'/chat/completions',bearer(c),{model:c.modele,max_tokens:4000,messages:[{role:'user',content:d.images.length?[{type:'text',text:d.texte},...d.images.map(i=>({type:'image_url',image_url:{url:'data:image/jpeg;base64,'+i}}))]:d.texte}],...(d.web&&web?{plugins:[{id:'web',max_results:5}]}:{})},d.signal);
  const m=j.choices?.[0]?.message||{};
  return{text:Array.isArray(m.content)?m.content.map(x=>x.text||'').join(''):m.content||'',sources:src((m.annotations||[]).map(a=>a.url_citation))}};
const F={
 // Sans clé : la question part dans l'appli d'IA déjà installée (Partager), la réponse revient par copier-coller
 abo:{nom:'Mon abonnement, sans clé (Claude, ChatGPT, Gemini…)',court:'Mon abonnement',web:true,direct:true,modeles:async()=>[''],
  envoyer:(c,d)=>window.relais({texte:d.texte+(d.web?'\nCherche sur le web avant de répondre et cite tes sources.':'')+'\nRéponds en texte simple, dans ce format, sans rien ajouter avant ni après.',images:d.images,signal:d.signal}).then(text=>({text,sources:[]}))},
 claude:{nom:'Claude',web:true,aide:'https://platform.claude.com/settings/keys',prefere:/sonnet/,debut:'sk-ant-',
  h:c=>({'x-api-key':c.cle,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'}),
  modeles:async c=>(await appel('https://api.anthropic.com/v1/models?limit=100',{headers:F.claude.h(c)})).data.map(m=>m.id),
  envoyer:async(c,d)=>{
    const messages=[{role:'user',content:[...d.images.map(i=>({type:'image',source:{type:'base64',media_type:'image/jpeg',data:i}})),{type:'text',text:d.texte}]}];
    let text='',s=[];
    for(let n=0;n<4;n++){
      const j=await poste('https://api.anthropic.com/v1/messages',F.claude.h(c),{model:c.modele,max_tokens:4000,messages,...(d.web?{tools:[{type:'web_search_20250305',name:'web_search',max_uses:4,blocked_domains:['caradisiac.com','forum-auto.caradisiac.com','commentcamarche.net','youtube.com','reddit.com','facebook.com','oscaro.com','mister-auto.com','autodoc.fr','autodoc.co.uk','quora.com','fiches-auto.fr']}]}:{})},d.signal);
      for(const b of j.content||[]){if(b.type==='text'){text+=b.text;s.push(...(b.citations||[]))}if(b.type==='web_search_tool_result'){text='';if(Array.isArray(b.content))s.push(...b.content)}}
      if(j.stop_reason!=='pause_turn')break;messages.push({role:'assistant',content:j.content})}
    return{text,sources:src(s)}}},
 gemini:{nom:'Gemini (Google)',web:true,aide:'https://aistudio.google.com/apikey',prefere:/^gemini-[\d.]+-flash$/,
  modeles:async c=>(await appel('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200',{headers:{'x-goog-api-key':c.cle}})).models.filter(m=>m.supportedGenerationMethods?.includes('generateContent')).map(m=>m.name.replace('models/','')),
  envoyer:async(c,d)=>{
    const j=await poste(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(c.modele)}:generateContent`,{'x-goog-api-key':c.cle},{contents:[{role:'user',parts:[...d.images.map(i=>({inline_data:{mime_type:'image/jpeg',data:i}})),{text:d.texte}]}],...(d.web?{tools:[{google_search:{}}]}:{})},d.signal);
    const a=j.candidates?.[0]||{};
    return{text:(a.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join(''),sources:src((a.groundingMetadata?.groundingChunks||[]).map(g=>({url:g.web?.uri,title:g.web?.title})))}}},
 openrouter:{nom:'ChatGPT, Mistral et autres (OpenRouter)',web:true,aide:'https://openrouter.ai/settings/keys',prefere:/^openai\/gpt-[\d.]+$/,debut:'sk-or-',
  modeles:async()=>(await appel('https://openrouter.ai/api/v1/models',{})).data.map(m=>m.id),envoyer:chat('https://openrouter.ai/api/v1',true)},
 autre:{nom:'Autre serveur compatible',web:false,url:true,sansCle:true,
  modeles:async c=>(await appel(c.url.replace(/\/+$/,'')+'/models',{headers:bearer(c)})).data.map(m=>m.id),envoyer:chat('',false)}};
const MSG={forme:'Ceci ne ressemble pas à une clé. Touchez « Créer une clé », copiez-la en entier, puis collez-la ici.',cle:'Clé refusée. Vérifiez-la dans « Mon IA ».',credit:'Plus de crédit chez votre fournisseur d\'IA.',limite:'Limite atteinte chez votre fournisseur. Réessayez dans un moment.',modele:'Ce modèle n\'existe plus. Rechargez la liste dans « Mon IA ».',bloque:'Ce service refuse les appels depuis une page web, ou le réseau est coupé.',reseau:'Pas de réseau.',vide:'Choisissez votre IA et collez sa clé dans « Mon IA ».'};
const cleOk=(n,k)=>{const f=F[n];return f.direct?true:k?f.sansCle||(k.length>=30&&!/\s/.test(k)&&(!f.debut||k.startsWith(f.debut))):!!f.sansCle};
// Efface ce qui aurait été enregistré par erreur avec une ancienne version
for(const n in reg.f)if(F[n]&&reg.f[n].cle&&!cleOk(n,reg.f[n].cle)){reg.f[n].cle='';ecrire('ia',reg)}
if(!F[reg.choix]||(F[reg.choix].debut&&!conf(reg.choix).cle))reg.choix='abo';
const pret=()=>{const f=F[reg.choix],c=conf(reg.choix);return!!(f&&f.direct)||!!(f&&(f.sansCle||c.cle)&&c.modele&&(!f.url||c.url))};
async function sample(texte,o={}){
  if(!pret())throw{code:'vide'};
  const f=F[reg.choix],images=await Promise.all((o.images||[]).map(b64));
  const r=await f.envoyer(conf(reg.choix),{texte,images,web:!!o.webSearch&&f.web,signal:o.signal});
  if(!r.text?.trim())throw{code:'erreur',detail:'réponse vide'};
  return r}
sample.limits=async()=>({images:true,webSearch:!!F[reg.choix]?.web});
sample.json=async(t,o)=>{const x=(await sample(t,o)).text,i=x.indexOf('['),j=x.lastIndexOf(']');return JSON.parse(x.slice(i,j+1))};
return{F,cleOk,conf,pret,sample,choix:()=>reg.choix,nom:()=>F[reg.choix].court||F[reg.choix].nom,message:e=>MSG[e?.code]||'Pas de réponse'+(e?.detail?' : '+e.detail:'. Réessayez.'),
 choisir:n=>{reg.choix=n;ecrire('ia',reg)},noter:(n,v)=>{Object.assign(conf(n),v);ecrire('ia',reg)},
 charger:async n=>{const c=conf(n),l=(await F[n].modeles(c)).sort();if(!l.includes(c.modele)){c.modele=l.filter(m=>F[n].prefere?.test(m)).pop()||l[0]||'';ecrire('ia',reg)}return l}}})();
