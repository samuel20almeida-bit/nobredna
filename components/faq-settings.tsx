import type {SupabaseClient} from "@supabase/supabase-js";
import {defaultFaq,validFaq} from "@/lib/public-faq";
import {AdminMutationForm,AdminSubmit} from "./admin-feedback";

export async function FaqSettings({client}:{client:SupabaseClient}){
 const {data,error}=await client.from("editorial_support_settings").select("public_faq,faq_version").eq("singleton",true).single();
 if(error||!data)return <p role="alert" className="mt-5">Não foi possível carregar as perguntas frequentes.</p>;
 const entries=validFaq(data.public_faq)?data.public_faq:defaultFaq;
 return <details className="admin-card mt-5 p-5">
  <summary className="cursor-pointer font-semibold text-vinho">Perguntas frequentes da página Publicar</summary>
  <p className="my-4 text-sm">Abra uma pergunta para editar. Para retirar, marque a opção abaixo da resposta. Mantenha pelo menos uma pergunta publicada.</p>
  <AdminMutationForm operation="saveFaq">
   <input type="hidden" name="version" value={data.faq_version}/>
   {[...entries,...(entries.length<15?[["",""]]:[])].map(([q,a],i)=><details key={i} className="border-t border-ink/10 py-4">
    <summary className="cursor-pointer text-vinho">{q||"+ Adicionar pergunta"}</summary>
    <label className="mt-3 block text-sm">Pergunta<input name="question" className="admin-input" defaultValue={q} maxLength={180}/></label>
    <label className="mt-3 block text-sm">Resposta<textarea name="answer" className="admin-input min-h-32" defaultValue={a} maxLength={1200}/></label>
    {q&&<label className="mt-3 flex min-h-11 items-center gap-2"><input type="checkbox" name={"remove"+i}/> Retirar esta pergunta</label>}
   </details>)}
   <AdminSubmit>Salvar perguntas</AdminSubmit>
  </AdminMutationForm>
 </details>
}
