import {getStoreAccess} from "@/lib/store-admin";
import {whatsappUrl} from "@/lib/editorial-workspace";

export const dynamic="force-dynamic";

export async function GET(){
  const access=await getStoreAccess();
  let location="/admin";
  if(access.state==="admin"){
    const {data}=await access.client.from("editorial_support_settings")
      .select("technical_whatsapp").eq("singleton",true).maybeSingle();
    location=whatsappUrl(data?.technical_whatsapp??null,"Olá, AURA! Preciso de suporte técnico com o painel da NobreDNA.")
      ?? "/admin?aba=configuracoes#suporte";
  }
  return new Response(null,{status:302,headers:{Location:location,"Cache-Control":"private, no-store"}});
}
