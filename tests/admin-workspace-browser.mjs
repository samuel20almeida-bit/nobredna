// Local-only browser fixture, with mocked HTTP confirmation; no real records.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE??"playwright");
const base=process.env.BASE_URL??"http://127.0.0.1:3018";
assert.equal(new URL(base).hostname,"127.0.0.1");
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
try{
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const page=await browser.newPage({viewport,reducedMotion:"reduce"});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.goto(base+"/admin/qa");
  await page.getByRole("heading",{name:"Meu dia",exact:true}).waitFor();
  await page.getByText("3 pendências para acompanhar",{exact:true}).waitFor();
  assert.equal(await page.getByRole("link",{name:/Responder ao cliente/}).count(),1);
  assert.equal(await page.getByRole("link",{name:/Preparar e enviar/}).count(),1);
  if(viewport.width<500){await page.getByRole("navigation",{name:"Menu rápido"}).locator("summary").click();assert.ok(await page.getByRole("link",{name:"Livraria",exact:true}).last().isVisible());await page.getByRole("navigation",{name:"Menu rápido"}).locator("summary").click()}
  await page.getByRole("button",{name:"Contato realizado"}).click();assert.equal(await page.locator('select[name="status"]').inputValue(),"contacted");
  await page.getByRole("button",{name:"Em 3 dias"}).click();assert.equal(await page.locator('input[name="follow_up_on"]').inputValue(),"2026-12-03");
  await page.getByLabel("Título do livro",{exact:true}).fill("Fé e Memórias");assert.equal(await page.locator('input[name="slug"]').inputValue(),"fe-e-memorias");
  await page.getByLabel("Imagem da capa",{exact:true}).setInputFiles({name:"invalid.svg",mimeType:"image/svg+xml",buffer:Buffer.from("<svg/>")});
  await page.getByRole("alert").filter({hasText:"até 2 MB"}).waitFor();
  await page.getByRole("button",{name:"Criar projeto"}).waitFor();
  const dimensions=await page.evaluate(()=>({screen:innerWidth,full:document.documentElement.scrollWidth}));assert.ok(dimensions.full<=dimensions.screen+1,JSON.stringify(dimensions));
  assert.deepEqual(errors,[]);console.log(`PASS ${viewport.width} × ${viewport.height}: fila, atalhos, datas, slug, capa, projeto e navegação`);await page.close();
 }
 const page=await browser.newPage();
 const id="01234567-1234-4123-8123-0123456789ab";
 await page.goto(base+"/admin/qa?ficha="+id);
 await page.getByLabel("Situação").selectOption("resolved");
 await page.getByLabel("Anotações internas").fill("Conferido");
 let submissions=0;
 await page.route("**/admin/mutation",async route=>{
   submissions++;
   await page.context().addCookies([{name:"qa-status",value:"saved",url:base}]);
   await route.fulfill({json:{ok:true,location:"/admin?aba=pos-venda&ficha="+id+"&mensagem=post-sale-saved"}});
 });
 await page.evaluate(()=>window.qaDocument="original");
 const save=page.getByRole("button",{name:"Salvar atendimento"});
 await save.click();
 await page.getByText("Novo → Resolvido",{exact:true}).waitFor();
 await page.getByText("Atendimento salvo.",{exact:true}).waitFor();
 assert.equal(await page.locator('[name="version"]').inputValue(),"2026-12-01T11:00:00Z");
 assert.equal(await page.evaluate(()=>window.qaDocument),"original");
 assert.equal(submissions,1);
 await page.unroute("**/admin/mutation");
 await page.route("**/admin/mutation",route=>route.abort());
 await save.click();
 await page.getByText(/Não foi possível confirmar a operação/).waitFor();
 assert.ok(await save.isDisabled());
 console.log("PASS pós-venda confirma versão e histórico, mantém a ficha aberta e impede reenvio incerto");
}finally{await browser.close()}
