// Local browser-test fixture. Copy to app/admin/qa/page.tsx ONLY for local QA;
// it imports production components but never opens a database connection.
import {notFound} from "next/navigation";
import type {SupabaseClient} from "@supabase/supabase-js";
import {AdminDailyOverview} from "@/components/admin-daily-overview";
import {AdminShell} from "@/components/admin-shell";
import {AdminProjects} from "@/components/admin-projects";
import {AdminMutationForm,AdminSubmit} from "@/components/admin-feedback";
import {BookIdentity,CoverField,LeadQuickStatus,FollowUpField} from "@/components/admin-quick-fields";

export default function Fixture(){
 if(process.env.NODE_ENV!=="development")notFound();
 const client={rpc:async(name:string)=>({error:null,data:name==="editorial_daily_queue"?{total:3,today:3,urgent:1,high:1,future:1,tasks:[
 {kind:"support",id:"qa1",title:"Cliente QA",action:"Responder ao cliente",detail:"Pós-venda",priority:1,due_on:"2026-11-30",created_at:"2026-11-26"},
 {kind:"order",id:"qa2",title:"Pedido QA",action:"Preparar e enviar",detail:"Pedido online",priority:2,due_on:null,created_at:"2026-11-29"},
 {kind:"project",id:"qa3",title:"Livro QA",action:"Revisar manuscrito",detail:"Autora QA",priority:3,due_on:null,created_at:"2026-11-29"}
 ]}:{revenue:3990,sales:1,preparing:1}})} as unknown as SupabaseClient;
 return <AdminShell tab="visao" email="qa@example.invalid"><AdminDailyOverview client={client}/><section className="mt-5 admin-card p-5"><h2 className="font-sans font-semibold">Teste de atalhos</h2><AdminMutationForm operation="updateEditorialLead"><LeadQuickStatus initial="new" purchase={false}/><FollowUpField initial="" today="2026-11-30"/><AdminSubmit>Salvar atendimento</AdminSubmit></AdminMutationForm></section><section className="mt-5 admin-card p-5"><h2 className="font-sans font-semibold">Teste de livro</h2><AdminMutationForm operation="saveProduct" className="space-y-4"><BookIdentity title="" slug=""/><CoverField current={null}/><AdminSubmit>Salvar livro</AdminSubmit></AdminMutationForm></section><AdminProjects client={client} record="novo"/></AdminShell>;
}
