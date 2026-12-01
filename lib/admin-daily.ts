import {saoPauloToday} from "./editorial-workspace.ts";

export const projectStages=["contract","manuscript","revision","design","publication","published","paused"] as const;
export type ProjectStage=typeof projectStages[number];
export const projectStageLabels:Record<ProjectStage,string>={contract:"Contrato e planejamento",manuscript:"Manuscrito",revision:"Revisão",design:"Diagramação e capa",publication:"Preparação da publicação",published:"Publicado",paused:"Pausado"};
export type DailyTask={kind:"editorial"|"purchase"|"support"|"order"|"stock"|"project";id:string;title:string;action:string;detail:string;priority:number;due_on:string|null;created_at:string};
export const taskKindLabels:Record<DailyTask["kind"],string>={editorial:"Atendimento",purchase:"Compra por consulta",support:"Pós-venda",order:"Pedido pago / revisão",stock:"Estoque",project:"Projeto editorial"};
export function taskHref(task:Pick<DailyTask,"kind"|"id">){
 const id=encodeURIComponent(task.id);
 const base={editorial:"/admin?aba=interessados",purchase:"/admin?aba=pedidos&modo=solicitacoes",support:"/admin?aba=pos-venda",order:"/admin?aba=pedidos&modo=online",stock:"/admin?aba=livros",project:"/admin?aba=projetos"}[task.kind];
 return base+"&ficha="+id;
}
export function followUpDate(days:number,today=saoPauloToday()){
 const d=new Date(today+"T12:00:00Z"); d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);
}
export function bookSlug(title:string){
 return title.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,120).replace(/-+$/g,"");
}
export function validDocumentUrl(value:string){
 if(!value)return true;
 try{const url=new URL(value);return url.protocol==="https:"&&!url.username&&!url.password&&value.length<=1500;}catch{return false}
}
export const maxCoverBytes=2*1024*1024;
export function coverExtension(mime:string,bytes:Uint8Array){
 if(bytes.length<12)return null;
 if(mime==="image/jpeg"&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return "jpg";
 if(mime==="image/png"&&[137,80,78,71,13,10,26,10].every((b,i)=>bytes[i]===b))return "png";
 if(mime==="image/webp"&&String.fromCharCode(...bytes.slice(0,4))==="RIFF"&&String.fromCharCode(...bytes.slice(8,12))==="WEBP")return "webp";
 return null;
}
