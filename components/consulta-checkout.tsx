"use client";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {checkoutRequest} from "@/lib/checkout-request";
import Image from "next/image";
import Link from "next/link";
import {Bag,Minus,Plus} from "@/components/icons";
import {formatBRL} from "@/lib/format";
import {limite,resumoPedido,type Livro} from "@/lib/vitrine";
import {modicoPrice,MODICO_MAX_GRAMS,type ModicoRates} from "@/lib/registro-modico";
import {useConsultationCart} from "@/lib/consultation-cart";
import {LeadReceipt} from "./lead-receipt";

import {rememberPurchase,type FreshRequest} from "./purchase-whatsapp";

const stages=["Sacola","Seus dados","Revisão","Protocolo"];
const receiptKey="nobredna:ultimo-protocolo-v1";
const input="checkout-field mt-2 min-h-12 w-full rounded-xl border border-khaki-ink/30 bg-white px-4 focus:border-vinho";

export function CheckoutSteps({step,live=false}:{step:number;live?:boolean}){
 const labels=live?["Sacola","Entrega","Pagamento","Confirmação"]:stages;
 return <ol aria-label="Etapas da jornada" className="mb-6 grid grid-cols-4 gap-1.5 rounded-2xl border border-khaki-ink/20 bg-almond-lift p-3 sm:gap-4 sm:p-5">{labels.map((label,i)=><li key={label} aria-current={i===step?"step":undefined} className="min-w-0 text-center"><span className={"mx-auto grid size-8 place-items-center rounded-full text-xs font-semibold "+(i<=step?"bg-vinho text-white":"bg-almond-deep text-ink/55")}>{i<step?"✓":i+1}</span><span className={"mt-2 block text-xs break-words leading-tight sm:text-sm "+(i===step?"font-semibold text-vinho":"text-ink/65")}>{label}</span></li>)}</ol>;
}

export function ConsultaCheckout({books,rates}:{books:Livro[];rates:ModicoRates|null}){
 const {lines,count,ready,setQty,clear}=useConsultationCart();
 const [step,setStep]=useState(0),[nome,setNome]=useState(""),[cep,setCep]=useState(""),[telefone,setTelefone]=useState(""),[email,setEmail]=useState("");
 const [consentimento,setConsentimento]=useState(false),[erro,setErro]=useState(""),[salvando,setSalvando]=useState(false),[protocolo,setProtocolo]=useState("");
 const [receipt,setReceipt]=useState<FreshRequest>();
 const tentativa=useRef<{id:string;payload:string}|null>(null),heading=useRef<HTMLHeadingElement>(null),interagiu=useRef(false);
 const items=lines.flatMap(line=>{const obra=books.find(o=>o.slug===line.slug);return obra?[{obra,qty:line.qty}]:[]});
 const {subtotal,peso,reposicao}=resumoPedido(items);
 const shipping=rates?modicoPrice(rates,peso):null;
 const missing=lines.filter(l=>!books.some(b=>b.slug===l.slug));
 const exceeded=items.some(i=>i.qty>limite(i.obra,false));
 const blocked=missing.length>0||exceeded||items.length>12;
 const [changed,setChanged]=useState(false);
 const digits=cep.replace(/\D/g,"");
 useEffect(()=>{if(!ready)return;try{if(count>0)sessionStorage.removeItem(receiptKey);else{const saved=sessionStorage.getItem(receiptKey);if(saved&&/^ND-[A-F0-9]{32}$/.test(saved))setProtocolo(saved)}}catch{}},[ready,count]);
 useEffect(()=>{if(interagiu.current){heading.current?.focus({preventScroll:true});heading.current?.scrollIntoView({block:"start",behavior:"instant"})}},[step,protocolo]);
 function go(next:number){interagiu.current=true;setErro("");setStep(next)}
 async function handle(e:FormEvent<HTMLFormElement>){
   e.preventDefault();if(salvando||protocolo)return;setErro("");
   if(blocked||changed)return;
   if(step===0){if(items.length)go(1);return}
   if(step===1){
    const invalid=nome.trim().length<2 ? ["nome","Informe seu nome com pelo menos duas letras."]
      : !email.trim()&&!telefone.trim() ? ["email","Informe seu e-mail ou telefone para a editora retornar."]
      : telefone.trim()&&!/^\d{10,13}$/.test(telefone.replace(/\D/g,"")) ? ["telefone","Confira o telefone com DDD."]
      : digits&&digits.length!==8 ? ["cep","Informe os oito dígitos do CEP ou deixe o campo vazio."]
      : null;
    if(invalid){
      setErro(invalid[1]);
      const field=e.currentTarget.elements.namedItem(invalid[0]);
      if(field instanceof HTMLInputElement)field.focus();
      return;
    }
    go(2);return;
   }
   if(!consentimento||!items.length){setErro("Revise sua seleção e autorize o registro para continuar.");return}
   setSalvando(true);
   try{
     const payload=JSON.stringify({source:"livros",nome,telefone,email,cep:digits,itens:items.map(({obra,qty})=>({slug:obra.slug,qty,preco:obra.precoCentavos,reposicao:obra.estoque===0})),consentimento});
     if(!tentativa.current||tentativa.current.payload!==payload)tentativa.current={id:crypto.randomUUID(),payload};
     const {response,data}=await checkoutRequest("/api/contato",{...JSON.parse(payload),requestId:tentativa.current.id},20000,"A confirmação não chegou. Seus dados continuam nesta tela. Tente de novo para consultar a mesma solicitação.");
     if(response.status===409)setChanged(true);
     if(!response.ok||!data.protocolo)throw Error(data.erro??"Não foi possível registrar.");
     const summary={items:items.map(({obra,qty})=>({title:obra.titulo,qty})),subtotal};
     rememberPurchase(data.protocolo,summary,"request");
     setReceipt({summary,name:nome,cep:digits});
     try{sessionStorage.setItem(receiptKey,data.protocolo)}catch{}
     interagiu.current=true;setProtocolo(data.protocolo);clear();
   }catch(error){setErro(error instanceof Error?error.message:"Não foi possível registrar. Tente novamente.")}finally{setSalvando(false)}
 }
 if(protocolo)return <div className="mx-auto max-w-2xl"><CheckoutSteps step={3}/><LeadReceipt protocol={protocolo} fresh={receipt} book/></div>;
 if(!ready)return <p role="status" className="text-ink/70">Carregando sua sacola…</p>;
 if(lines.length===0)return <div className="editorial-card mx-auto max-w-xl p-8 text-center"><div className="editorial-icon mx-auto"><Bag size={26}/></div><h2 className="mt-4 text-4xl text-vinho">Sua sacola está vazia.</h2><p className="mt-3 leading-relaxed text-ink/75">Adicione os livros que você quer levar.</p><Link href="/livros#catalogo" className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-vinho px-6 text-almond">Explorar a livraria</Link></div>;
 return <><CheckoutSteps step={step}/><form onSubmit={handle} className="grid gap-5 lg:grid-cols-[1.2fr_.8fr] lg:items-start">
 <div className="editorial-card p-5 sm:p-7">
  <p className="text-xs font-semibold uppercase tracking-widest text-khaki-ink">Etapa {step+1} de {stages.length}</p>
  <h2 ref={heading} tabIndex={-1} className="mt-2 scroll-mt-24 text-3xl text-vinho outline-none">{["Livros na sacola","Seus dados para contato","Confira antes de enviar"][step]}</h2>
  {step===0?<><p className="mt-2 text-sm leading-relaxed text-ink/70">Confira os títulos e a quantidade antes de continuar.</p>{missing.map(l=><p key={l.slug} role="alert" className="my-3 rounded-xl bg-amber-50 p-4">O título “{l.slug}” saiu da vitrine. <button type="button" className="min-h-11 underline" onClick={()=>setQty(l.slug,0)}>Retirar da sacola</button></p>)}
 {items.length>12&&<p role="alert">Escolha até 12 títulos por solicitação.</p>}
 <ul className="mt-5 divide-y divide-khaki-ink/20">{items.map(({obra,qty})=><li key={obra.slug} className="flex gap-4 py-5"><Link href={"/livros/"+obra.slug} className="relative h-24 w-16 shrink-0 overflow-hidden rounded-md"><Image unoptimized={obra.imagem.startsWith("https://")} src={obra.imagem} alt={"Capa de "+obra.titulo} fill sizes="64px" className="object-contain"/></Link><div className="min-w-0 flex-1"><Link href={"/livros/"+obra.slug} className="font-serif text-2xl text-vinho">{obra.titulo}</Link><p className="mt-1 text-sm text-ink/65">{formatBRL(obra.precoCentavos)} por exemplar</p>{obra.estoque===0?<p className="mt-2 text-sm text-amber-900">Sem estoque. A editora confirma a reposição.</p>:qty>obra.estoque?<p role="alert" className="mt-2 text-sm text-vinho">Restam {obra.estoque} un. Diminua a quantidade para continuar.</p>:null}<div className="mt-3 flex flex-wrap items-center gap-3"><div className="flex items-center rounded-lg border border-khaki-ink/25"><button type="button" aria-label={"Diminuir quantidade de "+obra.titulo} disabled={qty<=1} onClick={()=>setQty(obra.slug,qty-1)} className="grid h-11 w-11 place-items-center disabled:opacity-30"><Minus size={15}/></button><span className="w-7 text-center tabular-nums">{qty}</span><button type="button" aria-label={"Aumentar quantidade de "+obra.titulo} disabled={qty>=limite(obra,false)} onClick={()=>setQty(obra.slug,qty+1)} className="grid h-11 w-11 place-items-center disabled:opacity-30"><Plus size={15}/></button></div><button type="button" onClick={()=>setQty(obra.slug,0)} className="min-h-11 text-sm text-vinho underline">Remover</button></div></div></li>)}</ul><Link href="/livros#catalogo" className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-vinho underline">Continuar escolhendo</Link></>:step===1?<><p className="mt-3 text-sm leading-relaxed text-ink/70">A equipe usará estes dados para confirmar os valores, disponibilidade e a entrega.</p><fieldset className="mt-5 grid gap-4 sm:grid-cols-2">
  <label className="block sm:col-span-2"><span className="text-sm font-medium">Nome completo</span><input name="nome" required autoComplete="name" maxLength={100} value={nome} onChange={e=>setNome(e.target.value)} className={input} placeholder="Seu nome"/></label>
  <label className="block"><span className="text-sm font-medium">E-mail</span><input name="email" type="email" autoComplete="email" maxLength={160} value={email} onChange={e=>setEmail(e.target.value)} className={input} placeholder="voce@exemplo.com"/></label>
  <label className="block"><span className="text-sm font-medium">Telefone</span><input name="telefone" type="tel" autoComplete="tel" maxLength={30} value={telefone} onChange={e=>setTelefone(e.target.value)} className={input} placeholder="(41) 99999-9999"/></label>
  <p className="text-xs text-ink/65 sm:col-span-2">Informe o e-mail ou o telefone. Para receber uma cópia da solicitação, inclua seu e-mail.</p>
  <label className="block"><span className="text-sm font-medium">CEP de entrega (opcional)</span><input name="cep" autoComplete="postal-code" inputMode="numeric" maxLength={9} value={cep} onChange={e=>setCep(e.target.value.replace(/[^\d-]/g,""))} className={input} placeholder="00000-000"/></label>
 </fieldset></>:<><p className="mt-3 text-sm leading-relaxed text-ink/70">Confira a quantidade de cada livro e o contato para a resposta.</p><div className="mt-5 rounded-xl border border-khaki-ink/20 bg-almond p-4"><div className="flex justify-between gap-2"><p className="text-sm font-semibold text-vinho">Sua seleção</p><button type="button" disabled={salvando} onClick={()=>go(0)} className="text-sm font-medium text-vinho underline">Editar</button></div><ul className="mt-3 space-y-2 text-sm">{items.map(({obra,qty})=><li key={obra.slug}>{qty} × {obra.titulo} · {formatBRL(qty*obra.precoCentavos)}{obra.estoque===0?" · reposição a confirmar":""}</li>)}</ul></div><div className="mt-4 rounded-xl border border-khaki-ink/20 bg-almond p-4"><div className="flex justify-between gap-2"><p className="text-sm font-semibold text-vinho">Contato</p><button type="button" disabled={salvando} onClick={()=>go(1)} className="text-sm font-medium text-vinho underline">Editar</button></div><p className="mt-3 break-words text-sm">{nome}</p>{email&&<p className="break-all text-sm">{email}</p>}{telefone&&<p className="text-sm">{telefone}</p>}{cep&&<p className="mt-2 text-sm">CEP: {cep}</p>}</div>
 <label className="mt-5 flex items-start gap-3 text-sm leading-relaxed text-ink/80"><input type="checkbox" required disabled={salvando} checked={consentimento} onChange={e=>setConsentimento(e.target.checked)} className="mt-1 size-5 shrink-0 accent-vinho"/>Autorizo a NobreDNA a registrar meus dados para atender esta solicitação de compra.</label></>}
 {erro&&<p role="alert" className="mt-5 rounded-xl border border-vinho/20 bg-vinho/5 p-3 text-sm text-vinho">{erro}{changed&&<button type="button" className="block min-h-11 underline" onClick={()=>window.location.reload()}>Atualizar sacola</button>}</p>}
 {step>0&&<button type="button" disabled={salvando} onClick={()=>go(step-1)} className="mt-5 inline-flex min-h-11 items-center text-sm font-medium text-vinho underline">← Voltar uma etapa</button>}
 </div>
 <aside className="editorial-card self-start p-5 sm:p-7 lg:sticky lg:top-28"><p className="label">Resumo da sacola</p><h2 className="mt-2 text-3xl text-vinho">{count} {count===1?"exemplar":"exemplares"}</h2><dl className="mt-5 space-y-3 border-y border-khaki-ink/20 py-4 text-sm"><div className="flex justify-between gap-2 font-semibold text-vinho"><dt>Subtotal dos livros</dt><dd>{formatBRL(subtotal)}</dd></div>
 {items.length>0&&<><div className="flex justify-between gap-2"><dt>Peso estimado</dt><dd>{peso} g</dd></div>
 <div className="flex justify-between gap-2"><dt>Frete{shipping!==null?" estimado":""}</dt><dd>{shipping===null?"A confirmar":formatBRL(shipping)}</dd></div>
 {shipping!==null&&<div className="flex justify-between gap-2 font-semibold text-vinho"><dt>Total estimado</dt><dd>{formatBRL(subtotal+shipping)}</dd></div>}</>}</dl>
 {peso>MODICO_MAX_GRAMS&&<p className="mt-3 text-sm text-amber-900">Acima de 2 kg, combine outra opção de envio com a editora.</p>}
 {reposicao&&<p className="mt-3 text-sm text-amber-900">Há títulos sem estoque. A editora vai verificar a reposição antes de confirmar a compra.</p>}
 <div className="mt-4 rounded-xl bg-almond p-4 text-sm"><strong className="text-vinho">Pagamento combinado com a editora</strong><p className="mt-2 leading-relaxed text-ink/75">{step===2?"Depois do registro, o WhatsApp da editora abrirá com seu primeiro nome, CEP se informado, livros, subtotal e protocolo. Confira a mensagem e toque em Enviar.":"A sacola não reserva exemplares. Aguarde a confirmação do valor final pelo WhatsApp antes de pagar."}</p></div>
 <button type="submit" disabled={salvando||blocked||changed} className="mt-5 flex min-h-14 w-full items-center justify-center gap-3 rounded-xl bg-vinho disabled:opacity-50 px-5 py-3 font-semibold text-almond hover:bg-vinho-soft disabled:opacity-50">{salvando?"Registrando…":["Prosseguir","Revisar solicitação","Solicitar e abrir WhatsApp"][step]} <span aria-hidden="true">→</span></button>
 <p className="mt-3 text-center text-xs text-ink/60">{step<2?"Você poderá revisar antes de enviar.":email.trim()?"Você também receberá o protocolo por e-mail.":"O site salva seu protocolo antes de abrir a conversa."}</p>
 </aside></form></>;
}
