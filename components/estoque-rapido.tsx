"use client";
import {useState} from "react";
import {AdminMutationForm,AdminSubmit} from "./admin-feedback";

export function EstoqueRapido({id,title,stock,version}:{id:string;title:string;stock:number;version:string}){
 const [value,setValue]=useState(String(stock));
 const current=Number(value),valid=/^\d{1,7}$/.test(value)&&current<=1000000;
 return <AdminMutationForm operation="updateStock" recordVersion={version} className="flex max-w-full flex-wrap items-end gap-3">
   <input type="hidden" name="id" value={id}/><input type="hidden" name="version" value={version}/><input type="hidden" name="returnTab" value="estoque"/>
   <div>
    <label className="block text-sm" htmlFor={"saldo-"+id}>Novo saldo<span className="sr-only"> de {title}</span></label>
    <div className="mt-1 flex items-center gap-1">
     <button type="button" className="admin-secondary min-h-11 min-w-11 text-lg" disabled={!valid||current<1} aria-label={"Diminuir saldo de "+title} onClick={()=>setValue(String(current-1))}>−</button>
     <input id={"saldo-"+id} type="number" inputMode="numeric" min="0" max="1000000" step="1" required name="stock" className="admin-input !w-24 text-center" value={value} onChange={e=>setValue(e.target.value)}/>
     <button type="button" className="admin-secondary min-h-11 min-w-11 text-lg" disabled={!valid||current>=1000000} aria-label={"Aumentar saldo de "+title} onClick={()=>setValue(String(current+1))}>+</button>
    </div>
   </div>
   <AdminSubmit>Salvar saldo</AdminSubmit>
   {valid&&stock!==current&&<p className="w-full text-sm text-vinho" role="status">Ao salvar, o saldo passará de {stock} para {current}.</p>}
 </AdminMutationForm>;
}
