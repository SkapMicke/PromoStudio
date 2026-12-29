import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const {parseCsv,validateRows,mergeRows}=runInNewContext(readFileSync(new URL("../dist/import-data.js",import.meta.url),"utf8")+"\n({parseCsv,validateRows,mergeRows})",{crypto});

test("imports a Danslogen snapshot and updates the same event on reimport",()=>{
  const snapshot={source:"Danslogen",events:[
    {id:"dl_1",band:"Bandet",date:"2027-01-03",venue:"Parken",time:null,county:"Skåne",notes:"Information"},
    {id:"dl_2",band:"Bandet",date:"2027-01-04",venue:"Parken"}
  ]};
  const state={events:[],bands:[]};
  mergeRows(state,validateRows(snapshot));
  assert.equal(state.events.length,2);
  assert.equal(state.bands.length,1);
  assert.equal(state.events[0].time,"");
  assert.equal(state.events[0].county,"Skåne");
  assert.equal(state.events[0].notes,"Information");
  snapshot.events[0].date="2027-01-05";
  mergeRows(state,validateRows(snapshot));
  assert.equal(state.events.length,2);
  assert.equal(state.events[0].date,"2027-01-05");
});

test("preserves ordinary CSV and JSON imports and rejects invalid snapshots",()=>{
  const row=validateRows(parseCsv("band,date,venue\nBand,2027-02-01,Park"))[0];
  assert.equal(row.band,"Band");
  assert.equal(row.source_id,"");
  assert.equal(validateRows([{band:"Band",date:"2027-02-01",venue:"Park",source_id:"original"}])[0].source_id,"original");
  assert.throws(()=>validateRows({source:"Danslogen",events:[{band:"Band",date:"2027-02-31",venue:"Park"}]}));
  assert.throws(()=>validateRows({source:"Danslogen",events:[]}));
});

test("the bundled program matches the source file",()=>{
  const source=JSON.parse(readFileSync(new URL("../SDM-Danslogen-Spelningar-2027.json",import.meta.url),"utf8"));
  const bundled=runInNewContext(readFileSync(new URL("../dist/spelningar-data.js",import.meta.url),"utf8")+"\nDANSPROGRAM");
  const fields=r=>[r.source_id,r.band,r.date,r.venue,r.city,r.time,r.status];
  assert.equal(JSON.stringify(validateRows(bundled).map(fields)),JSON.stringify(validateRows(source).map(fields)),"Kör npm run generate:events för att uppdatera kopian.");
});
