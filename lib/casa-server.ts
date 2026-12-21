import "server-only";
import {commerceClient} from "./store-commerce";
import {dedicatedProductionDatabase} from "./store-guard";
import {defaults,type Settings,type Shelf} from "./livraria";
export async function settingsRow(){
 const {data,error}=await commerceClient().from("casa_vitrine").select("version,settings").eq("singleton",true).abortSignal(AbortSignal.timeout(4500)).single();
 if(error||!data)throw Error("casa_settings");
 const settings:Settings={...defaults,...data.settings};
 return {version:Number(data.version),settings};
}
export async function shelf():Promise<Shelf>{
 const fallback={settings:defaults,reviews:[],available:false};
 if(!dedicatedProductionDatabase(process.env))return {...fallback,available:process.env.VERCEL_ENV==="preview"};
 try{
 const [row,result]=await Promise.all([settingsRow(),commerceClient().from("casa_feedback")
  .select("reader,body,subject,stars").eq("kind","review").eq("status","published")
  .order("created_at",{ascending:false}).limit(1000).abortSignal(AbortSignal.timeout(4500))]);
 if(result.error)return {...fallback,settings:row.settings};
 return {settings:row.settings,reviews:result.data,available:true};
 }catch{return fallback}
}
