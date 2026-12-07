import type {ModicoRates} from './registro-modico';

export type DemoBook = {id:string;title:string;author:string;cover_url:string|null;price_cents:number;weight_g:number};
export type DemoItem = {book_id:string;title:string;quantity:number;unit_cents:number;weight_g:number};
export type DemoPayment = 'paid'|'pending'|'failed';
export type DemoFulfillment = 'awaiting'|'preparing'|'shipped'|'delivered';
export type DemoSupport = 'none'|'open'|'review'|'resolved';
export const demoDestinations = {
 curitiba:{name:'Leitor(a) de teste',street:'Rua de Exemplo, 100',city:'Curitiba · PR',cep:'80000-000'},
 saopaulo:{name:'Leitor(a) de teste',street:'Rua de Exemplo, 200',city:'São Paulo · SP',cep:'01000-000'},
} as const;
export const demoReasons = {avaria:'Livro avariado',atraso:'Atraso na entrega',cancelamento:'Cancelamento',duvida:'Dúvida sobre o pedido'} as const;
export const demoMethods = {pix:'Pix de teste',card:'Cartão de teste'} as const;
const fixtureRates: ModicoRates={bands:[{maxGrams:300,baseCents:650},{maxGrams:500,baseCents:820},{maxGrams:1000,baseCents:1200},{maxGrams:2000,baseCents:2000}],registration_cents:405,delivery_days:15};

export function demoQuote(raw:unknown,books:DemoBook[],rates:ModicoRates|null) {
 if(!Array.isArray(raw)||!raw.length||raw.length>30)return null;
 const ids=new Set<string>();let weight=0,subtotal=0,units=0;const items:DemoItem[]=[];
 for(const input of raw){
  if(!input||typeof input!=='object'||typeof input.id!=='string'||ids.has(input.id)||!Number.isInteger(input.qty)||input.qty<1||input.qty>12)return null;
  const book=books.find(b=>b.id===input.id);
  if(!book||!Number.isSafeInteger(book.price_cents)||book.price_cents<=0||!Number.isSafeInteger(book.weight_g)||book.weight_g<=0)return null;
  ids.add(book.id); units+=input.qty;weight+=book.weight_g*input.qty;subtotal+=book.price_cents*input.qty;
  items.push({book_id:book.id,title:book.title,quantity:input.qty,unit_cents:book.price_cents,weight_g:book.weight_g});
 }
 if(units>30||weight<1||weight>2000||!Number.isSafeInteger(subtotal))return null;
 const table=rates??fixtureRates,band=table.bands.find(x=>weight<=x.maxGrams);if(!band)return null;
 const freight=band.baseCents+table.registration_cents;
 return {items,weight_g:weight,subtotal_cents:subtotal,freight_cents:freight,delivery_days:table.delivery_days+2,total_cents:subtotal+freight,illustrative:!rates};
}

export type DemoOrder = {id:string;request_key:string;source:'admin'|'public';items:DemoItem[];weight_g:number;subtotal_cents:number;freight_cents:number;total_cents:number;delivery_days:number;illustrative:boolean;destination:keyof typeof demoDestinations;method:keyof typeof demoMethods;payment_status:DemoPayment;fulfillment_status:DemoFulfillment;support_status:DemoSupport;support_reason:keyof typeof demoReasons|null;tracking_code:string|null;created_at:string;updated_at:string;paid_at:string|null;shipped_at:string|null;delivered_at:string|null;support_created_at:string|null;support_resolved_at:string|null;archived_at:string|null};
export function demoReference(id:string){return 'TESTE-'+id.slice(0,8).toUpperCase()}
export function demoTransition(order:DemoOrder,action:unknown,reason:unknown,now:string):Partial<DemoOrder>|null {
 if(order.archived_at)return null;
 const stamp={updated_at:now};
 if(action==='archive')return {...stamp,archived_at:now};
 if(action==='approve'&&order.payment_status==='pending')return {...stamp,payment_status:'paid',paid_at:now,fulfillment_status:'preparing'};
 if(action==='decline'&&order.payment_status==='pending')return {...stamp,payment_status:'failed'};
 if(order.payment_status!=='paid')return null;
 if(action==='ship'&&order.fulfillment_status==='preparing')return {...stamp,fulfillment_status:'shipped',tracking_code:'SIM-'+order.id.slice(0,8).toUpperCase(),shipped_at:now};
 if(action==='deliver'&&order.fulfillment_status==='shipped')return {...stamp,fulfillment_status:'delivered',delivered_at:now};
 if(action==='support-open'&&order.support_status==='none'&&typeof reason==='string'&&Object.hasOwn(demoReasons,reason))return {...stamp,support_status:'open',support_reason:reason as keyof typeof demoReasons,support_created_at:now};
 if(action==='support-review'&&order.support_status==='open')return {...stamp,support_status:'review'};
 if(action==='support-resolve'&&order.support_status==='review')return {...stamp,support_status:'resolved',support_resolved_at:now};
 return null;
}

