import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";

const source=await readFile(new URL("../dist/poster.js",import.meta.url),"utf8");
const branding=await readFile(new URL("../dist/studio-branding.js",import.meta.url),"utf8");

function renderer(options={}){
  const drawn=[],drawPositions=[],loaded=[],requests=[],fills=[],fillFilters=[],texts=[],scales=[],prepared=[],warnings=[],gradients=[],pixelReads=[],accountCalls=[];
  class Image {
    set src(value){
      this.value=value;
      this.width=options.logoPixels?5:value==="background"?400:100;
      this.height=options.logoPixels?5:value==="background"?200:100;
      loaded.push(value);
      requests.push({src:value,crossOrigin:this.crossOrigin});
      queueMicrotask(()=>value==="broken"?this.onerror():this.onload());
    }
  }
  const noop=()=>{};
  const gradient=()=>{const stops=[];gradients.push(stops);return {stops,addColorStop:(position,color)=>stops.push([position,color])}};
  const ctx={
    createLinearGradient:gradient,createRadialGradient:gradient,
    measureText:()=>({width:0}),drawImage:(image,x,y,w,h)=>{drawn.push(image.value);drawPositions.push({x,y,w,h})},
    fillRect:()=>{fills.push(ctx.fillStyle);fillFilters.push(ctx.filter||"none")},strokeRect:noop,strokeText:noop,fillText:(text,x,y)=>texts.push([text,ctx.fillStyle,x,y]),save:noop,restore:noop,
    beginPath:noop,moveTo:noop,lineTo:noop,quadraticCurveTo:noop,fill:noop,ellipse:noop,stroke:noop,scale:(x,y)=>scales.push([x,y])
  };
  const createCanvas=()=>{const canvas={getContext:()=>({
    drawImage:image=>{canvas.value=image.value},
    createLinearGradient:gradient,fillRect:noop,
    getImageData:(x,y,width,height)=>{pixelReads.push(canvas);if(options.pixelError)throw options.pixelError;const data=new Uint8ClampedArray(width*height*4);if(options.logoPixels){for(let i=0;i<width*height;i++){data[i*4]=255;data[i*4+1]=255;data[i*4+2]=255;data[i*4+3]=255}for(let y=1;y<4;y++)for(let x=1;x<4;x++){const i=(y*width+x)*4;data[i]=230;data[i+1]=100;data[i+2]=10}const center=(2*width+2)*4;data[center]=255;data[center+1]=255;data[center+2]=255}return {data}},
    putImageData:imageData=>{canvas.pixels=imageData.data}
  })};prepared.push(canvas);return canvas};
  const canvas={getContext:()=>ctx};
  const context=vm.createContext({Image,URL,console:{warn:(...args)=>warnings.push(args)},StudioConfig:{accountsEnabled:!options.newMode},StudioAuth:{hasPaidAccess:async()=>{accountCalls.push(true);return options.paid!==false}},document:{baseURI:"https://example.com/",createElement:createCanvas}});
  vm.runInContext(branding,context);
  vm.runInContext(source,context);
  return {drawn,drawPositions,loaded,requests,fills,fillFilters,texts,scales,canvas,ctx,prepared,warnings,gradients,pixelReads,accountCalls,render:(band,index,format,background,scale,event,backgroundImage,theme)=>context.renderPoster(canvas,event||{band:"Band",date:"2027-01-01",venue:"Parken"},band,index,format,background,scale,backgroundImage,theme)};
}

test("posters show the full date range for multi-day events",async()=>{
  const result=renderer();
  await result.render({},0,"Affisch 4:5",null,1,{band:"Sounders",date:"2027-04-11",end_date:"2027-04-12",venue:"M/S Birka Gotland"});
  assert.ok(result.texts.some(([text])=>text==="11–12 APRIL 2027"));
});

test("open mode adds visible text branding without checking account access",async()=>{
  for(const format of ["Affisch 4:5","Facebook"])for(const scale of [1,3]){
    const result=renderer({newMode:true});
    await result.render({photo:"photo"},0,format,null,scale);
    assert.ok(result.texts.some(([text,color])=>text==="Skapad med SimonsDansStudio.se"&&color==="#ffffff"));
    assert.ok(!result.fills.includes("rgba(0,0,0,0.78)"));
    assert.equal(result.accountCalls.length,0);
    assert.ok(!result.loaded.includes("/promohub/assets/simons-dansmedia-logo.png"));
  }
});

test("branding stays above required photo credits",async()=>{
  const result=renderer({newMode:true});
  await result.render({photo:"photo",photoCredit:{author:"Fotograf",changes:"Beskuren",source:"https://example.com"}},0,"Affisch 4:5");
  const watermark=result.texts.find(([text])=>text==="Skapad med SimonsDansStudio.se");
  const credit=result.texts.find(([text])=>text.includes("Fotograf"));
  assert.ok(watermark[3]<credit[3]);
});

test("high-resolution rendering preserves all designs and formats",async()=>{
  for(const [format,width,height] of [
    ["Affisch 4:5",1080,1350],["Instagram",1080,1080],["Story",1080,1920],
    ["Facebook",1200,630],["Liggande",1920,1080]
  ]){
    for(const [index,expected] of [[0,["photo"]],[1,["logo"]],[2,["logo","photo"]]]){
      const {render,canvas,ctx,scales,drawn}=renderer();
      await render({photo:"photo",logo:"logo"},index,format,null,3);
      assert.equal(canvas.width,width*3);
      assert.equal(canvas.height,height*3);
      assert.deepEqual(scales,[[3,3]]);
      assert.equal(ctx.imageSmoothingQuality,"high");
      assert.deepEqual(drawn,expected);
    }
  }
  const {render,canvas,scales}=renderer();
  await render({},0,"Facebook");
  assert.equal(canvas.width,1200);
  assert.equal(canvas.height,630);
  assert.deepEqual(scales,[[1,1]]);
});

test("free poster previews and exports carry the watermark while paid exports do not",async()=>{
  const watermark="/promohub/assets/simons-dansmedia-logo.png";
  for(const format of ["Affisch 4:5","Facebook"]){
    for(const scale of [1,3]){
      const free=renderer({paid:false});
      await free.render({photo:"photo"},0,format,null,scale);
      assert.ok(free.drawn.includes(watermark));
      const paid=renderer();
      await paid.render({photo:"photo"},0,format,null,scale);
      assert.ok(!paid.drawn.includes(watermark));
      assert.ok(!paid.loaded.includes(watermark));
    }
  }
});

test("HTTP images use CORS even with relative or protocol-relative URLs",async()=>{
  const {render,requests}=renderer();
  for(const photo of ["image.jpg","//other.example/image.jpg","HTTPS://other.example/image.jpg","data:image/png;base64,abc"]){
    await render({photo},0);
  }
  assert.deepEqual(requests.map(r=>r.crossOrigin),["anonymous","anonymous","anonymous",undefined]);
});

test("failed image loads can be retried",async()=>{
  const {render,loaded}=renderer();
  await assert.rejects(render({photo:"broken"},0),/CORS/);
  await assert.rejects(render({photo:"broken"},0),/CORS/);
  assert.equal(loaded.length,2);
});

test("poster designs draw only their assigned press material",async()=>{
  for(const format of ["Affisch 4:5","Facebook"]){
    for(const [index,expected] of [[0,["photo"]],[1,["logo"]],[2,["logo","photo"]]]){
      const {drawn,loaded,render}=renderer();
      await render({photo:"photo",logo:"logo"},index,format);
      assert.deepEqual(drawn,expected);
      assert.deepEqual([...loaded].sort(),[...expected].sort());
    }
  }
});

test("all poster designs blend the edges of every displayed photo and logo",async()=>{
  for(const [band,index,expectedImages] of [
    [{photo:"photo",logo:"logo"},0,1],
    [{photo:"photo",logo:"logo"},1,1],
    [{photo:"photo",logo:"logo"},2,2],
    [{simonPhoto:"simon-photo"},3,1]
  ]){
    const {render,gradients}=renderer();
    await render(band,index,"Affisch 4:5");
    assert.equal(gradients.filter(stops=>stops.some(([,color])=>color==="rgba(0, 0, 0, 1)")).length,expectedImages*4);
  }

  const pair={band:"Band A + Band B",bands:["Band A","Band B"],date:"2027-01-01",venue:"Parken"};
  const {render,gradients}=renderer();
  await render([{photo:"photo-a",logo:"logo-a"},{photo:"photo-b",logo:"logo-b"}],2,"Affisch 4:5",null,1,pair);
  assert.equal(gradients.filter(stops=>stops.some(([,color])=>color==="rgba(0, 0, 0, 1)")).length,16);
});

test("licensed photos are credited in single and double posters only when shown",async()=>{
  const credit={author:"Anders Henrikson",changes:"Beskuren av Luca Lindholm",source:"https://commons.wikimedia.org/?curid=166122458"};
  const band={photo:"photo",logo:"logo",photoCredit:credit};
  for(const [index,expected] of [[0,true],[1,false],[2,true]]){
    const {render,texts}=renderer();
    await render(band,index,"Facebook");
    assert.equal(texts.some(([text])=>text.includes("Anders Henrikson")),expected);
    assert.equal(texts.some(([text])=>text.includes("creativecommons.org/licenses/by/2.0")),expected);
  }
  const {render,texts}=renderer();
  await render([{photo:"photo",photoCredit:credit},{logo:"other-logo"}],1,"Affisch 4:5",null,1,{band:"A + B",bands:["A","B"],date:"2027-01-01",venue:"Parken"});
  assert.ok(texts.some(([text])=>text.includes("Anders Henrikson")));
});

test("share-alike photos include their license and adaptation notice",async()=>{
  const credit={id:"CC-BY-SA-4.0",author:"AleWi",changes:"Beskuren",source:"https://commons.wikimedia.org/?curid=123"};
  const {render,texts}=renderer();
  await render({photo:"photo",photoCredit:credit},0);
  assert.ok(texts.some(([text])=>text.includes("creativecommons.org/licenses/by-sa/4.0")));
  assert.ok(texts.some(([text])=>text.includes("Bearbetning delas under CC BY-SA 4.0")));
});

test("white logo backgrounds become transparent without removing interior white details",async()=>{
  const {render,prepared}=renderer({logoPixels:true});
  await render({logo:"logo"},1);
  const pixels=prepared[0].pixels;
  assert.equal(pixels[3],0);
  assert.equal(pixels[(2*5+2)*4+3],255);
});

test("inaccessible logo pixels keep the original visible and report the restriction",async()=>{
  const error=new Error("Tainted canvas");error.name="SecurityError";
  const {render,drawn,pixelReads,warnings}=renderer({pixelError:error});
  await render({logo:"logo"},1);
  await render({logo:"logo"},2);
  assert.deepEqual(drawn,["logo","logo"]);
  assert.equal(pixelReads.length,1);
  assert.equal(warnings.length,1);
  assert.match(warnings[0][0],/localhost:3000.*CORS/);
});

test("unexpected errors reading logo pixels are not suppressed",async()=>{
  const error=new Error("Unexpected failure");
  await assert.rejects(renderer({pixelError:error}).render({logo:"logo"},1),error);
});

test("double-dance posters combine both band names and matching media",async()=>{
  const bands=[{photo:"photo-a",logo:"logo-a"},{photo:"photo-b",logo:"logo-b"}];
  const event={band:"Band A + Band B",bands:["Band A","Band B"],date:"2027-01-01",venue:"Parken"};
  for(const [index,expected] of [[0,["photo-a","photo-b"]],[1,["logo-a","logo-b"]],[2,["photo-a","logo-a","photo-b","logo-b"]]]){
    const {drawn,texts,render}=renderer();
    await render(bands,index,"Affisch 4:5",null,1,event);
    assert.deepEqual(drawn,expected);
    assert.ok(texts.some(([text])=>text==="BAND A"));
    assert.ok(texts.some(([text])=>text==="BAND B"));
    assert.ok(texts.some(([text])=>text==="D U B B E L D A N S  ·  NONSTOP"));
  }
});

test("double-dance designs use each band's available material when preferred images are missing",async()=>{
  const event={band:"Band A + Band B",bands:["Band A","Band B"],date:"2027-01-01",venue:"Parken"};
  const cases=[
    [0,[{logo:"logo-a"},{photo:"photo-b"}],["logo-a","photo-b"]],
    [1,[{photo:"photo-a"},{simonPhoto:"simon-b"}],["photo-a","simon-b"]],
    [2,[{simonPhoto:"simon-a"},{logo:"logo-b"}],["simon-a","logo-b"]],
    [3,[{simonPhoto:"simon-a"},{photo:"photo-b",logo:"logo-b"}],["simon-a","photo-b"]]
  ];
  for(const format of ["Affisch 4:5","Facebook"])for(const [index,bands,expected] of cases){
    const {drawn,drawPositions,render}=renderer();
    await render(bands,index,format,null,1,event);
    assert.deepEqual(drawn,expected);
    if(format==="Facebook")assert.ok(drawPositions[0].y<drawPositions[1].y);
    else assert.ok(drawPositions[0].x<drawPositions[1].x);
  }
});

test("double-dance missing or broken assets use a fallback or a named placeholder",async()=>{
  const event={band:"Band A + Band B",bands:["Band A","Band B"],date:"2027-01-01",venue:"Parken"};
  for(const format of ["Affisch 4:5","Facebook"])for(const index of [0,1,2,3]){
    const {drawn,texts,warnings,render}=renderer();
    await render([{simonPhoto:"broken",photo:"photo-a"},{}],index,format,null,1,event);
    assert.deepEqual(drawn,["photo-a"]);
    assert.equal(texts.filter(([text])=>text==="BAND B").length,2);
    if(index===3)assert.equal(warnings.length,1);
  }
  const {drawn,texts,render}=renderer();
  await render([{},{}],3,"Affisch 4:5",null,1,event);
  assert.deepEqual(drawn,[]);
  assert.equal(texts.filter(([text])=>text==="BAND A").length,2);
  assert.equal(texts.filter(([text])=>text==="BAND B").length,2);
});

test("Simon design uses only its matched group photo",async()=>{
  const {drawn,loaded,render}=renderer();
  await render({photo:"press-photo",logo:"logo",simonPhoto:"simon-photo"},3,"Facebook");
  assert.deepEqual(drawn,["simon-photo"]);
  assert.deepEqual(loaded,["simon-photo"]);
});

test("missing and unused material does not prevent rendering",async()=>{
  for(const [band,index,expected] of [
    [{logo:"logo"},0,[]],
    [{photo:"photo"},1,[]],
    [{logo:"logo"},2,["logo"]],
    [{photo:"photo"},2,["photo"]],
    [{photo:"photo",logo:"broken"},0,["photo"]],
    [{photo:"broken",logo:"logo"},1,["logo"]]
  ]){
    const {drawn,render}=renderer();
    await render(band,index);
    assert.deepEqual(drawn,expected);
  }
});

test("custom backgrounds apply to each design with readable text",async()=>{
  for(const index of [0,1,2]){
    for(const [background,foreground] of [["#ffffff","#171717"],["#000000","#fff9ea"]]){
      const {fills,texts,render}=renderer();
      await render({},index,"Affisch 4:5",background);
      assert.equal(fills[0],background);
      assert.equal(texts.find(([text])=>text==="BAND")[1],foreground);
    }
  }
  await assert.rejects(renderer().render({},0,"Affisch 4:5","invalid"),/Ogiltig bakgrundsfärg/);
});

test("poster backgrounds are brightened without washing out their colors",async()=>{
  for(const index of [0,1,2,3]){
    const {fills,fillFilters,ctx,render}=renderer();
    await render({},index);
    assert.equal(fillFilters[0],"brightness(1.22)",`style ${index} should be brightened`);
    assert.ok(!fills.includes("rgba(255,255,255,0.18)"),"background colors should not be washed out");
    assert.equal(ctx.filter,"none","background filter should not affect poster text or photos");
  }
  for(const options of [
    {backgroundImage:"background"},
    {theme:"country"},
    {color:"#666666"}
  ]){
    const {fillFilters,texts,render}=renderer();
    await render({},0,"Affisch 4:5",options.color||null,1,null,options.backgroundImage||null,options.theme||null);
    assert.equal(fillFilters[0],"brightness(1.22)");
    if(options.color)assert.equal(texts.find(([text])=>text==="Parken")[1],"#171717");
  }
});

test("background images fill each poster format without distortion or blank edges",async()=>{
  for(const [format,width,height] of [["Affisch 4:5",1080,1350],["Instagram",1080,1080],["Story",1080,1920],["Facebook",1200,630],["Liggande",1920,1080]]){
    for(const index of [0,1,2,3]){
      const {render,drawn,drawPositions,fills}=renderer();
      await render({photo:"photo",logo:"logo",simonPhoto:"simon"},index,format,null,3,undefined,"background");
      assert.equal(drawn[0],"background");
      const {x,y,w,h}=drawPositions[0];
      assert.equal(w/h,2);
      assert.ok(x<=0&&y<=0&&x+w>=width&&y+h>=height);
      assert.ok(Math.abs(x+(w-width)/2)<1e-8&&Math.abs(y+(h-height)/2)<1e-8);
      assert.equal(fills[1],"rgba(0,0,0,0.62)");
    }
  }
  await assert.rejects(renderer().render({},0,"Facebook",null,1,undefined,"broken"),/bild kunde inte läsas/);
});

test("themed backgrounds remain distinct and retain poster content across formats and export scales",async()=>{
  const backgrounds=new Set();
  for(const theme of ["country","dansbana","natt"]){
    for(const format of ["Affisch 4:5","Story","Facebook"]){
      for(const index of [0,1,2,3]){
        const preview=renderer(),exported=renderer();
        await preview.render({photo:"photo",logo:"logo",simonPhoto:"simon"},index,format,null,1,undefined,null,theme);
        await exported.render({photo:"photo",logo:"logo",simonPhoto:"simon"},index,format,null,3,undefined,null,theme);
        assert.deepEqual(preview.gradients,exported.gradients);
        assert.deepEqual(preview.drawn,exported.drawn);
        assert.ok(preview.texts.some(([text,color])=>text==="BAND"&&color==="#fff9ea"));
        if(format==="Affisch 4:5"&&index===0)backgrounds.add(JSON.stringify(preview.gradients[0]));
      }
    }
  }
  assert.equal(backgrounds.size,3);
  await assert.rejects(renderer().render({},0,"Facebook",null,1,undefined,null,"unknown"),/Okänt bakgrundstema/);
});
