"use client";
import {useState} from "react";
import {modicoPrice,parseModicoForm} from "@/lib/registro-modico";
import {formatBRL} from "@/lib/format";

export function SimuladorFrete(){
 const [peso,setPeso]=useState("300"),[preview,setPreview]=useState("");
 return <div className="rounded-xl bg-almond p-4" onChange={()=>setPreview("")}>
   <p className="font-semibold">Conferir antes de salvar</p>
   <p className="mt-1 text-sm">Use o peso com embalagem. Ave, Mulher! e Noiva Apaixonada juntas somam cerca de 780 g.</p>
   <div className="mt-3 flex flex-wrap items-end gap-3">
    <label className="block text-sm">Peso do pacote em gramas<input inputMode="numeric" className="admin-input mt-1 block !w-28" value={peso} onChange={e=>setPeso(e.target.value)}/></label>
    <button className="admin-secondary" type="button" onClick={e=>{
      const dados=new FormData(e.currentTarget.form!);
      const tabela=parseModicoForm(dados.get("bands"),dados.get("registration"),dados.get("days"));
      const grams=Number(peso);
      if(!/^\d+$/.test(peso)||grams<1)return setPreview("Informe o peso em gramas.");
      if(grams>2000)return setPreview("Acima de 2 kg. Combine outra opção de envio.");
      if(!tabela)return setPreview("Complete as faixas até 2000 g, a taxa de registro e o prazo para simular.");
      const total=modicoPrice(tabela,grams);
      if(total!==null)setPreview(grams+" g · "+formatBRL(total-tabela.registration_cents)+" de postagem + "+formatBRL(tabela.registration_cents)+" de registro = "+formatBRL(total)+". Até "+(tabela.delivery_days+2)+" dias úteis, incluindo preparo. Simulação sem salvar.");
    }}>Calcular frete</button>
   </div>
   <p role="status" className="mt-2 text-sm font-medium text-vinho">{preview}</p>
 </div>
}
