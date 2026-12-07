"use client";
import Link from 'next/link';
import {useStoreCart} from '@/lib/store-cart';
export function StoreDemoBuy({slug}:{slug:string}){
 const cart=useStoreCart(),qty=cart.lines.find(x=>x.slug===slug)?.qty??0;
 return <div className="space-y-3"><button type="button" disabled={!cart.ready||qty>=12||cart.count>=30} onClick={()=>cart.add(slug,12)} className="flex min-h-12 w-full items-center justify-center rounded-xl bg-vinho px-4 font-semibold text-white disabled:opacity-50">Adicionar à sacola</button>{qty>0&&<Link href="/checkout" className="flex min-h-11 items-center justify-center rounded-xl border border-vinho/25 px-4 text-vinho">{qty} na sacola · Finalizar pedido</Link>}</div>;
}
