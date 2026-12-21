"use client";
import Image from "next/image";
import Link from "next/link";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {chamada,type Livro} from "@/lib/vitrine";
import {selection,highlights,rating,type Shelf,type Review,type Settings} from "@/lib/livraria";
import {formatBRL} from "@/lib/format";

export function Artwork({book,settings,priority=false,original=false,swap=false}:{book:Livro;settings:Settings;priority?:boolean;original?:boolean;swap?:boolean}){
 const art=selection(settings,book).art;
 const [broken,setBroken]=useState("");
 const scene=!original&&art&&art!==broken;
 const url=scene?art:book.imagem;
 const wide=scene&&art.endsWith("/ministerio-dos-excluidos.webp");
 const src=(path:string)=>({src:path,unoptimized:path.startsWith("https://")});
 return <div className={"nd-art "+(!scene?"nd-flat":wide||art.startsWith("https://")?"nd-wide":"")+(swap&&scene?" nd-swap":"")}>
 <Image {...src(url)} alt={(scene?"Composição com o livro ":"Capa de ")+book.titulo} fill priority={priority} sizes="(max-width:640px) 94vw, (max-width:1024px) 46vw, 470px" onError={()=>setBroken(art)}/>
 {swap&&scene&&<Image {...src(book.imagem)} alt="" fill sizes="320px" className="nd-alternate"/>}
 </div>
}
export function Gallery({book,settings}:{book:Livro;settings:Settings}){
 const [original,setOriginal]=useState(false);
 return <div><div className="nd-gallery"><Artwork book={book} settings={settings} original={original} priority/></div>
 {selection(settings,book).art&&<div className="mt-3 flex justify-center gap-2">{["Fotografia","Capa original"].map((label,i)=><button type="button" key={label} className="nd-chip" aria-pressed={original===!!i} onClick={()=>setOriginal(!!i)}>{label}</button>)}</div>}</div>
}
export function Spotlight({books,settings}:{books:Livro[];settings:Settings}){
 const list=highlights(settings,books,"hero");
 const [index,setIndex]=useState(0),[pause,setPause]=useState(false),[hover,setHover]=useState(false);
 const start=useRef(0);
 const n=list.length,b=list[index%n];
 useEffect(()=>{
 const media=window.matchMedia("(prefers-reduced-motion: reduce)");
 if(media.matches)setPause(true);
 const changed=()=>{if(media.matches)setPause(true)};
 media.addEventListener("change",changed);return ()=>media.removeEventListener("change",changed)
 },[]);
 useEffect(()=>{
 if(pause||hover||n<2)return;
 const id=setInterval(()=>{if(!document.hidden)setIndex(i=>(i+1)%n)},8500);
 return ()=>clearInterval(id)
 },[pause,hover,n]);
 function move(offset:number){setPause(true);setIndex(i=>(i+offset+n)%n)}
 const ticker=settings.ticker.split("\n").filter(Boolean);
 return <section className="nd-stage" aria-label="Destaques da livraria" data-stop={pause}>
 <div className="nd-ribbon"><div className="nd-loop">{[0,1].map(k=><span key={k} aria-hidden={k===1}>{Array.from({length:4},(_,i)=>ticker.map((t,j)=><span key={i+"-"+j} aria-hidden={i>0}><b>✦</b>{t}</span>))}</span>)}</div>
 <button type="button" className="nd-motion" aria-label={pause?"Retomar animações":"Pausar animações"} onClick={()=>setPause(p=>!p)}>{pause?"▶":"Ⅱ"}</button></div>
 {!b?<div className="mx-auto max-w-5xl px-6 py-12"><h1 className="text-5xl">Livraria da Casa</h1><a className="mt-5 inline-block underline" href="#catalogo">Ver catálogo</a></div>:
 <div className="nd-stage-inner" onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)} onFocus={()=>setHover(true)} onBlur={()=>setHover(false)}
 onTouchStart={e=>{start.current=e.touches[0].clientX}} onTouchEnd={e=>{const dx=start.current-e.changedTouches[0].clientX;if(n>1&&Math.abs(dx)>60)move(Math.sign(dx))}}>
 <div className="nd-intro">
 <p className="nd-kicker">Livraria da Casa <span>✦</span> Em destaque</p>
 <h1 className="nd-title">{b.titulo}</h1>
 <p className="nd-creator">{b.autoria}</p>
 <p className="nd-desc">{selection(settings,b).line||chamada(b)}</p>
 <div className="nd-actions"><Link className="nd-cta" href={"/livros/"+b.slug}>Ver livro · {formatBRL(b.precoCentavos)} <span>→</span></Link><a href="#catalogo">Ver catálogo</a></div>
 </div>
 <Link key={b.slug} href={"/livros/"+b.slug} className="nd-portrait" aria-label={"Conhecer "+b.titulo}><Artwork book={b} settings={settings} priority/></Link>
 {n>1&&<div className="nd-controls"><button aria-label="Livro anterior" onClick={()=>move(-1)}>←</button><span>{String((index%n)+1).padStart(2,"0")} <i>/</i> {String(n).padStart(2,"0")}</span><button aria-label="Próximo livro" onClick={()=>move(1)}>→</button></div>}
 </div>}
 </section>
}
export function Suggestions({books,settings,heading}:{books:Livro[];settings:Settings;heading:string}){
 if(!books.length)return null;
 return <section className="nd-section"><p className="label">Curadoria editorial</p><h2>{heading}</h2>
 <div className="nd-recs">{books.map(b=><Link href={"/livros/"+b.slug} key={b.slug} className="nd-rec"><Artwork book={b} settings={settings}/><div><h3>{b.titulo}</h3><p>{selection(settings,b).group}</p><strong>{b.estoque?formatBRL(b.precoCentavos):"Consultar reposição"} →</strong></div></Link>)}</div></section>
}
export function Score({reviews}:{reviews:Review[]}){
 const mean=rating(reviews);
 if(!mean)return null;
 return <p className="my-2 text-sm font-medium text-khaki-ink">★ {mean} · {reviews.length} {reviews.length===1?"avaliação":"avaliações"}</p>
}
function Contribution({subject,wait=false}:{subject:string;wait?:boolean}){
 const [busy,setBusy]=useState(false),[done,setDone]=useState(false),[error,setError]=useState(""),[stars,setStars]=useState(0);
 async function submit(e:FormEvent<HTMLFormElement>){
 e.preventDefault();if(busy)return;
 const fields=Object.fromEntries(new FormData(e.currentTarget));
 if(!wait&&!stars){setError("Escolha de uma a cinco estrelas.");return}
 setBusy(true);setError("");
 try{
 const r=await fetch("/api/livraria",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...fields,consent:fields.consent==="on",kind:wait?"wait":"review",subject,stars}),signal:AbortSignal.timeout(14000)});
 if(r.status===201)setDone(true);
 else setError(r.status===429?"Aguarde 15 minutos antes de enviar novamente.":r.status===422?"Revise os campos. Evite links e dados de contato no comentário.":"Não foi possível registrar agora. Tente novamente mais tarde.")
 }catch{setError("Confira sua conexão e tente novamente.")}finally{setBusy(false)}
 }
 if(done)return <p role="status" className="py-5 text-vinho">{wait?"Seu interesse foi registrado. A editora poderá avisar você por e-mail.":"Agradecemos sua leitura! Sua avaliação foi recebida e aguarda moderação."}</p>;
 return <form onSubmit={submit} method="post" className="nd-form">
 <input type="hidden" name="website" value=""/>
 {wait?<label>E-mail<input type="email" autoComplete="email" required name="email" maxLength={254}/></label>:<>
 <fieldset><legend>Sua nota</legend><div className="flex">{[1,2,3,4,5].map(i=><button key={i} type="button" aria-label={i+(i===1?" estrela":" estrelas")} aria-pressed={i===stars} className="size-11 text-3xl text-khaki-ink" onClick={()=>setStars(i)}>{i<=stars?"★":"☆"}</button>)}</div></fieldset>
 <label>Nome que aparecerá no site<input type="text" name="reader" minLength={2} maxLength={50} required/></label>
 <label>O que marcou sua leitura?<textarea rows={4} minLength={5} maxLength={900} name="body" required/></label></>}
 <label className="flex items-start gap-2"><input className="mt-1 size-4 shrink-0 accent-vinho" type="checkbox" name="consent" required/>{wait?"Quero receber um aviso da editora sobre este lançamento por e-mail.":"Autorizo a publicação do meu nome, nota e comentário após a revisão da editora."}</label>
 {error&&<p role="alert">{error}</p>}<button disabled={busy} className="nd-chip" aria-pressed="true">{busy?"Enviando…":wait?"Quero ser avisado":"Enviar avaliação"}</button></form>
}
export function Launch({shelf}:{shelf:Shelf}){
 const item=shelf.settings.launch;
 if(!item||!shelf.available)return null;
 return <section className="nd-section"><div className="nd-launch">
 {item.art&&<Image width={400} height={400} unoptimized className="max-h-80 w-full rounded-xl object-contain" src={item.art} alt={item.title}/>}
 <div><p className="label">Pré-lançamento</p><h2>{item.title}</h2><p>{item.line}</p><Contribution key={item.title} subject={item.title} wait/></div></div></section>
}
export function Voices({shelf,books,book}:{shelf:Shelf;books:Livro[];book?:Livro}){
 const reviews=shelf.reviews.filter(r=>book?r.subject===book.slug:books.some(b=>b.slug===r.subject));
 if(!book&&!reviews.length)return null;
 return <section className="nd-section" id="avaliacoes"><p className="label">Palavras de quem já leu</p><h2>{book?"Avaliações dos leitores":"Vozes da Casa"}</h2>
 {book&&<Score reviews={reviews}/>}
 {reviews.length>0&&<div className="nd-quotes">{reviews.slice(0,book?12:3).map((r,i)=><blockquote key={i}><span className="text-khaki-ink">{"★".repeat(r.stars)}</span><p>{r.body}</p><footer>{r.reader}{!book&&<Link href={"/livros/"+r.subject}> · {books.find(b=>b.slug===r.subject)?.titulo}</Link>}</footer></blockquote>)}</div>}
 {book&&(shelf.available?<details className="mt-5"><summary className="cursor-pointer py-3 font-semibold text-vinho underline underline-offset-4">{reviews.length?"Escrever uma avaliação":"Seja a primeira pessoa a avaliar este livro"}</summary><Contribution subject={book.slug}/></details>:<p>Avaliações indisponíveis no momento.</p>)}
 </section>
}
