import {fileURLToPath} from "node:url";
import {buildSimonPhotos} from "./simon-photos.js";

const result=await buildSimonPhotos(fileURLToPath(new URL("..",import.meta.url)));
console.log(`${result.photos} Simon-gruppbilder förberedda.`);
