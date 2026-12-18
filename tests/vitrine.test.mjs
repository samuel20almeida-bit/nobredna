import {test} from "node:test";
import assert from "node:assert/strict";
import {chamada,montarVitrine,limite,resumoPedido} from "../lib/vitrine.ts";
import {catalogoConsulta} from "../lib/catalogo-consulta.ts";
import {validateEditorialLead} from "../lib/editorial-leads.ts";
import {editorialEmailMessage} from "../lib/editorial-email.ts";
const novo={slug:"livro-novo",title:"Um novo começo",author:"Pessoa",description:"Sinopse cadastrada",isbn:null,cover_url:"https://example.invalid/livro.webp",price_cents:6900,weight_g:300,stock:2};
const books=montarVitrine([novo,{...novo,slug:"ave-mulher",price_cents:7290,stock:0}]);
const raw={source:"livros",requestId:"00000000-0000-4000-8000-000000000099",nome:"Exemplo",email:"leitor@example.invalid",consentimento:true,itens:[{slug:novo.slug,qty:2,preco:6900,reposicao:false}]};
test("Sem livros publicados, a loja não volta a exibir rascunhos",()=>{
 assert.deepEqual(montarVitrine([]),[]);
 assert.equal(validateEditorialLead(raw,[]),null);
});
test("Painel controla inclusive os novos títulos, capas, preços e sinopses",()=>{
 assert.equal(books.length,2);
 assert.equal(books[0].precoCentavos,7290);
 assert.equal(books[1].imagem,novo.cover_url);
 assert.equal(chamada(books[0]),novo.description);
 for(const item of catalogoConsulta)assert.ok(chamada(item).length<115);
});
test("Preço antigo, excesso, título oculto ou reposição não informada obrigam a revisar a sacola",()=>{
 for(const diff of [{preco:1},{qty:3},{slug:"oculto"},{reposicao:true},{slug:"ave-mulher",preco:7290}]){
  assert.equal(validateEditorialLead({...raw,itens:[{...raw.itens[0],...diff}]},books),null);
 }
 assert.equal(limite(books[0],true),0);
 assert.equal(limite(books[0],false),12);
 assert.equal(limite(books[1],false),2);
});
test("Valor, peso e reposição acompanham a solicitação e os e-mails, sem promessa de pagamento",()=>{
 const lead=validateEditorialLead({...raw,itens:[...raw.itens,{slug:"ave-mulher",qty:1,preco:7290,reposicao:true}]},books);
 assert.equal(lead.details.subtotal,21090);
 assert.equal(lead.details.peso,900);
 assert.deepEqual(resumoPedido([{obra:books[0],qty:1},{obra:books[1],qty:2}]),{subtotal:21090,peso:900,reposicao:true});
 for(const kind of ["receipt","admin_alert"]){
  const {text}=editorialEmailMessage({source:"livros",kind,protocol:"ND-EXEMPLO",name:"Exemplo",details:lead.details});
  assert.match(text,/210,90/);assert.match(text,/reposição a confirmar/);assert.match(text,/2 × Um novo começo/);
 }
});
