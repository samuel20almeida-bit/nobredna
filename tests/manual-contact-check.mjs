// Manual acceptance test for the NobreDNA test operator. Creates three synthetic contacts.
// Only run with consent, with the .invalid email filter active and a cleanup plan.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
if (process.env.NOBRE_TEST_CONTACTS !== 'yes' || process.env.VERCEL_ENV !== 'preview') throw Error('Preview only')
const origin = 'https://nobredna.com.br'
const cases = [
 {source:'editorial', respostas:['Minha trajetória e testemunho','Tenho apenas uma ideia','Organizar minhas ideias']},
 {source:'coautoria',respostas:['Compartilhar meu testemunho','Fé e vida cristã','Investimento e condições de participação']},
 {source:'livros',itens:[{slug:'ave-mulher',qty:1},{slug:'noiva-apaixonada',qty:1}]}
]
for (const item of cases) {
 const requestId=randomUUID()
 const body=JSON.stringify({...item,requestId,consentimento:true,nome:'TESTE INTERNO NOBREDNA A32C15',email:'teste-a32c15-qacap@example.invalid'})
 for(let i=0;i<(item.source==='editorial'?2:1);i++) {
  const res=await fetch(origin+'/api/contato',{method:'POST',redirect:'manual',headers:{'content-type':'application/json',origin},body,signal:AbortSignal.timeout(18000)})
  console.log('NOBRE_QA_HTTP',item.source,res.status)
  assert.equal(res.status,201)
  const data=await res.json()
  assert.equal(data.protocolo,'ND-'+requestId.replaceAll('-','').toUpperCase())
  console.log('NOBRE_QA_OK',item.source,i+1)
 }
}
