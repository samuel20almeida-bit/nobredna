import {test} from "node:test";
import assert from "node:assert/strict";
import {processAdminCode,normalizeAdminCode,adminCodeMessage} from "../lib/admin-code.ts";
const email="editor@example.invalid";
const env={NOBREDNA_ADMIN_EXTRA_EMAILS:email};
const input={email:" EDITOR@example.invalid ",action:"send"};
const check={...input,action:"verify",token:"00 123-456"};
const service={
 limit:async()=>"ok",generate:async()=>"00123456",deliver:async()=>true,
 verify:async(e,t)=>e===email&&t==="00123456"
};
test("Only numbers of supported lengths, including leading zeroes",()=>{
 for(const value of [null,123456,"12345","12345678912","12xx1234","123.456"])assert.equal(normalizeAdminCode(value),null);
 assert.equal(normalizeAdminCode("012-345"),"012345");
 assert.equal(normalizeAdminCode(check.token),"00123456");
 assert.throws(()=>adminCodeMessage("invalid"));
});
test("Unlisted email never reaches the provider or database",async()=>{
 let calls=0;
 const actions={limit:async()=>{calls++;return "ok"}};
 assert.equal(await processAdminCode(input,{},actions),"email-sent");
 assert.equal(await processAdminCode(check,{},actions),"code-invalid");
 assert.equal(calls,0);
});
test("Only the authorized recipient gets a code, no link or secret in response",async()=>{
 let sent;
 const result=await processAdminCode(input,env,{...service,deliver:async(e,m)=>{sent={e,...m};return true}});
 assert.equal(result,"email-sent");assert.equal(sent.e,email);
 assert.match(sent.text,/00123456/);assert.doesNotMatch(sent.text,/https?:|callback|token_hash/);assert.doesNotMatch(sent.subject,/00123456/);
});
test("Verification requires the correct normalized code and provider confirmation",async()=>{
 assert.equal(await processAdminCode(check,env,service),"code-confirmed");
 assert.equal(await processAdminCode({...check,token:"00123457"},env,service),"code-invalid");
 assert.equal(await processAdminCode({...check,token:""},env,service),"code-invalid");
});
test("Cooldown, lock, expiration and provider errors stop the operation",async()=>{
 for(const [gate,result] of Object.entries({locked:"code-locked",expired:"code-expired",limited:"email-rate-limit",cooldown:"code-cooldown",unavailable:"code-unavailable"})){
   assert.equal(await processAdminCode(check,env,{...service,limit:async()=>gate}),result);
 }
 for(const overrides of [{generate:async()=>null},{deliver:async()=>false},{generate:async()=>{throw Error("provider")}}]){
   assert.equal(await processAdminCode(input,env,{...service,...overrides}),"code-unavailable");
 }
});
