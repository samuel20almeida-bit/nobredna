import {test} from "node:test";
import assert from "node:assert/strict";
import {selection,highlights,related,parseContribution,rating,defaults} from "../lib/livraria.ts";
import {catalogoConsulta} from "../lib/catalogo-consulta.ts";
const books=catalogoConsulta.map(b=>({...b,estoque:["ave-mulher","codigo-deos"].includes(b.slug)?5:0}));
test("Artwork covers all seven originals and never overrides a replaced cover",()=>{
 for(const b of books)assert.equal(selection(defaults,b).art,"/livraria/"+b.slug+".webp");
 assert.equal(selection(defaults,{...books[0],imagem:"/new.webp"}).art,"");
});
test("Spotlight excludes sold out titles even when chosen",()=>{
 assert.deepEqual(highlights(defaults,books,"hero").map(b=>b.slug),["ave-mulher","codigo-deos"]);
 assert.deepEqual(highlights(defaults,books.filter(b=>!b.estoque),"hero"),[]);
 assert.equal(highlights(defaults,books,"pick").length,3);
});
test("Related titles come from the same collection first",()=>{
 const current=books.find(b=>b.slug==="tantas-bencaos-1");
 const links=related(defaults,books,current);
 assert.ok(!links.includes(current));assert.equal(links.filter(b=>b.slug.startsWith("tantas")).length,2);
});
test("Reviews need consent, names and valid stars. No client status, private email or links",()=>{
 const v={kind:"review",reader:"Teste",body:"Gostei de ler",subject:"ave-mulher",stars:4,status:"published",email:"secret",consent:true};
 const res=parseContribution(v);
 assert.equal(res.stars,4);assert.ok(!("status" in res||"email" in res));
 for(const extra of [{stars:0},{stars:6},{stars:2.5},{reader:" "},{consent:false},{body:"https://example.com"}])assert.equal(parseContribution({...v,...extra}),null);
 assert.equal(rating([]),null);assert.equal(rating([v,{...v,stars:5}]),"4,5");
});
test("Waitlist requires valid email and consent",()=>{
 const v={kind:"wait",subject:"Nova obra",email:"editor@example.invalid",consent:true};
 assert.equal(parseContribution(v).email,v.email);
 assert.equal(parseContribution({...v,consent:false}),null);
 assert.equal(parseContribution({...v,email:"bad"}),null);
});
