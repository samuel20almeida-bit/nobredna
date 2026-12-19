"use client";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {validAdminDestination} from "@/lib/admin-form-contract";
import {codeNotices} from "@/lib/admin-code-copy";
import {AdminMutationForm,AdminSubmit} from "./admin-feedback";

type Step="send"|"verify"|"password";
const field="mt-1 w-full rounded-xl border border-ink/20 bg-white px-3 py-3 text-base focus:border-vinho";
const link="inline-flex min-h-11 items-center text-sm font-medium text-vinho underline underline-offset-4 disabled:opacity-60";
const verifying=["email-sent","code-invalid","code-cooldown","email-rate-limit","codigo"];

export function AdminLogin({initial="",notice=null}:{initial?:string;notice?:string|null}){
 const [step,setStep]=useState<Step>(initial==="login-error"||initial==="senha"?"password":verifying.includes(initial)?"verify":"send");
 const [message,setMessage]=useState(initial==="code-confirmed"?"Entre novamente para continuar.":notice);
 const [email,setEmail]=useState("");
 const [code,setCode]=useState("");
 const [busy,setBusy]=useState<"send"|"verify"|null>(null);
 const [remaining,setRemaining]=useState(0);
 const [until,setUntil]=useState(0);
 const token=useRef<HTMLInputElement>(null);
 const verifyingNow=step==="verify";
 useEffect(()=>{
   if(!until)return;
   const update=()=>{const left=Math.max(0,Math.ceil((until-Date.now())/1000));setRemaining(left);if(!left)setUntil(0)};
   update();
   const id=setInterval(update,1000);
   return ()=>clearInterval(id);
 },[until]);
 function change(next:Step){
   setCode("");setMessage(null);setStep(next);
 }
 async function submit(event:FormEvent<HTMLFormElement>){
   event.preventDefault();
   if(busy)return;
   const form=new FormData(event.currentTarget);
   const action=verifyingNow?"verify":"send";
   const address=String(form.get("email")??"").trim().toLowerCase();
   setEmail(address);
   setBusy(action);setMessage(null);
   const controller=new AbortController();
   const timeout=setTimeout(()=>controller.abort(),24000);
   try{
     const response=await fetch("/admin/mutation",{method:"POST",body:form,headers:{Accept:"application/json"},credentials:"same-origin",signal:controller.signal});
     const data=await response.json();
     if(!response.ok||!data.ok||!validAdminDestination(data.location))throw Error();
     const status=new URL(data.location,window.location.origin).searchParams.get("mensagem")??"";
     if(status==="code-confirmed"&&action==="verify"){window.location.assign(data.location);return}
     setMessage(Object.hasOwn(codeNotices,status)?codeNotices[status]:codeNotices["code-unavailable"]);
     if(status==="email-sent"||status==="code-cooldown"){
       setStep("verify");setCode("");setUntil(Date.now()+60000);setRemaining(60);
     }else if(status==="code-locked"||status==="code-expired"){
       setStep("send");setCode("");
     }else if(status==="code-invalid"){
       setCode("");
     }
     if(status==="email-sent"||status==="code-invalid")requestAnimationFrame(()=>token.current?.focus());
   }catch{
     setMessage(codeNotices["code-unavailable"]);
   }finally{clearTimeout(timeout);setBusy(null)}
 }
 const emailField=<label className="block text-sm font-medium">E-mail autorizado
   <input name="email" value={email} onChange={e=>setEmail(e.target.value)} type="email" autoCapitalize="none" spellCheck={false} autoComplete={step==="password"?"username":"email"} required maxLength={254} placeholder="Seu e-mail" className={field}/>
 </label>;
 return <div className="mt-5 space-y-4">
   {message&&<p role="status" className="rounded-xl bg-almond-deep p-3 text-sm leading-relaxed">{message}</p>}
   {step==="password"?<AdminMutationForm operation="signIn" className="space-y-4">
     {emailField}
     <label className="block text-sm font-medium">Senha<input type="password" name="password" autoComplete="current-password" required className={field}/></label>
     <AdminSubmit className="admin-primary w-full" pendingText="Entrando…">Entrar no painel</AdminSubmit>
   </AdminMutationForm>:<form action="/admin/mutation" method="post" onSubmit={submit} className="space-y-4" aria-busy={!!busy}>
     <input type="hidden" name="_operation" value={verifyingNow?"verifyEmailAccess":"requestEmailAccess"}/>
     {emailField}
     {verifyingNow?<label className="block text-sm font-medium">Código do e-mail
       <input ref={token} type="text" name="token" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}" required minLength={6} maxLength={24} value={code} onChange={e=>setCode(e.target.value.replace(/[\s-]/g,""))} placeholder="Digite os números" className={field+" text-center text-xl tabular-nums"}/>
       <span className="mt-2 block text-sm font-normal text-ink/70">Use o código mais recente em até 10 minutos.</span>
     </label>:<p className="text-sm leading-relaxed text-ink/70">Primeiro acesso ou esqueceu a senha? Receba um código por e-mail e digite aqui, sem abrir nenhum link.</p>}
     <button type="submit" disabled={!!busy} className="admin-primary w-full disabled:opacity-60">{busy==="send"?"Enviando…":busy==="verify"?"Confirmando…":verifyingNow?"Confirmar código":"Receber código"}</button>
   </form>}
   <div className="flex flex-wrap justify-between gap-x-3 border-t border-ink/15 pt-2">
     {step==="send"&&<a className={link} href="/admin?mensagem=codigo" onClick={e=>{e.preventDefault();if(!busy)change("verify")}}>Já tenho um código</a>}
     {verifyingNow&&<button type="button" className={link} disabled={!!busy||remaining>0} onClick={()=>change("send")}>{remaining?"Novo código em "+remaining+"s":"Pedir novo código"}</button>}
     <a className={link} href={step==="password"?"/admin":"/admin?mensagem=senha"} onClick={e=>{e.preventDefault();if(!busy)change(step==="password"?"send":"password")}}>{step==="password"?"Entrar com código por e-mail":"Entrar com senha"}</a>
   </div>
 </div>;
}
