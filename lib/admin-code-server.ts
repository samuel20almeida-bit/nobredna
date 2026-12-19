import "server-only";
import {createHmac} from "node:crypto";
import {commerceClient} from "./store-commerce";
import {storeClient} from "./store-admin";
import {processAdminCode} from "./admin-code";

export async function handleAdminCode(form:FormData,action:"send"|"verify"){
 const email=String(form.get("email")??"").trim().toLowerCase();
 const key=process.env.STORE_RATE_LIMIT_SECRET, from=process.env.STORE_EMAIL_FROM, api=process.env.RESEND_API_KEY;
 if(!key||!from||!api)return "code-unavailable";
 const client=await storeClient();
 if(!client)return "code-unavailable";
 const service=commerceClient();
 const account=createHmac("sha256",key).update("admin-code:"+email).digest("hex");
 const outcome=await processAdminCode({email,action,token:form.get("token")},process.env,{
  async limit(p_action){
    const {data,error}=await service.rpc("admin_code_gate",{p_key:account,p_action}).abortSignal(AbortSignal.timeout(4000));
    if(error)return "unavailable";
    return data;
  },
  async generate(address){
    // Generate the Supabase OTP without sending the default link template.
    const {data,error}=await service.auth.admin.generateLink({type:"magiclink",email:address});
    if(error||data.user?.email?.toLowerCase()!==address)return null;
    return data.properties.email_otp;
  },
  async deliver(address,message){
    const result=await fetch("https://api.resend.com/emails",{
      method:"POST",headers:{Authorization:"Bearer "+api,"Content-Type":"application/json"},
      body:JSON.stringify({from,to:[address],...message}),cache:"no-store",signal:AbortSignal.timeout(8500)
    });
    return result.ok&&Boolean((await result.json()).id);
  },
  async verify(address,token){
    // The cookie-aware, non-privileged client establishes the session.
    const {data,error}=await client.auth.verifyOtp({email:address,token,type:"email"});
    return !error&&Boolean(data.session)&&data.user?.email?.toLowerCase()===address;
  }
 });
 if(outcome==="code-unavailable")console.warn("[admin-code] unavailable",action);
 return outcome;
}
