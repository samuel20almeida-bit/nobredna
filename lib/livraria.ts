import type {Livro} from "./vitrine";
export type PickBook={group:string;line:string;art:string;hero:boolean;pick:boolean};
export type Settings={ticker:string;books:Record<string,PickBook>;launch:null|{title:string;line:string;art:string}};
export type Review={subject:string;reader:string;body:string;stars:number};
export type Shelf={settings:Settings;reviews:Review[];available:boolean};
export type Feedback={id:string;kind:"review"|"wait";status:string;subject:string;stars:number|null;reader:string|null;body:string|null;email:string|null;created_at:string};
export const defaults:Settings={
 ticker:"Conheça as escolhas da Casa\nEncontre sua próxima leitura\nDescubra a coleção Tantas Bênçãos",
 launch:null,books:{}
};
const groups:Record<string,string>={
 "ave-mulher":"Devocionais","noiva-apaixonada":"Devocionais",
 "tantas-bencaos-1":"Tantas Bênçãos","tantas-bencaos-2":"Tantas Bênçãos","tantas-bencaos-3":"Tantas Bênçãos",
 "ministerio-dos-excluidos":"Testemunhos","codigo-deos":"Saúde e bem-estar"
};
export function selection(s:Settings,b:Livro):PickBook{
 if(Object.hasOwn(s.books,b.slug))return s.books[b.slug];
 const original=Object.hasOwn(groups,b.slug);
 return {group:original?groups[b.slug]:b.categoria,line:"",
 art:original&&b.imagem==="/capas/"+b.slug+".webp"?"/livraria/"+b.slug+".webp":"",
 hero:["ave-mulher","codigo-deos","noiva-apaixonada"].includes(b.slug),
 pick:["ave-mulher","codigo-deos","tantas-bencaos-1"].includes(b.slug)};
}
export function highlights(s:Settings,books:Livro[],key:"hero"|"pick"){
 const marked=books.filter(b=>selection(s,b)[key]);
 const available=marked.filter(b=>b.estoque>0);
 if(key==="hero")return available.length?available:books.filter(b=>b.estoque>0).slice(0,3);
 return [...available,...marked.filter(b=>b.estoque===0)];
}
export function related(s:Settings,books:Livro[],current:Livro){
 const score=(b:Livro)=>Number(selection(s,b).group===selection(s,current).group)*2+Number(b.estoque>0);
 return books.filter(b=>b.slug!==current.slug).sort((a,b)=>score(b)-score(a)).slice(0,3);
}
export function parseContribution(value:unknown){
 if(!value||typeof value!=="object")return null;
 const v=value as Record<string,unknown>;
 const field=(key:string)=>typeof v[key]==="string"?v[key].trim():"";
 const subject=field("subject");
 if(!subject||subject.length>140||v.consent!==true||v.website)return null;
 if(v.kind==="wait"){
  const email=field("email").toLowerCase();
  if(email.length>254||!/^\S+@[^@\s]+\.[^@\s]+$/.test(email)||email.split("@").length!==2)return null;
  return {kind:"wait" as const,subject,email};
 }
 const reader=field("reader"),body=field("body"),stars=v.stars;
 if(v.kind!=="review"||reader.length<2||reader.length>50||body.length<5||body.length>900||typeof stars!=="number"||!Number.isInteger(stars)||stars<1||stars>5||/https?:|@|www\./i.test(reader+" "+body))return null;
 return {kind:"review" as const,subject,reader,body,stars};
}
export function rating(reviews:Review[]){
 if(!reviews.length)return null;
 return (reviews.reduce((n,r)=>n+r.stars,0)/reviews.length).toFixed(1).replace(".",",");
}
