"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatBRL } from "@/lib/format";
import { Bag } from "./icons";

export function AddToBag({ title, price, quantity, total, onAdd, disabled, label, live=false, back }:{
  title:string; price:number; quantity:number; total:number; onAdd:()=>void;
  disabled:boolean; label:string; live?:boolean; back?:string;
}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [added,setAdded]=useState(0);
  useEffect(()=>{
    if(!added) return;
    const el=dialog.current!;
    el.showModal();
    return ()=>{if(el.open) el.close()};
  },[added]);
  function close(){dialog.current?.close()}
  return <>
    <button type="button" disabled={disabled} onClick={()=>{onAdd();setAdded(quantity)}}
      className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-vinho px-4 py-3 text-almond disabled:opacity-60">
      <Bag size={20}/>{label}
    </button>
    <dialog ref={dialog} aria-label="Livro adicionado à sacola" onClose={()=>setAdded(0)}
      className="bag-confirmation m-auto w-[min(26rem,92vw)] rounded-3xl border border-khaki/40 bg-almond-lift p-6 text-ink shadow-panel"
      onClick={e=>{if(e.target===e.currentTarget){const b=e.currentTarget.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()}}}>
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-medium text-vinho"><Bag size={22}/> Adicionado à sacola</p>
        <button type="button" className="size-11 rounded-full border border-vinho/20 text-2xl" aria-label="Fechar" onClick={close}>×</button>
      </div>
      <h2 className="mt-4 text-3xl leading-tight text-vinho">{title}</h2>
      <p className="mt-2 flex justify-between gap-3"><span>{added} {added===1?"exemplar":"exemplares"}</span><strong>{formatBRL(added*price)}</strong></p>
      <p className="my-5 border-t border-ink/15 pt-4 text-sm text-ink/80">Sua sacola tem {total} {total===1?"exemplar":"exemplares"}. {live?"Confira o frete antes de pagar.":"A editora confirma o frete e a disponibilidade. Sem cobrança pelo site."}</p>
      <Link href="/checkout" onClick={close} className="flex min-h-12 items-center justify-center rounded-xl bg-vinho px-4 font-semibold text-white">{live?"Finalizar compra":"Finalizar solicitação"}</Link>
      {back?<Link className="mt-2 flex min-h-12 items-center justify-center font-medium text-vinho underline" href={back} onClick={close}>Continuar comprando</Link>:
        <button type="button" className="mt-2 min-h-12 w-full font-medium text-vinho underline" onClick={close}>Continuar comprando</button>}
    </dialog>
  </>;
}
