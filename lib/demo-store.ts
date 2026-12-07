import 'server-only';
import type {SupabaseClient} from '@supabase/supabase-js';
import type {DemoBook} from './demo-logic';
import {validModicoRates} from './registro-modico';

// Read the real catalog and rates, but NEVER modify either in test mode.
export async function demoCatalog(client:SupabaseClient){
 const [catalog,pricing]=await Promise.all([
  client.from('store_products').select('id,title,author,cover_url,price_cents,weight_g').neq('status','archived').not('price_cents','is',null).not('weight_g','is',null).order('title').limit(100),
  client.from('store_modico_rates').select('bands,registration_cents,delivery_days').eq('singleton',true).maybeSingle(),
 ]);
 if(catalog.error)throw Error('demo_catalog_unavailable');
 return {books:(catalog.data??[]) as DemoBook[],rates:validModicoRates(pricing.data)};
}
