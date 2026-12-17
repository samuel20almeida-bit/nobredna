// Run against a local Next build at port 3050 with playwright-core and @sparticuz/chromium.
// Uses an isolated browser context per viewport. No contact or payment form is submitted.
const {chromium}=require('playwright-core'),assert=require("node:assert/strict");
(async()=>{const chrome=(await import('@sparticuz/chromium')).default; const browser=await chromium.launch({executablePath:await chrome.executablePath(),args:chrome.args.filter(t=>t!=='--single-process')});
try{
for(const width of [360,390,430,1366]){
 const p=await browser.newPage({viewport:{width,height:844},isMobile:width<600,hasTouch:true});p.setDefaultTimeout(6000)
 const errors=[];p.on("pageerror",e=>errors.push(e.message))
 async function open(path){await p.goto("http://127.0.0.1:3050"+path);await p.waitForTimeout(250);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' overflow');if(errors.length)throw Error(errors.join(';'))}
 await open('/livros')
 let btn=p.getByRole("button",{name:"Adicionar à sacola"}).first()
 await btn.click()
 await p.getByRole("dialog").getByText("Continuar comprando").click()
 await open('/livros/ave-mulher')
 await p.getByRole("button",{name:"Adicionar à sacola"}).click()
 await p.getByRole("dialog").getByText("Sua sacola tem 2 exemplares.",{exact:false}).waitFor()
 await open('/livros')
 await p.getByRole('button',{name:'Adicionar à sacola'}).nth(1).click()
 await p.getByRole("dialog").getByText("Finalizar solicitação").waitFor()

 await open('/checkout')
 await p.getByText(/201,70/).first().waitFor()
 await p.getByRole('button',{name:/Diminuir quantidade de Ave/}).click()
 await p.getByText(/138,80/).first().waitFor()
 await p.reload();await p.getByText(/138,80/).first().waitFor()
 await p.getByRole('button',{name:/Prosseguir/}).click()
 await p.getByText('Seus dados para contato').waitFor()
 await open('/publique')
 for(let txt of ['Minha trajetória e testemunho','Tenho apenas uma ideia','Organizar minhas ideias']) await p.getByText(txt,{exact:true}).click()
 await p.getByRole("button",{name:'Registrar meu interesse'}).waitFor()
 await open('/coautorias');for(let txt of ['Compartilhar meu testemunho','Fé e vida cristã','Investimento e condições de participação']) await p.getByText(txt,{exact:true}).click();await p.getByRole("button",{name:'Registrar meu interesse'}).waitFor();await open('/sobre');await open('/')

 if(width<600){await p.getByRole("button",{name:"Ajuda",exact:true}).click();await p.getByRole('dialog',{name:'Suporte da NobreDNA'}).waitFor()}
 assert.deepEqual(errors,[]);console.log("NOBRE_QA_OK",width)
 await p.close()
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})