import {fileURLToPath} from "node:url";
import {buildPressMaterial} from "./press-material.js";

const result=await buildPressMaterial(fileURLToPath(new URL("..",import.meta.url)));
console.log(`${result.photos} pressbilder och ${result.logos} logotyper förberedda.`);
