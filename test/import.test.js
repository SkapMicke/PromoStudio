import test from "node:test";import assert from "node:assert/strict";import {parseCSV,normalize,mergeRows,allowedURL,fetchApproved} from "../lib/import.js";
test("CSV escaping and merge",()=>{const r=normalize(parseCSV('band,date,venue,city,time,status,source_id\nTest,2027-01-16,"Park, södra",A,19,active,1'));let s={events:[],bands:[]};mergeRows(s,r);mergeRows(s,[{...r[0],status:"cancelled",date:"2027-01-17"}]);assert.equal(s.events.length,1);assert.equal(s.bands.length,1);assert.equal(s.events[0].status,"cancelled")});
test("fails closed without permission",async()=>assert.rejects(fetchApproved({DANSLOGEN_ALLOWED:"false"})));
test("validates source",()=>{assert.throws(()=>allowedURL("https://evil.example/"));assert.equal(allowedURL("https://www.danslogen.se/feed.csv").hostname,"www.danslogen.se")});
test("invalid calendar date",()=>assert.throws(()=>normalize([{band:"A",venue:"B",date:"2027-02-31"}])));
