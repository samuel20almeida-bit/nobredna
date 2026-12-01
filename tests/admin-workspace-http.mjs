// Run with the development-only fixture on localhost. No live credentials.
import assert from "node:assert/strict";
const base=process.env.BASE_URL??"http://127.0.0.1:3018";
assert.equal(new URL(base).hostname,"127.0.0.1");
const response=await fetch(base+"/admin/qa"),html=await response.text();
assert.equal(response.status,200);
for(const label of ["Meu dia","3 pendências para acompanhar","Responder ao cliente","Preparar e enviar","Revisar manuscrito","Agenda futura","Contato realizado","Em 3 dias","Imagem da capa","Título ou nome provisório","Criar projeto","Projetos","Mais"]){assert.ok(html.includes(label),label)}
assert.ok(html.indexOf("Responder ao cliente")<html.indexOf("Preparar e enviar"));
assert.ok(!html.includes("Minha sacola"));
console.log("PASS renderização da fila, prioridades, atalhos, cadastro, projetos e menu mobile (fixture local)");
