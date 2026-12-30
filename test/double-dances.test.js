import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {runInNewContext} from "node:vm";

const source=await readFile(new URL("../dist/double-dances.js",import.meta.url),"utf8");
const findDoubleDances=runInNewContext(source+"\nfindDoubleDances");
const event=(band,overrides={})=>({band,date:"2027-01-16",venue:"Parkhallen",city:"Borås",time:"19.00-24.00",...overrides});

test("groups two bands with matching date, venue and time",()=>{
  const groups=findDoubleDances([event("Highlights"),event("Excess")]);
  assert.equal(groups.length,1);
  assert.deepEqual(Array.from(groups[0].events,e=>e.band),["Excess","Highlights"]);
});

test("excludes different times, repeated bands, groups over two, and cancelled dances",()=>{
  const groups=findDoubleDances([
    event("A"),event("B",{time:"20.00-24.00"}),
    event("Same"),event("Same"),
    event("C"),event("D"),event("E"),
    event("Cancelled",{status:"cancelled"}),event("Other")
  ]);
  assert.equal(groups.length,0);
});

test("matches venue and city despite case, spacing and accents",()=>{
  const groups=findDoubleDances([
    event("A",{venue:"  PARKHALLEN ",city:"BORAS"}),
    event("B",{venue:"Parkhallen",city:"Borås"})
  ]);
  assert.equal(groups.length,1);
});
