import {SimuladorFrete} from "./simulador-frete";
import type {SupabaseClient} from '@supabase/supabase-js';
import {AdminMutationForm,AdminSubmit} from './admin-feedback';
import {validModicoRates} from '@/lib/registro-modico';

export async function AdminModicoSettings({client}:{client:SupabaseClient}) {
 const {data,error}=await client.from('store_modico_rates').select('bands,registration_cents,delivery_days,updated_at').eq('singleton',true).maybeSingle();
 const money=(cents:number)=> (cents/100).toFixed(2).replace('.',',');
 const rates=validModicoRates(data);
 return <section className="admin-card p-6"><p className="text-xs font-semibold uppercase tracking-widest text-khaki-ink">Expedição</p><h2 className="mt-2 font-sans text-lg font-semibold">Frete econômico · Registro Módico</h2>
 <p className="mt-2 text-sm text-ink/70">O valor é nacional e calculado pelo peso dos livros embalados. Cada pedido admite um pacote de até 2 kg. Confirme a tabela base e o prazo nacional com os Correios antes de usar.</p>
 {error||!data?<p role="alert" className="mt-3 text-sm text-vinho">Não foi possível carregar a tabela de frete.</p>:<AdminMutationForm operation="updateModicoRates" className="mt-4 space-y-4">
 <p className="rounded-xl bg-almond p-3 text-sm">{rates?'Tabela cadastrada. Confira os valores sempre que houver reajuste.':'Tabela aguardando os preços oficiais e o prazo de entrega.'}</p>
 <input type="hidden" name="version" value={data.updated_at}/>
 <label className="block text-sm font-medium">Tabela de Impresso (sem Registro Módico)<textarea name="bands" required rows={9} maxLength={5000} className="admin-input mt-2 w-full font-mono" defaultValue={rates?.bands.map(b=>`${b.maxGrams};${money(b.baseCents)}`).join('\n')??''} placeholder="Peso máximo em gramas; preço em reais"/></label>
 <p className="text-xs text-ink/65">Uma faixa por linha, com peso máximo e tarifa separados por ponto e vírgula. Comece pela menor faixa e termine em 2000 g. Não inclua o registro no preço da faixa.</p>
 <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium">Registro por pacote (R$)<input name="registration" className="admin-input mt-2" required defaultValue={money(data.registration_cents)} inputMode="decimal"/></label><label className="text-sm font-medium">Prazo máximo de transporte (dias úteis)<input type="number" name="days" className="admin-input mt-2" required min={1} max={120} defaultValue={data.delivery_days??''}/></label></div>
 <p className="text-xs text-ink/65">O checkout acrescenta dois dias úteis para preparação. O prazo informado deve cobrir os destinos atendidos.</p><SimuladorFrete/><AdminSubmit>Salvar tabela de frete</AdminSubmit></AdminMutationForm>}
 </section>;
}
