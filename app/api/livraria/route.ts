import {createHmac} from "node:crypto";
import {isIP} from "node:net";
import {sameOriginAdminRequest} from "@/lib/admin-form-contract";
import {commerceClient} from "@/lib/store-commerce";
import {dedicatedProductionDatabase} from "@/lib/store-guard";
import {parseContribution} from "@/lib/livraria";
export async function POST(request:Request){
 const reply=(status:number)=>Response.json({ok:status===201},{status,headers:{"Cache-Control":"no-store"}});
 if(!sameOriginAdminRequest(request.headers.get("origin"),request.url,request.headers.get("host"),request.headers.get("x-forwarded-proto")))return reply(403);
 const key=process.env.STORE_RATE_LIMIT_SECRET;
 if(!key||!dedicatedProductionDatabase(process.env))return reply(503);
 if(!request.headers.get("content-type")?.startsWith("application/json")||Number(request.headers.get("content-length"))>7000)return reply(400);
 try{
 const raw=await request.text();if(Buffer.byteLength(raw)>7000)return reply(400);
 const input=parseContribution(JSON.parse(raw));
 if(!input)return reply(422);
 const ip=request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim()??"";
 const rate_key=createHmac("sha256",key).update("casa:"+new Date().toISOString().slice(0,10)+":"+(isIP(ip)?ip:"unknown")).digest("hex");
 const db=commerceClient();
 let product_id=null;
 if(input.kind==="review"){
 const {data,error}=await db.from("store_products").select("id").eq("slug",input.subject).eq("published",true).eq("status","active").maybeSingle();
 if(error)return reply(503);
 if(!data)return reply(404);
 product_id=data.id;
 }
 const {error}=await db.from("casa_feedback").insert({...input,product_id,rate_key});
 if(error&&!(input.kind==="wait"&&error.code==="23505"))return reply(error.message.includes("casa_limited")?429:error.message.includes("casa_unavailable")?409:503);
 return reply(201);
 }catch(e){return reply(e instanceof SyntaxError?400:503)}
}
