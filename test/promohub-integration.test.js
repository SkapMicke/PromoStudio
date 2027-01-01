import test from "node:test";
import assert from "node:assert/strict";
import {readFile,access} from "node:fs/promises";
import {Readable} from "node:stream";
import {dirname,join} from "node:path";
import {fileURLToPath} from "node:url";
import imageGenerate from "../api/promohub/image-generate.js";
import simonImage from "../api/promohub/simon-image.js";

const root=join(dirname(fileURLToPath(import.meta.url)),"..");

function response(){
  return {
    headers:{},
    setHeader(name,value){this.headers[name]=value},
    end(body){this.body=body},
    statusCode:200
  };
}

test("PromoHub is linked from Arbetsplats and opens inside the studio",async()=>{
  const [html,app]=await Promise.all([
    readFile(join(root,"dist","index.html"),"utf8"),
    readFile(join(root,"dist","app.js"),"utf8")
  ]);
  assert.match(html,/data-page="promohub"><span>✦<\/span> PromoHub/);
  assert.match(app,/promohub:"PromoHub"/);
  assert.match(app,/<iframe src="\/promohub\/index\.html"/);
});

test("PromoHub production page has its local frontend assets",async()=>{
  const html=await readFile(join(root,"dist","promohub","index.html"),"utf8");
  const paths=[...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css|png))"/g)].map(match=>match[1]);
  assert.ok(paths.length>0);
  for(const path of paths){
    await access(join(root,"dist","promohub",path));
  }
});

test("integrated image endpoints keep their input validation",async()=>{
  const request=Readable.from([Buffer.from(JSON.stringify({prompt:"A dance poster",width:1080,height:1350}))]);
  request.method="POST";
  request.headers={"content-type":"application/json"};
  const generated=response();
  await imageGenerate(request,generated);
  assert.equal(generated.statusCode,400);
  assert.match(JSON.parse(generated.body).error,/supported image format/i);

  const proxy=response();
  await simonImage({method:"GET",url:"/api/promohub/simon-image?file=../private.webp"},proxy);
  assert.equal(proxy.statusCode,400);
});
