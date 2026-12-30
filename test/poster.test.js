import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";

const source=await readFile(new URL("../dist/poster.js",import.meta.url),"utf8");

function renderer(){
  const drawn=[],loaded=[],requests=[],fills=[],texts=[],scales=[];
  class Image {
    set src(value){
      this.value=value;
      this.width=100;
      this.height=100;
      loaded.push(value);
      requests.push({src:value,crossOrigin:this.crossOrigin});
      queueMicrotask(()=>value==="broken"?this.onerror():this.onload());
    }
  }
  const noop=()=>{};
  const gradient={addColorStop:noop};
  const ctx={
    createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
    measureText:()=>({width:0}),drawImage:image=>drawn.push(image.value),
    fillRect:()=>fills.push(ctx.fillStyle),strokeRect:noop,fillText:text=>texts.push([text,ctx.fillStyle]),save:noop,restore:noop,
    beginPath:noop,moveTo:noop,lineTo:noop,fill:noop,ellipse:noop,stroke:noop,scale:(x,y)=>scales.push([x,y])
  };
  const canvas={getContext:()=>ctx};
  const context=vm.createContext({Image,URL,document:{baseURI:"https://example.com/"}});
  vm.runInContext(source,context);
  return {drawn,loaded,requests,fills,texts,scales,canvas,ctx,render:(band,index,format,background,scale)=>context.renderPoster(canvas,{band:"Band",date:"2027-01-01",venue:"Parken"},band,index,format,background,scale)};
}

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
