import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

test("published pages are fully hidden while the source files stay in place",async()=>{
  const html=await readFile(new URL("../dist/index.html",import.meta.url),"utf8");
  const stylesheet=await readFile(new URL("../dist/vintage.css",import.meta.url),"utf8");
  const events=await readFile(new URL("../SDM-Danslogen-Spelningar-2027.json",import.meta.url),"utf8");

  assert.match(html,/href="vintage\.css"/);
  assert.match(stylesheet,/body\s*>\s*\*\s*\{\s*display\s*:\s*none\s*!important\s*;?\s*\}/);
  assert.ok(JSON.parse(events).events.length>0);
});
