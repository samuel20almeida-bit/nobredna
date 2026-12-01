import {test} from "node:test";
import assert from "node:assert/strict";
import {bookSlug,coverExtension,followUpDate,taskHref,validDocumentUrl,maxCoverBytes} from "../lib/admin-daily.ts";

test("Book addresses are created from Brazilian Portuguese titles",()=>{
 assert.equal(bookSlug("  Ação, Fé e Coração — edição 2!  "),"acao-fe-e-coracao-edicao-2");
 assert.equal(bookSlug("A".repeat(200)).length,120);
});
test("Agenda shortcuts handle months, years and leap days",()=>{
 assert.equal(followUpDate(1,"2026-12-31"),"2027-01-01");
 assert.equal(followUpDate(3,"2028-02-27"),"2028-03-01");
 assert.equal(followUpDate(7,"2026-11-30"),"2026-12-07");
});
test("Daily queue routes distinguish purchases, editorial projects and paid orders",()=>{
 assert.equal(taskHref({kind:"purchase",id:"test"}),"/admin?aba=pedidos&modo=solicitacoes&ficha=test");
 assert.equal(taskHref({kind:"order",id:"test"}),"/admin?aba=pedidos&modo=online&ficha=test");
 assert.equal(taskHref({kind:"project",id:"test"}),"/admin?aba=projetos&ficha=test");
 assert.equal(taskHref({kind:"support",id:"a&admin=1"}),"/admin?aba=pos-venda&ficha=a%26admin%3D1");
});
test("Only real image signatures and allowed MIME types are accepted",()=>{
 assert.equal(maxCoverBytes,2097152);
 assert.equal(coverExtension("image/png",Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,13])),"png");
 assert.equal(coverExtension("image/jpeg",Uint8Array.from([255,216,255,224,0,0,0,0,0,0,0,0])),"jpg");
 assert.equal(coverExtension("image/webp",new TextEncoder().encode("RIFF0000WEBP")),"webp");
 assert.equal(coverExtension("image/svg+xml",new TextEncoder().encode("<svg></svg>!")),null);
 assert.equal(coverExtension("image/png",new TextEncoder().encode("<html>not PNG")),null);
});
test("Project document links are optional HTTPS links only",()=>{
 assert.ok(validDocumentUrl(""));assert.ok(validDocumentUrl("https://drive.google.com/drive/folders/test"));
 for(const url of ["http://example.com","javascript:alert(1)","https://user:pass@example.com","https://"+"a".repeat(1500)])assert.equal(validDocumentUrl(url),false);
});
