import Image from "next/image";
import { autora } from "@/lib/autora";
import { DivisorPerola } from "@/components/perola";

export const metadata={title:"A editora e Nanda Almeida",description:"Conheça a NobreDNA, a Casa de Legados, e sua fundadora Nanda Almeida."};

export default function SobrePage(){
  return <>
    <section className="editorial-paper px-6 pb-12 pt-28 md:pt-36">
      <div className="mx-auto max-w-3xl">
        <p className="label">Sobre a editora</p>
        <h1 className="mt-4 text-5xl leading-tight text-vinho md:text-7xl">NobreDNA, <em>Casa de Legados</em></h1>
        <p className="mt-6 text-lg leading-relaxed">A NobreDNA nasceu em Curitiba da experiência de Nanda Almeida com a publicação dos próprios livros. Hoje, a editora acompanha quem quer contar uma história em um livro individual ou dividir suas páginas com outros autores.</p>
        <h2 className="mt-8 text-3xl text-vinho">O que guia nosso trabalho</h2>
        <p className="mt-3 text-lg leading-relaxed">A fé cristã orienta nossas escolhas. Da primeira conversa à revisão final, cuidamos para que cada pessoa reconheça a própria voz nas páginas do livro.</p>
        <DivisorPerola tone="light" className="mt-10" width="200px"/>
      </div>
    </section>
    <section className="bg-almond px-6 py-12 md:py-16">
      <div className="mx-auto max-w-[1100px]">
        <div className="grid items-center gap-6 md:gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
              <figure className="mx-auto w-full max-w-[240px] md:max-w-[440px]">
                <div className="relative aspect-square rounded-full border border-khaki/60 bg-almond-lift p-2 shadow-book">
                  <div className="relative h-full w-full overflow-hidden rounded-full"><Image src="/brand/nanda-retrato-sobre-v3.webp" alt="Nanda Almeida, escritora e fundadora da NobreDNA" fill sizes="(max-width: 767px) 240px, 440px" className="object-cover object-center" /></div>
                </div>
                <figcaption className="mt-4 text-center font-serif text-lg italic text-khaki-ink">Nanda Almeida · Fundadora da Casa</figcaption>
              </figure>
              <div>
                <p className="label">a mulher por trás da Casa</p>
                <h2 className="mt-5 text-[clamp(3rem,6vw,5.4rem)] leading-none text-vinho">Nanda Almeida</h2>
                <p className="mt-3 text-sm font-medium uppercase tracking-[0.18em] text-khaki-ink">Escritora · Fundadora da NobreDNA</p>
                <p className="mt-7 max-w-[38rem] text-lg leading-relaxed text-ink/80">Escritora e fundadora da Casa de Legados, Nanda acredita que toda história carrega um propósito. Sua missão é acolher vozes, preservar testemunhos e ajudar outras autoras a transformar suas experiências em livros que atravessam gerações.</p>
                <blockquote className="mt-8 border-l border-khaki pl-5 font-serif text-2xl italic leading-snug text-vinho">“{autora.chamada}”</blockquote>
                <a href="https://www.instagram.com/escritoranandaalmeida/" target="_blank" rel="noreferrer" className="mt-8 inline-flex min-h-12 items-center border border-vinho px-6 py-3 text-vinho transition-colors hover:bg-vinho hover:text-almond">Acompanhe @escritoranandaalmeida</a>
              </div>
            </div>

            
      </div>
    </section>
    <section className="bg-vinho px-6 py-14 text-center text-almond">
      <h2 className="label label-on-vinho">Nosso manifesto</h2>
      <p className="mx-auto mt-5 max-w-2xl font-serif text-3xl leading-snug">Acreditamos que toda história possui valor. Acreditamos que escrever também é servir. Acreditamos que livros preservam legados.</p>
    </section>
  </>;
}
