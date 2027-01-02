const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),id=()=>crypto.randomUUID();
function days(n){let d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
let state={bands:[],events:[],lastSync:null},startupError="";
const posterColors=new Map(),posterImages=new Map(),posterThemes=new Map(),birkaBackground="pressmaterial-auto/birkajpg.jpg";
try{const saved=localStorage.getItem("sdm-file-v1")||localStorage.getItem("sdm-v1");if(saved){const previous=JSON.parse(saved);if(!Array.isArray(previous.bands))throw Error("Sparade bandprofiler har felaktigt format.");state.bands=previous.bands}if(!globalThis.DANSPROGRAM)throw Error("Den inbyggda spelplanen saknas. Kör npm run generate:events.");mergeRows(state,validateRows(globalThis.DANSPROGRAM),globalThis.DANSPROGRAM.bands)}catch(e){console.error(e);state.events=[];startupError="Kunde inte läsa spelplanen: "+e.message}
const pressBands=globalThis.PRESSMATERIAL?.bands,simonBands=globalThis.SIMONPHOTOS?.bands,sourceInfo=globalThis.SOURCEINFO,pressError=pressBands&&typeof pressBands==="object"?"":"Pressmaterialet kunde inte läsas. Kör npm run generate:press.",sourceError=sourceInfo&&sourceInfo.events&&Array.isArray(sourceInfo.events.pages)&&Array.isArray(sourceInfo.pressImages)&&Array.isArray(sourceInfo.simonPhotos)?"":"Källförteckningen kunde inte läsas. Kör npm run generate:sources.";
function bandKey(name){return String(name??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"")}
function bandWithPress(b,name=b?.name){if(!b&&!name)return b;const bandName=b?.name||name,material=pressBands?.[bandName.toLowerCase()];return {...(b||{name:bandName}),photo:b?.photo||material?.photo,photoLabel:b?.photo?null:material?.photoLabel,photoCredit:b?.photo?null:material?.photoCredit,photos:material?.photos||[],logo:b?.logo||material?.logo,logos:material?.logos||[],simonPhoto:simonBands?.[bandKey(bandName)]}}
function eventBand(name){return bandWithPress(state.bands.find(b=>b.name.toLowerCase()===name.toLowerCase()),name)}
let page="overview",adminToken="",connected=false,filters={q:"",band:"all",status:"upcoming",format:"Affisch 4:5"}, archive=[],serverInfo={},revision=null,listPage=0;
let eventsView="events",selectedVenueKey="",venueSearch="";
const titleMap={overview:"Översikt",events:"Spelningar",bands:"Bandprofiler",promohub:"PromoHub",archive:"Bildarkiv",contact:"Kundportal"};
function toast(t){$("#toast").textContent=t;$("#toast").style.display="block";clearTimeout(toast.timer);toast.timer=setTimeout(()=>$("#toast").style.display="none",4500)}
async function api(action,body){const r=await fetch("/api/"+action,{method:body===undefined?"GET":"POST",headers:{"Authorization":"Bearer "+adminToken,"Content-Type":"application/json"},...(body===undefined?{}:{body:JSON.stringify(body)})});let j;try{j=await r.json()}catch{throw Error("Serverfunktionerna är inte tillgängliga i den här förhandsvisningen.")}if(!r.ok)throw Error(j.error||"Serverfel");return j}
async function persist(){try{localStorage.setItem("sdm-file-v1",JSON.stringify({bands:state.bands}));return true}catch(e){toast("Kunde inte spara: "+e.message);return false}}
function syncNavigation(){document.querySelectorAll("#nav [data-page]").forEach(b=>{const active=page==="events"?b.dataset.page==="events"&&(b.dataset.eventsView==="organizers"?eventsView==="organizers":!b.dataset.eventsView&&eventsView==="events"):b.dataset.page===page&&!b.dataset.eventsView;b.classList.toggle("active",active);if(active)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")})}
function navigate(p,view="events"){page=p;if(p==="events")eventsView=view;listPage=0;$("#crumb").textContent=p==="events"&&eventsView==="organizers"?"Arrangörer":titleMap[p];syncNavigation();$(".sidebar").classList.remove("open");render()}
$("#nav").onclick=e=>{const b=e.target.closest("[data-page]");if(b)navigate(b.dataset.page,b.dataset.eventsView||"events")};$("#mobileMenu").onclick=()=>$(".sidebar").classList.toggle("open");
function head(t,d,button=""){return '<div class="pageHead"><div><h1>'+t+'</h1><p>'+d+'</p></div>'+button+'</div>'}
function sourceLink(url,label){if(typeof url!=="string"||!url)return "";try{const parsed=new URL(url);if(parsed.protocol!=="http:"&&parsed.protocol!=="https:")return "";return '<a href="'+esc(parsed.href)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>'}catch{return ""}}
function contactMail(subject,body){return "mailto:dansmedian@gmail.com?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body.replace(/\n/g,"\r\n"))}
function photoCreditLinks(credit){const share=credit.id==="CC-BY-SA-4.0",license=credit.id==="PERMISSION"?"":sourceLink(share?"https://creativecommons.org/licenses/by-sa/4.0/":"https://creativecommons.org/licenses/by/2.0/",share?"CC BY-SA 4.0":"CC BY 2.0");return ['Foto: '+esc(credit.author),esc(credit.changes),sourceLink(credit.source,"Bildkälla"),license,share?"Bearbetningar delas under samma licens":""].filter(Boolean).join(" · ")}
function sourceLabel(url){try{const parsed=new URL(url);return parsed.hostname.replace(/^www\./,"")+parsed.pathname}catch{return "Extern källsida"}}
function sourcePanel(){
  if(sourceError)return '<section class="panel sourceCard"><h2>Kontakt &amp; källor</h2><p role="alert">'+esc(sourceError)+'</p></section>';
  const events=sourceInfo.events,press=sourceInfo.pressImages,simon=sourceInfo.simonPhotos;
  const eventPages=events.pages.map(url=>'<li>'+sourceLink(url,sourceLabel(url))+'</li>').join("");
  const pressRecords=press.map(item=>{const links=[sourceLink(item.sourcePage,"Källsida"),item.downloadUrl&&item.downloadUrl!==item.sourcePage?sourceLink(item.downloadUrl,"Bildfil"):""].filter(Boolean);return '<li class="sourceRecord"><strong>'+esc(item.band)+' · '+esc(item.kind)+'</strong><span>'+esc(item.filename)+'</span><small>'+(item.credit?photoCreditLinks(item.credit):links.length?links.join(" · "):item.origin?esc(item.origin):"Ingen webbadress angiven i källförteckningen.")+'</small></li>'}).join("");
  const simonRecords=simon.map(item=>'<li class="sourceRecord"><strong>'+esc(item.band)+' · Simons gruppbild</strong><span>Bandfoton/Simonsdansmedia/'+esc(item.filename)+'</span></li>').join("");
  const retrieved=events.retrievedOn?" Hämtad som ögonblicksbild "+esc(events.retrievedOn)+".":"";
  return '<section class="panel sourceCard"><h2>Kontakt &amp; källor</h2><p>Här finns källorna till spelprogrammet och bilderna som används på sidan. Egna uppladdade filer visas inte i listan eftersom de kommer från användarens egna bildval.</p><div class="sourceGroup"><h3>Spelningsinformation</h3><p>'+esc(events.count.toLocaleString("sv-SE"))+' spelningar för '+esc(events.year)+' Det är en ögonblicksbild och sidan uppdateras inte automatiskt.</p>'+sourceLink(events.url,"Spelprogrammets källsida ↗")+'<details class="sourceDetails"><summary>Visa alla '+events.pages.length+' källsidor för spelningarna</summary><ul class="sourceRecords">'+eventPages+'</ul></details></div><div class="sourceGroup"><h3>Bandbilder och logotyper</h3><p>'+press.length+' valda bandbilder och logotyper. Länkarna går till källsidor och, när sådan finns, den ursprungliga bildfilen. Kontrollera alltid användningsvillkor och fotografkreditering.</p><details class="sourceDetails"><summary>Visa källor för alla '+press.length+' bandbilder och logotyper</summary><ul class="sourceRecords">'+pressRecords+'</ul></details></div><div class="sourceGroup"><h3>Simons gruppbilder</h3><p>'+simon.length+' gruppbilder från Simons DansMedias bildmapp. Filnamnen nedan visar var respektive bild finns i källmaterialet.</p><details class="sourceDetails"><summary>Visa alla '+simon.length+' gruppbilder</summary><ul class="sourceRecords">'+simonRecords+'</ul></details></div><div class="sourceGroup"><h3>Övrigt</h3><p>Sidans varumärke är SimonsDansStudio. Affischerna sätts ihop i webbläsaren av SimonsDansStudio. Egna bandbilder och logotyper hämtas från filerna som användaren väljer; det privata bildarkivet är inte aktivt i den här versionen.</p></div></section>';
}
function button(label,act,cls="gold"){return '<button class="'+cls+'" data-act="'+act+'">'+label+'</button>'}
function stat(label,value,note,icon){return '<div class="stat"><div class="top">'+label+'<span>'+icon+'</span></div><b>'+value+'</b><small>'+note+'</small></div>'}
function posterBand(e){return e.bands?e.bands.map(eventBand):eventBand(e.band)}
function doubleDanceEvent(group){const bands=group.events.map(e=>e.band);return {...group,id:"double_"+group.events.map(e=>e.id).sort().join("_"),band:bands.join(" + "),bands}}
function eventForPoster(id){return state.events.find(e=>e.id===id)||(()=>{const group=findDoubleDances(state.events).find(g=>doubleDanceEvent(g).id===id);return group?doubleDanceEvent(group):null})()}
function eventPosters(e){const band=posterBand(e),designs=STYLES.filter((s,i)=>i!==3|| (Array.isArray(band)?band.some(b=>b?.simonPhoto):band?.simonPhoto)).map(s=>{const index=STYLES.indexOf(s);return '<div class="poster"><button type="button" class="canvasWrap" data-act="editPoster:'+e.id+':'+index+'" aria-label="Ändra bakgrund för '+esc(s.name)+' – '+esc(e.band)+'"><canvas id="c-'+e.id+'-'+index+'"></canvas><span class="posterEditHint">Ändra bakgrund</span></button><div class="posterfoot"><div><strong>'+s.name+'</strong><small>'+s.desc+'</small></div><button data-act="download:'+e.id+':'+index+'" title="Ladda ned PNG">↓ PNG</button></div></div>'}).join(""),facebook='<div class="poster facebookPoster"><button type="button" class="canvasWrap" data-act="editPoster:'+esc(e.id)+':facebook" aria-label="Ändra bakgrund för Facebook – '+esc(e.band)+'"><canvas id="facebook-'+esc(e.id)+'" data-event-id="'+esc(e.id)+'" aria-label="Liggande Facebook-bild för '+esc(e.band)+'"></canvas><span class="posterEditHint">Ändra bakgrund</span></button><div class="posterfoot"><div><strong>Facebook</strong><small>Liggande · 1200 × 630</small></div><button data-act="downloadFacebook:'+esc(e.id)+'" title="Ladda ned Facebook-bild">↓ PNG</button></div></div>';return '<div class="posters">'+designs+facebook+'</div>'}
function doubleDanceCard(group){const e=doubleDanceEvent(group),d=new Date(group.date+"T12:00:00");return '<article class="event doubleDance"><div class="eventhead"><div class="eventtitle"><div class="dateTile"><b>'+d.getDate()+'</b><small>'+d.toLocaleDateString("sv-SE",{month:"short"})+'</small></div><div><h3>'+esc(e.band)+'</h3><p>'+esc(group.venue)+(group.city?" · "+esc(group.city):"")+(group.time?" · "+esc(group.time):"")+'</p><p>'+esc(posterDate(group.date))+'</p></div></div><div class="eventActions"><span class="pill">Nonstop · 2 band</span></div></div>'+eventPosters(e)+'</article>'}
function renderDoubles(c){const groups=findDoubleDances(state.events).filter(group=>{const q=filters.q.toLowerCase();return (!q||[group.venue,group.city,group.date,group.time,...group.events.map(e=>e.band)].join(" ").toLowerCase().includes(q))&&(filters.band==="all"||group.events.some(e=>e.band.toLowerCase()===filters.band.toLowerCase()))&&(filters.status==="all"||filters.status==="upcoming"&&group.date>=days(0)||filters.status==="past"&&group.date<days(0))});const pageSize=6;listPage=Math.min(listPage,Math.max(0,Math.ceil(groups.length/pageSize)-1));const visible=groups.slice(listPage*pageSize,(listPage+1)*pageSize);c.innerHTML=head("Dubbeldanser","En gemensam affisch med båda banden för varje nonstopkväll.")+'<div class="sectionHead"><h2>Nonstop</h2><span class="muted">'+groups.length+' dubbeldanser</span></div><div class="filters"><input id="search" placeholder="Sök band, dansställe, ort..." value="'+esc(filters.q)+'"><select id="bandFilter"><option value="all">Alla dansband</option>'+[...new Set(state.events.map(e=>e.band))].sort((a,b)=>a.localeCompare(b,"sv")).map(b=>'<option value="'+esc(b)+'" '+(filters.band===b?"selected":"")+'>'+esc(b)+'</option>').join("")+'</select><select id="statusFilter">'+[["upcoming","Kommande"],["all","Alla"],["past","Passerade"]].map(([v,l])=>'<option value="'+v+'" '+(filters.status===v?"selected":"")+'>'+l+'</option>').join("")+'</select><select id="formatFilter">'+Object.keys(FORMATS).map(v=>'<option '+(filters.format===v?"selected":"")+'>'+v+'</option>').join("")+'</select></div><div class="cards">'+(groups.length?visible.map(doubleDanceCard).join(""):'<div class="empty">Inga dubbeldanser matchar filtret.</div>')+'</div>'+(groups.length>pageSize?'<div class="sectionHead">'+button("Föregående","prev","outline")+'<span class="muted">Sida '+(listPage+1)+' av '+Math.ceil(groups.length/pageSize)+'</span>'+button("Nästa","next","outline")+'</div>':"");$("#search").oninput=e=>{filters.q=e.target.value;listPage=0;const pos=e.target.selectionStart;render();$("#search").focus();$("#search").setSelectionRange(pos,pos)};$("#bandFilter").onchange=e=>{filters.band=e.target.value;listPage=0;render()};$("#statusFilter").onchange=e=>{filters.status=e.target.value;listPage=0;render()};$("#formatFilter").onchange=e=>{filters.format=e.target.value;render()};for(const group of visible){const e=doubleDanceEvent(group),band=posterBand(e);STYLES.forEach((s,i)=>{if(i===3&&!band.some(b=>b?.simonPhoto))return;renderPoster(document.getElementById("c-"+e.id+"-"+i),e,band,i,filters.format,posterColors.get(e.id+":"+i),1,posterImages.get(e.id+":"+i),posterThemes.get(e.id+":"+i)).catch(error=>{console.error(error);toast(error.message)})})}}
function render(){const c=$("#content");if(page==="promohub"){c.innerHTML='<div class="promohub-shell"><iframe src="/promohub/index.html" title="PromoHub designstudio" loading="lazy"></iframe></div>';return}if(page==="overview"||page==="events"){const active=state.events.filter(e=>e.status!=="cancelled"&&e.date>=days(0));const all=state.events.filter(e=>{const q=filters.q.toLowerCase();return (!q||[e.band,e.venue,e.city,e.date].join(" ").toLowerCase().includes(q))&&(filters.band==="all"||e.band.toLowerCase()===filters.band.toLowerCase())&&(filters.status==="all"||filters.status==="cancelled"&&e.status==="cancelled"||filters.status==="upcoming"&&e.date>=days(0)&&e.status!=="cancelled"||filters.status==="past"&&e.date<days(0)&&e.status!=="cancelled")}).sort((a,b)=>a.date.localeCompare(b.date));
const pageSize=6;listPage=Math.min(listPage,Math.max(0,Math.ceil(all.length/pageSize)-1));const visible=all.slice(listPage*pageSize,(listPage+1)*pageSize);c.innerHTML=head(page==="overview"?"Din marknadsföring, klar.":"Spelningar",page==="overview"?"Kommande danskvällar och färdiga reklambilder på ett ställe.":"Spelningar och tre grunddesigner, med en extra Simon-variant för band med gruppbild.")+(page==="overview"?'<div class="stats">'+stat("Kommande danser",active.length,"Aktiva spelningar","▤")+stat("Reklamdesigner",active.length*3,"Tre designer + Facebook och Simon-bild där den finns","▧")+stat("Dansband",state.bands.length,"Registrerade profiler","♬")+'</div>':"")+'<div class="sectionHead"><h2>Reklambilder</h2><span class="muted">'+all.length+' spelningar</span></div><div class="filters"><input id="search" placeholder="Sök dansband, dansställe, ort..." value="'+esc(filters.q)+'"><select id="bandFilter"><option value="all">Alla dansband</option>'+[...new Set([...state.bands.map(b=>b.name),...state.events.map(e=>e.band)])].sort((a,b)=>a.localeCompare(b,"sv")).map(b=>'<option '+(filters.band===b?"selected":"")+'>'+esc(b)+'</option>').join("")+'</select><select id="statusFilter">'+[["upcoming","Kommande"],["all","Alla"],["past","Passerade"],["cancelled","Inställda"]].map(([v,l])=>'<option value="'+v+'" '+(filters.status===v?"selected":"")+'>'+l+'</option>').join("")+'</select><select id="formatFilter">'+Object.keys(FORMATS).map(v=>'<option '+(filters.format===v?"selected":"")+'>'+v+'</option>').join("")+'</select></div><div class="cards" id="cards">'+(all.length?visible.map(eventCard).join(""):'<div class="empty">Inga spelningar matchar filtret.</div>')+'</div>'+(all.length>pageSize?'<div class="sectionHead">'+button('Föregående','prev','outline')+'<span class="muted">Sida '+(listPage+1)+' av '+Math.ceil(all.length/pageSize)+'</span>'+button('Nästa','next','outline')+'</div>':'');
$("#search").oninput=e=>{filters.q=e.target.value;listPage=0;const pos=e.target.selectionStart;render();$("#search").focus();$("#search").setSelectionRange(pos,pos)};$("#bandFilter").onchange=e=>{filters.band=e.target.value;listPage=0;render()};$("#statusFilter").onchange=e=>{filters.status=e.target.value;render()};$("#formatFilter").onchange=e=>{filters.format=e.target.value;render()};bindEventPosters(c,visible)}
else if(page==="bands"){c.innerHTML=head("Bandprofiler","Se spelningar per band och lägg till godkända bandbilder, logotyper och profilfärger.",button("+ Ny bandprofil","newBand"))+scheduleGenerator()+'<div class="bandgrid">'+[...state.bands].sort((a,b)=>a.name.localeCompare(b.name,"sv")).map(b=>{const media=bandWithPress(b),image=media.photo||media.simonPhoto||media.logo;return '<article class="bandcard"><div class="bandphoto">'+(image?'<img alt="'+esc(media.photoLabel||b.name)+'" src="'+esc(image)+'">':esc(b.name))+'</div><div class="bandbody"><h3>'+esc(b.name)+'</h3><p>'+(b.photo?"Originalbild ansluten":media.photo?"Bandbild ansluten":media.simonPhoto?"Simons gruppbild tillgänglig":media.logo?"Logotyp tillgänglig":"Ingen bandbild tillgänglig")+' · '+state.events.filter(e=>e.band.toLowerCase()===b.name.toLowerCase()).length+' spelningar</p>'+(media.photoLabel?'<p>'+esc(media.photoLabel)+'</p>':"")+(media.photoCredit?'<p>'+photoCreditLinks(media.photoCredit)+'</p>':"")+'<div class="fieldrow">'+button("Visa spelningar","bandEvents:"+b.id,"outline")+'</div></div></article>'}).join("")+'</div>'}
else if(page==="archive"){c.innerHTML=head("Bildarkiv","Använd originalbilder utan att ändra ansikten eller retuschera material.")+'<div class="panel"><h2>SDM:s privata bildarkiv</h2><p>'+(connected?"Hämta bilder från den konfigurerade privata Supabase-bucketen och välj ett original till en bandprofil.":"Det privata bildarkivet är inte tillgängligt i den här versionen. Du kan ladda upp en egen bild direkt i en bandprofil.")+'</p>'+(connected?'<div class="fieldrow"><label>Sökväg i bildarkivet<input id="archivePrefix" placeholder="Exempel: Sounders/"></label>'+button("Hämta arkiv","listArchive")+'</div>':"")+'</div><div class="bandgrid">'+archive.map((x,i)=>'<div class="bandcard"><img class="archiveImg" src="'+esc(x.url)+'" alt="'+esc(x.path)+'"><div class="bandbody"><p>'+esc(x.path)+'</p>'+button("Använd i profil","pickArchive:"+i,"outline")+'</div></div>').join("")+'</div>'}
else if(page==="contact"){c.innerHTML=head("Kundportal","Här kan du kontakta mig, dela dina idéer eller fråga om en personlig design.")+'<div class="contactIntro"><p>Har du en fråga, ett förslag eller en idé till något alldeles eget? Jag hjälper dig gärna!</p><p>Vänliga hälsningar, Simon</p></div><div class="portalGrid"><section class="panel portalCard"><span class="contactIcon" aria-hidden="true">✉</span><h2>Kontakta mig</h2><p>Fråga om sidan, berätta om ett problem eller tipsa om en spelning som saknas.</p><a class="outline" href="'+esc(contactMail("Fråga om SimonsDansStudio","Hej Simon!\n\nJag vill kontakta dig om:\n\n"))+'">Skriv till mig →</a></section><section class="panel portalCard"><span class="contactIcon" aria-hidden="true">✦</span><h2>Lämna förslag</h2><p>Har du en idé som skulle göra SimonsDansStudio ännu bättre? Jag vill gärna höra den.</p><button type="button" class="outline" data-request-type="suggestion" aria-controls="customerRequest">Dela ditt förslag →</button></section><section class="panel portalCard"><span class="contactIcon" aria-hidden="true">✎</span><h2>Specialdesign</h2><p>Vill du ha en personlig affisch eller annan design? Berätta om din idé så kan vi prata vidare.</p><button type="button" class="gold" data-request-type="design" aria-controls="customerRequest">Fråga om specialdesign →</button></section></div><section id="customerRequest" class="panel customerRequest" hidden><h2 id="requestTitle"></h2><p id="requestIntro"></p><form id="customerRequestForm"><div class="requestFields"><label>Namn <input name="name" maxlength="80" autocomplete="name" required></label><label>E-post <input name="email" type="email" maxlength="254" autocomplete="email" required></label><label class="designField" hidden>Band eller företag (valfritt)<input name="organization" maxlength="100"></label><label class="designField" hidden>Önskad tid (valfritt)<input name="deadline" maxlength="80" placeholder="Till exempel maj 2027"></label><label class="requestMessage"><span id="requestMessageLabel"></span><textarea name="message" maxlength="1000" rows="5" required></textarea></label></div><p class="requestPrivacy">Uppgifterna skickas till Simons privata Discord-kanal så att han kan svara dig via e-post. Skicka inte känsliga personuppgifter.</p><button type="submit" class="gold">Skicka meddelande</button><p id="requestStatus" role="status" aria-live="polite"></p></form></section><p class="portalMailNote">För vanliga frågor öppnas din e-postapp. Förslag och designförfrågningar skickas via formuläret.</p><div class="contactGrid"><section class="panel contactCard"><span class="contactIcon" aria-hidden="true">✉</span><h2>Kontaktuppgifter</h2><div class="contactRow"><strong>E-post</strong><a href="mailto:dansmedian@gmail.com">dansmedian@gmail.com</a></div><div class="contactRow"><strong>Telefon</strong><a href="tel:+46700984595">070 0984595</a></div></section><section class="panel contactCard"><span class="contactIcon" aria-hidden="true">↗</span><h2>Simons DansMedia</h2><p>Läs mer på webbplatsen.</p><a class="gold" href="https://simonsdansmedia.com/" target="_blank" rel="noopener noreferrer">Simonsdansmedia.com ↗</a></section></div>'+sourcePanel();setupCustomerRequest(c)}
if(page==="overview"){c.querySelector(".stats").insertAdjacentHTML("afterend",scheduleGenerator()+'<section class="panel missingBand"><div><h2>Saknas ditt band eller ert pressmaterial?</h2><p>Hör gärna av dig om du vill lägga till eller uppdatera bandbilder, logotyper eller uppgifter. Skicka gärna med bandnamn och material som får användas.</p></div><button type="button" class="gold">Kontakta oss ✉</button></section>');c.querySelector(".missingBand button").onclick=()=>navigate("contact")}
if(page==="events"){c.querySelector(".pageHead").insertAdjacentHTML("afterend",eventViewTabs("events")+eventSourceNote());bindEventViewTabs(c);bindEventSourceLink(c)}
if(startupError||pressError)c.insertAdjacentHTML("afterbegin",'<div class="notice" role="alert">'+esc([startupError,pressError].filter(Boolean).join(" "))+'</div>');
}
function eventCard(e){const d=new Date(e.date+"T12:00:00"),band=eventBand(e.band),expandable=e.status!=="cancelled";return '<article class="event">'+(expandable?'<details class="eventDisclosure" data-event-id="'+esc(e.id)+'"><summary class="eventhead">':'<div class="eventhead">')+'<div class="eventtitle"><div class="dateTile"><b>'+d.getDate()+'</b><small>'+d.toLocaleDateString("sv-SE",{month:"short"})+'</small></div><div><h3>'+esc(e.band)+'</h3><p>'+esc(e.venue)+(e.city?" · "+esc(e.city):"")+(e.time?" · "+esc(e.time):"")+'</p><p>'+esc(posterDate(e.date,e.end_date))+'</p></div></div><div class="eventActions">'+(e.status!=="cancelled"&&!band?.photo&&!band?.simonPhoto?'<span class="pill warn">Bandfoto saknas</span>':"")+'<span class="pill '+(e.status==="cancelled"?"warn":"")+'">'+(e.status==="cancelled"?"Inställd":(band?.simonPhoto?4:3)+" designer + Facebook")+'</span></div>'+(expandable?'</summary>'+eventPosters(e)+'</details>':'</div>')+'</article>'}
function eventViewTabs(active){return '<div class="eventViewTabs" role="group" aria-label="Spelningar"><button type="button" class="eventViewTab" data-events-view="events" aria-pressed="'+(active==="events")+'">Spelningar</button><button type="button" class="eventViewTab" data-events-view="organizers" aria-pressed="'+(active==="organizers")+'">Arrangörer</button></div>'}
function eventSourceNote(){return '<aside class="overviewSourceNote"><span class="sourceNoteIcon" aria-hidden="true">i</span><div class="sourceNoteContent"><strong>Om spelinformationen</strong><p>Spelinformationen sammanställs utifrån offentliga uppgifter från bland annat bandens egna kanaler, arrangörer och evenemangssidor. Kontrollera alltid aktuella uppgifter hos arrangören.</p><button type="button" class="sourceNoteLink">Se våra källor <span aria-hidden="true">→</span></button></div></aside>'}
function danceCount(count){return count+" "+(count===1?"dans":"danser")}
function bindEventViewTabs(container){container.querySelectorAll("[data-events-view]").forEach(tab=>tab.onclick=()=>navigate("events",tab.dataset.eventsView))}
function bindEventSourceLink(container){container.querySelector(".sourceNoteLink").onclick=()=>{navigate("contact");document.querySelector(".sourceCard").scrollIntoView()}}
function eventVenues(events){
  const venues=new Map();
  for(const event of events){
    const venue=String(event.venue||"").trim(),city=String(event.city||"").trim();
    if(!venue||venue.toLocaleLowerCase("sv-SE")==="dansställe ej angivet")continue;
    const key=[venue,city].map(value=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("sv-SE")).join("\u0000");
    let group=venues.get(key);
    if(!group){group={key,venue,city,events:[]};venues.set(key,group)}
    group.events.push(event);
  }
  return [...venues.values()].sort((a,b)=>a.venue.localeCompare(b.venue,"sv")||a.city.localeCompare(b.city,"sv"));
}
function renderEventPosters(events){
  for(const event of events){
    if(event.status==="cancelled")continue;
    const band=eventBand(event.band);
    STYLES.forEach((style,index)=>{
      if(index===3&&!band?.simonPhoto)return;
      const canvas=document.getElementById("c-"+event.id+"-"+index);
      if(!canvas)return;
      canvas.style.aspectRatio="auto";
      renderPoster(canvas,event,band,index,filters.format,posterColors.get(event.id+":"+index),1,posterImages.get(event.id+":"+index),posterThemes.get(event.id+":"+index)).catch(error=>{console.error(error);toast(error.message)});
    });
    const facebook=document.getElementById("facebook-"+event.id);
    if(facebook){
      facebook.parentElement.parentElement.style.gridColumn="1 / -1";
      facebook.parentElement.parentElement.style.maxWidth="520px";
      facebook.style.aspectRatio="auto";
      renderPoster(facebook,event,band,0,"Facebook",posterColors.get(event.id+":facebook"),1,posterImages.get(event.id+":facebook"),posterThemes.get(event.id+":facebook")).catch(error=>{console.error(error);toast(error.message)});
    }
  }
}
function bindEventPosters(container,events){
  const byId=new Map(events.map(event=>[event.id,event]));
  container.querySelectorAll(".eventDisclosure").forEach(details=>details.addEventListener("toggle",()=>{
    if(!details.open||details.dataset.postersReady)return;
    const event=byId.get(details.dataset.eventId);
    if(!event)return;
    details.dataset.postersReady="true";
    renderEventPosters([event]);
  }));
}
function renderOrganizers(container){
  const groups=eventVenues(state.events),matches=()=>groups.filter(group=>[group.venue,group.city].join(" ").toLocaleLowerCase("sv-SE").includes(venueSearch.trim().toLocaleLowerCase("sv-SE")));
  if(!groups.some(group=>group.key===selectedVenueKey))selectedVenueKey=groups[0]?.key||"";
  let visibleGroups=matches();
  if(venueSearch&&!visibleGroups.some(group=>group.key===selectedVenueKey)){selectedVenueKey=visibleGroups[0]?.key||"";listPage=0}
  const selected=groups.find(group=>group.key===selectedVenueKey),all=selected?[...selected.events].sort((a,b)=>a.date.localeCompare(b.date)):[];
  const placeName=selected?selected.venue+(selected.city?" · "+selected.city:""):"";
  container.innerHTML=head("Spelningar","Välj ett dansställe för att se alla danser där.")+eventViewTabs("organizers")+eventSourceNote()+'<section class="panel venuePanel"><label for="venueSearch">Sök dansställe</label><input id="venueSearch" class="venueSearch" type="search" placeholder="Sök dansställe eller ort..." value="'+esc(venueSearch)+'"><div class="venueTabs" role="group" aria-label="Dansställen">'+(visibleGroups.length?visibleGroups.map(group=>'<button type="button" class="venueTab" data-venue-index="'+groups.indexOf(group)+'" aria-pressed="'+(group.key===selectedVenueKey)+'"><span>'+esc(group.venue)+(group.city?" · "+esc(group.city):"")+'</span><small>'+group.events.length+'</small></button>').join(""):'<p class="venueEmpty">Inga dansställen matchar sökningen.</p>')+'</div></section>'+(selected?'<div class="sectionHead"><h2>'+esc(placeName)+'</h2><span class="muted">'+danceCount(all.length)+'</span></div><div class="cards">'+(all.length?all.map(eventCard).join(""):'<div class="empty">Inga danser hittades på det här stället.</div>')+'</div>':'<div class="empty">Inga kända dansställen finns i spelplanen.</div>');
  bindEventViewTabs(container);bindEventSourceLink(container);
  container.querySelectorAll("[data-venue-index]").forEach(tab=>tab.onclick=()=>{const group=groups[Number(tab.dataset.venueIndex)];if(!group)return;selectedVenueKey=group.key;listPage=0;render()});
  const search=container.querySelector("#venueSearch");
  search.oninput=()=>{const position=search.selectionStart;venueSearch=search.value;render();const next=container.querySelector("#venueSearch");next.focus();next.setSelectionRange(position,position)};
  bindEventPosters(container,all);
}
function modal(title,body,submit,onSave){$("#modalTitle").textContent=title;$("#modalBody").innerHTML=body;$("#submitDialog").textContent=submit;$("#dialogForm").onsubmit=async e=>{e.preventDefault();try{$("#submitDialog").disabled=true;const ok=await onSave(new FormData(e.target));if(ok!==false){$("#dialog").close();render()}}catch(err){toast(err.message)}finally{$("#submitDialog").disabled=false}};$("#dialog").showModal()}
$("#closeDialog").onclick=$("#cancelDialog").onclick=()=>$("#dialog").close();
function setupCustomerRequest(container){
  const section=container.querySelector("#customerRequest"),form=container.querySelector("#customerRequestForm"),status=container.querySelector("#requestStatus"),choices=container.querySelectorAll("[data-request-type]");
  let type="suggestion";
  choices.forEach(choice=>choice.onclick=()=>{
    type=choice.dataset.requestType;
    section.hidden=false;
    container.querySelector("#requestTitle").textContent=type==="design"?"Berätta om din specialdesign":"Dela ditt förslag";
    container.querySelector("#requestIntro").textContent=type==="design"?"Berätta vad du vill skapa, så hör jag av mig.":"Berätta gärna vad du skulle vilja se eller förbättra.";
    container.querySelector("#requestMessageLabel").textContent=type==="design"?"Vad önskar du?":"Ditt förslag";
    container.querySelectorAll(".designField").forEach(field=>field.hidden=type!=="design");
    status.textContent="";
    section.scrollIntoView({block:"start"});
    form.elements.name.focus({preventScroll:true});
  });
  form.onsubmit=async event=>{
    event.preventDefault();
    const data=new FormData(form),submit=form.querySelector('button[type="submit"]');
    const payload={type,name:data.get("name"),email:data.get("email"),message:data.get("message"),organization:type==="design"?data.get("organization"):"",deadline:type==="design"?data.get("deadline"):""};
    submit.disabled=true;choices.forEach(choice=>choice.disabled=true);status.textContent="Skickar meddelandet…";
    try{
      let response;
      try{response=await fetch("/api/customer-request",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)})}
      catch{throw Error("Det gick inte att bekräfta leveransen. Meddelandet kan ha skickats; kontakta oss via e-post om du är osäker.")}
      let result;
      try{result=await response.json()}catch{throw Error("Det gick inte att bekräfta leveransen. Meddelandet kan ha skickats; kontakta oss via e-post om du är osäker.")}
      if(!response.ok)throw Error(result?.error||"Meddelandet kunde inte skickas. Kontakta oss gärna via e-post.");
      if(result?.ok!==true)throw Error("Det gick inte att bekräfta leveransen. Meddelandet kan ha skickats; kontakta oss via e-post om du är osäker.");
      form.reset();status.textContent="Tack! Ditt meddelande har skickats till Simon.";
    }catch(error){status.textContent=error.message}
    finally{submit.disabled=false;choices.forEach(choice=>choice.disabled=false)}
  };
}
function editPoster(e,index){
const facebook=index==="facebook",style=STYLES[facebook?0:index];
if(!e||!style)throw Error("Reklambilden finns inte längre.");
const key=e.id+":"+index,band=posterBand(e),format=facebook?"Facebook":filters.format,styleIndex=facebook?0:index,hasBirka=/\bbirka\b/i.test(e.venue||"");
const savedImage=posterImages.get(key)||null;
let chosenColor=posterColors.get(key)||null,chosenImage=savedImage===birkaBackground?null:savedImage,mode=posterThemes.get(key)||(savedImage?(savedImage===birkaBackground?"birka":"upload"):chosenColor?"color":"original"),fileVersion=0,previewVersion=0,reading=false;
modal("Ändra bakgrund – "+(facebook?"Facebook":style.name),'<div class="posterEditor"><canvas id="posterPreview" aria-label="Förhandsvisning"></canvas><label>Bakgrundstyp<select id="posterBackground"><option value="original">Original</option>'+Object.entries(BACKGROUND_THEMES).map(([value,label])=>'<option value="'+esc(value)+'">'+esc(label)+'</option>').join("")+'<option value="color">Egen färg</option>'+(hasBirka?'<option value="birka">Birka Gotland</option>':"")+'<option value="upload">Egen bild</option></select></label><label>Bakgrundsfärg<input id="posterColor" type="color" value="'+esc(chosenColor||style.background)+'"></label><label>Egen bakgrundsbild<input id="posterImage" type="file" accept="image/png,image/jpeg,image/webp"><small>JPG, PNG eller WebP, max 2 MB. Bilden centreras och beskärs till formatet.</small></label><button type="button" id="resetPosterColor" class="outline">Återställ original</button><p>Valet gäller bara denna bild och försvinner när sidan laddas om.</p></div>',"Använd bakgrund",async()=>{if(reading)throw Error("Vänta tills bilden har lästs in.");if(mode==="upload"&&!chosenImage)throw Error("Välj en egen bakgrundsbild först.");const image=mode==="birka"?birkaBackground:mode==="upload"?chosenImage:null;if(image)await imageLoad(image);if(mode==="color")posterColors.set(key,chosenColor);else posterColors.delete(key);if(image)posterImages.set(key,image);else posterImages.delete(key);if(Object.prototype.hasOwnProperty.call(BACKGROUND_THEMES,mode))posterThemes.set(key,mode);else posterThemes.delete(key);return true});
const input=$("#posterColor"),preview=$("#posterPreview"),select=$("#posterBackground"),file=$("#posterImage");
select.value=mode;
const update=()=>{const version=++previewVersion,temp=document.createElement("canvas"),image=mode==="birka"?birkaBackground:mode==="upload"?chosenImage:null,theme=Object.prototype.hasOwnProperty.call(BACKGROUND_THEMES,mode)?mode:null;renderPoster(temp,e,band,styleIndex,format,mode==="color"?chosenColor:null,1,image,theme).then(()=>{if(version!==previewVersion||document.getElementById("posterPreview")!==preview)return;preview.width=temp.width;preview.height=temp.height;preview.getContext("2d").drawImage(temp,0,0)}).catch(error=>{if(version===previewVersion){console.error(error);toast(error.message)}})};
select.onchange=()=>{fileVersion++;reading=false;mode=select.value;if(mode==="color"&&!chosenColor)chosenColor=input.value;update()};
input.oninput=()=>{fileVersion++;reading=false;chosenColor=input.value;mode=select.value="color";update()};
file.onchange=async()=>{const version=++fileVersion;reading=true;try{const data=await readData(file.files[0]);if(!data)return;await imageLoad(data);if(version!==fileVersion)return;chosenImage=data;mode=select.value="upload";update()}catch(error){if(version===fileVersion){console.error(error);toast(error.message)}}finally{if(version===fileVersion)reading=false}};
$("#resetPosterColor").onclick=()=>{fileVersion++;reading=false;chosenColor=null;chosenImage=null;mode=select.value="original";input.value=style.background;file.value="";update()};
update();
}
function field(name,label,value="",type="text",required=false,readonly=false){return '<label>'+label+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+(required?"required ":"")+(readonly?"readonly":"")+'></label>'}
function readData(file){return new Promise((resolve,reject)=>{if(!file||!file.size)return resolve(null);if(!["image/jpeg","image/png","image/webp"].includes(file.type))return reject(Error("Välj JPG, PNG eller WebP."));if(file.size>2e6)return reject(Error("Välj en bild under 2 MB i denna version."));const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})}
function editBand(b={}){const linked=!!b.name&&state.events.some(e=>e.band.toLowerCase()===b.name.toLowerCase());modal(b.id?"Redigera bandprofil":"Ny bandprofil",'<div class="formgrid">'+field("name","Bandnamn",b.name,"text",true,linked)+field("color","Profilfärg",b.color||"#e5b968","color")+'<label class="full">Originalbild<input name="photo" type="file" accept="image/png,image/jpeg,image/webp"><small>JPG, PNG eller WebP, max 2 MB. Originalets proportioner bevaras.</small></label><label class="full">Logotyp<input name="logo" type="file" accept="image/png,image/jpeg,image/webp"></label></div>',"Spara profil",async f=>{let v={...b,id:b.id||id(),name:String(f.get("name")).trim(),color:f.get("color")};if(linked&&v.name!==b.name)throw Error("Bandnamnet hämtas från spelplanen.");if(state.bands.some(x=>x.id!==v.id&&x.name.toLowerCase()===v.name.toLowerCase()))throw Error("Bandet finns redan.");for(let k of ["photo","logo"]){const data=await readData(f.get(k));if(data){if(connected){const out=await api("upload",{data,path:"autopromo/"+v.id+"/"+k+"-"+id()});v[k+"Path"]=out.path;v[k]=out.url}else v[k]=data}}state.bands=state.bands.filter(x=>x.id!==v.id);state.bands.push(v);return await persist()})}
function notifySiteActivity(type,details={}){if(location.protocol!=="http:"&&location.protocol!=="https:")return;fetch("/api/site-activity",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type,...details}),keepalive:true}).then(response=>{if(!response.ok)throw Error("HTTP "+response.status)}).catch(error=>console.warn("Discord-aktivitetsnotis kunde inte skickas:",error.message))}
function trackLongVisit(){if(location.protocol!=="http:"&&location.protocol!=="https:")return;const key="sdm-visit-notified";try{if(sessionStorage.getItem(key))return}catch(error){console.warn("Besöksnotisen kunde inte kontrolleras i session storage:",error.message)}setTimeout(()=>{try{sessionStorage.setItem(key,"1")}catch(error){console.warn("Besöksnotisen kunde inte sparas i session storage:",error.message)}notifySiteActivity("visit",{page:page==="events"?eventsView==="organizers"?"organizers":"events":page})},10000)}
function download(blob,name,activity={image:"poster"}){const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();notifySiteActivity("download",activity);setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function posterBlob(canvas){return new Promise((resolve,reject)=>{try{canvas.toBlob(blob=>blob?resolve(blob):reject(Error("Kunde inte skapa PNG-bilden.")))}catch(error){if(error.name==="SecurityError")reject(Error(location.protocol==="file:"?"Bilden kan inte exporteras när sidan öppnas direkt från disk. Starta sidan med npm start och öppna http://localhost:3000.":"Bilden kan inte exporteras eftersom en bildkälla inte tillåter det. Ladda upp bilden i bandprofilen eller använd en källa som tillåter CORS."));else reject(error)}})}
function scheduleGenerator(){if(page!=="overview")return"";
const names=[...new Set(state.events.map(event=>event.band))].sort((a,b)=>a.localeCompare(b,"sv")),years=[...new Set(state.events.map(event=>event.date.slice(0,4)))].sort(),first=state.events.map(event=>event.date).sort()[0]||days(0);
return '<section class="panel schedulePanel"><h2>Spelplansaffisch</h2><p>Samla ett bands spelningar på en affisch för en vecka, månad, sommar eller ett helt år.</p><form id="scheduleForm" class="scheduleForm"><label>Band<select id="scheduleBand" required><option value="">Välj band</option>'+names.map(name=>'<option value="'+esc(name)+'">'+esc(name)+'</option>').join("")+'</select></label><label>Period<select id="schedulePeriod"><option value="month">Månad</option><option value="week">Vecka</option><option value="summer">Sommar · juni–augusti</option><option value="year">Hela året</option></select></label><label class="scheduleField" id="scheduleMonthField">Månad<input id="scheduleMonth" type="month" value="'+esc(first.slice(0,7))+'"></label><label class="scheduleField" id="scheduleWeekField" hidden>Datum i veckan<input id="scheduleWeek" type="date" value="'+esc(first)+'"></label><label class="scheduleField" id="scheduleYearField" hidden>År<select id="scheduleYear">'+years.map(year=>'<option value="'+esc(year)+'">'+esc(year)+'</option>').join("")+'</select></label><label>Bild på affischen<select id="scheduleMedia"><option value="auto">Automatiskt</option><option value="photo">Bandbild</option><option value="logo">Logotyp</option></select></label><label class="scheduleField" id="scheduleLogoField" hidden>Välj logotyp<select id="scheduleLogo"></select></label><button class="gold" type="submit">Skapa affisch</button></form><p class="scheduleNote">Inställda spelningar märks ut. Uppgifterna kommer från den inbyggda spelplanen och uppdateras inte automatiskt.</p><div id="scheduleResult" aria-live="polite"></div></section>'
}
function setupScheduleGenerator(){
const form=$("#scheduleForm"),bandInput=$("#scheduleBand"),periodInput=$("#schedulePeriod"),month=$("#scheduleMonth"),week=$("#scheduleWeek"),year=$("#scheduleYear"),media=$("#scheduleMedia"),logo=$("#scheduleLogo"),result=$("#scheduleResult");let version=0;
form.querySelector('button[type="submit"]').insertAdjacentHTML("beforebegin",'<label class="scheduleField" id="schedulePhotoField" hidden>Välj bandbild<select id="schedulePhoto"></select></label>');
const photo=$("#schedulePhoto");
const updateFields=()=>{$("#scheduleMonthField").hidden=periodInput.value!=="month";$("#scheduleWeekField").hidden=periodInput.value!=="week";$("#scheduleYearField").hidden=periodInput.value!=="summer"&&periodInput.value!=="year";$("#scheduleLogoField").hidden=media.value!=="logo"||logo.options.length<2;$("#schedulePhotoField").hidden=media.value!=="photo"||photo.options.length<2};
const updateLogos=()=>{
  logo.replaceChildren();photo.replaceChildren();
  if(!bandInput.value)return;
  const band=eventBand(bandInput.value),variants=band.logos.filter(item=>item.src!==band.logo);
  if(band.logo){const defaultVariant=band.logos.find(item=>item.src===band.logo);logo.add(new Option(defaultVariant?.name||"Egen logotyp",band.logo))}
  for(const item of variants)logo.add(new Option(item.name,item.src));
  if(band.photo&&!band.photos.some(item=>item.src===band.photo))photo.add(new Option("Egen bandbild",band.photo));
  for(const item of band.photos)photo.add(new Option(item.name+(item.photoCredit?.id==="CC-BY-SA-4.0"?" · CC BY-SA 4.0":""),item.src));
  if(band.photo)photo.value=band.photo;
};
form.onchange=event=>{version++;result.replaceChildren();if(event.target===bandInput){const first=state.events.filter(item=>item.band===bandInput.value).map(item=>item.date).sort()[0];if(first){month.value=first.slice(0,7);week.value=first;year.value=first.slice(0,4)}updateLogos()}updateFields()};
form.onsubmit=async event=>{
event.preventDefault();const current=++version,submit=form.querySelector('button[type="submit"]');submit.disabled=true;result.replaceChildren();
try{const type=periodInput.value,value=type==="month"?month.value:type==="week"?week.value:year.value,selection=scheduleEvents(state.events,bandInput.value,type,value);
if(!selection.events.length){result.textContent="Inga spelningar hittades för den valda perioden.";return}
const canvas=document.createElement("canvas");let band=eventBand(bandInput.value);canvas.setAttribute("aria-label","Spelplansaffisch för "+bandInput.value);
if(media.value==="photo"&&photo.value){const selected=band.photos.find(item=>item.src===photo.value);band={...band,photo:photo.value,photoCredit:selected?.photoCredit||null}}
await renderSchedulePoster(canvas,band,selection.range,selection.events,media.value,logo.value||null);
if(current!==version||!form.isConnected)return;
const summary=document.createElement("p");summary.textContent=selection.events.length+" spelningar · "+selection.range.label;
if(band.photoCredit?.id==="CC-BY-SA-4.0"&&media.value!=="logo")summary.textContent+=" · Bearbetningar av bilden ska delas enligt CC BY-SA 4.0. Säkerställ att övrigt material får användas på de villkoren.";
const button=document.createElement("button");button.type="button";button.className="gold";button.textContent="Ladda ned affischen som PNG";
button.onclick=async()=>{button.disabled=true;try{download(await posterBlob(canvas),bandKey(bandInput.value)+"_"+type+"_"+value+".png",{image:"schedule",band:bandInput.value})}catch(error){console.error(error);toast(error.message)}finally{button.disabled=false}};
result.append(summary,canvas,button)
}catch(error){if(current===version){console.error(error);result.textContent=error.message;toast(error.message)}}finally{if(form.isConnected)submit.disabled=false}
};
updateFields()
}
$("#content").onclick=async ev=>{const b=ev.target.closest("[data-act]");if(!b)return;const [act,a,i]=b.dataset.act.split(":");try{switch(act){case "prev":listPage=Math.max(0,listPage-1);render();break;case "next":listPage++;render();break;case "newBand":editBand();break;case "editBand":editBand(state.bands.find(e=>e.id===a));break;case "editPoster":editPoster(eventForPoster(a),i==="facebook"?i:Number(i));break;case "bandEvents":{const band=state.bands.find(x=>x.id===a);if(!band)throw Error("Bandprofilen finns inte längre.");filters.band=band.name;filters.q="";filters.status="all";navigate("events");break}case "download":{const e=eventForPoster(a);if(!e)throw Error("Spelningen finns inte längre.");const canvas=document.createElement("canvas");await renderPoster(canvas,e,posterBand(e),Number(i),filters.format,posterColors.get(e.id+":"+i),3,posterImages.get(e.id+":"+i),posterThemes.get(e.id+":"+i));download(await posterBlob(canvas),e.band+"_"+e.date+"_"+STYLES[i].name+".png",{image:"poster",band:e.band,date:e.date});break}case "listArchive":{if(!connected)throw Error("Bildarkivet är inte tillgängligt.");const out=await api("archive",{prefix:$("#archivePrefix").value});archive=out.files;render();if(!archive.length)toast("Inga bilder hittades i den mappen.");break}case "pickArchive":{let x=archive[Number(a)];modal("Välj bandprofil",'<label>Dansband<select name="bid">'+state.bands.map(b=>'<option value="'+esc(b.id)+'">'+esc(b.name)+'</option>').join("")+'</select></label>',"Använd originalbild",async f=>{let b=state.bands.find(b=>b.id===f.get("bid"));if(!b)throw Error("Skapa en bandprofil först.");b.photoPath=x.path;b.photo=x.url;return await persist()});break}}}catch(e){toast(e.message)}};
$("#content").addEventListener("click",async ev=>{
  const button=ev.target.closest('[data-act^="downloadFacebook:"]');
  if(!button)return;
  try{
    const e=eventForPoster(button.dataset.act.split(":")[1]);
    if(!e)throw Error("Spelningen finns inte längre.");
    const canvas=document.createElement("canvas");
    await renderPoster(canvas,e,posterBand(e),0,"Facebook",posterColors.get(e.id+":facebook"),3,posterImages.get(e.id+":facebook"),posterThemes.get(e.id+":facebook"));
    download(await posterBlob(canvas),e.band+"_"+e.date+"_Facebook.png",{image:"facebook",band:e.band,date:e.date});
  }catch(error){toast(error.message)}
});
const renderWithFacebook=render;
render=()=>{
  if(page==="events"&&eventsView==="organizers")renderOrganizers($("#content"));
  else renderWithFacebook();
  if(page==="overview")setupScheduleGenerator();
  if(page==="bands"){
    const grid=document.querySelector(".bandgrid");
    const cards=Array.from(grid.children);
    cards.sort((a,b)=>{
      const nameA=a.querySelector("h3").textContent,nameB=b.querySelector("h3").textContent;
      const photoA=Boolean(pressBands?.[nameA.toLowerCase()]?.photo),photoB=Boolean(pressBands?.[nameB.toLowerCase()]?.photo);
      return Number(photoB)-Number(photoA)||nameA.localeCompare(nameB,"sv");
    });
    cards.forEach(card=>grid.appendChild(card));
  }
  const posterStat=document.querySelectorAll(".stats .stat")[1];
  if(posterStat){
    posterStat.querySelector("b").textContent=String(state.events.filter(e=>e.status!=="cancelled"&&e.date>=days(0)).reduce((total,e)=>total+4+(eventBand(e.band)?.simonPhoto?1:0),0));
    posterStat.querySelector("small").textContent="Tre designer + Facebook och Simon-bild där den finns";
  }
  for(const canvas of document.querySelectorAll(".poster canvas"))canvas.style.aspectRatio="auto";
  for(const canvas of document.querySelectorAll(".facebookPoster canvas")){
    canvas.parentElement.parentElement.style.gridColumn="1 / -1";
    canvas.parentElement.parentElement.style.maxWidth="520px";
    canvas.style.aspectRatio="auto";
    const details=canvas.closest(".eventDisclosure");
    if(details&&!details.open)continue;
    const e=eventForPoster(canvas.dataset.eventId);
    if(!e)continue;
    renderPoster(canvas,e,posterBand(e),0,"Facebook",posterColors.get(e.id+":facebook"),1,posterImages.get(e.id+":facebook"),posterThemes.get(e.id+":facebook")).catch(error=>{console.error(error);toast(error.message)});
  }
};
window.addEventListener("message",event=>{
  const frame=document.querySelector(".promohub-shell iframe");
  if(event.origin!==location.origin||event.source!==frame?.contentWindow||event.data?.type!=="sdm-image-download")return;
  notifySiteActivity("download",{image:"promohub"});
});
function removeExpiredEvents(){const previous=state.events.length;state.events=state.events.filter(event=>!eventHasPassed(event));return state.events.length!==previous}
removeExpiredEvents();
setInterval(()=>{if(removeExpiredEvents())render()},15000);
render();
trackLongVisit();
