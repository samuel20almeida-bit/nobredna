import type { Metadata } from "next";
import Link from "next/link";
import { ConsultaCheckout } from "@/components/consulta-checkout";
import { HelixRail } from "@/components/helix-rail";
import { liveStoreEnabled, publicCatalog } from "@/lib/store-public";
import {tarifas,vitrine} from "@/lib/vitrine-server";
export const dynamic="force-dynamic";
import { StoreCheckout } from "@/components/store-checkout";

export const metadata: Metadata = {
  title: "Sua sacola",
  description: "Confira os livros e combine a entrega com a NobreDNA.",
  robots: { index: false },
};

export default async function CheckoutPage() {
  if(liveStoreEnabled()){
    const books=await publicCatalog().catch(()=>null);
    return <section className="relative bg-almond pt-24 pb-20 md:pt-32"><div className="mx-auto max-w-[1180px] px-5 lg:px-10"><Link href="/livros#catalogo" className="inline-flex min-h-11 items-center text-vinho underline">Voltar à livraria</Link><p className="label mt-4">Sua sacola · compra online</p><h1 className="mt-3 text-4xl text-vinho md:text-5xl">Sua próxima leitura, quase em casa.</h1><div className="mt-8">{books?<StoreCheckout books={books}/>:<p role="alert" className="editorial-card p-6">Não foi possível carregar a livraria. Atualize a página em instantes.</p>}</div></div></section>;
  }
  const [books,rates]=await Promise.all([vitrine().catch(()=>null),tarifas().catch(()=>null)]);
  return (
    <>
      {/* mesmo fio, em volume mínimo: o checkout não é lugar de ornamento */}
      <HelixRail side="left" width={26} fadeIn={0.04} from={0.6} />

      <div className="relative z-10 bg-almond pt-24 pb-14 md:pt-32 md:pb-24">
        <div className="mx-auto max-w-[1240px] px-6 lg:px-10">
          <Link href="/livros#catalogo" className="inline-flex min-h-11 items-center text-vinho underline underline-offset-4">Voltar à livraria</Link>
          <p className="label mt-4">Sua sacola</p>
          <h1 className="mt-5 max-w-[20ch] text-[clamp(2rem,4.4vw,3rem)] leading-[1.1] text-ink">
            Sua próxima leitura, quase em casa.
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/70">Confira os livros e deixe seu contato. Você combina o frete e o pagamento diretamente com a editora pelo WhatsApp.</p>
          <div className="mt-8 md:mt-10">
            {books?<ConsultaCheckout books={books} rates={rates}/>:<p role="alert" className="editorial-card p-6">Não conseguimos consultar os livros. Sua sacola continua salva. Atualize a página para tentar novamente.</p>}
          </div>
          
        </div>
      </div>
    </>
  );
}
