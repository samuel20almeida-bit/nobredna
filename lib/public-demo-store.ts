import 'server-only';
import {commerceClient} from './store-commerce';
import {configuredPublicDemoStore} from './store-guard';
import {catalogoConsulta} from './catalogo-consulta';
import {validModicoRates} from './registro-modico';
import type {DemoBook} from './demo-logic';
import type {StoreBook} from './store-types';

export type PublicDemoBook=DemoBook&StoreBook;
export function publicDemoEnabled(){return configuredPublicDemoStore(process.env);}

export async function publicDemoCatalog(){
 if(!publicDemoEnabled())throw Error('demo_store_disabled');
 const db=commerceClient();
 // Only the seven books already approved for the public catalog. Never expose private drafts.
 const [catalog,pricing]=await Promise.all([
  db.from('store_products').select('id,slug,title,author,description,isbn,cover_url,price_cents,weight_g').in('slug',catalogoConsulta.map(book=>book.slug)).neq('status','archived').not('price_cents','is',null).not('weight_g','is',null).order('title'),
  db.from('store_modico_rates').select('bands,registration_cents,delivery_days').eq('singleton',true).maybeSingle(),
 ]);
 if(catalog.error)throw Error('demo_catalog_unavailable');
 const books=(catalog.data??[]).map(b=>({...b,cover_url:b.cover_url??catalogoConsulta.find(x=>x.slug===b.slug)?.imagem??'',stock:12})) as PublicDemoBook[];
 return {books,rates:validModicoRates(pricing.data)};
}
