import {createClient} from "@supabase/supabase-js";
import {storeConfig} from "@/lib/store-admin";
import {defaultFaq,validFaq} from "@/lib/public-faq";
async function readFaq(){
  const config=storeConfig();
  if(!config)return defaultFaq;
  try{
    const db=createClient(config.url,config.key,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data}=await db.from("editorial_support_settings").select("public_faq").eq("singleton",true).abortSignal(AbortSignal.timeout(3000)).maybeSingle();
    return validFaq(data?.public_faq)?data.public_faq:defaultFaq;
  }catch{return defaultFaq}
}
export const revalidate=300;
import Link from "next/link";
import { JornadaLegado } from "@/components/jornada-legado";
import { EditorialFaq } from "@/components/editorial-journey";

export const metadata = { title:"Publicar um livro", description:"Apresente seu projeto à NobreDNA ou participe de uma coautoria." };
export default async function PubliquePage(){
  return <>
    <section className="editorial-paper px-6 pb-12 pt-28 md:pb-16 md:pt-36">
      <div className="mx-auto max-w-5xl">
        <p className="label">Publicar com a NobreDNA</p>
        <h1 className="mt-4 text-5xl leading-tight text-vinho lg:text-6xl">Como você quer <em>publicar?</em></h1>
        <div className="mt-7 grid gap-5 sm:grid-cols-2">
          {[["Meu próprio livro","Tenho uma ideia, um texto em andamento ou um manuscrito pronto.","Apresentar meu livro","#jornada"],
            ["Uma coautoria","Quero escrever um capítulo com outros autores e conhecer os próximos projetos.","Conhecer as coautorias","/coautorias"]].map(([title,copy,action,href])=>
            <Link key={href} href={href} className="editorial-card flex flex-col gap-4 p-6 hover:border-vinho">
              <h2 className="text-3xl text-vinho">{title}</h2>
              <p className="flex-1 leading-relaxed">{copy}</p>
              <span className="flex min-h-12 items-center justify-between rounded-xl bg-vinho px-4 font-medium text-white">{action} <span aria-hidden="true">→</span></span>
            </Link>)}
        </div>
      </div>
    </section>
    <section id="jornada" className="scroll-mt-20 bg-ink px-6 py-12 text-almond">
      <div className="mx-auto grid max-w-5xl items-start gap-7 lg:grid-cols-2">
        <div><p className="label label-on-dark">Livro individual</p>
          <h2 className="mt-3 text-4xl">Conte um pouco sobre seu livro</h2>
          <p className="mt-4 leading-relaxed">Responda a três perguntas e deixe seu contato. Você pode começar só com uma ideia.</p>
        </div>
        <JornadaLegado/>
      </div>
    </section>
    <EditorialFaq questions={await readFaq()}/>
  </>;
}
