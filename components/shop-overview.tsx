import type {SupabaseClient} from "@supabase/supabase-js";
import {AdminLink as Link} from "./admin-navigation";
import {painelAtivo} from "@/lib/vitrine-server";
import {EstoqueRapido} from "./estoque-rapido";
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
 const published=painelAtivo()?books?.filter(b=>b.status==="active"&&b.published):books;
 const low=published?.filter(b=>b.stock>0&&b.stock<=3).length;
 const empty=published?.filter(b=>b.stock===0).length;
 const online=liveStoreEnabled();
 const active=books?.filter(b=>b.status==="active"&&b.published).length;
 const links=[
  ["Cadastrar livro","/admin?aba=livros&ficha=novo"],
  ["Atualizar estoque","/admin?aba=estoque"],
  online?["Consultar vendas","/admin?aba=pedidos&modo=online"]:["Ver solicitações","/admin?aba=pedidos&modo=solicitacoes"]
 ];
 return <>
  <AdminHeading eyebrow="Loja da NobreDNA" title="Visão geral" description={online?"Confira as vendas deste mês e os livros que precisam de reposição.":"Confira a vitrine, atualize as quantidades e consulte os contatos recebidos."}/>
  <div className="mb-6 flex flex-wrap gap-3">{links.map(([label,href],i)=><Link key={href} href={href} className={i?"admin-secondary":"admin-primary"}>{label}</Link>)}</div>
  <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
   {(online?[["Receita confirmada",stats?formatBRL(stats.revenue??0):"—"],["Pedidos pagos",stats?.sales??"—"],["Títulos publicados",active??"—"],["Até 3 em estoque",published?.filter(b=>b.stock<=3).length??"—"]]:[[painelAtivo()?"Na vitrine":"Cadastrados",painelAtivo()?active??"—":books?.length??"—"],["Com estoque",published?.filter(b=>b.stock>0).length??"—"],["Restam 1 a 3",low??"—"],["Sem estoque",empty??"—"]]).map(([label,value])=>
     <div key={label} className="admin-card p-4"><p className="text-sm text-ink/75">{label}</p><p className="mt-2 break-words text-xl font-semibold text-vinho">{value}</p></div>)}
  </section>
  {(!books||!stats)&&<p role="alert" className="mt-4">Alguns indicadores estão indisponíveis. Atualize a página para conferir.</p>}
  <div className="mt-5 grid gap-4 lg:grid-cols-2">
   <section className="admin-card space-y-4 p-5">
    <h2 className="text-3xl text-vinho">{liveStoreEnabled()?"Disponibilidade":"Vendas pelo WhatsApp"}</h2>
    {!liveStoreEnabled()&&<p>{painelAtivo()?"Os livros publicados aparecem no site.":"A vitrine original está no ar. As alterações ficam salvas no painel até a ativação do catálogo integrado."} Uma solicitação não reserva exemplares. Depois de confirmar uma venda pelo WhatsApp, desconte os exemplares em Estoque.</p>}
    {books&&<Link className="block font-medium text-vinho underline" href="/admin?aba=estoque">Conferir saldos de {books.length} títulos, incluindo rascunhos</Link>}
    {process.env.STORE_SHIPPING_PROVIDER!=="melhor-envio"&&(!shipping.data?.bands?.length||shipping.error)&&<Link href="/admin?aba=configuracoes" className="block text-vinho underline">{shipping.error?"Conferir configuração do frete":"Cadastrar tarifas de frete"}</Link>}
    <Link href="/admin?aba=pedidos&modo=solicitacoes" className="admin-secondary">Consultar solicitações de compra</Link>
   </section>
   <section className="admin-card p-5">
    {!online?<><h2 className="mb-4 text-3xl text-vinho">Reposição</h2>{painelAtivo()?<><p>Com saldo zero, o leitor pode consultar a reposição. Para tirar um título do site, edite o livro e selecione “Pronto — não exibir na loja”.</p><Link className="admin-secondary mt-4" href="/admin?aba=livros&foco=estoque">Ver títulos com até 3 exemplares</Link></>:<p>Confira os saldos antes de ativar a vitrine integrada. O estoque está ordenado do menor para o maior.</p>}</>:<><h2 className="mb-4 text-3xl text-vinho">Mais vendidos no mês</h2>
    {stats?.ranking?.length?<ol>{stats.ranking.slice(0,5).map((b:{title:string;units:number},i:number)=><li key={i} className="flex justify-between gap-3 border-b border-ink/10 py-2"><span>{b.title}</span><strong>{b.units}</strong></li>)}</ol>:<p>{stats?"Ainda não há vendas confirmadas neste mês.":"Resumo indisponível."}</p>}</>}
   </section>
  </div>
 </>;
}
export async function StockTab({client}:{client:SupabaseClient}){
 const {data,error}=await client.from("store_products").select("id,title,stock,status,published,updated_at").neq("status","archived").order("stock").order("title").limit(1000);
 return <>
  <AdminHeading eyebrow="Meus livros" title="Estoque" description="Use − para vendas externas e + para reposições, ou digite o saldo. Salve cada livro. Compras pagas pelo site já descontam o estoque."/>
  {error?<p role="alert">Não foi possível carregar os saldos.</p>:!data?.length?<Link className="admin-primary" href="/admin?aba=livros&ficha=novo">Cadastrar primeiro livro</Link>:
   <div className="admin-card divide-y divide-ink/10">{data.map(book=>
    <div key={book.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
     <div><Link href={"/admin?aba=livros&ficha="+book.id} className="text-lg font-semibold text-vinho underline">{book.title}</Link>
     <p className="mt-2 text-sm">{book.published?"Publicado":book.status==="draft"?"Rascunho":"Fora da vitrine"} · {book.stock} em estoque
       {book.stock<=3&&<strong className="ml-2 text-amber-900">{book.stock===0?"Sem saldo":"Estoque baixo"}</strong>}</p></div>
     <EstoqueRapido key={book.updated_at} id={book.id} title={book.title} stock={book.stock} version={book.updated_at}/>
    </div>)}</div>}
 </>;
}
