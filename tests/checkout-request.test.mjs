import {test} from "node:test";
import assert from "node:assert/strict";
import {checkoutRequest} from "../lib/checkout-request.ts";

test("a stalled checkout body times out without replaying the POST",async t=>{
  const fetch=t.mock.method(globalThis,"fetch",async(_url,{signal})=>({
    json:()=>new Promise((_,reject)=>signal.addEventListener("abort",()=>reject(signal.reason),{once:true})),
  }));
  // Node's native deadline uses an unreferenced timer.
  const guard=setTimeout(()=>{},1000);
  try{
    await assert.rejects(checkoutRequest("/api/contato",{requestId:"same"},10,"Confira a solicitação"),/Confira a solicitação/);
    assert.equal(fetch.mock.callCount(),1);
  }finally{clearTimeout(guard)}
});

test("checkout preserves the API status and explanation for a rejected quote",async t=>{
  t.mock.method(globalThis,"fetch",async()=>Response.json({erro:"CEP indisponível"},{status:422}));
  const {response,data}=await checkoutRequest("/api/frete/cotacao",{},1000,"Confira a conexão");
  assert.equal(response.status,422);
  assert.equal(data.erro,"CEP indisponível");
});
