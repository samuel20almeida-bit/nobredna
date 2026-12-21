import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {vitrine} from "@/lib/vitrine-server";
import {liveStoreEnabled} from "@/lib/store-public";
export const dynamic="force-dynamic";
import { formatBRL } from "@/lib/format";
import "../livraria.css";
import {Gallery,Suggestions,Voices,Score} from "@/components/casa-vitrine";
import {shelf} from "@/lib/casa-server";
import {related} from "@/lib/livraria";
import { ConsultaButton } from "@/components/loja-catalogo";
type Params={params:Promise<{slug:string}>};
export async function generateMetadata({params}:Params):Promise<Metadata>{const {slug}=await params;const obra=(await vitrine()).find(b=>b.slug===slug);return {title:obra?.titulo||"Livro não encontrado",description:obra?.descricao}}
export default async function ObraPage({params}:Params){
 const {slug}=await params;const [books,data]=await Promise.all([vitrine(),shelf()]);const obra=books.find(b=>b.slug===slug);if(!obra)notFound();
 return <div className="nd-store"><section className="editorial-paper pt-24 pb-16 lg:pt-32 lg:pb-24"><div className="mx-auto max-w-[1100px] px-6 lg:px-10"><Link href={"/livros#obra-"+obra.slug} className="inline-flex min-h-11 items-center text-vinho underline underline-offset-4">Voltar à livraria</Link><div className="mt-5 grid gap-8 lg:grid-cols-2 lg:items-start lg:gap-16"><Gallery book={obra} settings={data.settings}/><div><p className="label">{obra.categoria}</p><h1 className="mt-3 break-words text-[clamp(2.35rem,6vw,5rem)] leading-none text-vinho">{obra.titulo}</h1>{obra.subtitulo&&<p className="mt-3 text-xl font-serif text-vinho">{obra.subtitulo}</p>}<p className="mt-3 font-medium text-ink/70">{obra.autoria}</p><a href="#avaliacoes" className="inline-flex min-h-11 items-center text-sm text-khaki-ink underline underline-offset-4">{data.reviews.some(r=>r.subject===slug)?<Score reviews={data.reviews.filter(r=>r.subject===slug)}/>:"Avaliar este livro"}</a><p className="mt-5 text-lg leading-relaxed text-ink/75">{obra.descricao}</p><div className="editorial-card mt-7 p-5 sm:p-7"><p className="label">exemplares</p><h2 className="mt-2 text-3xl text-vinho">{formatBRL(obra.precoCentavos)}</h2><p className="mt-3 text-sm leading-relaxed text-ink/75">{obra.estoque===0?"Este título está sem estoque.":liveStoreEnabled()?"Veja as opções de entrega antes de pagar.":"Escolha a quantidade. A editora confirma o valor com frete pelo WhatsApp antes do pagamento."}</p><div className="mt-5"><ConsultaButton obra={obra} detail/></div></div>{(obra.isbn||obra.pesoG>0)&&<section className="mt-8 border-t border-khaki-ink/20 pt-5"><h2 className="text-2xl text-vinho">Ficha técnica</h2><dl className="mt-4 grid grid-cols-2 gap-4 text-sm">{Object.entries({ISBN:obra.isbn,Edição:obra.edicao,Formato:obra.larguraCm?`${obra.larguraCm} × ${obra.comprimentoCm} cm`:undefined,Acabamento:obra.acabamento,Peso:obra.pesoG?`${obra.pesoG} g${obra.pesoEstimado?" (estimado)":""}`:undefined}).filter(([,value])=>value).map(([label,value])=><div key={label}><dt className="text-ink/60">{label}</dt><dd className="mt-1 font-medium">{value}</dd></div>)}</dl></section>}{obra.href&&<a href={obra.href} target="_blank" rel="noreferrer" className="mt-6 inline-flex min-h-11 items-center text-vinho underline underline-offset-4">Ver lançamento no Instagram</a>}</div></div></div></section>
 <Voices shelf={data} book={obra} books={books}/>
 <Suggestions books={related(data.settings,books,obra)} settings={data.settings} heading="Continue sua jornada de leitura"/>
 </div>
}
