import {catalogoConsulta, type ObraConsulta} from "./catalogo-consulta.ts";
import type {StoreBook} from "./store-types";

export type Livro = ObraConsulta & { estoque:number; confirmar?:boolean };
export type Produto = StoreBook & {weight_g:number};

const chamadas:Record<string,string> = {
 "ave-mulher":"Maria, Débora, Ester e Rute inspiram reflexões sobre como liderar com fé e coragem.",
 "noiva-apaixonada":"Um devocional de 21 dias sobre a intimidade com Jesus e a alegria de recomeçar.",
 "tantas-bencaos-1":"Dez mulheres contam como reconheceram o cuidado de Deus em momentos decisivos.",
 "tantas-bencaos-2":"Dez homens compartilham como a fé lhes devolveu a esperança em tempos difíceis.",
 "tantas-bencaos-3":"Doze jovens de diferentes tribos falam de fé, escolhas e pertencimento.",
 "ministerio-dos-excluidos":"Treze mulheres revelam como enfrentaram a rejeição e conquistaram seu espaço.",
 "codigo-deos":"Como a alimentação afeta o que você pensa e sente? Nanda aproxima nutrição e neurociência."
};

export function chamada(livro:Livro){
 const original=catalogoConsulta.find(o=>o.slug===livro.slug);
 const texto=livro.descricao.trim();
 if(original?.descricao===texto && chamadas[livro.slug])return chamadas[livro.slug];
 if(texto.length<=125)return texto;
 const trecho=texto.slice(0,122);
 return trecho.slice(0,trecho.lastIndexOf(" ")>75?trecho.lastIndexOf(" "):122).trimEnd()+"…";
}

export function montarVitrine(rows:Produto[]):Livro[]{
 const position=(slug:string)=>{const i=catalogoConsulta.findIndex(o=>o.slug===slug);return i<0?Infinity:i};
 return rows.map(row=>{
  const old=catalogoConsulta.find(o=>o.slug===row.slug);
  const mesmaCapa=old?.imagem===row.cover_url;
  return {
    categoria:"Livro",larguraCm:0,comprimentoCm:0,pesoG:0,...old,
    slug:row.slug,titulo:row.title,autoria:row.author,descricao:row.description,
    isbn:row.isbn||undefined,imagem:row.cover_url,precoCentavos:row.price_cents,
    pesoEmbaladoG:row.weight_g,estoque:Math.min(12,row.stock),
    capaLargura:mesmaCapa?old.capaLargura:800,capaAltura:mesmaCapa?old.capaAltura:1200
  };
 }).sort((a,b)=>position(a.slug)-position(b.slug)||a.titulo.localeCompare(b.titulo,"pt-BR"));
}

// Zero is an inquiry about restocking, never a reservation or an online sale.
export function limite(livro:Livro,online:boolean){
 return online||livro.estoque>0?livro.estoque:12;
}
export function resumoPedido(items:{obra:Livro;qty:number}[]){
 return {subtotal:items.reduce((sum,i)=>sum+i.obra.precoCentavos*i.qty,0),
   peso:items.reduce((sum,i)=>sum+i.obra.pesoEmbaladoG*i.qty,0),
   reposicao:items.some(i=>i.obra.estoque===0)};
}
