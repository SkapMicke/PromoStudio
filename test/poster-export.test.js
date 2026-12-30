import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";

const source=await readFile(new URL("../dist/app.js",import.meta.url),"utf8");
const helper=source.match(/^function posterBlob\(canvas\).*$/m)[0];
const exporter=protocol=>vm.runInNewContext(helper+"; posterBlob",{location:{protocol}});

test("poster export reports successful and empty results",async()=>{
  const blob={};
  assert.equal(await exporter("https:")({toBlob:callback=>callback(blob)}),blob);
  await assert.rejects(exporter("https:")({toBlob:callback=>callback(null)}),/Kunde inte skapa PNG/);
});

test("poster export explains security errors for local and external images",async()=>{
  const canvas={toBlob:()=>{throw Object.assign(new Error("tainted"),{name:"SecurityError"})}};
  await assert.rejects(exporter("file:")(canvas),/npm start/);
  await assert.rejects(exporter("https:")(canvas),/CORS/);
});
