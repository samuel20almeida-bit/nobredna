import {test} from "node:test";
import assert from "node:assert/strict";
import {validFaq,defaultFaq} from "../lib/public-faq.ts";
import {catalogoConsulta} from "../lib/catalogo-consulta.ts";
import {editorialEmailMessage} from "../lib/editorial-email.ts";

test("FAQ has unique, bounded, complete entries",()=>{
 assert.equal(validFaq(defaultFaq),true);
 for(const invalid of [null,[],[["ok",""]],[["A","xx"],[" a ","y"]],[["x","a".repeat(1201)]],[[7,"ok"]]])assert.equal(validFaq(invalid),false);
});
test("Publisher's example basket before and after removing one copy",()=>{
 const price=slug=>catalogoConsulta.find(b=>b.slug===slug).precoCentavos;
 assert.equal(price("ave-mulher")*2+price("noiva-apaixonada"),20170);
 assert.equal(price("ave-mulher")+price("noiva-apaixonada"),13880);
});
test("Only the private staff alert deep-links to the exact internal record",()=>{
 const input={name:"Teste",id:"00000000-0000-4000-8000-000000000002",source:"livros",protocol:"ND-"+"A".repeat(32)};
 const alert=editorialEmailMessage({...input,kind:"admin_alert"});
 assert.ok(alert.text.includes("modo=solicitacoes&ficha="+input.id));
 assert.ok(!editorialEmailMessage({...input,kind:"receipt"}).text.includes("/admin"));
});