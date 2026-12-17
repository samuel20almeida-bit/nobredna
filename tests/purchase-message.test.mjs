import {test} from "node:test";
import assert from "node:assert/strict";
import {confirmedPayment,purchaseMessage} from "../lib/purchase-message.ts";
import {whatsappUrl} from "../lib/editorial-workspace.ts";

const summary={subtotal:13880,items:[{title:"Ave, Mulher!",qty:1},{title:"Noiva Apaixonada",qty:1}]};
test("Unpaid request is distinct from a sale and avoids unnecessary contact data",()=>{
 const msg=purchaseMessage("request","ND-123",summary,{name:"José Andrade",cep:"80010001",phone:"41999999999",email:"teste@example.invalid"});
 for(const text of ["José","80010-001","ND-123","Ainda não paguei","Subtotal sem frete","138,80","1 × Ave, Mulher!","Noiva Apaixonada"])assert.ok(msg.includes(text));
 assert.doesNotMatch(msg,/Andrade|41999999999|teste@|confirmado|Total pago/);
 assert.equal(new URL(whatsappUrl("5541988335400",msg)).searchParams.get("text"),msg);
});
test("Payment returns require a server-confirmed paid order without review",()=>{
 for(const status of ["unknown","pending","approved","cancelled","refunded","rejected"])assert.equal(confirmedPayment(status,false),false);
 assert.equal(confirmedPayment("paid",true),false);
 assert.equal(confirmedPayment("paid",false),true);
 const msg=purchaseMessage("paid","NDNA-123",{...summary,shipping:1000});
 assert.match(msg,/Total pago .*148,80/);
 assert.match(msg,/Frete .*10,00/);
 assert.doesNotMatch(msg,/Ainda não|finalizar a compra/);
});
test("Missing snapshot, wrong mode and long book titles preserve the reference",()=>{
 assert.ok(purchaseMessage("request","ND-123").includes("ND-123"));
 assert.ok(!purchaseMessage("paid","NDNA-123",summary).includes("138,80"));
 const message=purchaseMessage("paid","NDNA-123",{...summary,shipping:0,items:Array(30).fill({qty:1,title:"Bênçãos & Fé".repeat(15)})});
 assert.ok(whatsappUrl("5541988335400",message).length<1900);
 assert.ok(message.includes("NDNA-123")&&message.includes("138,80"));
});