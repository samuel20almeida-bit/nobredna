"use client";
import {Artwork,Score} from "./casa-vitrine";
import {selection,type Shelf} from "@/lib/livraria";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AddToBag } from "./bag-confirmation";
import { Bag, Minus, Plus } from "@/components/icons";
import {chamada,limite,type Livro} from "@/lib/vitrine";
import {useStoreCart} from "@/lib/store-cart";
import { formatBRL } from "@/lib/format";
import { useConsultationCart } from "@/lib/consultation-cart";

export function ObraCover({obra}:{obra:Livro}){
 return <div className="editorial-display relative grid aspect-[5/4] place-items-center overflow-hidden rounded-t-[20px] p-5 sm:p-8"><div className="editorial-book" style={{aspectRatio:`${obra.capaLargura}/${obra.capaAltura}`}}><Image unoptimized={obra.imagem.startsWith("https://")} src={obra.imagem} alt={`Capa de ${obra.titulo}`} width={obra.capaLargura} height={obra.capaAltura} style={{aspectRatio:`${obra.capaLargura}/${obra.capaAltura}`,objectFit:"contain"}} sizes="(max-width: 767px) 180px, 260px"/></div></div>
}
export function ConsultaButton({obra,detail=false}:{obra:Livro;detail?:boolean}){
 const store=useStoreCart(), cart=useConsultationCart(), online=store.enabled;
 const {lines,ready,count}=online?store:cart;
 const [qty,setQty]=useState(1);
 const existing=lines.find(l=>l.slug===obra.slug)?.qty||0;
 const max=limite(obra,online);
 const left=Math.min(max-existing,online?30-count:12);
 const soldOut=obra.estoque===0;
 return <div className="space-y-3">
  <p className={"text-sm font-medium "+(obra.confirmar?"text-ink/75":soldOut?"text-amber-900":"text-emerald-900")}>{obra.confirmar?"Disponibilidade a confirmar":soldOut?(online?"Esgotado":"Sem estoque · consulte a reposição"):obra.estoque<=3?"Últimos exemplares":"Em estoque"}</p>
  {detail&&left>0&&<div className="flex items-center gap-4"><span className="text-sm text-ink/75">Quantidade</span><div className="inline-flex items-center rounded-xl border border-khaki-ink/25"><button type="button" aria-label="Diminuir quantidade" disabled={qty<=1} onClick={()=>setQty(n=>n-1)} className="grid h-11 w-11 place-items-center disabled:opacity-30"><Minus size={15}/></button><span className="w-8 text-center tabular-nums">{qty}</span><button type="button" aria-label="Aumentar quantidade" disabled={qty>=left} onClick={()=>setQty(n=>n+1)} className="grid h-11 w-11 place-items-center disabled:opacity-30"><Plus size={15}/></button></div></div>}
  <AddToBag live={online} title={obra.titulo} price={obra.precoCentavos} quantity={qty} total={count}
    back={detail?"/livros#obra-"+obra.slug:undefined} disabled={!ready||qty>left}
    onAdd={()=>{if(online)store.add(obra.slug,max,qty);else cart.add(obra.slug,qty);setQty(1)}} label={!max?"Esgotado":left<=0?"Limite atingido":soldOut?"Consultar reposição na sacola":"Adicionar à sacola"}/>
  {existing>0&&<Link href="/checkout" className="flex min-h-11 items-center justify-center rounded-xl border border-vinho/35 px-4 text-sm text-vinho" aria-live="polite">{existing} {existing===1?"exemplar":"exemplares"} na sacola · {online?"Finalizar compra":"Ver sacola"}</Link>}
 </div>
}
export function LojaCatalogo({books,shelf}:{books:Livro[];shelf:Shelf}){
 const [group,setGroup]=useState("");
 const groups=Array.from(new Set(books.map(b=>selection(shelf.settings,b).group).filter(Boolean)));
 const {search,setSearch,count:requests}=useConsultationCart();const store=useStoreCart(),count=store.enabled?store.count:requests;
 const obras=books.filter(o=>!group||selection(shelf.settings,o).group===group).filter(o=>`${selection(shelf.settings,o).group} ${o.titulo} ${o.categoria} ${o.autoria}`.normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().includes(search.normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().trim()));
 return <section id="catalogo" className="editorial-paper py-12 lg:py-20"><div className="mx-auto max-w-[1180px] px-6 lg:px-10">
 <div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="mt-3 text-4xl text-vinho lg:text-5xl">Encontre sua próxima leitura.</h2><p className="mt-3 max-w-xl text-ink/75">Busque por título, autoria ou tema. Toque na capa para ler a sinopse completa.</p></div><Link href="/checkout" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-vinho/30 px-4 text-vinho"><Bag size={20}/> Minha sacola ({count})</Link></div>
 <label className="mt-7 block max-w-md"><span className="sr-only">Buscar livros</span><input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar por título, autoria ou categoria" className="min-h-12 w-full rounded-xl border border-khaki-ink/30 bg-almond-lift px-4 text-ink"/></label>
 <div className="mt-4 flex flex-wrap gap-2" aria-label="Coleções">{["",...groups].map(g=><button key={g} type="button" className="nd-chip" aria-pressed={group===g} onClick={()=>setGroup(g)}>{g||"Todos"}</button>)}</div>
 <p className="mt-4 text-sm text-khaki-ink" role="status">{obras.length} {obras.length===1?"título encontrado":"títulos encontrados"}</p>
 <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{obras.map(obra=><article id={"obra-"+obra.slug} key={obra.slug} className="editorial-card flex flex-col overflow-hidden"><Link href={`/livros/${obra.slug}`} aria-label={`Ver detalhes de ${obra.titulo}`}><Artwork book={obra} settings={shelf.settings} swap/></Link><div className="flex flex-1 flex-col p-5 sm:p-7"><p className="label">{obra.categoria}</p><Link href={`/livros/${obra.slug}`} className="mt-2 text-vinho"><h3 className="text-3xl">{obra.titulo}</h3></Link><p className="mt-2 text-sm text-ink/70">{obra.autoria}</p><Score reviews={shelf.reviews.filter(r=>r.subject===obra.slug)}/><p className="mt-3 flex-1 leading-relaxed text-ink/85">{chamada(obra)}</p><p className="my-5 border-t border-khaki-ink/20 pt-4 text-xl font-semibold text-vinho">{formatBRL(obra.precoCentavos)}</p><ConsultaButton obra={obra}/><Link href={`/livros/${obra.slug}`} className="mt-2 flex min-h-11 items-center justify-center text-sm text-vinho underline underline-offset-4">Ver detalhes do livro</Link></div></article>)}</div>
 {obras.length===0&&<div className="editorial-card mt-5 p-6">{books.length?"Nenhum título encontrado.":"Ainda não há títulos publicados."} {books.length>0&&<button onClick={()=>{setSearch("");setGroup("")}} className="text-vinho underline">Limpar busca</button>}</div>}
 <p className="mt-5 text-sm text-ink/65">{store.enabled?"Confira a entrega na sacola antes de pagar.":"A editora confirma frete, disponibilidade e pagamento pelo WhatsApp."}</p></div></section>
}
