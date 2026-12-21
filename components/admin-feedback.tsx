"use client";

import {useFormStatus} from "react-dom";
import type {ReactNode} from "react";
import {createContext,useContext,useEffect,useRef,useState,useTransition,type FormEvent} from "react";
import {useRouter} from "next/navigation";
import {AdminLink,useAdminNavigation} from "./admin-navigation";
import {validAdminDestination,validationMessage,type AdminOperation} from "@/lib/admin-form-contract";

const MutationContext=createContext<{pending:boolean;locked:boolean}|null>(null);

// A completed HTTP mutation is independent of a React streaming transition.
// Keep the native POST/303 fallback for browsers where JS is not ready.
export function AdminMutationForm({operation,children,className,recordVersion}:{
  operation:AdminOperation; children:ReactNode; className?:string; recordVersion?:string;
}){
  const router=useRouter();
  const [pending,setPending]=useState(false);
  const [uncertain,setUncertain]=useState(false);
  const [destination,setDestination]=useState<string|null>(null);
  const [confirmation,setConfirmation]=useState<{version:string;url:string;from:string}|null>(null);
  const [validation,setValidation]=useState("");
  const running=useRef(false);
  const refreshing=confirmation!==null && confirmation.version===recordVersion;
  const locked=uncertain || Boolean(destination) || refreshing;

  // The refreshed server row supplies the badge, history and next write version.
  // If the stream stalls, recover with one GET; never replay the mutation.
  useEffect(()=>{
    if(!confirmation || !refreshing)return;
    const timer=window.setTimeout(()=>{
      if(window.location.href===confirmation.from)window.location.replace(confirmation.url);
    },5000);
    return ()=>window.clearTimeout(timer);
  },[confirmation,refreshing]);

  async function submit(event:FormEvent<HTMLFormElement>){
    if(running.current || locked){event.preventDefault();return;}
    // Older browsers can submit this same form with the native POST/303 path.
    if(typeof AbortSignal.timeout!=="function")return;
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    if(operation==="saveProduct"&&["active","published"].includes(String(data.get("availability")))){
      const file=data.get("cover_file");
      const checks:[string,string,boolean][]=[
        ["description","sinopse",!String(data.get("description")??"").trim()],
        ["cover_file","capa",!(file instanceof File&&file.size)&&!String(data.get("cover_url")??"").trim()],
        ["price","preço maior que zero",!(Number(String(data.get("price")??"").replace(",","."))>0)],
        ["weight_g","peso com embalagem",!(Number(data.get("weight_g"))>0)],
      ];
      if(data.get("_dimensions")==="1"){
        for(const [key,label] of [["width_mm","largura"],["height_mm","espessura"],["length_mm","comprimento"]]){
          checks.push([key,label,!(Number(data.get(key))>0)]);
        }
      }
      const missing=checks.filter(c=>c[2]);
      if(missing.length){
        const msg="Para ativar o livro, confira "+missing.map(c=>c[1]).join(", ")+". Você também pode salvar como rascunho.";
        setValidation(msg);
        const el=event.currentTarget.elements.namedItem(missing[0][0]);
        if(el instanceof HTMLElement){el.focus({preventScroll:true});el.scrollIntoView({block:"center"})}
        return;
      }
    }
    const from=window.location.href;
    running.current=true;
    setPending(true);
    setValidation("");
    setConfirmation(null);
    try{
      const cover=data.get("cover_file");
      const timeout=(operation==="saveProduct"||operation==="saveShelf") && cover instanceof File && cover.size>0 ? 45000 : 15000;
      const response=await fetch("/admin/mutation",{
        method:"POST",body:data,credentials:"same-origin",headers:{Accept:"application/json"},
        signal:AbortSignal.timeout(timeout),redirect:"error",cache:"no-store"
      });
      const result=await response.json();
      if(!response.ok || result.ok!==true || !validAdminDestination(result.location))throw new Error("unconfirmed");
      const message=validationMessage(result.location);
      if(message){setValidation(message);return;}
      const target=new URL(result.location,window.location.origin);
      const current=new URL(from);
      const saved=operation==="updatePostSale" ? "post-sale-saved" : "lead-saved";
      if(recordVersion && window.location.href===from && current.searchParams.get("ficha")===data.get("id")
          && target.searchParams.get("ficha")===data.get("id") && target.searchParams.get("mensagem")===saved){
        setConfirmation({version:recordVersion,url:result.location,from});
        router.refresh();
      }else if(window.location.href===from){
        setDestination(result.location);
        window.location.assign(result.location);
      }
    }catch{setUncertain(true)}
    finally{running.current=false;setPending(false)}
  }
  return <MutationContext.Provider value={{pending,locked}}>
    <form action="/admin/mutation" method="post" encType="multipart/form-data" onSubmit={submit} onChange={()=>{if(validation)setValidation("");if(confirmation && !refreshing)setConfirmation(null)}} aria-busy={pending} className={className}>
      <input type="hidden" name="_operation" value={operation}/>
      {operation==="saveProduct"&&validation&&<p role="alert" className="sticky top-2 z-10 mb-3 rounded-xl bg-amber-100 p-3 text-amber-950">{validation}</p>}
      {recordVersion ? <fieldset key={recordVersion} className="contents" disabled={pending || locked}>{children}</fieldset> : children}
      {operation!=="saveProduct"&&validation&&<p role="alert" className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">{validation}</p>}
      {uncertain&&<div role="alert" className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950"><p>Não foi possível confirmar a operação. Atualize a página para conferir o resultado antes de tentar novamente.</p><button type="button" onClick={()=>window.location.reload()} className="admin-secondary mt-2">Atualizar dados</button></div>}
      {confirmation&&<p role="status" className="mt-3 text-sm font-semibold text-vinho">{refreshing?"Atendimento salvo. Atualizando a ficha…":"Atendimento salvo."}</p>}
      {destination&&<p role="status" className="mt-3 text-xs text-ink/70">Resposta recebida. <a className="font-semibold text-vinho underline" href={destination}>Abrir resultado</a></p>}
    </form>
  </MutationContext.Provider>
}

function Spinner(){return <span aria-hidden="true" className="inline-block size-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"/>}
export function AdminMoreMenu({children,active}:{children:ReactNode;active:boolean}){
 const ref=useRef<HTMLDetailsElement>(null);
 return <details ref={ref} className="relative min-w-0"><summary className={"flex min-h-12 list-none flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[10px] font-semibold cursor-pointer "+(active?"bg-vinho text-white":"text-ink/65")}><span aria-hidden="true" className="text-xl leading-none">···</span>Mais</summary><div className="absolute bottom-[calc(100%+12px)] right-0 z-50 w-56 rounded-2xl border border-ink/10 bg-[#fffdf9] p-2 shadow-xl" onClick={event=>{if((event.target as Element).closest("a"))ref.current?.removeAttribute("open")}}>{children}</div></details>;
}
export function AdminNavLink({href,active,children,dock=false}:{href:string;active:boolean;children:ReactNode;dock?:boolean}){
 const nav=useAdminNavigation(),busy=nav?.pending&&nav.operation?.target===href;
 return <AdminLink href={href} prefetch={null} aria-current={active?"page":undefined} className={"admin-nav-link relative flex min-h-12 shrink-0 items-center gap-3 whitespace-nowrap rounded-xl px-3 py-3 text-sm font-medium "+(dock?"max-lg:min-w-0 max-lg:flex-col max-lg:justify-center max-lg:gap-1 max-lg:px-1 max-lg:py-2 max-lg:text-[10px] ":"")+(active||busy?"bg-vinho text-white shadow-sm":"text-ink/65 hover:bg-almond-deep hover:text-vinho")} >{children}{busy&&<span className={dock?"max-lg:absolute max-lg:right-1 max-lg:top-1":"ml-auto"}><Spinner/></span>}</AdminLink>
}
export function AdminSubmit({children,pendingText="Salvando…",className="admin-primary"}:{children:ReactNode;pendingText?:string;className?:string}){
 const native=useFormStatus(),mutation=useContext(MutationContext),pending=mutation?.pending??native.pending;
 return <button type="submit" disabled={pending||mutation?.locked} aria-busy={pending} className={className+" gap-2 disabled:opacity-65"}>{pending?<><Spinner/>{pendingText}</>:children}</button>
}
export function AdminFilter({children}:{children:ReactNode}){
 const nav=useAdminNavigation(),router=useRouter(),[localPending,startTransition]=useTransition(),pending=localPending||Boolean(nav?.pending&&nav.operation?.kind==="filter");
 return <form method="get" action="/admin" aria-busy={pending} onSubmit={event=>{event.preventDefault();if(nav?.pending)return;const params=new URLSearchParams();for(const [key,value] of new FormData(event.currentTarget)){if(typeof value==="string"&&value)params.append(key,value)}const href="/admin?"+params.toString();if(nav)nav.navigate(href,"filter");else startTransition(()=>router.push(href))}} className="grid gap-3 border-b border-ink/10 p-4 sm:grid-cols-2 xl:flex xl:items-end">{children}<div className="flex items-center gap-2"><button disabled={pending||nav?.pending} className="admin-primary gap-2 disabled:opacity-65">{pending?<><Spinner/>Filtrando…</>:"Filtrar"}</button></div></form>
}
export function AdminRefresh({children="Atualizar"}:{children?:ReactNode}){
 const nav=useAdminNavigation(),router=useRouter(),[localPending,startTransition]=useTransition(),pending=localPending||Boolean(nav?.pending&&nav.operation?.kind==="refresh");
 return <button type="button" disabled={pending||nav?.pending} aria-busy={pending} onClick={()=>nav?nav.refresh():startTransition(()=>router.refresh())} className="admin-secondary gap-2 disabled:opacity-65">{pending?<><Spinner/>Atualizando…</>:children}</button>
}
export function AdminCopy({value,label}:{value:string;label:string}){
 const [copied,setCopied]=useState(false);
 return <button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(value);setCopied(true)}catch{setCopied(false)}}} className="inline-flex min-h-11 items-center rounded-lg border border-vinho/20 px-3 text-xs font-semibold text-vinho">{copied?"Copiado!":label}</button>
}
