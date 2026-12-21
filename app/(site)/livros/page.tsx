import type { Metadata } from "next";
import {Spotlight,Suggestions,Launch,Voices} from "@/components/casa-vitrine";
import {shelf} from "@/lib/casa-server";
import {highlights} from "@/lib/livraria";
import "./livraria.css";
import { LojaCatalogo } from "@/components/loja-catalogo";
import {vitrine} from "@/lib/vitrine-server";
export const dynamic="force-dynamic";

export const metadata: Metadata={title:"Livros",description:"Conheça obras e lançamentos da NobreDNA, Casa de Legados."};
export default async function LivrosPage(){
 const [books,data]=await Promise.all([vitrine().catch(()=>null),shelf()]);
 if(!books)return <section className="bg-vinho px-6 py-32 text-center text-almond"><h1 className="text-4xl">Livraria da Casa</h1><p role="alert">Não foi possível carregar a livraria. Atualize a página em instantes.</p></section>;
 return <div className="nd-store">
 <Spotlight books={books} settings={data.settings}/>
 <Suggestions books={highlights(data.settings,books,"pick")} settings={data.settings} heading="Escolhas da Casa"/>
 <Launch shelf={data}/>
 <LojaCatalogo books={books} shelf={data}/>
 <Voices books={books} shelf={data}/>
 </div>;
}
