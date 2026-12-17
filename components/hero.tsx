import Link from "next/link";
import Image from "next/image";
import { Abertura } from "./abertura";

export function Hero() {
  return (
    <section className="brand-paper grain relative isolate flex items-center overflow-hidden pt-24 pb-8 md:min-h-[min(840px,100svh)] md:pt-28 md:pb-16 lg:pt-32 lg:pb-24">
      <div aria-hidden="true" className="hero-frame pointer-events-none absolute inset-x-4 inset-y-5 rounded-[24px] border border-khaki-ink/25 sm:inset-x-6 lg:inset-x-12" />
      <div className="relative mx-auto grid w-full max-w-[1240px] items-center gap-4 px-7 sm:gap-12 sm:px-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-20 lg:px-14">
        <div className="max-w-[38rem]">
          <div className="flex items-center gap-3">
            <span className="h-px w-10 bg-khaki-ink/45" aria-hidden="true" />
            <p className="text-[0.75rem] font-medium uppercase tracking-[0.2em] text-khaki-ink">Casa de Legados</p>
          </div>
          <h1 className="mt-4 text-[clamp(2.65rem,10vw,3.5rem)] leading-[0.98] text-ink md:mt-6 md:text-[clamp(3rem,7.1vw,5.5rem)]">
            Toda história merece deixar <em className="block text-vinho">um legado.</em>
          </h1>
          <p className="mt-4 max-w-[34rem] text-base leading-[1.6] text-ink/75 md:mt-7 md:leading-[1.9] lg:text-[1.1rem]">
            Histórias reais em livros memoráveis.
          </p>
          <div className="mt-6 grid max-w-md gap-3 sm:grid-cols-2">
            <Link href="/livros#catalogo" className="inline-flex min-h-14 items-center justify-center rounded-xl bg-vinho px-4 font-medium text-white hover:bg-vinho-soft">Comprar um livro</Link>
            <Link href="/publique" className="inline-flex min-h-14 items-center justify-center rounded-xl border border-vinho px-4 font-medium text-vinho hover:bg-almond-lift">Quero publicar</Link>
            <Link href="/sobre" className="inline-flex min-h-11 items-center justify-center text-vinho underline underline-offset-4 sm:col-span-2">Conhecer a NobreDNA</Link>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[190px] sm:max-w-[300px] md:max-w-[410px] lg:max-w-none">
          <figure className="hero-book relative mx-auto aspect-[4/5] w-full max-w-[480px]">
            <Image src="/brand/hero-livro-isolado.webp" alt="Livro antigo de capa dura bordô com o selo dourado da NobreDNA" fill priority sizes="(max-width: 639px) 190px, (max-width: 767px) 300px, (max-width: 1023px) 410px, (max-width: 1240px) 42vw, 480px" className="object-contain object-center" />
            <Abertura/>
          </figure>
          <p className="mt-2 text-center font-serif text-base italic text-khaki-ink md:mt-4">O primeiro capítulo começa com uma conversa.</p>
        </div>
      </div>
    </section>
  );
}
