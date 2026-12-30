function scheduleRange(type,value){
  let start,end,label;
  const date=value=>new Date(value+"T00:00:00Z");
  const iso=value=>value.toISOString().slice(0,10);
  if(type==="week"){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(value))throw Error("Välj ett datum i veckan.");
    start=date(value);
    if(Number.isNaN(start.getTime())||iso(start)!==value)throw Error("Välj ett giltigt datum.");
    start.setUTCDate(start.getUTCDate()-(start.getUTCDay()+6)%7);
    end=new Date(start);end.setUTCDate(end.getUTCDate()+7);
    const last=new Date(end);last.setUTCDate(last.getUTCDate()-1);
    const fmt=d=>d.toLocaleDateString("sv-SE",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
    label="VECKOPROGRAM · "+fmt(start)+" – "+fmt(last);
  }else if(type==="month"){
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(value))throw Error("Välj en giltig månad.");
    start=date(value+"-01");end=new Date(start);end.setUTCMonth(end.getUTCMonth()+1);
    label=start.toLocaleDateString("sv-SE",{month:"long",year:"numeric",timeZone:"UTC"}).toLocaleUpperCase("sv-SE");
  }else if(type==="summer"||type==="year"){
    if(!/^\d{4}$/.test(value)||Number(value)<1000||Number(value)>9998)throw Error("Välj ett giltigt år.");
    start=date(value+(type==="summer"?"-06-01":"-01-01"));
    end=date(type==="summer"?value+"-09-01":(Number(value)+1)+"-01-01");
    label=(type==="summer"?"SOMMARPROGRAM ":"ÅRSPROGRAM ")+value;
  }else throw Error("Välj en giltig period.");
  if(Number.isNaN(start.getTime())||Number.isNaN(end.getTime()))throw Error("Perioden kan inte visas.");
  return {start:iso(start),end:iso(end),label};
}

function scheduleEvents(events,band,type,value){
  if(!band)throw Error("Välj ett band.");
  const range=scheduleRange(type,value),name=band.trim().toLocaleLowerCase("sv-SE");
  const selected=events.filter(event=>event.band.trim().toLocaleLowerCase("sv-SE")===name&&event.date>=range.start&&event.date<range.end);
  selected.sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time)||a.venue.localeCompare(b.venue,"sv"));
  return {range,events:selected};
}

function scheduleWrap(ctx,text,maxWidth){
  const lines=[];let line="";
  for(const word of text.split(/\s+/)){
    if(!word)continue;
    if(line&&ctx.measureText(line+" "+word).width<=maxWidth){line+=" "+word;continue}
    if(line){lines.push(line);line=""}
    for(const char of word){
      if(line&&ctx.measureText(line+char).width>maxWidth){lines.push(line);line=""}
      line+=char;
    }
  }
  if(line)lines.push(line);
  return lines;
}

async function renderSchedulePoster(canvas,band,period,events,media="auto",logo=null){
  if(!events.length)throw Error("Det finns inga spelningar under den valda perioden.");
  const mediaKeys={auto:["photo","simonPhoto","logo"],photo:["photo","simonPhoto"],logo:["logo"]};
  if(!Object.prototype.hasOwnProperty.call(mediaKeys,media))throw Error("Välj en giltig bildtyp.");
  const columns=events.length>20?2:1,W=columns===1?1080:1600,margin=70,gap=55,columnWidth=(W-2*margin-(columns-1)*gap)/columns;
  const asset=await loadPairAsset(media==="logo"&&logo?{...band,logo}:band,mediaKeys[media]);
  if(media!=="auto"&&!asset)throw Error(media==="logo"?"Ingen logotyp finns tillgänglig för bandet.":"Ingen bandbild finns tillgänglig för bandet.");
  const image=asset?.key==="logo"?transparentLogo(asset.image):asset?.image;
  const credits=asset?.key==="photo"&&band.photoCredit?[band.photoCredit]:[],creditHeight=photoCreditHeight(credits,1);
  const spacious=events.length<=8,short=events.length<=3,hero=spacious&&image,heroHeight=short?470:315,divider=hero?245+heroHeight+25:276,listStart=divider+50,fontSize=short?38:spacious?34:27,lineHeight=short?48:spacious?43:33;
  const ctx=canvas.getContext("2d");ctx.font=fontSize+"px Arial";
  const columnEvents=columns===1?[events]:[events.slice(0,Math.ceil(events.length/2)),events.slice(Math.ceil(events.length/2))];
  const layouts=columnEvents.map(items=>{
    const rows=[];let month="",height=0;
    for(const event of items){
      const current=event.date.slice(0,7);
      if(current!==month){month=current;const monthHeight=spacious?55:45;rows.push({month,height:monthHeight});height+=monthHeight}
      const details=[event.venue,event.city,event.time,event.status==="cancelled"?"INSTÄLLD":""].filter(Boolean).join("  ·  ");
      const lines=scheduleWrap(ctx,details,columnWidth-115),rowHeight=Math.max(spacious?65:43,lines.length*lineHeight+12);
      rows.push({event,lines,height:rowHeight});height+=rowHeight;
    }
    return {rows,height};
  });
  const H=Math.max(1350,listStart+Math.max(...layouts.map(layout=>layout.height))+105+creditHeight);
  if(H>10000)throw Error("För många spelningar för en bild. Välj en kortare period.");
  canvas.width=W;canvas.height=H;ctx.imageSmoothingQuality="high";
  const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,"#4c3525");bg.addColorStop(.4,"#1d1914");bg.addColorStop(1,"#0c1412");ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  ctx.strokeStyle="#b89057";ctx.lineWidth=2;ctx.strokeRect(25,25,W-50,H-50);
  const titleWidth=image&&!hero?W-450:W-2*margin;
  fitText(ctx,"S P E L P L A N",margin,100,titleWidth,27,"#e5b968","Arial","600","left");
  fitText(ctx,band.name.toLocaleUpperCase("sv-SE"),margin,174,titleWidth,68,"#fff9ea","Georgia","bold","left");
  fitText(ctx,period.label.toLocaleUpperCase("sv-SE"),margin,225,titleWidth,29,"#e5b968","Arial","bold","left");
  if(hero)drawPhoto(ctx,image,margin,245,W-2*margin,heroHeight);
  else if(image)drawPhoto(ctx,image,W-365,55,285,195);
  ctx.fillStyle="#b89057";ctx.fillRect(margin,divider,W-2*margin,2);
  layouts.forEach((layout,i)=>{
    const freeSpace=Math.max(0,H-105-creditHeight-listStart-layout.height),spacing=short?Math.min(85,freeSpace/(events.length+1)):spacious?Math.min(120,freeSpace/events.length):0;
    const x=margin+i*(columnWidth+gap);let y=listStart+(short?(freeSpace-spacing*(events.length-1))/2:0);
    for(const row of layout.rows){
      if(row.month){
        const month=new Date(row.month+"-01T00:00:00Z").toLocaleDateString("sv-SE",{month:"long",year:"numeric",timeZone:"UTC"});
        fitText(ctx,month.toLocaleUpperCase("sv-SE"),x,y,columnWidth,27,"#e5b968","Arial","bold","left");
      }else{
        const day=new Date(row.event.date+"T00:00:00Z").toLocaleDateString("sv-SE",{day:"numeric",month:"short",timeZone:"UTC"}).toLocaleUpperCase("sv-SE");
        fitText(ctx,day,x,y,100,24,"#e5b968","Arial","bold","left");
        ctx.textAlign="left";ctx.font=fontSize+"px Arial";ctx.fillStyle=row.event.status==="cancelled"?"#ffc3ad":"#fff9ea";
        row.lines.forEach((line,j)=>ctx.fillText(line,x+115,y+j*lineHeight));
      }
      y+=row.height+(row.event?spacing:0);
    }
  });
  fitText(ctx,"SIMONS DANSMEDIA  ·  SPELPLAN",W/2,H-creditHeight-42,W-2*margin,20,"#c7a77a","Arial","600");
  drawPhotoCredits(ctx,credits,W,H,1);
}
