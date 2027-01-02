import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";

const source=await readFile(new URL("../dist/schedule.js",import.meta.url),"utf8");
const branding=await readFile(new URL("../dist/studio-branding.js",import.meta.url),"utf8");

function renderer(options={}){
  const texts=[],drawn=[],grad={addColorStop(){}};
  const ctx={
    measureText:text=>({width:text.length*14}),fillRect(){},strokeRect(){},strokeText(){},save(){},restore(){},
    createLinearGradient:()=>grad,fillText:(text,x,y)=>texts.push({text,x,y})
  };
  const canvas={getContext:()=>ctx};
  const context=vm.createContext({
    loadPairAsset:async(band,keys)=>{const key=keys.find(key=>band[key]);return key?{image:band[key],key}:null},
    transparentLogo:image=>"transparent:"+image,drawPhoto:(_ctx,image)=>drawn.push(image),
    fitText:(_ctx,text,x,y)=>texts.push({text,x,y}),
    photoCreditHeight:credits=>credits.length?60:0,
    drawPhotoCredits:(_ctx,credits)=>credits.forEach(credit=>texts.push({text:credit.author})),
    StudioConfig:{accountsEnabled:!options.newMode}
  });

  vm.runInContext(branding,context);
  vm.runInContext(source,context);
  return {context,canvas,texts,drawn};
}

test("open mode adds text branding to schedule posters",async()=>{
  const {context,canvas,texts}=renderer({newMode:true});
  const band={name:"Band",photo:"photo",photoCredit:{author:"Fotograf"}};
  await context.renderSchedulePoster(canvas,band,{label:"JANUARI 2027"},[event("2027-01-27","Folkets Park")]);
  const watermark=texts.find(item=>item.text==="Skapad med SimonsDansStudio.se");
  assert.ok(watermark.y<canvas.height-60);
});

function event(date,venue,extra={}){return {band:"Sounders",date,venue,city:"",time:"",status:"active",...extra}}

test("schedule posters credit licensed photos but not unused photos",async()=>{
  const {context,canvas,texts}=renderer();
  const band={name:"Nick Borgen",photo:"photo",logo:"logo",photoCredit:{author:"Anders Henrikson"}};
  const events=[event("2027-01-27","Folkets Park")],period={label:"JANUARI 2027"};
  await context.renderSchedulePoster(canvas,band,period,events,"photo");
  assert.ok(texts.some(item=>item.text==="Anders Henrikson"));
  texts.length=0;
  await context.renderSchedulePoster(canvas,band,period,events,"logo");
  assert.ok(!texts.some(item=>item.text==="Anders Henrikson"));
});

test("period boundaries include the complete week, month, summer and year",()=>{
  const {context}=renderer();
  for(const [type,value,start,end] of [
    ["week","2027-01-01","2026-12-28","2027-01-04"],
    ["month","2028-02","2028-02-01","2028-03-01"],
    ["summer","2027","2027-06-01","2027-09-01"],
    ["year","2027","2027-01-01","2028-01-01"]
  ]){
    const range=context.scheduleRange(type,value);
    assert.equal(range.start,start);
    assert.equal(range.end,end);
  }
  assert.throws(()=>context.scheduleRange("week","2027-02-30"),/giltigt datum/);
  assert.throws(()=>context.scheduleRange("month","2027-13"),/giltig månad/);
  assert.throws(()=>context.scheduleRange("year",""),/giltigt år/);
});

test("events expire at their end time in Sweden, including overnight and date-only events",()=>{
  const {context}=renderer(),passed=(event,now)=>context.eventHasPassed(event,new Date(now));
  const sameDay=event("2027-07-01","Sommarkväll",{time:"18.00-20.00"});
  assert.equal(passed(sameDay,"2027-07-01T19:59:00+02:00"),false);
  assert.equal(passed(sameDay,"2027-07-01T20:00:00+02:00"),true);

  const overnight=event("2027-07-01","Nattdans",{time:"23.00-01.00"});
  assert.equal(passed(overnight,"2027-07-02T00:59:00+02:00"),false);
  assert.equal(passed(overnight,"2027-07-02T01:00:00+02:00"),true);
  const nextDay=event("2027-07-01","Heldag",{start_time:"20:00",end_time:"22:00",end_day_offset:1});
  assert.equal(passed(nextDay,"2027-07-01T23:59:00+02:00"),false);
  assert.equal(passed(nextDay,"2027-07-02T22:00:00+02:00"),true);
  const multiDay=event("2027-04-11","Kryssning",{end_date:"2027-04-12"});
  assert.equal(passed(multiDay,"2027-04-12T23:59:00+02:00"),false);
  assert.equal(passed(multiDay,"2027-04-13T00:00:00+02:00"),true);
  assert.equal(passed(event("2027-07-01","Utan tid"),"2027-07-01T23:59:00+02:00"),false);
  assert.equal(passed(event("2027-07-01","Utan tid"),"2027-07-02T00:00:00+02:00"),true);
});

test("schedule selection hides events whose end time has passed",()=>{
  const {context}=renderer();
  const events=[
    event("2027-06-01","Har passerat",{time:"18.00-19.59"}),
    event("2027-06-01","Pågår snart",{time:"20.00-21.00"})
  ];
  const selected=context.scheduleEvents(events,"sounders","summer","2027",new Date("2027-06-01T20:00:00+02:00"));
  assert.deepEqual(selected.events.map(item=>item.venue),["Pågår snart"]);
});

test("selection sorts every matching event and includes marked cancellations",()=>{
  const {context}=renderer();
  const events=[
    event("2027-09-01","Utanför"),
    event("2027-08-31","Inställd plats",{status:"cancelled"}),
    event("2027-06-01","Sent",{time:"21.00"}),
    event("2027-06-01","Tidigt",{time:"18.00"}),
    event("2027-07-01","Annat band",{band:"Andra"}),
    event("2027-05-31","Före")
  ];
  const selected=context.scheduleEvents(events,"sounders","summer","2027",new Date("2027-01-01T12:00:00+01:00"));
  assert.equal(JSON.stringify(selected.events.map(e=>e.venue)),JSON.stringify(["Tidigt","Sent","Inställd plats"]));
  assert.equal(selected.events[2].status,"cancelled");
  assert.throws(()=>context.scheduleEvents(events,"","year","2027"),/Välj ett band/);
});

test("long schedules fit on one image with all events and month headings",async()=>{
  const {context,canvas,texts,drawn}=renderer();
  const events=Array.from({length:78},(_,i)=>event(`2027-${String(Math.floor(i/7)+1).padStart(2,"0")}-${String(i%7+1).padStart(2,"0")}`,`Plats${i}`,{city:"Ort",time:"19.00",status:i===30?"cancelled":"active"}));
  await context.renderSchedulePoster(canvas,{name:"Sounders",photo:"band-photo"},{label:"ÅRSPROGRAM 2027"},events);
  assert.equal(canvas.width,1600);
  assert.ok(canvas.height>1350);
  assert.deepEqual(drawn,["band-photo"]);
  for(let i=0;i<78;i++)assert.equal(texts.filter(item=>new RegExp(`^Plats${i}(?:\\s|$)`).test(item.text)).length,1);
  assert.ok(texts.some(item=>item.text.includes("INSTÄLLD")));
  assert.ok(texts.some(item=>item.text==="JUNI 2027"));
  assert.ok(texts.every(item=>item.y<canvas.height));
});

test("long location details wrap without losing text and empty periods are rejected",async()=>{
  const {context,canvas,texts}=renderer();
  const venue="EnMycketLångDansplatsSomBehöverBrytasUtanAttFörsvinna".repeat(3);
  await context.renderSchedulePoster(canvas,{name:"Sounders"},{label:"FEBRUARI 2027"},[event("2027-02-01",venue,{city:"Göteborg",time:"19.00"})]);
  assert.equal(canvas.width,1080);
  assert.match(texts.map(item=>item.text).join("").replace(/\s/g,""),new RegExp(venue));
  assert.ok(texts.filter(item=>item.text.includes("Dansplats")).length>1);
  assert.ok(texts.some(item=>item.text.includes("Göteborg")));
  await assert.rejects(context.renderSchedulePoster(canvas,{name:"Sounders"},{label:"FEBRUARI 2027"},[]),/inga spelningar/);
});

test("short schedules balance their content and let the user choose photo or logo",async()=>{
  const {context,canvas,texts,drawn}=renderer();
  const band={name:"Sounders",photo:"band-photo",logo:"band-logo"},period={label:"JANUARI 2027"};
  const events=[event("2027-01-27","Folkets Park",{city:"Falköping",time:"18.00-21.30"})];
  await context.renderSchedulePoster(canvas,band,period,events,"logo");
  assert.deepEqual(drawn,["transparent:band-logo"]);
  const detail=texts.find(item=>item.text.includes("Folkets Park"));
  assert.ok(detail.y>canvas.height*.65&&detail.y<canvas.height*.85);
  drawn.length=0;
  await context.renderSchedulePoster(canvas,band,period,events,"photo");
  assert.deepEqual(drawn,["band-photo"]);
  drawn.length=0;
  await context.renderSchedulePoster(canvas,band,period,events,"logo","alternative-logo");
  assert.deepEqual(drawn,["transparent:alternative-logo"]);
  await assert.rejects(context.renderSchedulePoster(canvas,{name:"Sounders",photo:"band-photo"},period,events,"logo"),/Ingen logotyp/);
  await assert.rejects(context.renderSchedulePoster(canvas,{name:"Sounders",logo:"band-logo"},period,events,"photo"),/Ingen bandbild/);
});
