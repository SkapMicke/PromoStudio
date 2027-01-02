const STYLES=[{name:"Elegant",desc:"Pressbild · svart & guld",color:"#e5b968",background:"#382c1e"},{name:"Scenljus",desc:"Logotyp · blå neon",color:"#89cfff",background:"#121c4e"},{name:"Folkpark",desc:"Pressbild och logotyp · retro",color:"#f8ce92",background:"#623a2a"},{name:"SimonsDansStudio",desc:"Simons gruppbild",color:"#e5b968",background:"#27362e"}];
const FORMATS={"Affisch 4:5":[1080,1350],"Instagram":[1080,1080],"Story":[1080,1920],"Facebook":[1200,630],"Liggande":[1920,1080]};
const BACKGROUND_THEMES={country:"Country",dansbana:"Dansbana",natt:"Stjärnkväll"};
const imageCache=new Map();
const logoCache=new WeakMap();
function imageLoad(src){if(!src)return Promise.resolve(null);if(imageCache.has(src)){const image=imageCache.get(src);imageCache.delete(src);imageCache.set(src,image);return image}const image=new Promise((resolve,reject)=>{const i=new Image();if(/^https?:$/i.test(new URL(src,document.baseURI).protocol))i.crossOrigin="anonymous";i.onload=()=>resolve(i);i.onerror=()=>{imageCache.delete(src);reject(Error("En bild kunde inte läsas. Externa bilder måste tillåta CORS; prova annars att ladda upp bilden."))};i.src=src});imageCache.set(src,image);if(imageCache.size>12)imageCache.delete(imageCache.keys().next().value);return image}
let paidAccessPromise;
async function hasPaidAccess(){if(!globalThis.StudioAuth)return false;if(!paidAccessPromise)paidAccessPromise=globalThis.StudioAuth.hasPaidAccess().finally(()=>{paidAccessPromise=null});return paidAccessPromise}
async function drawPosterWatermark(ctx,W,H,bottomInset){if(!StudioConfig.accountsEnabled){StudioBranding.draw(ctx,W,H,bottomInset);return}if(await hasPaidAccess())return;const image=await imageLoad("/promohub/assets/simons-dansmedia-logo.png");if(!image)throw Error("Vattenstämpelns logotyp kunde inte läsas.");const scale=Math.min(W*.42/image.width,H*.32/image.height),width=image.width*scale,height=image.height*scale;ctx.save();ctx.globalAlpha=.48;ctx.drawImage(image,(W-width)/2,(H-height)/2,width,height);ctx.restore()}
function transparentLogo(image){
if(!image)return image;
if(logoCache.has(image))return logoCache.get(image);
const canvas=document.createElement("canvas"),width=image.naturalWidth||image.width,height=image.naturalHeight||image.height;
canvas.width=width;canvas.height=height;const ctx=canvas.getContext("2d");ctx.drawImage(image,0,0);
let pixels;
try{pixels=ctx.getImageData(0,0,width,height)}catch(error){
if(error.name!=="SecurityError")throw error;
console.warn("Logotypens bakgrund kunde inte göras genomskinlig eftersom webbläsaren blockerar bildens pixlar. Öppna sidan via npm start och http://localhost:3000 eller använd en bildkälla som tillåter CORS.",error);
logoCache.set(image,image);return image
}
const data=pixels.data;
const isWhite=i=>data[i+3]>0&&Math.min(data[i],data[i+1],data[i+2])>=230&&Math.max(data[i],data[i+1],data[i+2])-Math.min(data[i],data[i+1],data[i+2])<=30;
const corners=[0,(width-1)*4,(height-1)*width*4,(height*width-1)*4];
if(new Set(corners.filter(isWhite)).size<3){logoCache.set(image,image);return image}
const queue=new Int32Array(width*height);let tail=0,head=0;
const add=i=>{if(isWhite(i)){data[i+3]=0;queue[tail++]=i/4}};
for(let x=0;x<width;x++){add(x*4);add(((height-1)*width+x)*4)}
for(let y=1;y<height-1;y++){add(y*width*4);add((y*width+width-1)*4)}
while(head<tail){const p=queue[head++],x=p%width,y=(p-x)/width;if(x>0)add((p-1)*4);if(x<width-1)add((p+1)*4);if(y>0)add((p-width)*4);if(y<height-1)add((p+width)*4)}
ctx.putImageData(pixels,0,0);canvas.value=image.value;logoCache.set(image,canvas);return canvas
}
function fitText(ctx,text,x,y,max,size,color,font="Arial",weight="bold",align="center"){ctx.textAlign=align;ctx.fillStyle=color;let s=size;ctx.font=weight+" "+s+"px "+font;while(ctx.measureText(text).width>max&&s>12){s-=2;ctx.font=weight+" "+s+"px "+font;}ctx.fillText(text,x,y);}
function drawPhoto(ctx,img,x,y,w,h){
if(!img)return;
const s=Math.min(w/img.width,h/img.height),photoWidth=img.width*s,photoHeight=img.height*s,photoX=x+(w-photoWidth)/2,photoY=y+(h-photoHeight)/2,edge=Math.min(photoWidth,photoHeight)*.13,canvas=document.createElement("canvas");
canvas.width=photoWidth;canvas.height=photoHeight;const photoCtx=canvas.getContext("2d");photoCtx.drawImage(img,0,0,photoWidth,photoHeight);photoCtx.globalCompositeOperation="destination-out";
const fade=(x1,y1,x2,y2,fillX,fillY,fillW,fillH,reverse=false)=>{const gradient=photoCtx.createLinearGradient(x1,y1,x2,y2);gradient.addColorStop(0,reverse?"rgba(0, 0, 0, 0)":"rgba(0, 0, 0, 1)");gradient.addColorStop(1,reverse?"rgba(0, 0, 0, 1)":"rgba(0, 0, 0, 0)");photoCtx.fillStyle=gradient;photoCtx.fillRect(fillX,fillY,fillW,fillH)};
fade(0,0,0,edge,0,0,photoWidth,edge);
fade(0,photoHeight,0,photoHeight-edge,0,photoHeight-edge,photoWidth,edge);
fade(0,0,edge,0,0,0,edge,photoHeight);
fade(photoWidth,0,photoWidth-edge,0,photoWidth-edge,0,edge,photoHeight);
ctx.drawImage(canvas,photoX,photoY,photoWidth,photoHeight);
}
function photoCreditHeight(credits,k){return credits.length?credits.reduce((sum,c)=>sum+(Math.max(14,18*k)+4)*(c.id==="CC-BY-SA-4.0"?3:2),12):0}
function drawPhotoCredits(ctx,credits,W,H,k){
if(!credits.length)return;
const font=Math.max(14,18*k),lineHeight=font+4,height=photoCreditHeight(credits,k);
ctx.fillStyle="#151515";ctx.fillRect(0,H-height,W,height);
let y=H-height+font+5;
credits.forEach(credit=>{
fitText(ctx,"Foto: "+credit.author+" · "+credit.changes,W/2,y,W-20,font,"#ffffff","Arial","normal");
const shareAlike=credit.id==="CC-BY-SA-4.0",license=shareAlike?"CC BY-SA 4.0 · creativecommons.org/licenses/by-sa/4.0":credit.id==="PERMISSION"?"Används med tillstånd":"CC BY 2.0 · creativecommons.org/licenses/by/2.0";
fitText(ctx,license+" · "+(credit.source||"").replace(/^https:\/\//,""),W/2,y+lineHeight,W-20,font,"#ffffff","Arial","normal");
if(shareAlike)fitText(ctx,"Bearbetning delas under CC BY-SA 4.0",W/2,y+2*lineHeight,W-20,font,"#ffffff","Arial","normal");
y+=lineHeight*(shareAlike?3:2);
});
}
function drawBackgroundTheme(ctx,theme,W,H,k){
ctx.save();
const colors=theme==="country"?["#70451f","#2b180f"]:theme==="dansbana"?["#316d48","#132a1d"]:["#214f8c","#101a34"];
const base=ctx.createLinearGradient(0,0,W,H);base.addColorStop(0,colors[0]);base.addColorStop(1,colors[1]);ctx.fillStyle=base;ctx.fillRect(0,0,W,H);
if(theme==="country"){
for(let n=0;n<6;n++){const x=W*n/6;ctx.fillStyle="#00000022";ctx.fillRect(x,0,3*k,H);ctx.fillStyle="#f1ca8a0d";ctx.fillRect(x+5*k,0,2*k,H);for(let j=0;j<4;j++){ctx.fillStyle="#e9b46b0b";ctx.fillRect(x+W*(.025+j*.032),0,1.5*k,H)}}
ctx.strokeStyle="#d6aa6860";ctx.lineWidth=2*k;ctx.strokeRect(48*k,48*k,W-96*k,H-96*k);
}else if(theme==="dansbana"){
for(let n=0;n<8;n++){const x=W*(.06+n*.125),y=H*(.035+.012*Math.sin(n*Math.PI/7));const glow=ctx.createRadialGradient(x,y,0,x,y,30*k);glow.addColorStop(0,"#ffd78b70");glow.addColorStop(1,"#ffd78b00");ctx.fillStyle=glow;ctx.fillRect(x-30*k,y-30*k,60*k,60*k);ctx.fillStyle="#ffdf9a";ctx.beginPath();ctx.ellipse(x,y,4*k,4*k,0,0,Math.PI*2);ctx.fill()}
ctx.strokeStyle="#ebc47a66";ctx.lineWidth=1.5*k;ctx.beginPath();ctx.moveTo(W*.04,H*.027);ctx.quadraticCurveTo(W*.5,H*.06,W*.96,H*.027);ctx.stroke();
}else{
for(let n=0;n<34;n++){const x=W*((n*137%997)/997),y=H*((n*233%991)/991);if(x>W*.16&&x<W*.84&&y>H*.08&&y<H*.9)continue;const r=(n%4===0?3:1.5)*k;ctx.fillStyle=n%3===0?"#f5dbadbb":"#d4e4ff99";ctx.fillRect(x-r/2,y-r/2,r,r)}
ctx.strokeStyle="#a9c5eb40";ctx.lineWidth=1.5*k;ctx.beginPath();ctx.moveTo(W*.06,H*.14);ctx.lineTo(W*.12,H*.1);ctx.lineTo(W*.17,H*.13);ctx.moveTo(W*.83,H*.87);ctx.lineTo(W*.88,H*.9);ctx.lineTo(W*.94,H*.86);ctx.stroke();
}
ctx.restore();
}
async function loadPairAsset(profile,keys){
for(const key of keys){if(!profile?.[key])continue;try{return {image:await imageLoad(profile[key]),key}}catch(error){console.warn("Kunde inte läsa "+key+" för "+(profile.name||"bandet")+". Provar annat bildmaterial.",error)}}
return null
}
function posterDate(date,endDate){const start=new Date(date+"T12:00:00"),end=endDate?new Date(endDate+"T12:00:00"):null;if(!end||Number.isNaN(end.getTime())||endDate<=date)return start.toLocaleDateString("sv-SE",{weekday:"long",day:"numeric",month:"long",year:"numeric"});if(start.getFullYear()===end.getFullYear()&&start.getMonth()===end.getMonth())return start.getDate()+"–"+end.getDate()+" "+end.toLocaleDateString("sv-SE",{month:"long",year:"numeric"});return start.toLocaleDateString("sv-SE",{day:"numeric",month:"long",year:"numeric"})+" – "+end.toLocaleDateString("sv-SE",{day:"numeric",month:"long",year:"numeric"});}
async function renderPoster(canvas,event,band,index,format="Affisch 4:5",backgroundColor=null,scale=1,backgroundImage=null,backgroundTheme=null){
if(backgroundColor&&!/^#[0-9a-f]{6}$/i.test(backgroundColor))throw Error("Ogiltig bakgrundsfärg.");
if(backgroundTheme&&!Object.prototype.hasOwnProperty.call(BACKGROUND_THEMES,backgroundTheme))throw Error("Okänt bakgrundstema.");
const [W,H]=FORMATS[format]||FORMATS["Affisch 4:5"];canvas.width=W*scale;canvas.height=H*scale;const ctx=canvas.getContext("2d");ctx.scale(scale,scale);ctx.imageSmoothingQuality="high";const k=Math.min(W/1080,H/1350);const landscape=W>H;const bandProfiles=Array.isArray(band)?band:[band];const paired=Array.isArray(event.bands)&&event.bands.length===2;const images=[],logos=[],credits=[],background=await imageLoad(backgroundImage);
if(paired){for(let i=0;i<2;i++){const profile=bandProfiles[i];if(index===2){const photo=await loadPairAsset(profile,["photo"]),logo=await loadPairAsset(profile,["logo"]),fallback=photo||logo?null:await loadPairAsset(profile,["simonPhoto"]);images.push(photo?.image||fallback?.image||null);logos.push(logo?transparentLogo(logo.image):null);if(photo&&profile.photoCredit)credits.push(profile.photoCredit)}else{const asset=await loadPairAsset(profile,index===1?["logo","photo","simonPhoto"]:index===3?["simonPhoto","photo","logo"]:["photo","simonPhoto","logo"]);images.push(asset?.key==="logo"?transparentLogo(asset.image):asset?.image||null);logos.push(null);if(asset?.key==="photo"&&profile.photoCredit)credits.push(profile.photoCredit)}}}
else{for(const profile of bandProfiles){const image=await imageLoad(index===1?null:index===3?profile?.simonPhoto:profile?.photo);images.push(image);logos.push(transparentLogo(await imageLoad(index===0||index===3?null:profile?.logo)));if(image&&index!==3&&profile.photoCredit)credits.push(profile.photoCredit)}}
const image=images[0],logo=logos[0],A=bandProfiles[0]?.color||"#e5b968";const style=STYLES[index];let color=index===0?A:style.color;let primary="#fff9ea",secondary="#e5e0d7";
ctx.filter="brightness(1.22)";
if(backgroundTheme){drawBackgroundTheme(ctx,backgroundTheme,W,H,k);color=backgroundTheme==="natt"?"#c3dfff":"#f2cd91"}else if(background){const s=Math.max(W/background.width,H/background.height),w=background.width*s,h=background.height*s;ctx.fillStyle="#101419";ctx.fillRect(0,0,W,H);ctx.drawImage(background,(W-w)/2,(H-h)/2,w,h);ctx.fillStyle="rgba(0,0,0,0.62)";ctx.fillRect(0,0,W,H)}else{if(backgroundColor){const rgb=[1,3,5].map(i=>Math.min(1,parseInt(backgroundColor.slice(i,i+2),16)/255*1.22)).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);const light=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722>.179;color=light?"#171717":"#ffffff";primary=light?"#171717":"#fff9ea";secondary=light?"#171717":"#e5e0d7";ctx.fillStyle=backgroundColor}else{const bg=ctx.createLinearGradient(0,0,W,H);if(index===0){bg.addColorStop(0,"#50381f");bg.addColorStop(.5,"#241a12");bg.addColorStop(1,"#111315")}else if(index===1){bg.addColorStop(0,"#1a2e82");bg.addColorStop(.55,"#211455");bg.addColorStop(1,"#101e32")}else if(index===3){bg.addColorStop(0,"#304b39");bg.addColorStop(.5,"#1b2b21");bg.addColorStop(1,"#101711")}else{bg.addColorStop(0,"#80502f");bg.addColorStop(.5,"#46212a");bg.addColorStop(1,"#1b2b35")}ctx.fillStyle=bg}ctx.fillRect(0,0,W,H)}ctx.filter="none";
if(!backgroundTheme)for(let n=0;n<12;n++){const x=((n*317+101)%W),y=((n*197+60)%H),r=W*(.1+(n%4)*.06);const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,index===1?"#5d85ed24":index===2?"#edb76516":"#dfaf481b");g.addColorStop(1,"#0000");ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
ctx.strokeStyle=color;ctx.lineWidth=2*k;ctx.globalAlpha=.6;ctx.strokeRect(30*k,30*k,W-60*k,H-60*k);ctx.globalAlpha=1;
if(index===1&&!backgroundTheme){ctx.save();ctx.globalAlpha=.11;ctx.fillStyle="#748bff";for(let n=0;n<6;n++){ctx.beginPath();ctx.moveTo(W*n/5,0);ctx.lineTo(W*(n/5-.18),H);ctx.lineTo(W*(n/5+.07),H);ctx.fill()}ctx.restore()}
if(index===2){ctx.strokeStyle="#f8ce9240";ctx.lineWidth=5*k;ctx.strokeRect(42*k,42*k,W-84*k,H-84*k);if(!landscape){ctx.fillStyle="#f3d9ac";ctx.fillRect(48*k,H*.665,W-96*k,H*.245);ctx.strokeStyle="#6a392a";ctx.strokeRect(60*k,H*.675,W-120*k,H*.225);}}
const f=index===1?"Arial":"Georgia";if(index===1&&!landscape){ctx.fillStyle=backgroundTheme==="country"?"#5a3b29":backgroundTheme==="dansbana"?"#345848":backgroundTheme==="natt"?"#30486c":"#435cbb";ctx.fillRect(0,H*.68,W,H*.23);ctx.fillStyle=backgroundTheme?color:"#89cfff";ctx.fillRect(0,H*.68,W,5*k);}const x=landscape?W*.32:W*.5, max=landscape?W*.55:W*.83;const top=landscape?H*.15:H*.105;
fitText(ctx,paired?"D U B B E L D A N S  ·  NONSTOP":index===1?"LIVE  /  DANSKVÄLL":index===2?"VÄLKOMMEN TILL DANS":"D A N S K V Ä L L",x,top,max,31*k,color,"Arial","600");
if(paired){const titleSize=(landscape?75:65)*k;fitText(ctx,event.bands[0].toLocaleUpperCase("sv-SE"),x,top+H*.105,max,titleSize,primary,f,"bold");fitText(ctx,"+",x,top+H*.15,max,25*k,color,"Arial","bold");fitText(ctx,event.bands[1].toLocaleUpperCase("sv-SE"),x,top+H*.195,max,titleSize,primary,f,"bold")}else fitText(ctx,String(event.band).toUpperCase(),x,top+H*.115,max,(landscape?125:114)*k,primary,f,"bold");
if(index===2&&!paired&&logo)drawPhoto(ctx,logo,x-max*.15,top+H*.13,max*.3,H*.08);
const pw=landscape?W*.33:W*.85,ph=landscape?H*.72:paired?H*.29:H*.36,px=landscape?W*.63:(W-pw)/2,py=landscape?H*.13:paired?H*.35:H*.285;
const mainImage=index===1?logo:image;
if(paired){for(let i=0;i<2;i++){const sx=landscape?px:px+pw*i/2,sy=landscape?py+ph*i/2:py,sw=landscape?pw:pw/2,sh=landscape?ph/2:ph;if(index===2&&images[i]&&logos[i]){drawPhoto(ctx,images[i],sx,sy,sw,sh*.76);drawPhoto(ctx,logos[i],sx+sw*.1,sy+sh*.76,sw*.8,sh*.24)}else if(images[i]||logos[i])drawPhoto(ctx,images[i]||logos[i],sx,sy,sw,sh);else{ctx.save();ctx.strokeStyle=color;ctx.globalAlpha=.45;ctx.lineWidth=2*k;ctx.strokeRect(sx+sw*.08,sy+sh*.2,sw*.84,sh*.6);ctx.globalAlpha=1;fitText(ctx,event.bands[i].toLocaleUpperCase("sv-SE"),sx+sw/2,sy+sh*.53,sw*.72,Math.min(42*k,sh*.16),color,"Arial","bold");ctx.restore()}}}else if(mainImage){drawPhoto(ctx,mainImage,px,py,pw,ph)}else{ctx.save();ctx.strokeStyle=color;ctx.globalAlpha=.45;ctx.lineWidth=2*k;const centerX=px+pw/2,centerY=py+ph/2;for(let i=0;i<5;i++){ctx.beginPath();ctx.ellipse(centerX,centerY,pw*(.10+i*.068),ph*(.13+i*.068),0,0,Math.PI*2);ctx.stroke()}ctx.globalAlpha=1;ctx.font="bold "+(100*k)+"px Georgia";ctx.textAlign="center";ctx.fillStyle=color;ctx.fillText("✦",centerX,centerY+30*k);ctx.restore()}
const y=landscape?H*.50:H*.735;const retro=index===2&&!landscape;const bluePanel=index===1&&!landscape;const infoColor=retro?"#6a392a":bluePanel&&!backgroundTheme?style.color:color;ctx.fillStyle=infoColor;ctx.fillRect(x-max*.45,y-H*.055,max*.9,2*k);fitText(ctx,posterDate(event.date,event.end_date).toLocaleUpperCase("sv-SE"),x,y,max,43*k,infoColor,"Arial","bold");
fitText(ctx,event.venue,x,y+H*.077,max,64*k,retro?"#512a20":bluePanel?"#fff9ea":primary,f,"bold");
fitText(ctx,[event.city,event.time].filter(Boolean).join("  •  "),x,y+H*.134,max,35*k,retro?"#6a392a":bluePanel?"#e5e0d7":secondary,"Arial","600");
const creditHeight=photoCreditHeight(credits,k);
fitText(ctx,event.status==="cancelled"?"INSTÄLLD":event.demo?"EXEMPEL · EJ VERKLIG SPELNING":"SIMONS DANSMEDIA  ·  AUTOPROMO",x,Math.min(landscape?H*.90:H*.945,H-creditHeight-12*k),max,21*k,color,"Arial","600");
drawPhotoCredits(ctx,credits,W,H,k);
await drawPosterWatermark(ctx,W,H,creditHeight);
}
