"use client";
import {useState} from "react";
import {leadStatuses,leadStatusLabels,type LeadStatus} from "@/lib/editorial-leads";
import {purchaseStatusLabels} from "@/lib/editorial-workspace";
import {bookSlug,followUpDate,maxCoverBytes} from "@/lib/admin-daily";

export function LeadQuickStatus({initial,purchase}:{initial:LeadStatus;purchase:boolean}){
 const [status,setStatus]=useState(initial),labels=purchase?purchaseStatusLabels:leadStatusLabels;
 const shortcuts:{value:LeadStatus;label:string}[]= [{value:"contacted",label:"Contato realizado"},{value:"proposal_sent",label:purchase?"Valores enviados":"Proposta enviada"},{value:"closed",label:"Concluir atendimento"}];
 return <div className="mt-4"><p className="text-xs font-semibold text-ink/70">Ações rápidas</p><div className="mt-2 flex flex-wrap gap-2">{shortcuts.map(item=><button key={item.value} type="button" aria-pressed={status===item.value} onClick={()=>setStatus(item.value)} className={"rounded-lg border px-3 py-2.5 text-xs font-semibold "+(status===item.value?"border-vinho bg-vinho text-white":"border-vinho/20 bg-white text-vinho")}>{item.label}</button>)}</div><label className="mt-4 block text-xs font-semibold text-ink/70">Situação<select name="status" value={status} onChange={e=>setStatus(e.target.value as LeadStatus)} className="admin-input mt-2">{leadStatuses.map(s=><option key={s} value={s}>{labels[s]}</option>)}</select></label></div>;
}
export function FollowUpField({initial,today}:{initial:string;today:string}){
 const [date,setDate]=useState(initial);
 return <div className="mt-4"><label className="block text-xs font-semibold text-ink/70">Data de retorno (opcional)<input type="date" name="follow_up_on" value={date} onChange={e=>setDate(e.target.value)} min="2000-01-01" max="2099-12-31" className="admin-input mt-2"/></label><div className="mt-2 flex flex-wrap gap-2">{[{days:0,label:"Hoje"},{days:1,label:"Amanhã"},{days:3,label:"Em 3 dias"},{days:7,label:"Em 7 dias"}].map(item=><button key={item.days} type="button" aria-pressed={date===followUpDate(item.days,today)} onClick={()=>setDate(followUpDate(item.days,today))} className={"rounded-lg border px-3 py-2 text-xs font-semibold "+(date===followUpDate(item.days,today)?"bg-vinho text-white border-vinho":"border-vinho/20 text-vinho")}>{item.label}</button>)}<button type="button" onClick={()=>setDate("")} className="px-2 text-xs font-semibold text-vinho underline">Limpar</button></div></div>;
}

export function BookIdentity({title:initialTitle,slug:initialSlug}:{title:string;slug:string}){
 const [title,setTitle]=useState(initialTitle),[custom,setCustom]=useState(initialSlug),[editing,setEditing]=useState(Boolean(initialSlug));
 const slug=editing?custom:bookSlug(title);
 return <><label className="block text-sm font-medium text-ink/80">Título do livro<input name="title" value={title} onChange={e=>setTitle(e.target.value)} required maxLength={200} className="admin-input mt-2"/></label><details className="rounded-xl border border-ink/10 p-3"><summary className="cursor-pointer text-xs font-semibold text-vinho">Endereço do livro (gerado automaticamente)</summary><label className="mt-3 block text-xs text-ink/65">Identificador<input name="slug" value={slug} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={120} onChange={e=>{setEditing(Boolean(e.target.value));setCustom(e.target.value)}} className="admin-input mt-2"/></label><p className="mt-2 text-xs text-ink/60">Não altere o endereço de um livro publicado sem necessidade.</p></details></>;
}

export function CoverField({current}:{current:string|null}){
 const [error,setError]=useState(""),[name,setName]=useState("");
 return <div><label className="block text-sm font-medium text-ink/80">Imagem da capa<input name="cover_file" type="file" accept="image/jpeg,image/png,image/webp" className="mt-2 block w-full rounded-xl border border-ink/20 bg-white p-3 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-vinho/10 file:px-3 file:py-2 file:text-vinho" onChange={e=>{const file=e.target.files?.[0];const invalid=file&&(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>maxCoverBytes);if(invalid){e.currentTarget.value="";setName("");setError("Escolha uma imagem JPG, PNG ou WebP de até 2 MB.")}else{setError("");setName(file?.name??"")}}}/></label>{error&&<p role="alert" className="mt-2 text-sm font-semibold text-red-800">{error}</p>}{name&&<p className="mt-2 text-xs text-ink/65">Selecionada: {name}</p>}{current&&<img src={current} alt="Capa atualmente cadastrada" className="mt-3 max-h-36 w-auto rounded-md object-contain" referrerPolicy="no-referrer"/>}<p className="mt-2 text-xs text-ink/65">Envie somente a imagem de capa autorizada para divulgação. O arquivo terá um endereço público; não envie manuscritos ou documentos privados.</p><details className="mt-3"><summary className="cursor-pointer text-xs font-semibold text-vinho">Usar endereço de uma imagem existente</summary><label className="mt-2 block text-xs text-ink/70">Endereço da capa<input name="cover_url" type="text" maxLength={2000} defaultValue={current??""} placeholder="https://… ou /imagens/…" className="admin-input mt-2"/></label></details></div>;
}
