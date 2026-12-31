import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {runInNewContext} from "node:vm";

test("published pages can display the generated New.json program",async()=>{
  const html=await readFile(new URL("../dist/index.html",import.meta.url),"utf8");
  const stylesheet=await readFile(new URL("../dist/vintage.css",import.meta.url),"utf8");
  const source=JSON.parse(await readFile(new URL("../New.json",import.meta.url),"utf8"));
  const bundled=runInNewContext(await readFile(new URL("../dist/spelningar-data.js",import.meta.url),"utf8")+"\nDANSPROGRAM");

  assert.match(html,/href="vintage\.css"/);
  assert.doesNotMatch(stylesheet,/body\s*>\s*\*\s*\{\s*display\s*:\s*none\s*!important\s*;?\s*\}/);
  assert.equal(bundled.events.length,source.events.length);
  assert.equal(bundled.bands.length,source.bands.length);
});
