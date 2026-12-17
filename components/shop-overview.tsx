import type {SupabaseClient} from "@supabase/supabase-js";
import {AdminLink as Link} from "./admin-navigation";
import {AdminMutationForm, AdminSubmit} from "./admin-feedback";
import {AdminHeading} from "./admin-shell";
import {formatBRL} from "@/lib/format";
import {liveStoreEnabled} from "@/lib/store-public";

export async function ShopOverview({client}:{client:SupabaseClient}){
 const [summary,inventory,shipping]=await Promise.all([
   client.rpc("store_commercial_admin_summary",{p_period:"month"}),
   client.from("store_products").select("stock,status,published",{count:"exact"}).neq("status","archived").limit(1000),
   client.from("store_modico_rates").select("bands").eq("singleton",true).maybeSingle()
 ]);
 const stats=summary.error?null:summary.data;
 const books=inventory.error||inventory.data?.length!==inventory.count?null:inventory.data;
 const low=books?.filter(b=>b.stock<=3).length;
 const active=books?.filter(b=>b.status==="active"&&b.published).length;
 const links=[
  ["Cadastrar livro","/admin?aba=livros&ficha=novo"],
  ["Atualizar estoque","/admin?aba=estoque"],
  ["Consultar vendas","/admin?aba=pedidos&modo=online"]
 ];
 return <>
  <AdminHeading eyebrow="Loja da NobreDNA" title="Visão geral" description="Confira as vendas deste mês e os livros que precisam de reposição."/>
  <div className="mb-6 flex flex-wrap gap-3">{links.map(([label,href],i)=><Link key={href} href={href} className={i?"admin-secondary":"admin-primary"}>{label}</Link>)}</div>
  <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
   {[["Receita confirmada",stats?formatBRL(stats.revenue??0):"—"],["Pedidos pagos",stats?.sales??"—"],["Títulos publicados",active??"—"],["Até 3 em estoque",low??"—"]].map(([label,value])=>
     <div key={label} className="admin-card p-4"><p className="text-sm text-ink/75">{label}</p><p className="mt-2 break-words text-xl font-semibold text-vinho">{value}</p></div>)}
  </section>
  {(!books||!stats)&&<p role="alert" className="mt-4">Alguns indicadores estão indisponíveis. Atualize a página para conferir.</p>}
  <div className="mt-5 grid gap-4 lg:grid-cols-2">
   <section className="admin-card space-y-4 p-5">
    <h2 className="text-3xl text-vinho">{liveStoreEnabled()?"Disponibilidade":"Preparar a loja"}</h2>
    {!liveStoreEnabled()&&<p>A vitrine recebe solicitações sem cobrança. As edições do catálogo comercial ficam reservadas para a loja online.</p>}
    {books&&<Link className="block font-medium text-vinho underline" href="/admin?aba=estoque">Conferir saldos de {books.length} títulos, incluindo rascunhos</Link>}
    {process.env.STORE_SHIPPING_PROVIDER!=="melhor-envio"&&(!shipping.data?.bands?.length||shipping.error)&&<Link href="/admin?aba=configuracoes" className="block text-vinho underline">{shipping.error?"Conferir configuração do frete":"Cadastrar tarifas de frete"}</Link>}
    <Link href="/admin?aba=pedidos&modo=solicitacoes" className="admin-secondary">Consultar solicitações de compra</Link>
   </section>
   <section className="admin-card p-5">
    <h2 className="mb-4 text-3xl text-vinho">Mais vendidos no mês</h2>
    {stats?.ranking?.length?<ol>{stats.ranking.slice(0,5).map((b:{title:string;units:number},i:number)=><li key={i} className="flex justify-between gap-3 border-b border-ink/10 py-2"><span>{b.title}</span><strong>{b.units}</strong></li>)}</ol>:<p>{stats?"Ainda não há vendas confirmadas neste mês.":"Resumo indisponível."}</p>}
   </section>
  </div>
 </>;
}
export async function StockTab({client}:{client:SupabaseClient}){
 const {data,error}=await client.from("store_products").select("id,title,stock,status,published,updated_at").neq("status","archived").order("stock").order("title").limit(1000);
 return <>
  <AdminHeading eyebrow="Meus livros" title="Estoque" description="Informe o total disponível depois da reposição ou da contagem. Salve um livro por vez."/>
  {error?<p role="alert">Não foi possível carregar os saldos.</p>:!data?.length?<Link className="admin-primary" href="/admin?aba=livros&ficha=novo">Cadastrar primeiro livro</Link>:
   <div className="admin-card divide-y divide-ink/10">{data.map(book=>
    <div key={book.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
     <div><Link href={"/admin?aba=livros&ficha="+book.id} className="text-lg font-semibold text-vinho underline">{book.title}</Link>
     <p className="mt-2 text-sm">{book.published?"Publicado":book.status==="draft"?"Rascunho":"Fora da vitrine"} · {book.stock} em estoque
       {book.stock<=3&&<strong className="ml-2 text-amber-900">{book.stock===0?"Sem saldo":"Estoque baixo"}</strong>}</p></div>
     <AdminMutationForm operation="updateStock" className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="id" value={book.id}/><input type="hidden" name="version" value={book.updated_at}/><input type="hidden" name="returnTab" value="estoque"/>
      <label className="text-sm">Novo saldo<span className="sr-only"> de {book.title}</span><input key={book.updated_at} type="number" inputMode="numeric" min="0" max="1000000" step="1" required name="stock" className="admin-input mt-1 block !w-28" defaultValue={book.stock}/></label>
      <AdminSubmit>Salvar saldo</AdminSubmit>
     </AdminMutationForm>
    </div>)}</div>}
 </>;
}
