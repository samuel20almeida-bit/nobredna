import {NextResponse} from 'next/server';
import {createHmac} from 'node:crypto';
import {isIP} from 'node:net';
import {commerceClient} from '@/lib/store-commerce';
import {publicDemoEnabled,publicDemoCatalog} from '@/lib/public-demo-store';
import {checkoutKeyPattern} from '@/lib/store-guard';
import {sameOriginAdminRequest} from '@/lib/admin-form-contract';
import {demoDestinations,demoMethods,demoQuote,demoReference} from '@/lib/demo-logic';

export const runtime='nodejs';
const headers={'Cache-Control':'no-store'};
const reply=(erro:string,status:number)=>NextResponse.json({erro},{status,headers});

export async function POST(request:Request){
 if(!publicDemoEnabled())return reply('As compras de teste estão desativadas.',503);
 if(!sameOriginAdminRequest(request.headers.get('origin'),request.url,request.headers.get('host'),request.headers.get('x-forwarded-proto')))return reply('Origem inválida.',403);
 if(!request.headers.get('content-type')?.startsWith('application/json'))return reply('Formato inválido.',415);
 let body:Record<string,unknown>;
 try{const length=Number(request.headers.get('content-length')??0);if(!Number.isFinite(length)||length>12000)return reply('Pedido inválido.',413);const raw=await request.text();if(raw.length>12000)return reply('Pedido inválido.',413);const parsed=JSON.parse(raw);if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))return reply('Revise o pedido.',400);body=parsed;}catch{return reply('Revise o pedido.',400);}
 const {items,method,destination,payment_status,request_key,total_cents}=body;
 if(typeof request_key!=='string'||!checkoutKeyPattern.test(request_key)||typeof method!=='string'||!Object.hasOwn(demoMethods,method)||typeof destination!=='string'||!Object.hasOwn(demoDestinations,destination)||typeof payment_status!=='string'||!['paid','pending','failed'].includes(payment_status)||!Number.isSafeInteger(total_cents)||!Array.isArray(items)||items.length<1||items.length>30)return reply('Confira a seleção e o pagamento de teste.',422);
 try{
  const db=commerceClient();
  // Dedicated hash namespace: guest tests cannot exhaust a future real buyer's limit.
  const ip=request.headers.get('x-vercel-forwarded-for')?.trim();
  if(!ip||!isIP(ip))return reply('Não foi possível validar a sessão de teste.',429);
  const hash=createHmac('sha256',process.env.PUBLIC_DEMO_CHECKOUT_SECRET!).update('demo:'+ip).digest('hex');
  const limiter=await db.rpc('store_allow_request',{p_scope:'checkout',p_hash:hash});
  if(limiter.error||limiter.data!==true)return reply('Muitas tentativas de teste. Aguarde e tente novamente.',429);
  const receipt=(o:{id:string;total_cents:number;payment_status:string})=>NextResponse.json({reference:demoReference(o.id),total_cents:o.total_cents,payment_status:o.payment_status},{headers});
  const existing=await db.from('store_demo_orders').select('id,total_cents,payment_status').eq('request_key',request_key).eq('source','public').maybeSingle();
  if(existing.error)return reply('Não foi possível conferir o pedido de teste.',502);
  if(existing.data)return receipt(existing.data);
  const {books,rates}=await publicDemoCatalog();
  const selection=items.map(item=>({id:books.find(b=>b.slug===item?.slug)?.id,qty:item?.qty}));
  const quote=demoQuote(selection,books,rates);
  if(!quote||quote.total_cents!==total_cents)return reply('Confira os itens, o limite de 2 kg e o total atualizado.',422);
  const {total_cents:_,...snapshot}=quote;
  const result=await db.from('store_demo_orders').insert({...snapshot,source:'public',request_key,method,destination,payment_status,fulfillment_status:payment_status==='paid'?'preparing':'awaiting',paid_at:payment_status==='paid'?new Date().toISOString():null}).select('id,total_cents,payment_status').single();
  if(result.error?.code==='23505'){const retry=await db.from('store_demo_orders').select('id,total_cents,payment_status').eq('request_key',request_key).eq('source','public').maybeSingle();if(retry.data)return receipt(retry.data);}
  if(result.error||!result.data)return reply('Não foi possível registrar o pedido de teste.',502);
  return receipt(result.data);
 }catch{return reply('Não foi possível concluir a simulação. Tente novamente.',502);}
}
