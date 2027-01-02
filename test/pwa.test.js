import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";

test("the published page no longer offers app installation",async()=>{
  const html=await readFile(new URL("../dist/index.html",import.meta.url),"utf8");
  assert.doesNotMatch(html,/installBanner|installApp|installHelp|rel="manifest"/);
  const source=await readFile(new URL("../dist/pwa.js",import.meta.url),"utf8");
  const registrations=[];
  vm.runInNewContext(source,{
    window:{isSecureContext:true},
    navigator:{serviceWorker:{register:async path=>registrations.push(path)}},
    console
  });
  assert.deepEqual(registrations,["service-worker.js"]);
});
