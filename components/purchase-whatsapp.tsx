"use client";
import {useEffect,useState,useRef} from "react";
import {useRouter} from "next/navigation";
import {whatsappUrl} from "@/lib/editorial-workspace";
import {purchaseMessage,validSummary,type PurchaseKind,type PurchaseSummary} from "@/lib/purchase-message";

const key="nobredna:whatsapp-checkout-v1";
export function rememberPurchase(reference:string,summary:PurchaseSummary,open:boolean){
  // No contact or delivery data in storage. Only a new checkout can arm the redirect.
  try{sessionStorage.setItem(key,JSON.stringify({reference,summary,open,created:Date.now()}))}catch{}
}

export function WhatsAppChoice({paid=false,checked,onChange,disabled}:{paid?:boolean;checked:boolean;onChange:(v:boolean)=>void;disabled:boolean}){
 return <label className="mt-4 flex gap-3 rounded-xl border border-emerald-800/20 bg-emerald-50 p-4 text-left text-sm leading-relaxed text-ink">
   <input type="checkbox" className="mt-1 size-5 shrink-0 accent-emerald-800" checked={checked} onChange={e=>onChange(e.target.checked)} disabled={disabled}/>
   <span><strong className="block text-emerald-900">{paid?"Abrir o WhatsApp após a confirmação do pagamento":"Continuar no WhatsApp da editora"}</strong>
    {paid?"Ao voltar ao site, confira o número do pedido, os livros, o frete e o total pago.":"Vamos preparar uma mensagem com seu primeiro nome, CEP se informado, livros, subtotal e protocolo."} Confira a mensagem e toque em Enviar no WhatsApp.</span>
 </label>;
}

type Props={kind:PurchaseKind;reference:string;fresh?:{summary:PurchaseSummary;open:boolean;name:string;cep:string}};
export function PurchaseWhatsApp({kind,reference,fresh}:Props){
 const [number,setNumber]=useState<string|null>(null);
 const [message,setMessage]=useState("");
 const [opening,setOpening]=useState(false);
 const [loading,setLoading]=useState(true);
 const [retry,setRetry]=useState(0);
 const [copy,setCopy]=useState("");
 const link=useRef<HTMLAnchorElement>(null);
 const sent=useRef(false);
 const url=whatsappUrl(number,message);
 useEffect(()=>{
   let current=true;
   setLoading(true);
   let summary=fresh?.summary;
   let open=fresh?.open??false;
   try{
     const previous=JSON.parse(sessionStorage.getItem(key)??"null");
     if(previous?.reference===reference&&validSummary(previous.summary,kind)){
       summary=previous.summary;
       if(kind==="paid")open=previous.open===true&&Date.now()-previous.created<60*60*1000;
     }
   }catch{}
   setMessage(purchaseMessage(kind,reference,summary,fresh?.open?fresh:undefined));
   const controller=new AbortController();
   const timeout=setTimeout(()=>controller.abort(),6000);
   fetch("/api/suporte",{signal:controller.signal,cache:"no-store"})
    .then(async r=>r.ok?await r.json():null)
    .then(data=>{
      if(!current)return;
      const target=typeof data?.whatsapp==="string"?data.whatsapp:null;
      if(!whatsappUrl(target,""))return;
      setNumber(target);
      setOpening(open&&retry===0&&!sent.current);
    }).catch(()=>{}).finally(()=>{clearTimeout(timeout);if(current)setLoading(false)});
   return ()=>{current=false;clearTimeout(timeout);controller.abort()};
 },[reference,kind,retry,fresh]);
 function stop(){
   sent.current=true;
   setOpening(false);
   try{
     const previous=JSON.parse(sessionStorage.getItem(key)??"null");
     if(previous?.reference===reference)sessionStorage.setItem(key,JSON.stringify({...previous,open:false}));
   }catch{}
 }
 useEffect(()=>{
   if(!opening||!url)return;
   const timer=setTimeout(()=>{if(!sent.current&&document.visibilityState==="visible")link.current?.click();else setOpening(false)},1200);
   return ()=>clearTimeout(timer);
 },[opening,url]);
 return <section aria-label="Atendimento pelo WhatsApp" className="mt-5 rounded-2xl border border-emerald-800/20 bg-emerald-50 p-4 text-left sm:p-5">
   <h4 className="text-lg font-semibold text-emerald-950">{opening?"Abrindo o WhatsApp…":kind==="paid"?"Acompanhe a entrega com a editora":"Finalize com a editora"}</h4>
   <p className="mt-1 text-sm leading-relaxed text-ink/80">{kind==="paid"?"Seu pedido já está registrado. ":"Nenhum pagamento foi feito. "}Para compartilhar o resumo com a NobreDNA, toque em <strong>Enviar</strong> na conversa.</p>
   {loading?<p className="mt-3 text-sm" role="status">Preparando a mensagem…</p>:url?
    <a ref={link} href={url} rel="noreferrer" referrerPolicy="no-referrer" onClick={stop} className="mt-4 flex min-h-14 items-center justify-center rounded-xl bg-[#126044] px-3 py-3 text-center font-semibold text-white">Abrir WhatsApp da editora ↗</a>:
    <p className="mt-3 text-sm" role="status">O WhatsApp não carregou. Seu registro está salvo. <button type="button" className="font-semibold underline" onClick={()=>setRetry(v=>v+1)}>Tentar novamente</button></p>}
   {opening&&<button type="button" onClick={stop} className="min-h-11 text-sm underline">Ficar no site</button>}
   {message&&<details className="mt-2 text-sm"><summary className="cursor-pointer py-3 font-medium text-emerald-950 underline">Ver ou copiar mensagem</summary>
     <p className="whitespace-pre-line break-words rounded-lg bg-white p-3 text-sm leading-relaxed [overflow-wrap:anywhere]">{message}</p>
     <button type="button" className="min-h-11 font-semibold underline" onClick={async()=>{try{await navigator.clipboard.writeText(message);setCopy("Mensagem copiada")}catch{setCopy("Selecione o texto acima para copiar")}}}>{copy||"Copiar mensagem"}</button>
   </details>}
 </section>;
}

// Mercado Pago may return before its webhook. Only the server can confirm payment.
export function WaitForPayment(){
 const router=useRouter();
 useEffect(()=>{
   let attempts=0;
   const timer=setInterval(()=>{
     if(++attempts>=12)clearInterval(timer);
     if(document.visibilityState==="visible")router.refresh();
   },5000);
   return ()=>clearInterval(timer);
 },[router]);
 return null;
}
