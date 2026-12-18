import "server-only";
import {cache} from "react";
import {commerceClient} from "./store-commerce";
import {dedicatedProductionDatabase} from "./store-guard";
import {catalogoConsulta} from "./catalogo-consulta";
import {montarVitrine,type Livro,type Produto} from "./vitrine";
import {validModicoRates} from "./registro-modico";

// No production fallback to sample data. Filtering happens before any row is returned.
export const vitrine=cache(async ():Promise<Livro[]>=>{
 if(process.env.VERCEL_ENV!=="production")return catalogoConsulta.map(o=>({...o,estoque:12}));
 if(!dedicatedProductionDatabase(process.env))throw Error("Loja indisponível");
 const db=commerceClient();
 const {data,error}=await db.from("store_products")
   .select("slug,title,author,description,isbn,cover_url,price_cents,stock,weight_g")
   .eq("published",true).eq("status","active").order("title").limit(1000)
   .abortSignal(AbortSignal.timeout(6500));
 if(error||!data)throw Error("Falha na consulta do catálogo");
 return montarVitrine(data as Produto[]);
});
export async function tarifas(){
 if(!dedicatedProductionDatabase(process.env)||(process.env.STORE_SHIPPING_PROVIDER??"registro-modico")!=="registro-modico")return null;
 const {data}=await commerceClient().from("store_modico_rates").select("bands,registration_cents,delivery_days")
  .eq("singleton",true).abortSignal(AbortSignal.timeout(3500)).maybeSingle();
 return validModicoRates(data);
}
