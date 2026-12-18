import {FaqSettings} from "@/components/faq-settings";
import {ShopOverview,StockTab} from "@/components/shop-overview";
import type { Metadata } from "next";
import {Suspense} from "react";
import type {SupabaseClient} from "@supabase/supabase-js";
import {AdminMutationForm,AdminSubmit} from "@/components/admin-feedback";
import {editorialEmailConfigured,editorialAdminAlertConfigured} from "@/lib/editorial-notifications";
import {AdminLink as Link} from "@/components/admin-navigation";
import { getStoreAccess } from "@/lib/store-admin";
import { AdminCrm } from "@/components/admin-crm";
import { AdminPostSale } from "@/components/admin-post-sale";
import { AdminOrders } from "@/components/admin-orders";
import { liveStoreEnabled } from "@/lib/store-public";
import { AdminSupportSettings, AdminHelpShortcut } from "@/components/admin-help";
import {painelAtivo} from "@/lib/vitrine-server";
import { AdminModicoSettings } from "@/components/admin-modico";
import { requiresPackageDimensions } from "@/lib/registro-modico";
import {leadIdPattern} from "@/lib/editorial-workspace";
import { AdminDailyOverview } from "@/components/admin-daily-overview";
import { AdminProjects } from "@/components/admin-projects";
import { BookIdentity,CoverField } from "@/components/admin-quick-fields";
import { AdminShell, AdminHeading, adminTabs, type AdminTab } from "@/components/admin-shell";
import { BrandSeal } from "@/components/brand-seal";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Painel da Casa", robots: { index: false, follow: false } };

type Product = {
  id: string; title: string; author: string; slug: string; description: string;
  isbn: string | null; cover_url: string | null; price_cents: number | null; stock: number;
  weight_g: number | null; width_mm: number | null; height_mm: number | null; length_mm: number | null;
  status: string; published: boolean; updated_at: string;
};
const prices = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const inputClass = "mt-1 w-full rounded-xl border border-ink/20 bg-white px-3 py-3 text-sm focus:border-vinho";
const button = "rounded-full bg-vinho px-5 py-3 text-sm font-medium text-white hover:bg-vinho-soft";
const card = "rounded-3xl border border-ink/10 bg-almond-lift p-5 shadow-lift sm:p-7";
const messages: Record<string, string> = {
  "faq-saved":"Perguntas frequentes atualizadas.",
  "faq-invalid":"Revise as perguntas e respostas e mantenha pelo menos uma pergunta publicada.",
  "faq-error":"Não foi possível salvar. Reabra as perguntas e confira a última versão.",
  "stock-saved":"Estoque atualizado com sucesso.",
  "stock-invalid":"Informe a quantidade disponível de exemplares.",
  "cover-invalid":"Escolha uma capa JPG, PNG ou WebP de até 2 MB.",
  "cover-error":"Não foi possível enviar a imagem da capa. Tente novamente.",
  "project-invalid":"Confira os dados e o prazo do projeto.",
  "project-error":"Não foi possível salvar o projeto.",
  "project-stale":"O projeto foi atualizado. Confira os dados antes de editar.",
  "project-duplicate":"Já existe um projeto para este atendimento.",
  "project-saved":"Projeto editorial salvo.",
  "login-error": "Não foi possível entrar. Confira seu e-mail e senha.",
  "email-sent":"Link de acesso solicitado. Confira sua caixa de entrada e abra o link no mesmo navegador.",
  "email-access-error":"Não foi possível solicitar ou confirmar o acesso. Confira o e-mail autorizado e tente novamente.",
  "email-rate-limit":"Aguarde antes de solicitar um novo link. Confira seu e-mail e a caixa de spam: uma solicitação anterior pode já ter sido enviada.",
  "post-sale-saved":"Atendimento de pós-venda atualizado.",
  "post-sale-error":"Não foi possível salvar o atendimento. Confira os campos e tente novamente.",
  "post-sale-response-required":"Registre a primeira resposta ao cliente antes de concluir o atendimento.",
  "post-sale-stale":"Este atendimento foi alterado. Confira os dados atualizados antes de salvar.",
  "lead-saved":"Situação da solicitação atualizada.",
  "lead-error":"Não foi possível atualizar a solicitação.",
  "support-invalid":"Informe um número brasileiro válido com DDD.",
  "support-error":"Não foi possível salvar o canal. Tente novamente.",
  "support-saved":"Canal de atendimento atualizado.",
  "modico-saved":"Tabela de frete atualizada.",
  "modico-invalid":"Confira as faixas, tarifas e prazo de entrega.",
  "modico-error":"Não foi possível salvar. Atualize a página e confira a tabela antes de tentar novamente.",
  "email-not-configured":"O remetente e o provedor de e-mail ainda não estão configurados.",
  "editorial-email-attempt":"Fila consultada. Confira o estado de cada envio na solicitação." ,
  "stale-lead":"O acompanhamento mudou desde que você o abriu. Revise as anotações antes de salvar novamente.",
  "password-invalid":"Use uma senha com pelo menos 12 caracteres e repita-a corretamente.",
  "password-error":"Não foi possível alterar a senha. Se necessário, entre novamente com seu link de acesso.",
  "password-saved":"Senha atualizada. Agora você pode entrar com seu e-mail e sua senha.",
  "not-configured": "O acesso ainda está em configuração.",
  denied: "Acesso não autorizado.",
  "invalid-product": "Confira os campos e os formatos informados.",
  "incomplete-product": "Preencha preço, sinopse, capa e peso com embalagem para marcar o livro como ativo.",
  "incomplete-product-dimensions": "Preencha preço, sinopse, capa, peso e as dimensões para esta modalidade de frete.",
  "duplicate-product": "Já existe um livro com esse identificador.",
  "save-error": "Não foi possível salvar. Confira os dados e tente novamente.",
  "stale-product": "Este livro foi alterado (inclusive por uma compra). Atualize e revise o estoque antes de salvar.",
  saved: "Livro salvo com sucesso.",
  "invalid-shipping":"Confira o código de rastreamento e a situação do pedido.",
  "shipping-error":"Não foi possível atualizar a expedição. Confira o pagamento e a situação do pedido.",
  "shipping-saved":"Expedição atualizada com sucesso.",
  "notification-attempt":"A fila de notificações foi consultada. Confira os estados abaixo.",
  "maintenance-error":"Não foi possível verificar as reservas. Confira a configuração do banco.",
  "maintenance-saved":"Reservas verificadas. Nenhum pagamento iniciado foi cancelado automaticamente.",
};
const states: Record<string, string> = { draft: "Rascunho", active: "Ativo no cadastro", archived: "Arquivado", pending: "Pendente", paid: "Pago", failed: "Falhou", refunded: "Estornado", cancelled: "Cancelado", preparing: "Em preparação", shipped: "Enviado", delivered: "Entregue" };

function Field({ name, label, value, required = false, type = "text", placeholder, min, step }: { name: string; label: string; value?: string | number | null; required?: boolean; type?: string; placeholder?: string; min?: number; step?: string; }) {
  return <label className="block text-sm font-medium text-ink/80">{label}<input name={name} type={type} className={inputClass} defaultValue={value ?? ""} required={required} placeholder={placeholder} min={min} step={step} /></label>;
}

function ProductForm({ product }: { product?: Product }) {
  return <AdminMutationForm operation="saveProduct" className="mt-5 space-y-4">
    <input type="hidden" name="_dimensions" value={requiresPackageDimensions(process.env.STORE_SHIPPING_PROVIDER)?"1":"0"}/>
    {product && <><input type="hidden" name="id" value={product.id} /><input type="hidden" name="version" value={product.updated_at} /></>}
    <h3 className="font-sans text-base font-semibold text-vinho">1. Dados do livro</h3>
    <div className="grid gap-4 sm:grid-cols-2">
      <BookIdentity title={product?.title??""} slug={product?.slug??""}/>
      <Field name="author" label="Autoria" value={product?.author} required />
      <Field name="isbn" label="ISBN (opcional)" value={product?.isbn} />
    </div>
    <label className="block text-sm font-medium">Sinopse<textarea name="description" className={`${inputClass} min-h-24`} defaultValue={product?.description} /></label>
    <CoverField current={product?.cover_url??null}/>
    <h3 className="border-t border-ink/10 pt-4 font-sans text-base font-semibold text-vinho">2. Preço e estoque</h3>
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      <Field name="price" label="Preço (R$)" placeholder="49,90" value={product?.price_cents ? (product.price_cents / 100).toFixed(2) : ""} />
      <Field name="stock" label="Estoque disponível" type="number" min={0} step="1" value={product?.stock ?? 0} required />
    </div>
    <h3 className="border-t border-ink/10 pt-4 font-sans text-base font-semibold text-vinho">3. Frete e embalagem</h3><p className="text-xs text-ink/65">{requiresPackageDimensions(process.env.STORE_SHIPPING_PROVIDER)?"Informe o peso e as medidas do exemplar embalado antes de ativar.":"Para o Registro Módico, somente o peso do exemplar embalado é obrigatório. As dimensões são opcionais no cadastro, mas a embalagem deve respeitar as regras dos Correios."}</p>
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      <Field name="weight_g" label="Peso com embalagem (g)" type="number" min={1} step="1" value={product?.weight_g} />
      <Field name="width_mm" label={requiresPackageDimensions(process.env.STORE_SHIPPING_PROVIDER)?"Largura (mm)":"Largura (mm) · opcional"} type="number" min={1} step="1" value={product?.width_mm} />
      <Field name="height_mm" label={requiresPackageDimensions(process.env.STORE_SHIPPING_PROVIDER)?"Espessura (mm)":"Espessura (mm) · opcional"} type="number" min={1} step="1" value={product?.height_mm} />
      <Field name="length_mm" label={requiresPackageDimensions(process.env.STORE_SHIPPING_PROVIDER)?"Comprimento (mm)":"Comprimento (mm) · opcional"} type="number" min={1} step="1" value={product?.length_mm} />
    </div>
    <h3 className="border-t border-ink/10 pt-4 font-sans text-base font-semibold text-vinho">4. Disponibilidade na loja</h3>
    <label className="block text-sm font-medium">Situação<select name="availability" defaultValue={product?.published?"published":product?.status??"draft"} className={inputClass}><option value="draft">Rascunho — ainda estou preenchendo</option><option value="active">Pronto — não exibir na loja</option><option value="published">Publicar na livraria</option><option value="archived">Arquivar</option></select></label>
    <p className="text-sm leading-relaxed text-ink/65">{!painelAtivo()?"O site mantém a seleção original de sete livros. As alterações ficam salvas no painel até a ativação da vitrine integrada.":liveStoreEnabled()?"Títulos publicados e com estoque ficam disponíveis na livraria.":"Ao salvar como publicado, o livro aparece no site. Com saldo zero, o leitor pode consultar a reposição. As solicitações não reservam exemplares."}</p>
    <AdminSubmit className={button}>{product ? "Salvar alterações" : "Cadastrar livro"}</AdminSubmit>
  </AdminMutationForm>;
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ mensagem?: string; liberadas?: string; revisao?: string; origem?: string; status?: string; aba?:string; busca?:string; pagina?:string; foco?:string; ficha?:string; modo?:string; periodo?:string }> }) {
  const access = await getStoreAccess();
  const { mensagem, liberadas, revisao, origem, status, aba, busca, pagina, foco, ficha, modo, periodo } = await searchParams;
  const tab:AdminTab=aba==="interessados"&&origem==="livros"?"pedidos":aba==="coautorias"?"interessados":aba==="notificacoes"?"notificacoes":adminTabs.some(item=>item.id===aba)?aba as AdminTab:"visao";
  const notice = mensagem && Object.hasOwn(messages, mensagem) ? messages[mensagem] : null;

  if (access.state !== "admin") return <section className="admin-login grid min-h-screen place-items-center bg-[#f5f2ee] px-4 py-10 sm:px-8">
    <div className="w-full max-w-[960px] overflow-hidden rounded-3xl border border-ink/10 bg-almond-lift shadow-panel lg:grid lg:grid-cols-[.85fr_1fr]">
    <div className="relative hidden overflow-hidden bg-vinho p-10 text-almond lg:flex lg:flex-col lg:justify-between"><BrandSeal size={68}/><div><p className="text-xs uppercase tracking-[.18em] text-khaki">NobreDNA · Casa de Legados</p><h2 className="mt-4 text-5xl leading-tight">O cuidado com cada história começa aqui.</h2><p className="mt-5 text-sm leading-relaxed text-almond/80">Seu espaço privado de gestão editorial, livros e relacionamento com autoras.</p></div><p className="mt-14 text-xs tracking-wider text-khaki">ÁREA DA EDITORA</p></div>
    <div className="min-w-0 p-6 sm:p-10"><div className="mb-5 lg:hidden"><BrandSeal size={54}/></div>
      <p className="text-xs font-semibold uppercase tracking-widest text-khaki-ink">Acesso privado</p>
      <h1 className="mt-3 text-5xl text-vinho">Painel da Casa</h1>
      <p className="mt-3 text-sm leading-relaxed text-ink/70">Entre com sua conta autorizada para administrar a editora.</p>
      {notice && <p role="status" className="mt-4 rounded-xl bg-almond-deep p-3 text-sm">{notice}</p>}
      {access.state === "unconfigured" ? <div className="mt-6 rounded-2xl border border-khaki/40 bg-almond p-4"><p className="font-medium">Configuração em andamento</p><p className="mt-2 text-sm leading-relaxed text-ink/70">A área administrativa será liberada após a conexão segura com o banco de dados da editora. A loja pública continua em modo de consulta.</p></div>
        : access.state === "signed-out" ? <div className="mt-7 space-y-5"><AdminMutationForm operation="signIn" className="space-y-4"><label className="block text-sm font-medium">E-mail<input type="email" name="email" autoComplete="username" placeholder="Seu e-mail" required className={inputClass}/></label><label className="block text-sm font-medium">Senha<input type="password" name="password" autoComplete="current-password" required className={inputClass}/></label><AdminSubmit className="admin-primary w-full" pendingText="Entrando…">Entrar no painel</AdminSubmit></AdminMutationForm><details className="border-t border-ink/15 pt-4"><summary className="cursor-pointer text-sm font-medium text-vinho">Primeiro acesso ou sem senha? Receber link</summary><AdminMutationForm operation="requestEmailAccess" className="mt-4 space-y-4"><label className="block text-sm font-medium">E-mail autorizado<input type="email" name="email" autoComplete="email" required className={inputClass}/></label><AdminSubmit className="admin-secondary w-full" pendingText="Solicitando link…">Receber link de acesso</AdminSubmit></AdminMutationForm></details><details className="border-t border-ink/15 pt-4"><summary className="cursor-pointer text-sm text-vinho">Recebi um código por e-mail</summary><AdminMutationForm operation="verifyEmailAccess" className="mt-4 space-y-4"><label className="block text-sm">E-mail<input name="email" type="email" required className={inputClass}/></label><label className="block text-sm">Código<input name="token" inputMode="numeric" maxLength={6} required className={inputClass}/></label><AdminSubmit pendingText="Confirmando…">Confirmar código</AdminSubmit></AdminMutationForm></details></div>
        : <div className="mt-6 space-y-4"><p role="alert">{access.state === "denied" ? "Seu usuário não tem permissão para acessar a gestão da Casa." : "Não foi possível verificar seu acesso neste momento."}</p><AdminMutationForm operation="signOut"><AdminSubmit className={button} pendingText="Saindo…">Sair</AdminSubmit></AdminMutationForm></div>}
      <Link href="/" className="mt-6 inline-block text-sm text-vinho underline underline-offset-4">Voltar ao site</Link>
    </div></div>
  </section>;

  const banner=notice&&<div role="status" className="mb-5 rounded-xl border border-vinho/15 bg-white p-4 text-sm text-vinho">{notice}{mensagem==="maintenance-saved" && /^\d{1,6}$/.test(liberadas??"") && /^\d{1,6}$/.test(revisao??"") && <p className="mt-1">Reservas liberadas: {liberadas} · Aguardam conciliação: {revisao}.</p>}</div>;
  const wrap=(content:React.ReactNode)=><AdminShell tab={tab} email={access.user.email??""} help={<AdminHelpShortcut/>}>{banner}<Suspense key={tab+":"+(origem??"")+":"+(status??"")+":"+(busca??"")+":"+(pagina??"")+":"+(foco??"")+":"+(ficha??"")+":"+(modo??"")+":"+(periodo??"")} fallback={<div role="status" className="admin-card p-6"><p className="text-sm font-medium text-vinho">Carregando informações…</p><div className="mt-4 h-24 animate-pulse rounded-xl bg-almond-deep motion-reduce:animate-none"/></div>}>{content}</Suspense></AdminShell>;
  if(tab==="estoque")return wrap(<StockTab client={access.client}/>);
  if(tab==="visao"&&!foco)return wrap(<ShopOverview client={access.client}/>);
  if(tab==="visao"||tab==="notificacoes")return wrap(<AdminDailyOverview client={access.client} notifications={tab==="notificacoes"} focus={foco} page={pagina}/>);
  if(tab==="projetos")return wrap(<AdminProjects client={access.client} record={ficha} source={origem} status={status} search={busca} page={pagina}/>);
  if(tab==="interessados")return wrap(<AdminCrm client={access.client} source={aba==="coautorias"?"coautoria":origem} status={status} search={busca} page={pagina} focus={foco} record={ficha}/>);
  if(tab==="pos-venda")return wrap(<AdminPostSale client={access.client} status={status} source={origem} search={busca} page={pagina} focus={foco} record={ficha}/>);
  if(tab==="pedidos"){
    const legacyPurchase=aba==="interessados" && origem==="livros";
    const online=modo==="online" || (modo!=="solicitacoes" && !legacyPurchase && Boolean(liveStoreEnabled() || ficha || periodo || foco || status || busca || pagina));
    return wrap(<><nav aria-label="Tipos de pedidos" className="mb-5 flex flex-wrap gap-2">{[{label:"Pedidos online",href:"/admin?aba=pedidos&modo=online",active:online},{label:liveStoreEnabled()?"Solicitações anteriores":"Solicitações de compra",href:"/admin?aba=pedidos&modo=solicitacoes",active:!online}].map(item=><Link key={item.href} href={item.href} aria-current={item.active?"page":undefined} className={"inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold "+(item.active?"border-vinho bg-vinho text-white":"border-vinho/20 bg-white text-vinho")}>{item.label}</Link>)}</nav>{online?<AdminOrders client={access.client} period={periodo} status={status} search={busca} page={pagina} focus={foco} record={ficha}/>:<><div className="mb-5 rounded-xl border border-khaki/40 bg-[#fffdf9] p-4 text-sm leading-relaxed text-ink/70"><strong className="text-vinho">Solicitações de compra.</strong> {liveStoreEnabled()?"Os registros anteriores continuam disponíveis. Novas compras entram na aba Pedidos online.":"Combine o pagamento e a entrega pelo WhatsApp. Depois da venda, atualize o estoque."} Elas não compõem faturamento ou vendas pagas.</div><AdminCrm client={access.client} purchase status={status} search={busca} page={pagina} focus={foco} record={ficha}/></>}</>);
  }
  if(tab==="configuracoes")return wrap(<>
    <AdminHeading eyebrow="Área privada" title="Configurações" description="Gerencie seu acesso à Casa e as rotinas da loja."/>
    <div className="grid gap-5 xl:grid-cols-2"><section className="admin-card p-6"><h2 className="font-sans text-lg font-semibold">Sua conta</h2><p className="mt-2 break-all text-sm text-ink/65">{access.user.email}</p><p className="mt-4 text-sm leading-relaxed text-ink/70">Crie ou altere sua senha para entrar sem depender do link de e-mail. Escolha uma senha exclusiva para a editora.</p><AdminMutationForm operation="updateAdminPassword" className="mt-5 space-y-4"><label className="block text-sm font-medium">Nova senha<input type="password" name="password" minLength={12} maxLength={128} autoComplete="new-password" required className={inputClass}/></label><label className="block text-sm font-medium">Confirmar senha<input type="password" name="confirmation" minLength={12} maxLength={128} autoComplete="new-password" required className={inputClass}/></label><AdminSubmit>Salvar senha</AdminSubmit></AdminMutationForm></section><section className="admin-card p-6"><h2 className="font-sans text-lg font-semibold">Operação comercial</h2><p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-950">{liveStoreEnabled()?"Loja habilitada. Acompanhe pagamentos, frete e expedição no módulo Pedidos.":"Loja em preparação: pagamentos reais e frete aguardam configuração e validação."}</p><div className="mt-5 rounded-xl border border-ink/10 p-4"><h3 className="font-sans text-sm font-semibold">E-mails transacionais</h3><p className="mt-2 text-sm text-ink/70">Confirmações: {editorialEmailConfigured()?"Provedor configurado · validar entrega":"Aguardando remetente verificado e credenciais"}.</p><p className="mt-2 text-sm text-ink/70">Avisos à editora: {editorialAdminAlertConfigured()?"Destinatário configurado":"Aguardando e-mail da equipe"}.</p><p className="mt-3 text-xs leading-relaxed text-ink/60">Cada solicitação fica salva mesmo sem e-mail. O estado de envio aparece na ficha do interessado.</p></div><h3 className="mt-5 font-sans text-sm font-semibold">Manutenção de estoque</h3><p className="mt-2 text-sm leading-relaxed text-ink/65">Libera somente reservas expiradas que nunca chegaram ao provedor. Pagamentos iniciados ficam aguardando conciliação.</p><AdminMutationForm operation="reviewExpiredReservations" className="mt-4"><AdminSubmit className="admin-secondary" pendingText="Verificando…">Verificar reservas expiradas</AdminSubmit></AdminMutationForm></section></div>
    <div className="mt-5"><AdminModicoSettings client={access.client}/></div>
    <FaqSettings client={access.client}/><div className="mt-5"><AdminSupportSettings client={access.client}/></div>
  </>);

  return wrap(<CatalogTab client={access.client} focus={foco} record={ficha}/>);
}

async function CatalogTab({client,focus,record}:{client:SupabaseClient;focus?:string;record?:string}){
 const started=performance.now(),base="/admin?aba=livros";
 const title=<AdminHeading eyebrow="Livraria" title="Meus livros" description="Cadastre, revise e organize os títulos oficiais da editora."/>;
 if(record==="novo")return <section id="catalogo">{title}<Link href={base} className="admin-secondary mb-4">← Voltar ao catálogo</Link><div className={card}><h2 className="font-sans text-base font-semibold text-vinho">Cadastrar livro</h2><ProductForm/></div></section>;
 if(record&&leadIdPattern.test(record)){
   const result=await client.from("store_products").select("id,title,author,slug,description,isbn,cover_url,price_cents,stock,weight_g,width_mm,height_mm,length_mm,status,published,updated_at").eq("id",record).maybeSingle();
   console.info("[admin-perf] catalog_detail_ms="+Math.round(performance.now()-started));
   return <section id="catalogo">{title}<Link href={base} className="admin-secondary mb-4">← Voltar ao catálogo</Link>{result.error||!result.data?<div className="admin-card p-6"><p role="alert">Livro não encontrado ou indisponível.</p></div>:<div className={card}><h2 className="font-sans text-lg font-semibold text-vinho">{result.data.title}</h2><ProductForm product={result.data as Product}/></div>}</section>;
 }
 let query=client.from("store_products").select("id,title,author,slug,price_cents,stock,status,published,updated_at",{count:"exact"}).order("created_at",{ascending:false});
 if(focus==="estoque")query=query.eq("status","active").eq("published",true).lte("stock",3);
 const catalog=await query.limit(100);
 console.info("[admin-perf] catalog_ms="+Math.round(performance.now()-started));
 const products=catalog.data??[];
 return <section id="catalogo">{title}{focus==="estoque"&&<div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 p-4 text-sm"><p>Filtro: livros publicados com estoque baixo (até 3 exemplares).</p><Link href={base} className="font-medium text-vinho underline">Ver todos</Link></div>}<p className="mb-5 rounded-xl border border-khaki/40 bg-almond-lift p-4 text-sm leading-relaxed"><strong>Preparação da loja:</strong> cadastre apenas títulos cuja venda foi autorizada pela Casa. {liveStoreEnabled()?"A loja está habilitada.":"O pagamento real segue desligado."}</p>
 <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><p className="text-sm font-semibold text-ink/65">{catalog.error?"Livros indisponíveis":`${catalog.count??0} título(s)`}{products.length===100?" · exibindo os 100 mais recentes":""}</p><Link href={base+"&ficha=novo"} className="admin-primary">+ Cadastrar novo livro</Link></div>
 {catalog.error?<p role="alert" className="admin-card p-6 text-sm text-vinho">Não foi possível carregar o catálogo.</p>:products.length===0?<div className="admin-card p-6 text-sm text-ink/70">{focus==="estoque"?"Nenhum livro publicado com estoque baixo.":"Nenhum livro comercial cadastrado. Comece pelo primeiro título com dados oficiais."}</div>:<div className="admin-card overflow-hidden divide-y divide-ink/10">{products.map(product=><div key={product.id} className="grid gap-3 px-4 py-5 sm:px-5 md:grid-cols-[1.25fr_1fr_auto] md:items-center"><div className="min-w-0"><p className="break-words font-semibold text-vinho">{product.title}</p><p className="mt-1 text-xs text-ink/60">{product.author}</p></div><div><p className="text-sm font-medium">{product.price_cents?prices.format(product.price_cents/100):"Preço pendente"} · {product.stock} em estoque</p><p className="mt-1 text-xs text-ink/65">{states[product.status]}{product.published?" · Publicado":" · Interno"}</p></div><div className="flex flex-wrap items-center gap-3"><Link href={base+"&ficha="+product.id} className="admin-secondary">Editar livro</Link>{painelAtivo()&&product.published&&<a href={"/livros/"+product.slug} target="_blank" rel="noopener noreferrer" className="admin-secondary">Ver no site ↗</a>}<details><summary className="cursor-pointer text-xs font-semibold text-vinho">Ajustar estoque</summary><AdminMutationForm operation="updateStock" className="mt-3 flex flex-wrap items-end gap-2"><input type="hidden" name="id" value={product.id}/><input type="hidden" name="version" value={product.updated_at}/><label className="text-xs font-semibold">Quantidade disponível<input name="stock" type="number" min="0" max="1000000" step="1" required defaultValue={product.stock} className="admin-input mt-1 !w-28"/></label><AdminSubmit className="admin-secondary">Salvar</AdminSubmit></AdminMutationForm></details></div></div>)}</div>}
 </section>;
}
