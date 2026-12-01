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
  if(viewport.width<500){await page.getByText("Mais",{exact:true}).click();assert.ok(await page.getByRole("link",{name:"Livraria",exact:true}).last().isVisible());await page.getByText("Mais",{exact:true}).click()}
  await page.getByRole("button",{name:"Contato realizado"}).click();assert.equal(await page.locator('select[name="status"]').inputValue(),"contacted");
  await page.getByRole("button",{name:"Em 3 dias"}).click();assert.equal(await page.locator('input[name="follow_up_on"]').inputValue(),"2026-12-03");
  await page.getByLabel("Título do livro",{exact:true}).fill("Fé e Memórias");assert.equal(await page.locator('input[name="slug"]').inputValue(),"fe-e-memorias");
  await page.getByLabel("Imagem da capa",{exact:true}).setInputFiles({name:"invalid.svg",mimeType:"image/svg+xml",buffer:Buffer.from("<svg/>")});
  await page.getByRole("alert").waitFor();assert.match(await page.getByRole("alert").innerText(),/até 2 MB/);
  await page.getByRole("button",{name:"Criar projeto"}).waitFor();
  const dimensions=await page.evaluate(()=>({screen:innerWidth,full:document.documentElement.scrollWidth}));assert.ok(dimensions.full<=dimensions.screen+1,JSON.stringify(dimensions));
  assert.deepEqual(errors,[]);console.log(`PASS ${viewport.width} × ${viewport.height}: fila, atalhos, datas, slug, capa, projeto e navegação`);await page.close();
 }
}finally{await browser.close()}
