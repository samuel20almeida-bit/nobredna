import Image from "next/image";
import {AdminMutationForm,AdminSubmit} from "./admin-feedback";
import {AdminHeading} from "./admin-shell";
import {vitrine} from "@/lib/vitrine-server";
import {settingsRow} from "@/lib/casa-server";
import {selection,type Feedback} from "@/lib/livraria";
import {commerceClient} from "@/lib/store-commerce";

function Photo({url}:{url:string}){
 return <div className="space-y-2">
 {url&&<Image unoptimized src={url} width={128} height={140} alt="Imagem em uso" className="max-h-36 rounded-lg object-contain"/>}
 <label className="block">Nova imagem · JPG, PNG ou WebP até 2 MB<input type="file" name="cover_file" accept="image/jpeg,image/png,image/webp" className="admin-input block max-w-full"/></label>
 {url&&<label className="flex min-h-11 items-center gap-2"><input type="checkbox" name="remove"/>Retirar imagem promocional</label>}</div>
}
function Moderate({item,action,text}:{item:Feedback;action:string;text:string}){
 return <AdminMutationForm operation="saveShelf">
 <input type="hidden" name="id" value={item.id}/><input type="hidden" name="previous" value={item.status}/>
 <input type="hidden" name="action" value={action}/><AdminSubmit className={action==="published"?"admin-primary":"admin-secondary"}>{text}</AdminSubmit>
 </AdminMutationForm>
}
export async function CasaSettings({focus}:{focus?:string}){
 const data=await Promise.all([vitrine(),settingsRow(),commerceClient().from("casa_feedback")
 .select("id,kind,subject,stars,reader,body,email,created_at,status").order("created_at",{ascending:false}).limit(1000)]).catch(()=>null);
 if(!data)return <p role="alert">Não foi possível abrir a vitrine. Atualize a página.</p>;
 const [books,{settings,version},responses]=data,entries:Feedback[]=responses.data??[];
 const pending=entries.filter(r=>r.status==="pending"),history=entries.filter(r=>r.status!=="pending");
 const hidden=(action:string)=><><input type="hidden" name="version" value={version}/><input type="hidden" name="action" value={action}/></>;
 const item=(r:Feedback)=><div key={r.id} className="space-y-2 border-t border-ink/15 py-4 [overflow-wrap:anywhere]">
 <div>{new Date(r.created_at).toLocaleDateString("pt-BR",{timeZone:"America/Sao_Paulo"})} · {r.kind==="review"?(books.find(b=>b.slug===r.subject)?.titulo||r.subject):r.subject} · {r.status==="published"?"Publicada":r.status==="hidden"?"Oculta":r.status==="contacted"?"Aviso registrado":"Pendente"}</div>
 {r.kind==="review"?<><strong>{r.reader} · {r.stars}/5</strong><p>{r.body}</p>
 <div className="flex flex-wrap gap-3">{r.status!=="published"&&<Moderate action="published" item={r} text="Publicar avaliação"/>}{r.status!=="hidden"&&<Moderate action="hidden" item={r} text="Ocultar"/>}</div></>:<>
 <a className="inline-block py-2 text-vinho underline" href={"mailto:"+encodeURIComponent(r.email||"").replace("%40","@")}>{r.email}</a>
 {r.status==="pending"&&<Moderate item={r} action="contacted" text="Já avisei por e-mail"/>}
 <details><summary className="cursor-pointer py-3">Remover contato</summary><Moderate item={r} action="delete" text="Confirmar exclusão do e-mail"/></details></>}
 </div>;
 return <div className="space-y-5 text-sm">
 <AdminHeading eyebrow="Livraria" title="Personalizar livraria" description="Salve uma seção por vez. As mudanças aparecem na vitrine sem alterar preços ou quantidades."/>
 <a className="admin-secondary inline-flex" href="/livros" target="_blank" rel="noreferrer">Ver livraria ↗</a>
 <details className="admin-card p-5" open={focus==="inbox"||(!focus&&pending.length>0)}>
 <summary className="cursor-pointer font-semibold text-vinho">Avaliações e lista de interessados · {pending.length} pendentes</summary>
 {responses.error?<p role="alert">Falha ao carregar a lista.</p>:<><p className="my-4">Publique apenas relatos reais sem dados de contato. Para pré-lançamentos, toque no e-mail, envie o aviso e marque o contato como avisado.</p>
 {pending.length?pending.map(item):<p>Nenhuma pendência.</p>}
 {history.length>0&&<details><summary className="cursor-pointer py-4">Ver histórico ({history.length})</summary>{history.map(item)}</details>}</>}
 </details>
 <details className="admin-card p-5" open={focus==="ticker"}><summary className="cursor-pointer font-semibold text-vinho">Faixa em movimento</summary>
 <AdminMutationForm operation="saveShelf" className="mt-4 space-y-4">{hidden("ticker")}
 <label className="block">Uma chamada por linha, até 6 linhas de 95 caracteres<textarea name="ticker" className="admin-input" rows={5} required defaultValue={settings.ticker}/></label>
 <AdminSubmit>Salvar faixa</AdminSubmit></AdminMutationForm></details>
 <details className="admin-card p-5" open={focus==="launch"}><summary className="cursor-pointer font-semibold text-vinho">Pré-lançamento · {settings.launch?.title||"desativado"}</summary>
 <AdminMutationForm operation="saveShelf" className="mt-4 space-y-4">{hidden("launch")}
 <p>Divulgue uma obra por vez. O leitor pode pedir um aviso por e-mail, sem fazer uma compra. Ao desativar, os contatos ficam no histórico e o anúncio sai do site.</p>
 <label className="flex min-h-11 items-center gap-2"><input type="checkbox" name="enabled" defaultChecked={!!settings.launch}/>Divulgar na livraria</label>
 <label className="block">Título<input name="title" className="admin-input" maxLength={140} defaultValue={settings.launch?.title}/></label>
 <label className="block">Apresentação<textarea className="admin-input" name="line" maxLength={180} defaultValue={settings.launch?.line}/></label>
 <Photo url={settings.launch?.art||""}/><AdminSubmit>Salvar pré-lançamento</AdminSubmit></AdminMutationForm></details>
 <div className="admin-card p-5"><h2 className="font-sans text-lg font-semibold">Destaques, escolhas e coleções</h2>
 <p className="my-3">Apenas livros em estoque entram no carrossel. Se nenhum destaque estiver disponível, a loja seleciona até três títulos com saldo. Use o mesmo nome de coleção para agrupar livros.</p>
 {books.map(b=>{const p=selection(settings,b);return <details open={focus===b.slug} key={b.slug} className="border-t border-ink/15">
 <summary className="cursor-pointer py-4 font-medium text-vinho">{b.titulo} {p.hero&&b.estoque>0?"· Destaque ":""}{p.pick?"· Escolha da Casa ":""}{!b.estoque?"· Sem estoque":""}</summary>
 <AdminMutationForm operation="saveShelf" className="mb-5 space-y-4">{hidden("book")}<input type="hidden" name="slug" value={b.slug}/>
 <label className="flex min-h-11 items-center gap-2"><input type="checkbox" name="hero" defaultChecked={p.hero}/>Exibir no carrossel quando houver estoque</label>
 <label className="flex min-h-11 items-center gap-2"><input type="checkbox" name="pick" defaultChecked={p.pick}/>Incluir em Escolhas da Casa</label>
 <label className="block">Coleção<input name="group" className="admin-input" maxLength={55} defaultValue={p.group}/></label>
 <label className="block">Texto do destaque<textarea name="line" placeholder="Se ficar vazio, usamos a sinopse breve." className="admin-input" maxLength={180} defaultValue={p.line}/></label>
 <Photo url={p.art}/>
 <label className="flex min-h-11 items-center gap-2"><input type="checkbox" name="restore"/>Restaurar imagem inicial</label>
 <AdminSubmit>Salvar apresentação</AdminSubmit>
 </AdminMutationForm></details>})}</div>
 </div>
}
