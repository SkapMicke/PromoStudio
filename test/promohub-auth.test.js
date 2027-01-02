import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {dirname,join} from "node:path";
import {fileURLToPath} from "node:url";
import authConfig from "../api/promohub/auth-config.js";
import inviteUser from "../api/promohub/invite.js";

const root=join(dirname(fileURLToPath(import.meta.url)),"..");

function response(){
  return {
    headers:{},
    setHeader(name,value){this.headers[name]=value},
    end(body){this.body=body},
    statusCode:200
  };
}

test("public auth settings expose only browser configuration and the admin email",async()=>{
  const previousUrl=process.env.SUPABASE_URL,previousAnon=process.env.SUPABASE_ANON_KEY,previousRole=process.env.SUPABASE_SERVICE_ROLE_KEY,previousAdmin=process.env.PROMOHUB_ADMIN_EMAIL;
  process.env.SUPABASE_URL="https://studio.supabase.co";
  process.env.SUPABASE_ANON_KEY="public-anon-key";
  process.env.SUPABASE_SERVICE_ROLE_KEY="server-only-service-key";
  process.env.PROMOHUB_ADMIN_EMAIL="Admin@Example.com";
  try{
    const res=response();
    await authConfig({method:"GET"},res);
    assert.deepEqual(JSON.parse(res.body),{configured:true,url:"https://studio.supabase.co",anonKey:"public-anon-key",adminEmail:"admin@example.com"});
    assert.equal(res.headers["Cache-Control"],"no-store");
  }finally{
    if(previousUrl===undefined)delete process.env.SUPABASE_URL;else process.env.SUPABASE_URL=previousUrl;
    if(previousAnon===undefined)delete process.env.SUPABASE_ANON_KEY;else process.env.SUPABASE_ANON_KEY=previousAnon;
    if(previousRole===undefined)delete process.env.SUPABASE_SERVICE_ROLE_KEY;else process.env.SUPABASE_SERVICE_ROLE_KEY=previousRole;
    if(previousAdmin===undefined)delete process.env.PROMOHUB_ADMIN_EMAIL;else process.env.PROMOHUB_ADMIN_EMAIL=previousAdmin;
  }
});

test("only the verified admin email can send paid invitations",async()=>{
  const previous={};
  for(const key of ["SUPABASE_URL","SUPABASE_ANON_KEY","SUPABASE_SERVICE_ROLE_KEY","PROMOHUB_ADMIN_EMAIL","PROMOHUB_SITE_URL"])previous[key]=process.env[key];
  const originalFetch=global.fetch;
  process.env.SUPABASE_URL="https://studio.supabase.co";
  process.env.SUPABASE_ANON_KEY="public-anon-key";
  process.env.SUPABASE_SERVICE_ROLE_KEY="server-only-key";
  process.env.PROMOHUB_ADMIN_EMAIL="admin@example.com";
  process.env.PROMOHUB_SITE_URL="https://studio.example";
  let calls=0;
  let failEntitlement=false;
  let signedInEmail="ADMIN@example.com";
  global.fetch=async(url,options)=>{
    calls++;
    assert.equal(new URL(url).origin,"https://studio.supabase.co");
    if(new URL(url).pathname==="/auth/v1/user"){
      assert.equal(options.headers.apikey,"public-anon-key");
      assert.equal(options.headers.Authorization,"Bearer admin-session-token");
      return {ok:true,json:async()=>({email:signedInEmail})};
    }
    assert.equal(options.headers.apikey,"server-only-key");
    if(options.method==="POST"){
      assert.equal(new URL(url).searchParams.get("redirect_to"),"https://studio.example/promohub/index.html?invite=1");
      assert.equal(JSON.parse(options.body).email,"dancer@example.com");
      return {ok:true,json:async()=>({id:"auth-user-id"})};
    }
    assert.equal(options.method,"PUT");
    assert.equal(new URL(url).pathname,"/auth/v1/admin/users/auth-user-id");
    assert.deepEqual(JSON.parse(options.body),{app_metadata:{promo_studio_paid:true}});
    return failEntitlement?{ok:false,status:500,json:async()=>({message:"update failed"})}:{ok:true};
  };
  try{
    const denied=response();
    await inviteUser({method:"POST",headers:{},body:{email:"dancer@example.com"}},denied);
    assert.equal(denied.statusCode,401);
    assert.equal(calls,0);

    const invalid=response();
    await inviteUser({method:"POST",headers:{authorization:"Bearer admin-session-token"},body:{email:"not-an-email"}},invalid);
    assert.equal(invalid.statusCode,400);
    assert.equal(calls,0);

    signedInEmail="other@example.com";
    const nonAdmin=response();
    await inviteUser({method:"POST",headers:{authorization:"Bearer admin-session-token"},body:{email:"dancer@example.com"}},nonAdmin);
    assert.equal(nonAdmin.statusCode,403);
    assert.equal(calls,1);

    signedInEmail="ADMIN@example.com";
    const sent=response();
    await inviteUser({method:"POST",headers:{authorization:"Bearer admin-session-token"},body:{email:" Dancer@Example.com "}},sent);
    assert.equal(sent.statusCode,200);
    assert.deepEqual(JSON.parse(sent.body),{sent:true,paidAccess:true});
    assert.equal(calls,4);

    failEntitlement=true;
    const incomplete=response();
    await inviteUser({method:"POST",headers:{authorization:"Bearer admin-session-token"},body:{email:"dancer@example.com"}},incomplete);
    assert.equal(incomplete.statusCode,502);
    assert.match(JSON.parse(incomplete.body).error,/betalåtkomsten kunde inte aktiveras/);
    assert.equal(calls,7);
  }finally{
    global.fetch=originalFetch;
    for(const [key,value] of Object.entries(previous))if(value===undefined)delete process.env[key];else process.env[key]=value;
  }
});

test("PromoHub project rows are restricted to the signed-in owner",async()=>{
  const sql=await readFile(join(root,"supabase","promohub-projects.sql"),"utf8");
  assert.match(sql,/enable row level security/i);
  assert.match(sql,/grant select, insert, update, delete on public\.promohub_projects to authenticated/i);
  assert.match(sql,/owner_id = \(select auth\.uid\(\)\)/i);
  assert.match(sql,/revoke all on public\.promohub_projects from anon/i);
});
