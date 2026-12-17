import type { Metadata } from "next";
import Link from "next/link";
import { LojaCatalogo } from "@/components/loja-catalogo";
import { StoreCatalog } from "@/components/store-catalog";
import { liveStoreEnabled, publicCatalog } from "@/lib/store-public";
export const metadata: Metadata={title:"Livros",description:"Conheça obras e lançamentos da NobreDNA, Casa de Legados."};
export default async function LivrosPage(){
 const live=liveStoreEnabled();
 const books=live?await publicCatalog().catch(()=>null):null;
 return <><section className="grain relative bg-vinho pt-24 pb-14 text-almond md:pt-36 md:pb-20"><div className="mx-auto max-w-[1180px] px-6 lg:px-10"><p className="label label-on-vinho">livraria da Casa</p><h1 className="mt-5 max-w-[18ch] text-[clamp(2.8rem,6vw,5rem)] leading-none">Livros que preservam <em className="text-khaki">histórias.</em></h1><p className="mt-6 max-w-[38rem] text-lg text-almond/85 leading-relaxed">{live?"Escolha uma leitura para levar consigo. Encontre os livros disponíveis para compra online.":"Escolha uma leitura para levar consigo. Conheça as obras apresentadas pela Casa e consulte seus exemplares."}</p><Link href="#catalogo" className="mt-7 inline-flex min-h-12 items-center rounded-full bg-almond px-7 py-3 text-vinho font-serif text-xl">Explorar a livraria</Link></div></section>{live?books?<StoreCatalog books={books}/>:<section id="catalogo" className="mx-auto max-w-4xl p-10"><p role="alert">Não foi possível carregar a livraria. Atualize a página em instantes.</p></section>:<LojaCatalogo/>}</>;
}
