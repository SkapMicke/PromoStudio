'use strict';

const templateGenres={neon:'dansband',gold:'dansband',red:'dansband',country:'country',thanks:'dansband',summer:'country',newyear:'country',member:'dansband'};
templates.push(
 {id:'country-rodeo',name:'Rodeokväll',cat:'Spelning',bg:{a:'#21130d',b:'#82421f',style:'grain'},make:()=>[
  S('rect',48,48,984,984,'#e7b45e',{outline:5,fill:false}),T('COUNTRY • LIVE',100,105,880,70,42,'#ffe3a2',{font:'Georgia',bold:true,spacing:4}),
  T('BANDNAMN',80,270,920,170,112,'#fff1d2',{font:'Georgia',bold:true}),T('RODEOKVÄLL',100,515,880,75,48,'#efbd63',{bold:true,spacing:7}),
  T('DATUM • TID',100,690,880,70,42,'#fff1d2',{bold:true}),T('PLATS',100,815,880,60,34,'#f3d9b2'),T('BILJETTER & INFO',100,940,880,40,22,'#ffe3a2',{spacing:3})]},
 {id:'country-highway',name:'Highway Country',cat:'Spelning',bg:{a:'#20120c',b:'#773921',style:'sparkle'},make:()=>[
  S('rect',65,65,950,950,'#d99a49',{outline:3,fill:false}),T('★ COUNTRY ROAD ★',100,120,880,70,38,'#f8d99a',{font:'Georgia',bold:true}),
  T('BANDNAMN',75,315,930,155,105,'#fff0d4',{font:'Georgia',bold:true}),S('line',230,530,620,3,'#e0ad5d'),
  T('LIVE MUSIK',110,600,860,75,52,'#f0c775',{font:'Georgia'}),T('DATUM • TID',100,755,880,65,38,'#fff0d4',{bold:true}),
  T('PLATS • VÄLKOMNA',100,890,880,45,25,'#f8d99a',{spacing:2})]},
 {id:'dansband-retro',name:'Folkparkens kväll',cat:'Spelning',bg:{a:'#171025',b:'#5d2862',style:'lights'},make:()=>[
  S('rect',48,48,984,984,'#e8c778',{outline:3,fill:false}),T('DANS • MUSIK • GEMENSKAP',100,110,880,62,31,'#f4db9e',{spacing:3}),
  T('BANDNAMN',60,280,960,170,115,'#fff4d8',{font:'Georgia',bold:true}),T('FOLKPARKSDANS',100,530,880,70,46,'#edc56b',{bold:true,spacing:5}),
  T('DATUM • TID',100,700,880,70,40,'#fff4d8',{bold:true}),T('PLATS',100,830,880,55,33,'#f4db9e'),T('VÄLKOMNA!',100,940,880,38,23,'#f3d58c',{spacing:4})]},
 {id:'dansband-summer',name:'Sommarkväll',cat:'Spelning',bg:{a:'#102a32',b:'#237861',style:'radial'},make:()=>[
  S('rect',48,48,984,984,'#f3d488',{outline:3,fill:false}),T('SOMMARDANS',100,110,880,95,62,'#fff4cb',{font:'Georgia',bold:true,spacing:4}),
  T('BANDNAMN',60,300,960,165,112,'#fff',{font:'Georgia',bold:true}),T('EN KVÄLL PÅ LOGEN',100,560,880,68,42,'#f5df9b',{bold:true}),
  T('DATUM • TID',100,710,880,65,39,'#fff4cb',{bold:true}),T('PLATS • VÄLKOMNA',100,850,880,48,27,'#f3d488',{spacing:2})]}
);
templateGenres['country-rodeo']='country';
templateGenres['country-highway']='country';
templateGenres['dansband-retro']='dansband';
templateGenres['dansband-summer']='dansband';
formats.push(
 {name:'YouTube-miniatyr',w:1280,h:720,icon:'▶'},
 {name:'YouTube-omslag',w:2560,h:1440,icon:'▭'},
 {name:'Pinterest-pinn',w:1000,h:1500,icon:'▯'},
 {name:'X / Twitter-inlägg',w:1200,h:675,icon:'𝕏'},
 {name:'LinkedIn-inlägg',w:1200,h:627,icon:'▭'}
);
renderLeft();

function renderCreationHub(){
 const root=$('#leftContent');
 root.innerHTML='<h2 class="section-title">Skapa nytt</h2><p class="sub">Snabbt från idé till färdigt material för dansband och country.</p>'+
  '<button class="create-card" id="createQuick"><span>✦</span><strong>Skapa affisch snabbt</strong><small>Fyll i spelning, välj dansband eller country och få en färdig design.</small></button>'+
  '<button class="create-card" id="createLogo"><span>★</span><strong>Bygg en egen logotyp</strong><small>Skapa, spara och exportera en ny bandlogga.</small></button>'+
  '<button class="create-card" id="createTheme"><span>❄</span><strong>Skapa en bild gratis</strong><small>Välj jul, nyår, country eller dansband och få en bild direkt – helt lokalt.</small></button>'+
  '<button class="create-card" id="createAi"><span>✎</span><strong>Skriv en egen beskrivning</strong><small>Skriv till exempel ”Gör en julbild”. Du kan också lägga till ett eget foto.</small></button>'+
  '<button class="create-card" id="createPublish"><span>↗</span><strong>Förbereda inläggstext</strong><small>Skapa text och relevanta hashtaggar för dina sociala kanaler.</small></button>'+
  '<button class="create-card" id="createPrint"><span>▤</span><strong>Förbereda tryck-PDF</strong><small>Exportera affischen som A4- eller A3-PDF i tryckupplösning.</small></button>'+
  '<div class="section-label">Fler mallar för din stil</div><div class="chiprow"><button class="chip" data-create-genre="dansband">Dansband</button><button class="chip" data-create-genre="country">Country</button></div>'+
  '<div class="template-grid create-template-grid">'+templates.filter(t=>templateGenres[t.id]).map(t=>'<button class="tcard" data-create-template="'+esc(t.id)+'"><canvas width="300" height="300"></canvas><strong>'+esc(t.name)+'</strong><small>'+(templateGenres[t.id]==='country'?'Country':'Dansband')+'</small></button>').join('')+'</div>';
 $('#createQuick').onclick=openBandWizard;
 $('#createLogo').onclick=openLogoStudio;
 $('#createTheme').onclick=()=>openImageStudio('theme');
 $('#createAi').onclick=()=>openImageStudio('prompt');
 $('#createPublish').onclick=openPublishKit;
 $('#createPrint').onclick=openPrintExport;
 let selectedGenre='dansband';
 const filterCards=()=>{
  $$('.create-template-grid [data-create-template]').forEach(card=>{card.hidden=templateGenres[card.dataset.createTemplate]!==selectedGenre});
  $$('[data-create-genre]').forEach(button=>button.classList.toggle('active',button.dataset.createGenre===selectedGenre));
 };
 $$('[data-create-genre]').forEach(button=>button.onclick=()=>{selectedGenre=button.dataset.createGenre;filterCards()});
 templates.filter(t=>templateGenres[t.id]).forEach(t=>thumb(t,$('[data-create-template="'+t.id+'"] canvas')));
 $$('[data-create-template]').forEach(button=>button.onclick=()=>applyTemplate(templates.find(t=>t.id===button.dataset.createTemplate)));
 filterCards();
}

document.querySelector('[data-tab="create"]').addEventListener('click',renderCreationHub);

function openBandWizard(){
 const genreOptions='<option value="dansband">Dansband</option><option value="country">Country</option>';
 const formatOptions=formats.map((f,i)=>'<option value="'+i+'" '+(f.w===project.w&&f.h===project.h?'selected':'')+'>'+esc(f.name)+' · '+f.w+' × '+f.h+'</option>').join('');
 modal('Snabbstart – färdig affisch','<p class="sub">Fyll i det viktigaste. Du kan alltid ändra text, bilder och färger efteråt.</p>'+
  '<div class="two"><div class="field"><label>Stil</label><select id="quickGenre">'+genreOptions+'</select></div><div class="field"><label>Format</label><select id="quickFormat">'+formatOptions+'</select></div></div>'+
  '<div class="field"><label>Bandnamn</label><input id="quickBand" placeholder="Ditt bandnamn" value="'+esc(brand.name||'')+'"></div>'+
  '<div class="two"><div class="field"><label>Datum</label><input id="quickDate" type="date"></div><div class="field"><label>Speltid</label><input id="quickTime" placeholder="20.00–01.00"></div></div>'+
  '<div class="two"><div class="field"><label>Spelplats</label><input id="quickVenue" placeholder="Logen, Folkets park…"></div><div class="field"><label>Biljetter eller extra info</label><input id="quickInfo" placeholder="Biljetter vid entrén"></div></div>'+
  '<div class="field"><label>Välj mall</label><select id="quickTemplate"></select></div>'+
  '<div class="modal-actions"><button class="btn" id="quickCancel">Avbryt</button><button class="btn primary" id="quickGenerate">Skapa affisch</button></div>');
 const fillTemplates=()=>{
  const genre=$('#quickGenre').value;
  const options=templates.filter(t=>templateGenres[t.id]===genre);
  $('#quickTemplate').innerHTML=options.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.name)+'</option>').join('');
 };
 fillTemplates();
 $('#quickGenre').onchange=fillTemplates;
 $('#quickCancel').onclick=closeModal;
 $('#quickGenerate').onclick=async()=>{
  const band=$('#quickBand').value.trim(),date=$('#quickDate').value,time=$('#quickTime').value.trim(),venue=$('#quickVenue').value.trim(),info=$('#quickInfo').value.trim(),genre=$('#quickGenre').value,templateId=$('#quickTemplate').value,formatIndex=Number($('#quickFormat').value);
  if(!band){notify('Skriv bandnamnet först.');$('#quickBand').focus();return}
  if(project.layers.length&&!await appConfirm('Ersätta den nuvarande designen med den nya affischen?'))return;
  const template=templates.find(t=>t.id===templateId),format=formats[formatIndex];
  const next=newProject(template),headline=next.layers.find(layer=>layer.type==='text'&&/MIDNATTS|ORKESTERN|BANDNAMN/.test(layer.text));
  if(headline){headline.text=band.toUpperCase();headline.name='Bandnamn';headline.size=Math.min(headline.size,headline.w/(Math.max(4,band.length)*.62));}
  const dateText=date?new Intl.DateTimeFormat('sv-SE',{weekday:'long',day:'numeric',month:'long'}).format(new Date(date+'T12:00:00')).toUpperCase():'';
  next.layers.forEach(layer=>{
   if(layer.type!=='text'||layer===headline)return;
   if(dateText)layer.text=layer.text.replace(/DATUM|LÖRDAG\s*•?\s*16 JANUARI|16 JANUARI\s*•\s*20\.00/gi,dateText);
   if(time)layer.text=layer.text.replace(/TID|20\.00–01\.00|20\.00/gi,time);
   if(venue)layer.text=layer.text.replace(/PLATS|FOLKETS PARK|DANSBANAN|LOGEN/gi,venue);
   if(info&&/BILJETTER|VÄLKOMMEN|VÄLKOMNA|INFO/.test(layer.text))layer.text=info.toUpperCase();
  });
  if(info&&!next.layers.some(layer=>layer.type==='text'&&layer.text===info.toUpperCase()))next.layers.push(T(info,90,next.h-95,900,60,24,'#fff',{bold:true}));
  adapt(next,format.w,format.h);next.format=format.name;next.genre=genre;next.name=band+(venue?' – '+venue:'');
  change(()=>{project=next;selected=null});sync();closeModal();notify('Färdig affisch skapad');
 };
}

function escapeXml(value){return String(value??'').replace(/[<>&"']/g,char=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[char]))}
function logoSvg(options){
 const title=escapeXml(options.name||'Ditt band'),tagline=escapeXml(options.tagline||'DANSMUSIK • COUNTRY • LIVE');
 const titleSize=Math.min(112,Math.floor(950/Math.max(5,(options.name||'Ditt band').length)*1.7));
 const border=options.style==='wordmark'?'':options.style==='badge'?'<path d="M120 210 Q120 120 220 120 H980 Q1080 120 1080 210 V440 Q1080 530 980 530 H220 Q120 530 120 440 Z" fill="none" stroke="'+options.accent+'" stroke-width="12"/><path d="M150 225 H1050 M150 425 H1050" stroke="'+options.accent+'" stroke-width="3"/>':'<path d="M92 150 Q600 30 1108 150 L1080 500 Q600 620 120 500 Z" fill="none" stroke="'+options.accent+'" stroke-width="12"/><path d="M125 167 Q600 66 1075 167" fill="none" stroke="'+options.accent+'" stroke-width="3"/>';
 const icon=options.symbol==='star'?'<path d="M600 80l19 38 42 6-30 30 7 42-38-20-38 20 7-42-30-30 42-6z" fill="'+options.accent+'"/>':options.symbol==='music'?'<text x="600" y="130" text-anchor="middle" fill="'+options.accent+'" font-size="68">♫</text>':'<path d="M520 133q80-85 160 0l-18 17H538zM550 150l-10 18M650 150l10 18" fill="none" stroke="'+options.accent+'" stroke-width="12" stroke-linecap="round"/>';
 const titleY=options.style==='wordmark'?300:330,tagY=options.style==='wordmark'?420:438;
 return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="650" viewBox="0 0 1200 650"><defs><linearGradient id="gold" x1="0" x2="1"><stop stop-color="'+options.accent+'"/><stop offset=".5" stop-color="'+options.color+'"/><stop offset="1" stop-color="'+options.accent+'"/></linearGradient><filter id="shadow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter></defs>'+border+icon+'<text x="604" y="'+titleY+'" text-anchor="middle" dominant-baseline="middle" font-family="'+options.font+'" font-weight="900" font-size="'+titleSize+'" fill="#000" opacity=".35" filter="url(#shadow)">'+title+'</text><text x="600" y="'+titleY+'" text-anchor="middle" dominant-baseline="middle" font-family="'+options.font+'" font-weight="900" font-size="'+titleSize+'" fill="url(#gold)" stroke="#2a160c" stroke-width="4" paint-order="stroke">'+title+'</text><path d="M260 '+(tagY-37)+' H940" stroke="'+options.accent+'" stroke-width="3"/><text x="600" y="'+tagY+'" text-anchor="middle" dominant-baseline="middle" font-family="Georgia,serif" font-size="30" letter-spacing="5" fill="'+options.accent+'">'+tagline+'</text><text x="600" y="535" text-anchor="middle" font-family="Georgia,serif" font-size="19" letter-spacing="7" fill="'+options.color+'">EST. '+new Date().getFullYear()+'</text></svg>';
}
function openLogoStudio(){
 const stored=safeLoad('sdm-logos',[]),saved=Array.isArray(stored)?stored.filter(item=>item&&typeof item.id==='string'&&typeof item.name==='string'&&typeof item.src==='string'):[];
 modal('Skapa egen logotyp','<p class="sub">Bygg en ny dansbands- eller countrylogga. Exportera som SVG/PNG, spara den eller lägg in den direkt i affischen.</p>'+
  '<div class="two"><div class="field"><label>Bandnamn</label><input id="logoName" maxlength="32" value="'+esc(brand.name||'')+'" placeholder="Exempel: Highway Hearts"></div><div class="field"><label>Underrad</label><input id="logoTag" maxlength="44" value="DANSMUSIK • COUNTRY • LIVE"></div></div>'+
  '<div class="three"><div class="field"><label>Stil</label><select id="logoStyle"><option value="western">Western-sköld</option><option value="wordmark">Ordmärke</option><option value="badge">Vintage-märke</option></select></div><div class="field"><label>Symbol</label><select id="logoSymbol"><option value="hat">Cowboyhatt</option><option value="star">Stjärna</option><option value="music">Musiknot</option></select></div><div class="field"><label>Typsnitt</label><select id="logoFont"><option value="Georgia,serif">Western serif</option><option value="Impact,sans-serif">Kraftig display</option><option value="Arial Black,sans-serif">Modern fet</option></select></div></div>'+
  '<div class="two"><div class="control"><label>Huvudfärg</label><input id="logoColor" type="color" value="#f2c56b"></div><div class="control"><label>Accentfärg</label><input id="logoAccent" type="color" value="#8f3d24"></div></div>'+
  '<div class="logo-preview-wrap"><img id="logoPreview" alt="Förhandsvisning av logotyp"></div>'+
  '<div class="modal-actions"><button class="btn" id="logoSave">Spara logga</button><button class="btn" id="logoPng">Ladda ner PNG</button><button class="btn" id="logoSvg">Ladda ner SVG</button><button class="btn primary" id="logoAdd">Lägg till i affisch</button></div>'+
  '<div class="section-label">Sparade loggor</div><div id="savedLogoList" class="saved-logo-list">'+saved.map(item=>'<button class="saved-logo" data-saved-logo="'+esc(item.id)+'"><img src="'+esc(item.src)+'" alt=""><span>'+esc(item.name)+'</span></button>').join('')+'</div>');
 const controls=['logoName','logoTag','logoStyle','logoSymbol','logoFont','logoColor','logoAccent'].map(id=>$('#'+id));
 const options=()=>({name:$('#logoName').value.trim()||'Ditt band',tagline:$('#logoTag').value.trim(),style:$('#logoStyle').value,symbol:$('#logoSymbol').value,font:$('#logoFont').value,color:$('#logoColor').value,accent:$('#logoAccent').value});
 let currentSvg='';
 const refresh=()=>{currentSvg=logoSvg(options());$('#logoPreview').src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(currentSvg)};
 controls.forEach(control=>control.addEventListener('input',refresh));
 const addLogo=()=>{const o=options();insertImage({src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(currentSvg),name:o.name+' – logotyp',w:1200,h:650},'contain');closeModal();notify('Logotyp tillagd i affischen')};
 const downloadSvg=()=>download(new Blob([currentSvg],{type:'image/svg+xml;charset=utf-8'}),(options().name||'logotyp')+'.svg');
 $('#logoAdd').onclick=addLogo;$('#logoSvg').onclick=downloadSvg;
 $('#logoPng').onclick=async()=>{try{const image=new Image();image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(currentSvg);await image.decode();const canvas=document.createElement('canvas');canvas.width=2400;canvas.height=1300;canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('PNG-exporten misslyckades');download(blob,(options().name||'logotyp')+'.png')}catch{notify('Kunde inte skapa PNG-loggan')}};
 $('#logoSave').onclick=()=>{const list=safeLoad('sdm-logos',[]),item={id:uid(),name:options().name,src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(currentSvg),created:Date.now()};list.unshift(item);if(!storage('sdm-logos',list.slice(0,30))){notify('Lagringen är full – ladda ner loggan som SVG i stället.');return}brand.logo=item.src;storage('sdm-brand',brand);notify('Loggan sparad i ditt bibliotek');closeModal();openLogoStudio()};
 $$('[data-saved-logo]').forEach(button=>button.onclick=()=>{const item=saved.find(value=>value.id===button.dataset.savedLogo);if(item){insertImage({src:item.src,name:item.name,w:1200,h:650},'contain');closeModal();notify('Sparad logga tillagd')}});
 refresh();
}

const themePresets={
 christmas:{label:'God Jul',top:'#071c25',bottom:'#14543b',accent:'#e9c66e'},
 newyear:{label:'Gott Nytt År',top:'#090f2b',bottom:'#302044',accent:'#f5ce70'},
 country:{label:'Country Night',top:'#351a18',bottom:'#b35b2d',accent:'#f0bd63'},
 dance:{label:'Danskväll',top:'#10132e',bottom:'#522457',accent:'#f2b756'},
 summer:{label:'Sommardans',top:'#15536a',bottom:'#ee9b56',accent:'#ffe08c'}
};
let uploadedStudioImage='',generatedStudioImage='';

function openImageStudio(mode='theme'){
 uploadedStudioImage='';generatedStudioImage='';
 const options='<option value="auto">Låt texten välja tema</option>'+Object.entries(themePresets).map(([key,value])=>'<option value="'+key+'">'+value.label+'</option>').join('');
 const initialPrompt=mode==='theme'?'Gör en julbild med snö och varma guldljus.':'';
 modal('Lokal AI-bildgenerator','<p class="sub">SDXL skapar en ny bild från din beskrivning på den här datorn. Ingen API-nyckel eller avgift per bild. Ett foto är valfritt och kan användas som utgångspunkt.</p>'+
  '<div class="field"><label>Beskriv bilden</label><textarea id="studioPrompt" maxlength="500" placeholder="Gör en julbild med snö och varma guldljus">'+initialPrompt+'</textarea></div>'+
  '<div class="two"><div class="field"><label>Tema</label><select id="studioTheme">'+options+'</select></div><div class="field"><label>Format</label><select id="studioSize"><option value="896x1152">Affisch · stående</option><option value="1024x1024">Kvadrat</option><option value="768x1344">Story / Reel</option><option value="1344x768">Liggande</option></select></div></div>'+
  '<div class="two"><div class="field"><label>Rubrik (valfritt)</label><input id="studioTitle" maxlength="42" placeholder="Lämna tomt för en ren bild"></div><div class="field"><label>Bandnamn på bilden</label><input id="studioBand" maxlength="36" value="'+esc(brand.name||'')+'" placeholder="Ditt band"></div></div>'+
  '<div class="uploadzone" id="studioImageUpload" tabindex="0"><span>⇧</span><strong>Lägg till referensfoto (valfritt)</strong><small>JPG, PNG eller WebP · skickas bara till den lokala modellen</small></div><input id="studioImageFile" type="file" accept="image/png,image/jpeg,image/webp" hidden>'+
  '<div class="studio-source-preview" id="studioSourceWrap" hidden><img id="studioSourcePreview" alt="Vald bild"><button class="btn quiet" id="removeStudioSource">Ta bort fotot</button></div>'+
  '<p class="gallery-source">En riktig bildmodell skapar motivet – den är inte begränsad till färdiga mallar. Upptäckta ansikten återställs från originalfotot efter redigeringen. Text och foto behandlas lokalt.</p>'+
  '<div class="modal-actions"><button class="btn primary" id="generateAiImage">Generera med AI</button></div>'+
  '<div id="studioImageStatus" class="gallery-source" role="status"></div><div class="studio-image-result" id="studioImageResult" hidden><img id="studioImagePreview" alt="AI-genererad bild"><div class="two"><button class="btn" id="studioAsLayer">Lägg till som bildlager</button><button class="btn" id="studioAsBackground">Använd som bakgrund</button></div><button class="btn full" id="studioDownload" style="margin-top:8px">Ladda ner bild</button></div>');
 const file=$('#studioImageFile'),upload=$('#studioImageUpload'),status=$('#studioImageStatus');
 const chooseFile=()=>file.click();
 upload.onclick=chooseFile;upload.onkeydown=event=>{if(event.key==='Enter'||event.key===' ')chooseFile()};
 file.onchange=async()=>{
  const selected=file.files[0];if(!selected)return;
  if(!/^image\/(png|jpeg|webp)$/.test(selected.type)||selected.size>20*1024*1024){status.textContent='Välj en JPG-, PNG- eller WebP-bild som är mindre än 20 MB.';return}
  try{uploadedStudioImage=await resizeSourceImage(selected);generatedStudioImage='';$('#studioImageResult').hidden=true;upload.querySelector('strong').textContent=selected.name;$('#studioSourcePreview').src=uploadedStudioImage;$('#studioSourceWrap').hidden=false;status.textContent='Referensfotot är klart och stannar på den här datorn.'}
  catch{status.textContent='Bilden kunde inte läsas. Prova en annan bild.'}
 };
 $('#removeStudioSource').onclick=()=>{uploadedStudioImage='';file.value='';$('#studioSourceWrap').hidden=true;upload.querySelector('strong').textContent='Lägg till eget foto (valfritt)'};
 $('#generateAiImage').onclick=async()=>{
  const prompt=$('#studioPrompt').value.trim(),selectedTheme=$('#studioTheme').value,title=$('#studioTitle').value.trim();
  if(!prompt&&selectedTheme==='auto'){status.textContent='Skriv en kort beskrivning eller välj ett tema.';$('#studioPrompt').focus();return}
  const settings=interpretLocalImagePrompt(prompt,selectedTheme,title),[width,height]=$('#studioSize').value.split('x').map(Number),button=$('#generateAiImage');
  const aiPrompt=prompt||({christmas:'A festive Christmas scene with warm lights and snow',newyear:"A New Year's Eve celebration with fireworks",country:'A country music poster',dance:'A Swedish dance band poster',summer:'A summer dance under the evening sky'}[settings.theme]);
  button.disabled=true;status.textContent='AI-modellen skapar bilden. Det kan ta en stund…';
  try{
   const response=await fetch('/api/promohub/image-generate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({prompt:aiPrompt,theme:settings.theme,image:uploadedStudioImage||null,width,height}),signal:AbortSignal.timeout(10*60*1000)});
   const result=await response.json();if(!response.ok)throw Error(result.error||'Den lokala AI-modellen kunde inte skapa bilden.');
   if(typeof result.image!=='string'||!result.image.startsWith('data:image/png;base64,'))throw Error('AI-modellen returnerade en ogiltig bild.');
   generatedStudioImage=await addAiPosterText(result.image,title,$('#studioBand').value.trim());showStudioResult();
  }catch(error){
   status.textContent=error.name==='TimeoutError'
    ?'Bildgenereringen tog för lång tid. Kontrollera att AI-modellen körs och försök igen.'
    :error instanceof TypeError&&/fetch|network/i.test(error.message)
     ?'Kunde inte nå PromoStudio-servern. Kontrollera att sidan är öppnad via http://localhost:3000 och att npm start körs.'
     :error.message||'Kunde inte skapa AI-bilden.';
  }
  finally{button.disabled=false}
 };
 const showStudioResult=()=>{$('#studioImagePreview').src=generatedStudioImage;$('#studioImageResult').hidden=false;status.textContent='Klart – bilden skapades av den lokala SDXL-modellen.'};
 $('#studioAsLayer').onclick=()=>{if(generatedStudioImage){insertImage({src:generatedStudioImage,name:'Temabild'},'cover');closeModal();notify('Temabilden lades till som lager')}};
 $('#studioAsBackground').onclick=()=>{if(generatedStudioImage){setBackgroundImage(generatedStudioImage,'Temabild');closeModal()}};
 $('#studioDownload').onclick=()=>{if(generatedStudioImage)download(dataUrlBlob(generatedStudioImage),'promostudio-bild.'+(generatedStudioImage.indexOf('data:image/png')===0?'png':'jpg'))};
 if(mode==='prompt')$('#studioPrompt').focus();
}

function resizeSourceImage(file){
 return new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(file),image=new Image();
  image.onload=()=>{const scale=Math.min(1,1536/Math.max(image.naturalWidth,image.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);URL.revokeObjectURL(url);resolve(canvas.toDataURL('image/jpeg',.86))};
  image.onerror=()=>{URL.revokeObjectURL(url);reject(Error('Ogiltig bild'))};image.src=url;
 });
}

async function addAiPosterText(source,title,bandName){
 if(!title&&!bandName)return source;
 const image=new Image();image.src=source;await image.decode();
 const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,footer=ctx.createLinearGradient(0,h*.68,0,h);
 ctx.drawImage(image,0,0,w,h);footer.addColorStop(0,'rgba(12,9,8,0)');footer.addColorStop(1,'rgba(12,9,8,.78)');ctx.fillStyle=footer;ctx.fillRect(0,h*.66,w,h*.34);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
 if(title){ctx.font='bold '+Math.round(Math.min(w*.09,96))+'px Georgia';ctx.lineWidth=Math.max(3,w*.006);ctx.strokeStyle='#1b110d';ctx.fillStyle='#f0c767';ctx.strokeText(title.toUpperCase(),w/2,h*.82,w*.88);ctx.fillText(title.toUpperCase(),w/2,h*.82,w*.88)}
 if(bandName){ctx.font='bold '+Math.round(Math.min(w*.035,38))+'px Georgia';ctx.lineWidth=Math.max(2,w*.003);ctx.strokeText(bandName.toUpperCase(),w/2,h*.92,w*.84);ctx.fillStyle='#fff0d4';ctx.fillText(bandName.toUpperCase(),w/2,h*.92,w*.84)}
 return canvas.toDataURL('image/jpeg',.94);
}

async function composeThemeImage(source,settings,w,h,bandName){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d'),theme=settings.theme,preset=themePresets[theme],accent=settings.accent||preset.accent;
 if(source){
  const image=new Image();image.src=source;await image.decode();
  const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight),drawW=image.naturalWidth*scale,drawH=image.naturalHeight*scale;
  ctx.drawImage(image,(w-drawW)/2,(h-drawH)/2,drawW,drawH);
  const shade=ctx.createLinearGradient(0,0,0,h);shade.addColorStop(0,preset.top+'88');shade.addColorStop(.55,preset.bottom+'44');shade.addColorStop(1,'#100b09dd');ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
 }else{
  const background=ctx.createLinearGradient(0,0,0,h);background.addColorStop(0,preset.top);background.addColorStop(1,preset.bottom);ctx.fillStyle=background;ctx.fillRect(0,0,w,h);
 }
 const glowX=w*(.2+((settings.seed>>>3)%61)/100),glowY=h*(.12+((settings.seed>>>11)%34)/100),glow=ctx.createRadialGradient(glowX,glowY,0,glowX,glowY,Math.max(w,h)*.68);
 glow.addColorStop(0,accent+'55');glow.addColorStop(1,'#00000000');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
 if(theme==='christmas'){
  const tree=(x,base,size)=>{
   ctx.fillStyle='#073c2c';for(let layer=0;layer<3;layer++){const top=base-size+layer*size*.24,wide=size*(.32+layer*.13);ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x-wide,base-size*.12+layer*size*.14);ctx.lineTo(x+wide,base-size*.12+layer*size*.14);ctx.closePath();ctx.fill()}
   ctx.fillStyle='#653a21';ctx.fillRect(x-size*.055,base-size*.12,size*.11,size*.12);
   for(let i=0;i<9;i++){const yy=base-size*.68+i*size*.06,xx=x+(i%2?1:-1)*size*.12;ctx.fillStyle=i%2?'#df493b':'#f6d676';ctx.beginPath();ctx.arc(xx,yy,size*.018,0,Math.PI*2);ctx.fill()}
   ctx.fillStyle='#ffde82';ctx.font='bold '+Math.round(size*.12)+'px Georgia';ctx.textAlign='center';ctx.fillText('★',x,base-size*.88);
  };
  tree(w*.14,h*.62,h*.34);tree(w*.86,h*.61,h*.32);
  for(let i=0;i<190;i++){const x=(i*7919%10007)/10007*w,y=(i*3571%9973)/9973*h,r=1+(i%5)*.8;ctx.fillStyle='rgba(255,255,255,'+(.35+(i%5)*.1)+')';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
  ctx.strokeStyle='#e7c56e';ctx.lineWidth=Math.max(2,w/500);ctx.beginPath();ctx.moveTo(0,h*.12);ctx.quadraticCurveTo(w*.5,h*.25,w,h*.12);ctx.stroke();
  for(let i=0;i<18;i++){const x=i*w/17,y=h*(.12+.12*Math.sin(i/17*Math.PI));ctx.fillStyle=i%2?'#e6533e':'#f6d775';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=14;ctx.beginPath();ctx.arc(x,y,Math.max(3,w/180),0,Math.PI*2);ctx.fill()}ctx.shadowBlur=0;
 }else if(theme==='newyear'){
  for(const [cx,cy] of [[.18,.24],[.78,.2],[.52,.38]]){for(let i=0;i<42;i++){const a=i*Math.PI/21,r=w*(.025+(i%7)*.006);ctx.strokeStyle=i%2?'#f4c761':'#fff0bd';ctx.globalAlpha=.85;ctx.beginPath();ctx.moveTo(w*cx, h*cy);ctx.lineTo(w*cx+Math.cos(a)*r,h*cy+Math.sin(a)*r);ctx.stroke()}}ctx.globalAlpha=1;
 }else if(theme==='country'){
  ctx.fillStyle='#f8c46b';ctx.globalAlpha=.75;ctx.beginPath();ctx.arc(w*.5,h*.32,w*.16,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  ctx.fillStyle='#44221b';ctx.beginPath();ctx.moveTo(0,h*.62);ctx.lineTo(w*.22,h*.43);ctx.lineTo(w*.39,h*.61);ctx.lineTo(w*.63,h*.39);ctx.lineTo(w*.83,h*.6);ctx.lineTo(w,h*.48);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.closePath();ctx.fill();
  ctx.strokeStyle=accent;ctx.lineWidth=Math.max(4,w/160);ctx.strokeRect(w*.035,h*.04,w*.93,h*.92);
  ctx.strokeStyle='rgba(255,226,157,.7)';ctx.lineWidth=Math.max(1,w/500);ctx.strokeRect(w*.055,h*.065,w*.89,h*.87);
  for(let i=0;i<7;i++){const x=w*(.14+i*.12);ctx.fillStyle=accent;ctx.font='bold '+Math.max(18,w*.035)+'px Georgia';ctx.textAlign='center';ctx.fillText('★',x,h*.12)}
 }else{
  for(let i=0;i<8;i++){const x=w*(.08+i*.12),g=ctx.createRadialGradient(x,0,0,x,h*.45,w*.22);g.addColorStop(0,i%2?'rgba(246,175,69,.38)':'rgba(183,109,245,.38)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h)}
  for(let i=0;i<48;i++){const x=(i*3719%10007)/10007*w,y=(i*7919%9973)/9973*h;ctx.fillStyle='rgba(255,223,155,.75)';ctx.fillRect(x,y,2,2)}
 }
 const drawMotif=(name,x,y,size)=>{
  ctx.save();ctx.translate(x,y);ctx.scale(size/100,size/100);ctx.globalAlpha=.9;ctx.fillStyle=accent;ctx.strokeStyle=accent;ctx.lineWidth=7;ctx.lineCap='round';ctx.lineJoin='round';
  if(name==='guitar'){
   ctx.save();ctx.translate(50,53);ctx.rotate(-.58);ctx.fillStyle=accent;ctx.beginPath();ctx.ellipse(0,20,19,25,0,0,Math.PI*2);ctx.ellipse(0,-5,14,18,0,0,Math.PI*2);ctx.fill();ctx.fillRect(-5,-66,10,75);ctx.fillRect(-8,-72,16,10);ctx.fillStyle='#241519';ctx.beginPath();ctx.arc(0,15,4,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff0d4';ctx.lineWidth=1.5;for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(i*1.7,-68);ctx.lineTo(i*1.7,40);ctx.stroke()}ctx.restore();
  }else if(name==='microphone'){
   ctx.fillRect(46,27,8,56);ctx.beginPath();ctx.ellipse(50,22,13,19,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff0d4';ctx.lineWidth=3;ctx.beginPath();ctx.arc(50,23,10,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(31,83);ctx.lineTo(69,83);ctx.moveTo(50,82);ctx.lineTo(50,96);ctx.stroke();
  }else if(name==='cowboyHat'){
   ctx.beginPath();ctx.ellipse(50,65,46,12,0,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.moveTo(24,60);ctx.quadraticCurveTo(25,20,50,23);ctx.quadraticCurveTo(77,20,77,60);ctx.quadraticCurveTo(50,72,24,60);ctx.fill();ctx.fillStyle='#fff0d4';ctx.fillRect(26,56,48,5);
  }else if(name==='horse'){
   ctx.beginPath();ctx.ellipse(48,56,29,18,-.12,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.moveTo(60,51);ctx.lineTo(72,28);ctx.lineTo(82,17);ctx.lineTo(92,23);ctx.lineTo(84,39);ctx.lineTo(76,60);ctx.closePath();ctx.fill();ctx.fillRect(29,67,6,27);ctx.fillRect(47,68,6,26);ctx.fillRect(66,66,6,28);ctx.strokeStyle=accent;ctx.beginPath();ctx.moveTo(24,51);ctx.quadraticCurveTo(7,38,16,25);ctx.stroke();
  }else if(name==='snowman'){
   ctx.fillStyle='#fff5dc';ctx.beginPath();ctx.arc(50,69,25,0,Math.PI*2);ctx.arc(50,35,18,0,Math.PI*2);ctx.fill();ctx.fillStyle='#211c28';ctx.fillRect(33,14,34,6);ctx.fillRect(40,1,20,16);ctx.beginPath();ctx.arc(44,34,2,0,Math.PI*2);ctx.arc(56,34,2,0,Math.PI*2);ctx.fill();ctx.fillStyle='#e65443';ctx.beginPath();ctx.moveTo(49,39);ctx.lineTo(70,43);ctx.lineTo(49,46);ctx.fill();ctx.fillRect(29,52,42,6);
  }else if(name==='reindeer'){
   ctx.beginPath();ctx.ellipse(50,63,24,29,0,0,Math.PI*2);ctx.arc(50,25,21,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff0d4';ctx.beginPath();ctx.arc(43,24,3,0,Math.PI*2);ctx.arc(57,24,3,0,Math.PI*2);ctx.fill();ctx.fillStyle='#e65443';ctx.beginPath();ctx.arc(50,36,6,0,Math.PI*2);ctx.fill();ctx.strokeStyle=accent;ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(38,13);ctx.lineTo(28,1);ctx.lineTo(24,12);ctx.moveTo(62,13);ctx.lineTo(72,1);ctx.lineTo(76,12);ctx.stroke();
  }else if(name==='gift'){
   ctx.fillRect(18,39,64,49);ctx.fillRect(13,31,74,12);ctx.fillStyle='#fff0d4';ctx.fillRect(45,32,10,56);ctx.beginPath();ctx.ellipse(40,26,12,7,-.5,0,Math.PI*2);ctx.ellipse(60,26,12,7,.5,0,Math.PI*2);ctx.fill();
  }else if(name==='candle'){
   ctx.fillRect(36,35,28,55);ctx.beginPath();ctx.moveTo(50,5);ctx.bezierCurveTo(29,27,45,34,50,35);ctx.bezierCurveTo(65,30,68,20,50,5);ctx.fill();ctx.fillStyle='#fff0d4';ctx.fillRect(47,39,6,43);
  }else if(name==='palm'){
   ctx.beginPath();ctx.moveTo(47,96);ctx.quadraticCurveTo(61,62,50,28);ctx.lineTo(59,28);ctx.quadraticCurveTo(73,67,54,96);ctx.fill();for(let i=0;i<7;i++){const a=-Math.PI*.95+i*Math.PI*.3;ctx.beginPath();ctx.moveTo(53,31);ctx.quadraticCurveTo(50+Math.cos(a)*38,8+Math.sin(a)*18,50+Math.cos(a)*45,29+Math.sin(a)*29);ctx.lineTo(53,34);ctx.fill()}
  }else if(name==='flower'){
   for(let i=0;i<6;i++){const a=i*Math.PI/3;ctx.beginPath();ctx.ellipse(50+Math.cos(a)*23,40+Math.sin(a)*23,13,19,a,0,Math.PI*2);ctx.fill()}ctx.fillStyle='#ffdc72';ctx.beginPath();ctx.arc(50,40,12,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#6fb675';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(50,55);ctx.lineTo(50,96);ctx.stroke();
  }else if(name==='moon'){
   ctx.beginPath();ctx.arc(50,50,34,0,Math.PI*2);ctx.fill();ctx.fillStyle=preset.top;ctx.beginPath();ctx.arc(66,38,31,0,Math.PI*2);ctx.fill();
  }else if(name==='heart'){
   ctx.beginPath();ctx.moveTo(50,86);ctx.bezierCurveTo(2,56,17,20,42,36);ctx.bezierCurveTo(47,39,50,44,50,44);ctx.bezierCurveTo(70,12,105,34,87,61);ctx.closePath();ctx.fill();
  }else if(name==='dog'||name==='cat'){
   ctx.beginPath();ctx.ellipse(50,61,31,23,0,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(74,38,18,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.moveTo(62,28);ctx.lineTo(63,5);ctx.lineTo(78,24);ctx.fill();ctx.beginPath();ctx.moveTo(77,23);ctx.lineTo(92,7);ctx.lineTo(88,34);ctx.fill();ctx.fillStyle='#fff0d4';ctx.beginPath();ctx.arc(79,36,3,0,Math.PI*2);ctx.fill();ctx.strokeStyle=accent;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(25,55);ctx.quadraticCurveTo(1,33,12,24);ctx.stroke();
  }else if(name==='bird'){
   ctx.beginPath();ctx.moveTo(9,58);ctx.quadraticCurveTo(27,21,50,52);ctx.quadraticCurveTo(70,19,91,36);ctx.quadraticCurveTo(73,70,53,60);ctx.quadraticCurveTo(29,84,9,58);ctx.fill();
  }else if(name==='car'){
   ctx.fillRect(10,48,80,27);ctx.beginPath();ctx.moveTo(25,48);ctx.lineTo(39,29);ctx.lineTo(69,29);ctx.lineTo(82,48);ctx.fill();ctx.fillStyle='#fff0d4';ctx.fillRect(43,34,22,12);ctx.fillStyle=accent;ctx.beginPath();ctx.arc(30,77,9,0,Math.PI*2);ctx.arc(72,77,9,0,Math.PI*2);ctx.fill();
  }else if(name==='water'){
   ctx.strokeStyle=accent;for(let row=0;row<4;row++){ctx.beginPath();ctx.moveTo(7,34+row*16);for(let col=0;col<4;col++)ctx.quadraticCurveTo(20+col*24,25+row*16,32+col*24,34+row*16);ctx.stroke()}
  }else if(name==='mountain'||name==='forest'||name==='tree'){
   const count=name==='forest'?4:1;for(let i=0;i<count;i++){const left=10+i*22,peak=left+18;ctx.beginPath();ctx.moveTo(left,88);ctx.lineTo(peak,12+(i%2)*12);ctx.lineTo(left+36,88);ctx.closePath();ctx.fill()}if(name==='mountain'){ctx.fillStyle='#fff0d4';ctx.beginPath();ctx.moveTo(41,32);ctx.lineTo(50,12);ctx.lineTo(59,32);ctx.closePath();ctx.fill()}
  }else if(name==='castle'||name==='city'){
   const towers=name==='city'?4:3;for(let i=0;i<towers;i++){const left=12+i*22,height=40+(i%2)*22;ctx.fillRect(left,85-height,18,height);if(name==='castle'){ctx.beginPath();ctx.moveTo(left-3,85-height);ctx.lineTo(left+9,65-height);ctx.lineTo(left+21,85-height);ctx.fill()}else{ctx.fillStyle='#fff0d4';for(let j=0;j<2;j++)ctx.fillRect(left+5+j*7,95-height,3,5)}}
  }else if(name==='musicNotes'){
   ctx.beginPath();ctx.arc(30,76,11,0,Math.PI*2);ctx.arc(70,66,11,0,Math.PI*2);ctx.fill();ctx.fillRect(39,18,7,58);ctx.fillRect(79,8,7,58);ctx.beginPath();ctx.moveTo(43,18);ctx.lineTo(86,8);ctx.lineTo(86,17);ctx.lineTo(43,28);ctx.fill();
  }
  ctx.restore();
 };
 settings.motifs.slice(0,2).forEach((motif,index)=>{
  const jitter=((settings.seed>>>(index*7))%11)-5,size=Math.min(w,h)*.19*(index?.82:1);
  const x=index?w*(.76+jitter*.006):w*(.5+jitter*.005),y=index?h*(.44+jitter*.004):h*(.36+jitter*.004);
  drawMotif(motif,x-size/2,y-size/2,size);
 });
 if(settings.snow&&theme!=='christmas'){
  for(let i=0;i<140;i++){const x=(i*7919%10007)/10007*w,y=(i*3571%9973)/9973*h;ctx.fillStyle='rgba(255,255,255,.72)';ctx.beginPath();ctx.arc(x,y,Math.max(1,w*.002),0,Math.PI*2);ctx.fill()}
 }
 if(settings.fireworks&&theme!=='newyear'){
  for(const [cx,cy] of [[.18,.24],[.82,.21]])for(let i=0;i<24;i++){const a=i*Math.PI/12,r=w*.07;ctx.strokeStyle=i%2?'#ffe9ae':accent;ctx.globalAlpha=.8;ctx.beginPath();ctx.moveTo(w*cx,h*cy);ctx.lineTo(w*cx+Math.cos(a)*r,h*cy+Math.sin(a)*r);ctx.stroke()}ctx.globalAlpha=1;
 }
 if(settings.stars){
  ctx.fillStyle=accent;ctx.font='bold '+Math.round(w*.025)+'px Georgia';
  for(let i=0;i<12;i++)ctx.fillText('★',w*(.08+(i*19%84)/100),h*(.1+(i*31%38)/100));
 }
 const footer=ctx.createLinearGradient(0,h*.68,0,h);footer.addColorStop(0,'rgba(20,12,8,0)');footer.addColorStop(1,'rgba(20,12,8,.78)');ctx.fillStyle=footer;ctx.fillRect(0,h*.65,w,h*.35);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.max(28,Math.min(w*.09,96))+'px Georgia';ctx.lineWidth=Math.max(3,w/280);ctx.strokeStyle='#25160d';ctx.fillStyle=accent;ctx.strokeText(settings.title,w/2,h*.78,w*.88);ctx.fillText(settings.title,w/2,h*.78,w*.88);
 const motifSubtitle=settings.motifs.map(name=>settings.motifLabels[name]).filter(Boolean).slice(0,2).join(' • ');
 const subtitle=(bandName||motifSubtitle||settings.caption||(theme==='country'?'COUNTRY • DANSMUSIK':'DANSMUSIK • COUNTRY • LIVE')).toUpperCase();
 ctx.font='bold '+Math.max(18,w*.035)+'px Georgia';ctx.lineWidth=Math.max(2,w/500);ctx.strokeText(subtitle,w/2,h*.88,w*.84);ctx.fillStyle='#fff0d4';ctx.fillText(subtitle,w/2,h*.88,w*.84);
 ctx.font='bold '+Math.max(13,w*.021)+'px Arial';ctx.fillStyle=accent;ctx.fillText('SKAPAD I SDM PROMOSTUDIO',w/2,h*.95,w*.84);
 return canvas.toDataURL('image/jpeg',.92);
}
function dataUrlBlob(dataUrl){
 const [header,data]=dataUrl.split(','),mime=header.match(/data:([^;]+)/)[1],binary=atob(data),bytes=new Uint8Array(binary.length);
 for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
 return new Blob([bytes],{type:mime});
}

async function createRasterPdf(canvas,pageWidth,pageHeight){
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.94));if(!blob)throw Error('Kunde inte skapa PDF-bilden.');
 const jpeg=new Uint8Array(await blob.arrayBuffer());
 return new Blob([createRasterPdfFromJpeg(jpeg,canvas.width,canvas.height,pageWidth,pageHeight)],{type:'application/pdf'});
}
function openPrintExport(){
 modal('Tryck-PDF','<p class="sub">Skapa en PDF i 300 dpi för tryck. Bilden skalas proportionellt till valt pappersformat.</p><div class="two"><button class="format-item" data-paper="a4"><span class="format-icon">A4</span><div><strong>A4 · 210 × 297 mm</strong><small>2480 × 3508 px · 300 dpi</small></div></button><button class="format-item" data-paper="a3"><span class="format-icon">A3</span><div><strong>A3 · 297 × 420 mm</strong><small>3508 × 4961 px · 300 dpi</small></div></button></div><div id="printStatus" class="gallery-source"></div>');
 $$('[data-paper]').forEach(button=>button.onclick=async()=>{
  $$('[data-paper]').forEach(item=>item.disabled=true);$('#printStatus').textContent='Förbereder tryck-PDF…';
  const a3=button.dataset.paper==='a3',width=a3?3508:2480,height=a3?4961:3508,pageW=a3?841.89:595.28,pageH=a3?1190.55:841.89;
  try{const artwork=adapt(clone(project),width,height),pdf=await createRasterPdf(exportCanvas(artwork),pageW,pageH);download(pdf,cleanName(project.name)+'-'+button.dataset.paper+'.pdf');closeModal();notify('Tryck-PDF skapad')}
  catch{$('#printStatus').textContent='Kunde inte skapa PDF-filen. Prova ett mindre format.';$$('[data-paper]').forEach(item=>item.disabled=false)}
 });
}

function openPublishKit(){
 const platformOptions=['Instagram','Facebook','TikTok','YouTube'].map(name=>'<option>'+name+'</option>').join('');
 modal('Publiceringstext','<p class="sub">Skapa ett färdigt textunderlag att kopiera eller spara tillsammans med bilden. Publicera sedan själv i den kanal du använder.</p>'+
  '<div class="two"><div class="field"><label>Kanal</label><select id="publishPlatform">'+platformOptions+'</select></div><div class="field"><label>Bandnamn</label><input id="publishBand" value="'+esc(brand.name||'')+'" placeholder="Ditt band"></div></div>'+
  '<div class="two"><div class="field"><label>Datum och tid</label><input id="publishDate" placeholder="Lördag 20.00"></div><div class="field"><label>Plats</label><input id="publishVenue" value="'+esc(brand.venue||'')+'" placeholder="Plats"></div></div>'+
  '<div class="field"><label>Biljetter eller länk</label><input id="publishLink" placeholder="Biljetter: exempel.se"></div>'+
  '<div class="field"><label>Egen text</label><textarea id="publishExtra" placeholder="Skriv en personlig inbjudan till publiken"></textarea></div>'+
  '<div class="field"><label>Förslag på publiceringstext</label><textarea id="publishText" rows="6"></textarea></div>'+
  '<div class="modal-actions"><button class="btn" id="publishCopy">Kopiera text</button><button class="btn" id="publishDownload">Spara .txt</button></div><div id="publishStatus" class="gallery-source" role="status"></div>');
 const update=()=>{
  const band=$('#publishBand').value.trim(),date=$('#publishDate').value.trim(),venue=$('#publishVenue').value.trim(),link=$('#publishLink').value.trim(),extra=$('#publishExtra').value.trim();
  const lines=[band||project.name,date,venue,extra,link].filter(Boolean),channel=$('#publishPlatform').value;
  const tags=channel==='TikTok'?['#dansband','#livemusik','#countrymusic','#fyp']:channel==='Facebook'?['#dansband','#livemusik']:['#dansband','#livemusik','#danskväll'];
  if(project.genre==='country'||/\bcountry\b/i.test(project.name+' '+(brand.name||'')))tags.unshift('#countrymusic','#country');
  $('#publishText').value=lines.join('\n\n')+'\n\n'+tags.join(' ');
 };
 ['publishBand','publishDate','publishVenue','publishLink','publishExtra'].forEach(id=>$('#'+id).addEventListener('input',update));
 $('#publishPlatform').onchange=()=>{$('#publishStatus').textContent='Anpassa texten efter kanalens format och publiceringsregler.'};
 $('#publishCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('#publishText').value);$('#publishStatus').textContent='Texten kopierades.'}catch{$('#publishText').focus();$('#publishText').select();$('#publishStatus').textContent='Markera texten och kopiera den manuellt.'}};
 $('#publishDownload').onclick=()=>download(new Blob([$('#publishText').value],{type:'text/plain;charset=utf-8'}),cleanName(project.name)+'-publicering.txt');
 update();
}

$('#exportBtn').addEventListener('click',()=>{
 setTimeout(()=>{
  const campaign=$('#downloadCampaign');
  if(!campaign||$('#printExportFromMenu'))return;
  const button=document.createElement('button');button.id='printExportFromMenu';button.className='btn full';button.textContent='Exportera tryck-PDF · A4 / A3';button.onclick=openPrintExport;
  campaign.after(button);
 },0);
});
