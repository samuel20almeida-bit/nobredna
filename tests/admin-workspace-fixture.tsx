// Local browser-test fixture. Copy to app/admin/qa/page.tsx ONLY for local QA;
// it imports production components but never opens a database connection.
import {cookies} from "next/headers";
import {AdminPostSale} from "@/components/admin-post-sale";
import {notFound} from "next/navigation";
import type {SupabaseClient} from "@supabase/supabase-js";
import {AdminDailyOverview} from "@/components/admin-daily-overview";
import {AdminShell} from "@/components/admin-shell";
import {AdminProjects} from "@/components/admin-projects";
import {AdminMutationForm,AdminSubmit} from "@/components/admin-feedback";
import {BookIdentity,CoverField,LeadQuickStatus,FollowUpField} from "@/components/admin-quick-fields";

export default async function Fixture({searchParams}:{searchParams:Promise<{ficha?:string}>}){
 if(process.env.NODE_ENV!=="development")notFound();
 const {ficha}=await searchParams;
 if(ficha==="01234567-1234-4123-8123-0123456789ab"){
   const saved=(await cookies()).get("qa-status")?.value==="saved";
   const before="2026-12-01T10:00:00Z",after="2026-12-01T11:00:00Z";
   const row={id:ficha,protocol:"ND-S-TESTE",category:"other",customer_name:"Teste local",email:"qa@example.invalid",
     status:saved?"resolved":"new",internal_notes:saved?"Conferido":"",next_action:"",first_response_at:before,
     response_due_at:after,created_at:before,updated_at:saved?after:before,
     store_support_events:saved?[{created_at:after,from_status:"new",to_status:"resolved",notes_changed:true}]:[]};
   const detail={from(){return this},select(){return this},eq(){return this},order(){return this},limit(){return this},
     async maybeSingle(){return {data:row,error:null}}};
   return <AdminPostSale client={detail as unknown as SupabaseClient} record={ficha}/>;
 }
 const client={rpc:async(name:string)=>({error:null,data:name==="editorial_daily_queue"?{total:3,today:3,urgent:1,high:1,future:1,tasks:[
 {kind:"support",id:"qa1",title:"Cliente QA",action:"Responder ao cliente",detail:"Pós-venda",priority:1,due_on:"2026-11-30",created_at:"2026-11-26"},
 {kind:"order",id:"qa2",title:"Pedido QA",action:"Preparar e enviar",detail:"Pedido online",priority:2,due_on:null,created_at:"2026-11-29"},
 {kind:"project",id:"qa3",title:"Livro QA",action:"Revisar manuscrito",detail:"Autora QA",priority:3,due_on:null,created_at:"2026-11-29"}
 ]}:{revenue:3990,sales:1,preparing:1}})} as unknown as SupabaseClient;
 return <AdminShell tab="visao" email="qa@example.invalid"><AdminDailyOverview client={client}/><section className="mt-5 admin-card p-5"><h2 className="font-sans font-semibold">Teste de atalhos</h2><AdminMutationForm operation="updateEditorialLead"><LeadQuickStatus initial="new" purchase={false}/><FollowUpField initial="" today="2026-11-30"/><AdminSubmit>Salvar atendimento</AdminSubmit></AdminMutationForm></section><section className="mt-5 admin-card p-5"><h2 className="font-sans font-semibold">Teste de livro</h2><AdminMutationForm operation="saveProduct" className="space-y-4"><BookIdentity title="" slug=""/><CoverField current={null}/><AdminSubmit>Salvar livro</AdminSubmit></AdminMutationForm></section><AdminProjects client={client} record="novo"/></AdminShell>;
}
