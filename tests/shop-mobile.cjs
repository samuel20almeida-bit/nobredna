// Run against a local Next build at port 3050 with playwright-core and @sparticuz/chromium.
// Contact submissions are mocked. No messages or real payments leave the browser.
const {chromium}=require('playwright-core'),assert=require("node:assert/strict");
(async()=>{const chrome=(await import('@sparticuz/chromium')).default; const browser=await chromium.launch({executablePath:await chrome.executablePath(),args:chrome.args.filter(t=>t!=='--single-process')});
try{
for(const width of [320,360,390,430,1366]){
 const p=await browser.newPage({viewport:{width,height:844},isMobile:width<600,hasTouch:true});p.setDefaultTimeout(6000)
 const errors=[];p.on("pageerror",e=>errors.push(e.message))
 async function open(path){await p.goto("http://127.0.0.1:3050"+path);await p.waitForTimeout(250);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' overflow');if(errors.length)throw Error(errors.join(';'))}
 await open('/livros')
 if(width<600){
   const dock=p.getByRole("navigation",{name:"Navegação rápida"});
   assert(await dock.isVisible())
   for (const item of await dock.locator("a,button").all()){
    const dim=await item.evaluate(e=>[parseFloat(getComputedStyle(e).fontSize),e.offsetHeight,e.scrollWidth-e.clientWidth])
    assert(dim[0]>=14&&dim[1]>=44&&dim[2]<=1,"dock "+JSON.stringify(dim))
   }
 }
 assert.equal(await p.locator("article").count(),7)
 let btn=p.getByRole("button",{name:"Adicionar à sacola"}).first()
 await btn.click()
 await p.getByRole("dialog").getByText("Continuar comprando").click()
 await open('/livros/ave-mulher')
 await p.getByRole("button",{name:"Adicionar à sacola"}).click()
 await p.getByRole("dialog").getByText("Sua sacola tem 2 exemplares.",{exact:false}).waitFor()
 await p.getByRole("dialog").getByText("Continuar comprando").click()
 await p.waitForURL(/livros#obra-ave-mulher$/)
 await p.getByRole('button',{name:'Adicionar à sacola'}).nth(1).click()
 await p.getByRole("dialog").getByText("Ir para a sacola").click()
 await p.waitForURL(/checkout$/)
 await p.getByText("1080 g",{exact:true}).waitFor()
 await p.getByText(/201,70/).first().waitFor()
 await p.getByRole('button',{name:/Diminuir quantidade de Ave/}).click()
 await p.getByText(/138,80/).first().waitFor()
 await p.getByText("780 g",{exact:true}).waitFor()
 await p.reload();await p.getByText(/138,80/).first().waitFor()
 await p.getByRole('button',{name:/Prosseguir/}).click()
 await p.getByText('Seus dados para contato').waitFor()
 const protocol="ND-"+"B".repeat(32)
 const intercepted=[]
 let registrations=0
 await p.route("**/api/contato",route=>{
  const payload=route.request().postDataJSON()
  assert.equal(payload.email,"teste@example.invalid")
  assert.equal(payload.consentimento,true)
  assert.equal(payload.itens[0].preco,6290)
  assert.equal(intercepted.length,0)
  registrations++
  if(width===390&&registrations===1)return route.fulfill({status:503,json:{erro:"Registro indisponível"}})
  return route.fulfill({json:{ok:true,protocolo:protocol}})
 })
 await p.route("**/api/suporte",route=>route.fulfill({json:{whatsapp:width===430?null:"5541999990000"}}))
 await p.route("https://wa.me/**",route=>{intercepted.push(route.request().url());return route.fulfill({status:204})})
 await p.locator("input[name=nome]").fill("Bianca Exemplo")
 if(width<600)assert.equal(await p.locator(".mobile-dock").isVisible(),false)
 await p.locator("input[name=email]").fill("teste@example.invalid")
 await p.locator("input[name=cep]").fill("80010001")
 await p.getByRole("button",{name:/Revisar solicitação/}).click()
 await p.getByRole("checkbox",{name:/Autorizo/}).check()
 assert.equal(await p.getByRole("checkbox").count(),1)
 await p.getByRole("button",{name:/Solicitar/}).click()
 if(width===390){
  await p.getByText("Registro indisponível").waitFor()
  assert.equal(intercepted.length,0)
  await p.getByRole("button",{name:/Solicitar e abrir WhatsApp/}).click()
 }
 await p.getByText(protocol,{exact:true}).waitFor()
 assert.equal(await p.getByText("Ficar no site").count(),0)
 if(width===430){
  await p.getByText("Tentar novamente",{exact:true}).waitFor()
  await p.getByText("Ver ou copiar mensagem").click()
  await p.getByText(/Ainda não paguei/).waitFor()
 }else{
  const wa=p.getByRole("link",{name:/Abrir WhatsApp da editora/})
  await wa.waitFor()
  const url=new URL(await wa.getAttribute("href")),msg=url.searchParams.get("text")
  assert.equal(url.pathname,"/5541999990000")
  for(const txt of [protocol,"Ainda não paguei","138,80","Ave, Mulher!","Noiva Apaixonada"])assert.ok(msg.includes(txt))
  assert.equal(msg.includes("80010-001"),true)
  assert.equal(msg.includes("Bianca"),true)
  assert.doesNotMatch(msg,/Exemplo|teste@|Total pago/)
 }
 await p.waitForTimeout(1800)
 assert.equal(intercepted.length,width===430?0:1)
 await p.reload()
 await p.getByText(protocol,{exact:true}).waitFor()
 await p.waitForTimeout(1600)
 assert.equal(intercepted.length,width===430?0:1)
 assert.equal(registrations,width===390?2:1)
 console.log("NOBRE_QA_CHAT",width,intercepted.length)
 await open('/publique')
 for(let txt of ['Minha trajetória e testemunho','Tenho apenas uma ideia','Organizar minhas ideias']) await p.getByText(txt,{exact:true}).click()
 await p.getByRole("button",{name:'Registrar meu interesse'}).waitFor()
 await open('/coautorias');for(let txt of ['Compartilhar meu testemunho','Fé e vida cristã','Investimento e condições de participação']) await p.getByText(txt,{exact:true}).click();await p.getByRole("button",{name:'Registrar meu interesse'}).waitFor();await open('/sobre');await open('/')

 if(width<600){await p.getByRole("button",{name:"Ajuda",exact:true}).click();await p.getByRole('dialog',{name:'Suporte da NobreDNA'}).waitFor()}
 assert.deepEqual(errors,[]);console.log("NOBRE_QA_OK",width)
 await p.close()
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
