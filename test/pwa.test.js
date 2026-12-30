import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";

const source=await readFile(new URL("../dist/pwa.js",import.meta.url),"utf8");

function installPage({standalone=false,secure=true}={}){
  const listeners={},buttonListeners={},warnings=[],registrations=[];
  const banner={hidden:false},button={addEventListener:(name,fn)=>{buttonListeners[name]=fn}},help={opened:0,showModal(){this.opened++}};
  const window={isSecureContext:secure,matchMedia:()=>({matches:standalone}),addEventListener:(name,fn)=>{listeners[name]=fn}};
  const navigator={serviceWorker:{register:async path=>{registrations.push(path)}}};
  const document={getElementById:id=>({installBanner:banner,installApp:button,installHelp:help})[id]};
  vm.runInNewContext(source,{window,navigator,document,console:{error:(...args)=>warnings.push(args)}});
  return {banner,help,listeners,buttonListeners,warnings,registrations};
}

test("manifest and install icons are valid and available in the published site",async()=>{
  const root=new URL("../dist/",import.meta.url);
  const manifest=JSON.parse(await readFile(new URL("manifest.webmanifest",root),"utf8"));
  const html=await readFile(new URL("index.html",root),"utf8");
  assert.equal(manifest.display,"standalone");
  assert.equal(manifest.start_url,"./");
  assert.match(html,/rel="manifest" href="manifest\.webmanifest"/);
  assert.match(html,/rel="apple-touch-icon" href="icon-180\.png"/);
  for(const [file,size] of [["icon-180.png",180],...manifest.icons.map(icon=>[icon.src,Number.parseInt(icon.sizes,10)])]){
    const png=await readFile(new URL(file,root));
    assert.equal(png.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
    assert.equal(png.readUInt32BE(16),size);
    assert.equal(png.readUInt32BE(20),size);
  }
  assert.deepEqual(manifest.icons.map(icon=>icon.sizes),["192x192","512x512"]);
});

test("native installation is offered and the banner disappears after installation",async()=>{
  const page=installPage();
  let prevented=false,prompted=false;
  const event={preventDefault(){prevented=true},async prompt(){prompted=true},userChoice:Promise.resolve({outcome:"accepted"})};
  page.listeners.beforeinstallprompt(event);
  await page.buttonListeners.click();
  assert.equal(prevented,true);
  assert.equal(prompted,true);
  assert.equal(page.help.opened,0);
  assert.deepEqual(page.registrations,["service-worker.js"]);
  page.listeners.appinstalled();
  assert.equal(page.banner.hidden,true);
});

test("manual instructions remain available and install errors are reported",async()=>{
  const page=installPage({secure:false});
  await page.buttonListeners.click();
  assert.equal(page.help.opened,1);
  assert.deepEqual(page.registrations,[]);
  page.listeners.beforeinstallprompt({preventDefault(){},async prompt(){throw Error("Unavailable")}});
  await page.buttonListeners.click();
  assert.equal(page.help.opened,2);
  assert.equal(page.warnings.length,1);
  assert.equal(installPage({standalone:true}).banner.hidden,true);
});
