import {isAllowedAdminEmail} from "./admin-email.ts";

export function normalizeAdminCode(value:unknown){
  if(typeof value!=="string"||value.length>24)return null;
  const digits=value.replace(/[\s-]/g,"");
  return /^[0-9]{6,10}$/.test(digits)?digits:null;
}

export function adminCodeMessage(code:string){
  if(normalizeAdminCode(code)!==code)throw new Error("invalid_code_format");
  return {
    subject:"Seu código de acesso ao Painel da Casa · NobreDNA",
    text:[
      "NobreDNA · Casa de Legados",
      "Seu código de acesso é "+code,
      "Volte ao Painel da Casa e digite o código. Use o mais recente em até 10 minutos.",
      "Não compartilhe este código com ninguém. Se você não solicitou o acesso, ignore esta mensagem."
    ].join("\n\n")
  };
}

type Actions = {
  limit: (action:"send"|"verify")=>Promise<string>;
  generate: (email:string)=>Promise<string|null>;
  deliver: (email:string,message:ReturnType<typeof adminCodeMessage>)=>Promise<boolean>;
  verify: (email:string,token:string)=>Promise<boolean>;
};

export async function processAdminCode(input:{email:string;action:"send"|"verify";token?:unknown},env:NodeJS.ProcessEnv,actions:Actions){
 const email=input.email.trim().toLowerCase();
 const issuing=input.action==="send";
 if(!isAllowedAdminEmail(email,env))return issuing?"email-sent":"code-invalid";
 const digits=normalizeAdminCode(input.token);
 if(!issuing&&!digits)return "code-invalid";
 try{
   const gate=await actions.limit(input.action);
   if(gate==="limited")return "email-rate-limit";
   if(gate==="cooldown")return "code-cooldown";
   if(gate==="locked")return "code-locked";
   if(gate==="expired")return "code-expired";
   if(gate!=="ok")return "code-unavailable";
   if(!issuing)return await actions.verify(email,digits!)?"code-confirmed":"code-invalid";
   const code=await actions.generate(email);
   if(!code||normalizeAdminCode(code)!==code)return "code-unavailable";
   return await actions.deliver(email,adminCodeMessage(code))?"email-sent":"code-unavailable";
 }catch{
   // Provider errors may contain authentication data. Do not log their payload.
   return "code-unavailable";
 }
}
