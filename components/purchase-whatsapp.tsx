"use client";
import {useEffect,useState,useRef} from "react";
import {useRouter} from "next/navigation";
import {whatsappUrl} from "@/lib/editorial-workspace";
import {purchaseMessage,validSummary,type PurchaseKind,type PurchaseSummary} from "@/lib/purchase-message";

const key="nobredna:whatsapp-checkout-v1";
export function rememberPurchase(reference:string,summary:PurchaseSummary,kind:PurchaseKind){
  // No contact or delivery data in storage. Only a new checkout can arm the redirect.
  try{sessionStorage.setItem(key,JSON.stringify({reference,summary,open:kind==="paid"}))}catch{}
}

export type FreshRequest={summary:PurchaseSummary;name:string;cep:string};
type Props={kind:PurchaseKind;reference:string;fresh?:FreshRequest};
export function PurchaseWhatsApp({kind,reference,fresh}:Props){
 const [number,setNumber]=useState<string|null>(null);
 const [message,setMessage]=useState("");
 const [opening,setOpening]=useState(false);
 const [loading,setLoading]=useState(true);
 const [retry,setRetry]=useState(0);
 const [copy,setCopy]=useState("");
 const link=useRef<HTMLAnchorElement>(null);
 const opened=useRef(false);
 const url=whatsappUrl(number,message);
 useEffect(()=>{
   let current=true;
   setLoading(true);
   let summary=fresh?.summary;
   let open=kind==="request"&&!!fresh;
   try{
     const previous=JSON.parse(sessionStorage.getItem(key)??"null");
     if(previous?.reference===reference&&validSummary(previous.summary,kind)){
       summary=previous.summary;
       if(kind==="paid")open=previous.open===true;
     }
   }catch{}
   setMessage(purchaseMessage(kind,reference,summary,fresh));
   const controller=new AbortController();
   const timeout=setTimeout(()=>controller.abort(),6000);
   fetch("/api/suporte",{signal:controller.signal,cache:"no-store"})
    .then(async r=>r.ok?await r.json():null)
    .then(data=>{
      if(!current)return;
      const target=typeof data?.whatsapp==="string"?data.whatsapp:null;
      if(!whatsappUrl(target,""))return;
      setNumber(target);
      setOpening(open&&!opened.current);
    }).catch(()=>{}).finally(()=>{clearTimeout(timeout);if(current)setLoading(false)});
   return ()=>{current=false;clearTimeout(timeout);controller.abort()};
 },[reference,kind,retry,fresh]);
 function markOpened(){
   opened.current=true;
   setOpening(false);
   try{
     const previous=JSON.parse(sessionStorage.getItem(key)??"null");
     if(previous?.reference===reference)sessionStorage.setItem(key,JSON.stringify({...previous,open:false}));
   }catch{}
 }
 useEffect(()=>{
   if(!opening||!url)return;
   const timer=setTimeout(()=>{if(!opened.current&&document.visibilityState==="visible")link.current?.click();else setOpening(false)},500);
   return ()=>clearTimeout(timer);
 },[opening,url]);
 return <section aria-label="Atendimento pelo WhatsApp" className="mt-5 rounded-2xl border border-emerald-800/20 bg-emerald-50 p-4 text-left sm:p-5">
   <h4 className="text-lg font-semibold text-emerald-950">{opening?"Abrindo o WhatsApp…":kind==="paid"?"Acompanhe a entrega com a editora":"Finalize com a editora"}</h4>
   <p className="mt-1 text-sm leading-relaxed text-ink/80">{kind==="paid"?"Seu pedido já está registrado. ":"Nenhum pagamento foi feito. "}Para compartilhar o resumo com a NobreDNA, toque em <strong>Enviar</strong> na conversa.</p>
   {loading?<p className="mt-3 text-sm" role="status">Preparando a mensagem…</p>:url?
    <a ref={link} href={url} rel="noreferrer" referrerPolicy="no-referrer" onClick={markOpened} className="mt-4 flex min-h-14 items-center justify-center rounded-xl bg-[#126044] px-3 py-3 text-center font-semibold text-white">Abrir WhatsApp da editora ↗</a>:
    <p className="mt-3 text-sm" role="status">O WhatsApp não carregou. Seu registro está salvo. <button type="button" className="font-semibold underline" onClick={()=>setRetry(v=>v+1)}>Tentar novamente</button></p>}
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
