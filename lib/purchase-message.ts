import {formatBRL,formatCEP} from "./format.ts";

export type PurchaseSummary = {
  items: {title:string; qty:number}[];
  subtotal:number;
  shipping?:number;
};
export type PurchaseKind = "request" | "paid";

export function confirmedPayment(status:string,review:boolean){
  return status==="paid" && review===false;
}

export function validSummary(value:unknown,kind:PurchaseKind):value is PurchaseSummary{
  if(!value || typeof value!=="object")return false;
  const s=value as PurchaseSummary;
  return Number.isSafeInteger(s.subtotal)&&s.subtotal>0&&
    (kind==="request"?s.shipping===undefined:Number.isSafeInteger(s.shipping)&&(s.shipping??-1)>=0)&&
    Array.isArray(s.items)&&s.items.length>0&&s.items.length<=30&&
    s.items.every(i=>i&&typeof i.title==="string"&&i.title.trim()&&Number.isInteger(i.qty)&&i.qty>0&&i.qty<=12);
}

export function purchaseMessage(kind:PurchaseKind,reference:string,summary?:PurchaseSummary,contact?:{name:string;cep:string}){
  const paid=kind==="paid";
  const first=paid?"":contact?.name.trim().split(/\s+/)[0]?.slice(0,40);
  const intro=[
    "Olá, NobreDNA!"+(first?" Aqui é "+first+".":""),
    paid?"Meu pagamento foi confirmado no site. Gostaria de acompanhar o envio.":"Fiz uma solicitação pelo site e quero finalizar a compra.",
    (paid?"Pedido ":"Protocolo ")+reference
  ];
  const end=paid?[]:[
    ...(contact&&/^\d{8}$/.test(contact.cep)?["CEP "+formatCEP(contact.cep)]:[]),
    "Ainda não paguei. Podem confirmar a disponibilidade, o frete e o valor final?"
  ];
  if(!validSummary(summary,kind))return [...intro,...end].join("\n");
  const prices=paid?["Frete "+formatBRL(summary.shipping!),"Total pago "+formatBRL(summary.subtotal+summary.shipping!)]:["Subtotal sem frete "+formatBRL(summary.subtotal)];
  const lines=summary.items.map(i=>i.qty+" × "+i.title.replace(/\s+/g," ").trim().slice(0,100));
  // Preserve totals and the reference even on unusually long orders.
  while(lines.length&&encodeURIComponent([...intro,...lines,...prices,...end].join("\n")).length>1600)lines.pop();
  if(lines.length<summary.items.length)lines.push("+ "+(summary.items.length-lines.length)+" título(s) no pedido");
  return [...intro,"",...lines,...prices,"",...end].join("\n").trim();
}
