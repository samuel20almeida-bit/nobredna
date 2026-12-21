import {settingsRow} from "./casa-server";
import {vitrine} from "./vitrine-server";
import {selection,defaults} from "./livraria";
import {commerceClient} from "./store-commerce";
import {validFaq} from "./public-faq";
import "server-only";

import { revalidatePath } from "next/cache";
import {after} from "next/server";
import { getStoreAccess, storeClient } from "@/lib/store-admin";
import { sendOrderNotifications } from "@/lib/store-notifications";
import { releaseExpiredReservations } from "@/lib/store-commerce";
import { leadStatuses, type LeadStatus } from "@/lib/editorial-leads";
import {handleAdminCode} from "@/lib/admin-code-server";
import { editorialEmailConfigured,sendEditorialNotifications } from "@/lib/editorial-notifications";
import {normalizeWhatsApp,validFollowUp,leadIdPattern,leadAdminHref} from "@/lib/editorial-workspace";
import {supportStatuses,type SupportStatus} from "@/lib/post-sale";
import {bookSlug,coverExtension,maxCoverBytes,projectStages,validDocumentUrl,type ProjectStage} from "@/lib/admin-daily";
import {parseModicoForm,productShippingReady,requiresPackageDimensions} from "@/lib/registro-modico";

// Business outcomes are explicit; the HTTP handler chooses JSON or a real
// 303 navigation. Do not depend on a React Server Action redirect completing.
export class AdminMutationOutcome extends Error {
  constructor(readonly location:string){super("admin_mutation_outcome")}
}
function redirect(location:string):never {throw new AdminMutationOutcome(location)}

function back(message: string, tab?:string): never {
  const page=tab??(["invalid-product","incomplete-product","incomplete-product-dimensions","duplicate-product","save-error","stale-product","saved"].includes(message)?"livros":["shipping-error","invalid-shipping","shipping-saved","notification-attempt"].includes(message)?"pedidos&modo=online":message.startsWith("maintenance-")?"configuracoes":"");
  redirect(`/admin?mensagem=${encodeURIComponent(message)}${page?"&aba="+page:""}`);
}

export async function signIn(form: FormData) {
  const client = await storeClient();
  if (!client) back("not-configured");
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || email.length > 254 || !password || password.length > 1024) back("login-error");
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) back("login-error");
  redirect("/admin");
}

export async function requestEmailAccess(form:FormData){
  back(await handleAdminCode(form,"send"));
}

export async function verifyEmailAccess(form:FormData){
  const result=await handleAdminCode(form,"verify");
  if(result==="code-confirmed")back(result,"configuracoes");
  back(result);
}

export async function updateEditorialLead(form:FormData){
  const access=await getStoreAccess();
  if(access.state!=="admin")back("denied");
  const id=field(form,"id",36),status=field(form,"status",20),version=field(form,"version",80);
  const tab=form.get("aba")==="pedidos"?"pedidos&modo=solicitacoes":"interessados";
  const notes=form.get("notes"),next=form.get("next_action"),follow=form.get("follow_up_on");
  if(!leadIdPattern.test(id)||!leadStatuses.includes(status as LeadStatus)||!Number.isFinite(Date.parse(version))||typeof notes!=="string"||notes.length>4000||typeof next!=="string"||next.length>240||typeof follow!=="string"||(follow!==""&&!validFollowUp(follow)))back("lead-error",tab);
  const closed=["closed","lost"].includes(status);
  const result=await access.client.from("editorial_leads").update({status,internal_notes:notes.trim(),next_action:closed?"":next.trim(),follow_up_on:closed?null:follow||null,updated_at:new Date().toISOString()}).eq("id",id).eq("updated_at",version).select("id,source").maybeSingle();
  if(result.error||!result.data)back(result.error?"lead-error":"stale-lead",tab);
  revalidatePath("/admin");
  redirect(leadAdminHref(result.data.source,id)+"&mensagem=lead-saved");
}

export async function updateModicoRates(form:FormData){
 const access=await getStoreAccess();if(access.state!=="admin")back("denied");
 const rates=parseModicoForm(form.get("bands"),form.get("registration"),form.get("days"));
 const version=form.get("version");
 if(!rates||typeof version!=="string"||!Number.isFinite(Date.parse(version)))back("modico-invalid","configuracoes");
 const result=await access.client.from("store_modico_rates").update({...rates,updated_at:new Date().toISOString()}).eq("singleton",true).eq("updated_at",version).select("singleton").maybeSingle();
 if(result.error||!result.data)back("modico-error","configuracoes");
 revalidatePath("/checkout");revalidatePath("/admin");back("modico-saved","configuracoes");
}

export async function updateSupportNumber(form:FormData){
 const access=await getStoreAccess();if(access.state!=="admin")back("denied");
 const raw=form.get("editorial_whatsapp");
 if(typeof raw!=="string"||raw.length>40)back("support-invalid","configuracoes");
 const number=raw.trim()?normalizeWhatsApp(raw):null;
 if(raw.trim()&&!number)back("support-invalid","configuracoes");
 const techRaw=form.get("technical_whatsapp");
 if(techRaw!==null&&(typeof techRaw!=="string"||techRaw.length>40))back("support-invalid","configuracoes");
 const tech=typeof techRaw==="string"&&techRaw.trim()?normalizeWhatsApp(techRaw):null;
 if(typeof techRaw==="string"&&techRaw.trim()&&!tech)back("support-invalid","configuracoes");
 const result=await access.client.from("editorial_support_settings").update({editorial_whatsapp:number,...(techRaw!==null?{technical_whatsapp:tech}:{})}).eq("singleton",true).select("singleton").maybeSingle();
 if(result.error||!result.data)back("support-error","configuracoes");
 revalidatePath("/api/suporte");revalidatePath("/admin");back("support-saved","configuracoes");
}

export async function updatePostSale(form:FormData){
  const started=performance.now();
  const access=await getStoreAccess();
  if(access.state!=="admin")back("denied");
  const id=field(form,"id",36),version=field(form,"version",80),status=field(form,"status",20);
  const notes=form.get("notes"),next=form.get("next_action"),response=form.get("response_sent")==="on";
  const href="/admin?aba=pos-venda"+(leadIdPattern.test(id)?"&ficha="+id:"");
  if(!leadIdPattern.test(id)||!Number.isFinite(Date.parse(version))||!supportStatuses.includes(status as SupportStatus)||typeof notes!=="string"||notes.length>4000||typeof next!=="string"||next.length>240)redirect(href+"&mensagem=post-sale-error");
  const result=await access.client.from("store_support_requests").update({status,internal_notes:notes.trim(),next_action:status==="resolved"?"":next.trim(),...(response?{first_response_at:new Date().toISOString()}:{})}).eq("id",id).eq("updated_at",version).select("id").maybeSingle();
  console.info("[admin-mutation] post_sale_ms="+Math.round(performance.now()-started)+" outcome="+(result.error?"error":result.data?"saved":"stale"));
  if(result.error||!result.data)redirect(href+"&mensagem="+(result.error?.code==="23514"?"post-sale-response-required":result.error?"post-sale-error":"post-sale-stale"));
  revalidatePath("/admin");
  redirect(href+"&mensagem=post-sale-saved");
}

export async function retryEditorialEmails(form:FormData){
 const access=await getStoreAccess();
 if(access.state!=="admin")back("denied");
 const id=field(form,"id",36),tab=form.get("aba")==="pedidos"?"pedidos&modo=solicitacoes":"interessados";
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))back("lead-error",tab);
 if(!editorialEmailConfigured())back("email-not-configured",tab);
 const lead=await access.client.from("editorial_leads").select("id,source").eq("id",id).maybeSingle();
 if(!lead.data||lead.error)back("lead-error",tab);
 await sendEditorialNotifications(id).catch(()=>console.warn("editorial_email_retry_failed"));
 revalidatePath("/admin");
 redirect(leadAdminHref(lead.data.source,id)+"&mensagem=editorial-email-attempt");
}

export async function updateAdminPassword(form:FormData){
  const access=await getStoreAccess();
  if(access.state!=="admin")back("denied");
  const password=form.get("password"),confirmation=form.get("confirmation");
  if(typeof password!=="string"||password.length<12||password.length>128||password!==confirmation)back("password-invalid","configuracoes");
  const {error}=await access.client.auth.updateUser({password});
  if(error)back("password-error","configuracoes");
  back("password-saved","configuracoes");
}

export async function signOut() {
  const client = await storeClient();
  if (client) await client.auth.signOut({ scope: "local" });
  redirect("/admin");
}

function field(form: FormData, name: string, max = 200) {
  const value = form.get(name);
  return typeof value === "string" && value.trim().length <= max ? value.trim() : "";
}

function integer(form: FormData, name: string, minimum: number, maximum: number, scale = 1) {
  const value = field(form, name, 20);
  if (!value) return null;
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(value)) back("invalid-product");
  const number = Math.round(Number(value.replace(",", ".")) * scale);
  if (number < minimum || number > maximum || (scale === 1 && !/^\d+$/.test(value))) back("invalid-product");
  return number;
}

export async function saveProduct(form: FormData) {
  const access = await getStoreAccess();
  if (access.state !== "admin") back("denied");
  const id = field(form, "id", 36);
  const version = field(form, "version", 80);
  const title = field(form, "title");
  const author = field(form, "author");
  const slug = field(form, "slug", 120) || bookSlug(title);
  const availability=field(form,"availability",20);
  const status = availability==="published"?"active":availability||field(form, "status", 20);
  const description = field(form, "description", 10000);
  let cover_url = field(form, "cover_url", 2000) || null;
  const file=form.get("cover_file"),hasFile=file instanceof File&&file.size>0;
  if (!title || !author || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !["draft", "active", "archived"].includes(status)) back("invalid-product");
  if (id && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) back("invalid-product");
  if (id && (!version || !Number.isFinite(Date.parse(version)))) back("stale-product");
  if (cover_url && !(/^https:\/\//i.test(cover_url) || /^\/(?!\/)[a-z0-9/_\-.]+$/i.test(cover_url))) back("invalid-product");
  const product = {
    title, author, slug, status, description, cover_url, published: status === "active" && (availability==="published"||(!availability&&form.get("published")==="on")),
    isbn: field(form, "isbn", 30) || null,
    price_cents: integer(form, "price", 1, 10000000, 100),
    stock: integer(form, "stock", 0, 1000000) ?? 0,
    weight_g: integer(form, "weight_g", 1, 100000),
    width_mm: integer(form, "width_mm", 1, 2000),
    height_mm: integer(form, "height_mm", 1, 2000),
    length_mm: integer(form, "length_mm", 1, 2000),
    updated_at: new Date().toISOString(),
  };
  for (const key of ["weight_g", "width_mm", "height_mm", "length_mm"] as const) {
    const raw=form.get(key);
    if(raw!==null && (typeof raw!=="string" || (raw.trim()!=="" && product[key]===null))) back("invalid-product");
  }
  if (status === "active" && (!description || (!cover_url&&!hasFile) || !product.price_cents || !productShippingReady(product,process.env.STORE_SHIPPING_PROVIDER))) {
    back(requiresPackageDimensions(process.env.STORE_SHIPPING_PROVIDER)?"incomplete-product-dimensions":"incomplete-product");
  }
  if(hasFile){
    const href="/admin?aba=livros&ficha="+(id||"novo");
    if(file.size>maxCoverBytes)redirect(href+"&mensagem=cover-invalid");
    const bytes=new Uint8Array(await file.arrayBuffer()),extension=coverExtension(file.type,bytes);
    if(!extension)redirect(href+"&mensagem=cover-invalid");
    if(id){const existing=await access.client.from("store_products").select("id").eq("id",id).eq("updated_at",version).maybeSingle();if(existing.error||!existing.data)redirect(href+"&mensagem=stale-product");}
    const slugCheck=await access.client.from("store_products").select("id").eq("slug",slug).maybeSingle();
    if(slugCheck.error)redirect(href+"&mensagem=save-error");
    if(slugCheck.data&&slugCheck.data.id!==id)redirect(href+"&mensagem=duplicate-product");
    const path="covers/"+crypto.randomUUID()+"."+extension;
    const uploaded=await access.client.storage.from("nobredna-covers").upload(path,bytes,{contentType:file.type,upsert:false,cacheControl:"3600"});
    if(uploaded.error)redirect(href+"&mensagem=cover-error");
    cover_url=access.client.storage.from("nobredna-covers").getPublicUrl(path).data.publicUrl;
    product.cover_url=cover_url;
  }
  const result = id
    ? await access.client.from("store_products").update(product).eq("id", id).eq("updated_at", version).select("id").maybeSingle()
    : await access.client.from("store_products").insert(product).select("id").single();
  if (result.error || !result.data) back(result.error?.code === "23505" ? "duplicate-product" : !result.error && id ? "stale-product" : "save-error");
  revalidatePath("/admin");
  revalidatePath("/livros");revalidatePath("/livros/[slug]","page");revalidatePath("/checkout");
  redirect("/admin?aba=livros&ficha="+result.data.id+"&mensagem=saved");
}

export async function updateStock(form:FormData){
 const access=await getStoreAccess();if(access.state!=="admin")back("denied");
 const id=field(form,"id",36),version=field(form,"version",80),stockRaw=field(form,"stock",7);
 const href=form.get("returnTab")==="estoque"?"/admin?aba=estoque":"/admin?aba=livros";
 if(!leadIdPattern.test(id)||!Number.isFinite(Date.parse(version))||!/^\d{1,7}$/.test(stockRaw)||Number(stockRaw)>1000000)redirect(href+"&mensagem=stock-invalid");
 const result=await access.client.from("store_products").update({stock:Number(stockRaw),updated_at:new Date().toISOString()}).eq("id",id).eq("updated_at",version).select("id").maybeSingle();
 if(result.error||!result.data)redirect(href+"&mensagem="+(result.error?"save-error":"stale-product"));
 revalidatePath("/livros");revalidatePath("/livros/[slug]","page");revalidatePath("/checkout");redirect(href+"&mensagem=stock-saved");
}

export async function saveProject(form:FormData){
 const access=await getStoreAccess();if(access.state!=="admin")back("denied");
 const id=field(form,"id",36),version=field(form,"version",80),lead=field(form,"lead_id",36),title=field(form,"title",200),author=field(form,"author_name",200),email=field(form,"author_email",160),stage=field(form,"stage",30),due=field(form,"due_on",10),url=field(form,"documents_url",1500),next=field(form,"next_action",240),notes=field(form,"notes",4000);
 const href="/admin?aba=projetos&ficha="+(leadIdPattern.test(id)?id:"novo");
 for(const [name,max] of [["id",36],["version",80],["lead_id",36],["title",200],["author_name",200],["author_email",160],["stage",30],["due_on",10],["documents_url",1500],["next_action",240],["notes",4000]] as const){const value=form.get(name);if(value!==null&&(typeof value!=="string"||value.trim().length>max))redirect(href+"&mensagem=project-invalid")}
 if(!title||!author||!projectStages.includes(stage as ProjectStage)||(id&&(!leadIdPattern.test(id)||!Number.isFinite(Date.parse(version))))||(lead&&!leadIdPattern.test(lead))||(due&&!validFollowUp(due))||(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))||!validDocumentUrl(url))redirect(href+"&mensagem=project-invalid");
 const data={title,author_name:author,author_email:email,stage,due_on:due||null,next_action:next,notes,documents_url:url};
 const result=id?await access.client.from("editorial_projects").update(data).eq("id",id).eq("updated_at",version).select("id").maybeSingle():await access.client.from("editorial_projects").insert({...data,lead_id:lead||null}).select("id").single();
 if(result.error||!result.data)redirect(href+"&mensagem="+(result.error?.code==="23505"?"project-duplicate":result.error?"project-error":"project-stale"));
 redirect("/admin?aba=projetos&ficha="+result.data.id+"&mensagem=project-saved");
}

export async function updateFulfillment(form:FormData){
 const access=await getStoreAccess();if(access.state!=="admin")back("denied");
 const reference=field(form,"reference",40),tracking=field(form,"tracking",80),status=field(form,"fulfillment",24);
 const href="/admin?aba=pedidos&modo=online"+(/^NDNA-[0-9A-F]{32}$/.test(reference)?"&ficha="+reference:"");
 if(!/^NDNA-[0-9A-F]{32}$/.test(reference)||!["shipped","delivered"].includes(status)||status==="shipped"&&(!/^[A-Za-z0-9_-]{4,80}$/.test(tracking)||["items_checked","address_checked","package_checked"].some(n=>form.get(n)!=="on")))redirect(href+"&mensagem=invalid-shipping");
 const update=status==="shipped"?{fulfillment_status:status,tracking_code:tracking,updated_at:new Date().toISOString()}:{fulfillment_status:status,updated_at:new Date().toISOString()};
 const result=await access.client.from("store_orders").update(update).eq("reference",reference).eq("payment_status","paid").eq("payment_review",false).eq("fulfillment_status",status==="shipped"?"preparing":"shipped").select("reference").maybeSingle();
 if(result.error||!result.data)redirect(href+"&mensagem=shipping-error");
 if(status==="shipped")after(()=>sendOrderNotifications(reference).catch(()=>{}));
 revalidatePath("/admin");redirect(href+"&mensagem=shipping-saved");
}

export async function retryNotifications(form:FormData){
 const access=await getStoreAccess();if(access.state!=="admin")back("denied");
 const ref=field(form,"reference",40);if(!/^NDNA-[0-9A-F]{32}$/.test(ref))back("shipping-error");
 const order=await access.client.from("store_orders").select("reference").eq("reference",ref).maybeSingle();if(!order.data)back("shipping-error");
 await sendOrderNotifications(ref).catch(()=>{});revalidatePath("/admin");redirect("/admin?aba=pedidos&modo=online&ficha="+ref+"&mensagem=notification-attempt");
}

export async function reviewExpiredReservations() {
  const access = await getStoreAccess();
  if (access.state !== "admin") back("denied");
  let result: Awaited<ReturnType<typeof releaseExpiredReservations>>;
  try { result = await releaseExpiredReservations(); } catch { back("maintenance-error"); }
  revalidatePath("/admin");
  redirect(`/admin?aba=configuracoes&mensagem=maintenance-saved&liberadas=${result!.released}&revisao=${result!.awaiting_reconciliation}`);
}




export async function saveFaq(form:FormData){
 const access=await getStoreAccess();
 if(access.state!=="admin")back("denied");
 const version=field(form,"version",36);
 const q=form.getAll("question"),a=form.getAll("answer");
 if(!leadIdPattern.test(version)||q.length!==a.length||q.length>15)back("faq-invalid","configuracoes");
 const pairs=q.map((value,i)=>[String(value).trim(),String(a[i]).trim()])
   .filter(([question,answer],i)=>!form.has("remove"+i)&&(question||answer));
 if(!validFaq(pairs))back("faq-invalid","configuracoes");
 const {data,error}=await access.client.from("editorial_support_settings")
   .update({public_faq:pairs,faq_version:crypto.randomUUID()}).eq("singleton",true)
   .eq("faq_version",version).select("singleton").maybeSingle();
 if(!data||error)back("faq-error","configuracoes");
 revalidatePath("/publique");
 back("faq-saved","configuracoes");
}

export async function saveShelf(form:FormData){
 const access=await getStoreAccess();
 if(access.state!=="admin")back("denied");
 const db=commerceClient();
 const action=String(form.get("action")??"");
 const id=String(form.get("id")??"");
 const subject=String(form.get("slug")??"");
 const finish=(code:string,focus=""):never=>redirect("/admin?aba=vitrine&mensagem="+code+(focus?"&ficha="+encodeURIComponent(focus):""));
 if(["published","hidden","contacted","delete"].includes(action)){
   if(!leadIdPattern.test(id))return finish("casa-invalid");
   const change=action==="delete"?db.from("casa_feedback").delete().eq("kind","wait"):db.from("casa_feedback").update({status:action}).eq("kind",action==="contacted"?"wait":"review");
   const {error,data}=await change.eq("id",id).eq("status",String(form.get("previous"))).select("id").maybeSingle();
   return finish(error?"casa-error":!data?"casa-conflict":"casa-done","inbox");
 }
 const {settings,version}=await settingsRow();
 if(form.get("version")!==String(version))return finish("casa-conflict");
 const entry=(key:string)=>String(form.get(key)??"").trim();
 const line=entry("line");
 if(line.length>180)return finish("casa-invalid");
 if(action==="ticker"){
   const ticker=entry("ticker").split(/\r?\n/).map(t=>t.trim()).filter(Boolean);
   if(!ticker.length||ticker.length>6||ticker.some(t=>t.length>95))return finish("casa-invalid");
   settings.ticker=ticker.join("\n");
 }else if(action==="book"||action==="launch"){
   const book=action==="book"?(await vitrine()).find(b=>b.slug===subject):null;
   if(action==="book"&&(!book||entry("group").length>55))return finish("casa-invalid");
   if(action==="launch"&&form.has("enabled")&&(!entry("title")||entry("title").length>140))return finish("casa-invalid");
   let art=book?selection(settings,book).art:settings.launch?.art||"";
   if(form.has("remove"))art="";
   if(book&&form.has("restore"))art=selection(defaults,book).art;
   const file=form.get("cover_file");
   if(file instanceof File&&file.size>0&&(book||form.has("enabled"))){
     if(file.size>maxCoverBytes)return finish("casa-invalid");
     const bytes=new Uint8Array(await file.arrayBuffer()),ext=coverExtension(file.type,bytes);
     if(!ext)return finish("casa-invalid");
     const path="covers/"+crypto.randomUUID()+"."+ext;
     const bucket=access.client.storage.from("nobredna-covers");
     if((await bucket.upload(path,bytes,{contentType:file.type,upsert:false})).error)return finish("cover-error");
     art=bucket.getPublicUrl(path).data.publicUrl;
   }
   if(book){
     settings.books[book.slug]={art,group:entry("group")||book.categoria,line,hero:form.has("hero"),pick:form.has("pick")};
   }else settings.launch=form.has("enabled")?{title:entry("title"),line,art}:null;
 }else return finish("casa-invalid");
 const {error,data}=await db.from("casa_vitrine").update({settings,version:version+1}).eq("singleton",true).eq("version",version).select("version").maybeSingle();
 return finish(error?"casa-error":data?"casa-saved":"casa-conflict",action==="book"?subject:action);
}
