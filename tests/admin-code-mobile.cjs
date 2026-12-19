const {chromium}=require("playwright-core"),assert=require("node:assert/strict");
(async()=>{
 const chrome=(await import("@sparticuz/chromium")).default;
 const browser=await chromium.launch({executablePath:await chrome.executablePath(),args:chrome.args.filter(t=>t!=="--single-process")});
 try{
 for(const width of [360,390,1366]){
  const p=await browser.newPage({viewport:{width,height:844},isMobile:width<600,hasTouch:true});
  p.setDefaultTimeout(12000);
  let calls=[];
  await p.route("**/admin/mutation",async r=>{
    const data=r.request().postData()||"";
    calls.push(data.includes("verifyEmailAccess")?"verify":data.includes("requestEmailAccess")?"send":"other");
    const result=["email-sent","code-invalid","code-confirmed&aba=configuracoes"][calls.length-1];
    await r.fulfill({json:{ok:true,location:"/admin?mensagem="+result}});
  });
  await p.goto("http://localhost:3050/admin-code-qa",{waitUntil:"networkidle"});
  const click=text=>p.getByText(text,{exact:true}).click();
  const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await fits();
  const email=p.locator('input[type=email]');
  await email.fill("test@example.invalid");
  await click("Entrar com senha");
  await p.locator("input[type=password]").waitFor();
  await click("Entrar com código por e-mail");
  await click("Receber código");
  const code=p.locator('input[autocomplete="one-time-code"]');
  await code.waitFor();await fits();
  assert.equal(await email.inputValue(),"test@example.invalid");
  assert.equal(await code.getAttribute("inputmode"),"numeric");
  await code.fill("000-123");
  assert.equal(await code.inputValue(),"000123");
  await click("Confirmar código");
  await p.getByText(/Não foi possível confirmar/).waitFor();
  assert.equal(await code.inputValue(),"");
  await fits();
  await code.fill("00 123 456");
  await click("Confirmar código");
  await p.waitForURL("**/admin?mensagem=code-confirmed&aba=configuracoes");
  assert.deepEqual(calls,["send","verify","verify"]);
  console.log("NOBRE_QA OK",width);
  await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
