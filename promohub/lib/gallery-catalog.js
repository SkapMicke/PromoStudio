'use strict';
// Parser for public JS data files: accepts literal arrays/objects only. Never executes fetched code.
function parseLiteral(source,start){
 let i=start,depth=0,nodes=0;
 function ws(){while(i<source.length){if(/\s/.test(source[i])){i++;continue}if(source.slice(i,i+2)==='//'){const e=source.indexOf('\n',i+2);i=e<0?source.length:e+1;continue}if(source.slice(i,i+2)==='/*'){const e=source.indexOf('*/',i+2);if(e<0)throw Error('comment');i=e+2;continue}break}}
 function string(){const q=source[i++];let out='';while(i<source.length){let c=source[i++];if(c===q)return out;if(c==='\\'){c=source[i++];if(c==='u'){const h=source.slice(i,i+4);if(!/^[a-f0-9]{4}$/i.test(h))throw Error('escape');out+=String.fromCharCode(parseInt(h,16));i+=4}else if(c==='x'){const h=source.slice(i,i+2);if(!/^[a-f0-9]{2}$/i.test(h))throw Error('escape');out+=String.fromCharCode(parseInt(h,16));i+=2}else out+=({n:'\n',r:'\r',t:'\t',b:'\b',f:'\f',v:'\v'})[c]??c}else out+=c}throw Error('string')}
 function val(){ws();if(++nodes>250000||++depth>100)throw Error('too large');let result,c=source[i];if(c==='"'||c==="'")result=string();else if(c==='['){i++;result=[];ws();while(source[i]!==']'){result.push(val());ws();if(source[i]===','){i++;ws();if(source[i]===']')break}else if(source[i]!==']')throw Error('array')}i++}else if(c==='{'){i++;result=Object.create(null);ws();while(source[i]!=='}'){let key;if(source[i]==='"'||source[i]==="'")key=string();else{let m=/^[A-Za-z_$][\w$-]*/.exec(source.slice(i));if(!m)throw Error('key');key=m[0];i+=key.length}ws();if(source[i++]!==':')throw Error('colon');if(!['__proto__','prototype','constructor'].includes(key))result[key]=val();else val();ws();if(source[i]===','){i++;ws();if(source[i]==='}')break}else if(source[i]!=='}')throw Error('object')}i++}else {const m=/^(true|false|null|undefined|-?\d+(?:\.\d+)?(?:e[+-]?\d+)?)/i.exec(source.slice(i));if(!m)throw Error('not literal');i+=m[0].length;result=m[0]==='true'?true:m[0]==='false'?false:['null','undefined'].includes(m[0])?null:Number(m[0])}depth--;return result}
 const value=val();return {value,end:i}
}
function roots(text){
 try{return [JSON.parse(text)]}catch{}
 const list=[];const re=/(?:=|\(|:|\breturn\s+)\s*([\[{])/g;let m;
 while((m=re.exec(text))&&list.length<200){let at=m.index+m[0].lastIndexOf(m[1]);try{let x=parseLiteral(text,at);list.push(x.value);re.lastIndex=x.end}catch{}}
 return list
}
const slug=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const imageIds=v=>{let set=new Set();function walk(x,d=0){if(d>80||x==null)return;if(typeof x==='string'){for(const m of x.matchAll(/([0-9a-f]{24})(?:-(?:480|960|1200|1600|2400))?\.webp\b/gi))set.add(m[1].toLowerCase())}else if(Array.isArray(x))x.forEach(y=>walk(y,d+1));else if(typeof x==='object')Object.values(x).forEach(y=>walk(y,d+1))};walk(v);return [...set]};
function extractAlbums(text,snapshot){
 const known=new Map();for(const a of snapshot){known.set(slug(a.id),a);known.set(slug(a.name),a)}
 const parsed=new Map();
 function record(id,name,images){if(!images.length)return;const prior=parsed.get(id)||{id,name,images:[]};prior.images=[...new Set([...prior.images,...images])];parsed.set(id,prior)}
 function visit(node,key='',depth=0){if(depth>60||node==null||typeof node!=='object')return;
  if(Array.isArray(node)){let found=known.get(slug(key));if(found){record(found.id,found.name,imageIds(node));return}for(let v of node)visit(v,'',depth+1);return}
  const stringKeys=['id','slug','name','title','label','album','albumId','category','band','key'];let candidates=[key,...stringKeys.map(k=>node[k]).filter(x=>typeof x==='string')],found=candidates.map(x=>known.get(slug(x))).find(Boolean);
  if(found){let refs=imageIds(node);if(refs.length){record(found.id,found.name,refs);return}}
  const title=['name','title','label','band','category','album'].map(k=>node[k]).find(x=>typeof x==='string'&&x.length>1&&x.length<100&&!/\.(?:webp|jpg)$/i.test(x));
  const arr=['images','photos','files','items','pictures','gallery'].map(k=>node[k]).find(Array.isArray);
  if(title&&arr){const refs=imageIds(arr);if(refs.length){const id=String(node.id||node.slug||slug(title));if(id.length<120){record(id,title,refs);return}}}
  for(const [k,v] of Object.entries(node))visit(v,k,depth+1)
 }
 for(const root of roots(text))visit(root);
 const result=snapshot.map(a=>{let n=parsed.get(a.id);return n?{...a,images:[...new Set([...n.images,...a.images])]}:{...a,images:[...a.images]}});
 for(const n of parsed.values())if(!result.some(a=>a.id===n.id))result.push(n);
 return {albums:result,matched:parsed.size}
}
module.exports={parseLiteral,roots,extractAlbums};
