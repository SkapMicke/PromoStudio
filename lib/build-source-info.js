import {fileURLToPath} from "node:url";
import {buildSourceInfo} from "./source-info.js";

const result=await buildSourceInfo(fileURLToPath(new URL("..",import.meta.url)));
console.log(`${result.events} spelningar, ${result.pressImages} pressbilds-/logokällor och ${result.simonPhotos} Simon-bildkällor indexerade.`);
