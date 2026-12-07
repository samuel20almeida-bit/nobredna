import {test} from 'node:test';
import assert from 'node:assert/strict';
import {demoQuote,demoTransition,demoReference} from '../lib/demo-logic.ts';

const books=[{id:'a',title:'Livro A',author:'Autor',cover_url:null,price_cents:4990,weight_g:300},{id:'b',title:'Livro B',author:'Autora',cover_url:null,price_cents:6290,weight_g:480}];
const now='2026-12-01T12:00:00.000Z';
const base={id:'abcdef12-0000-4000-8000-000000000000',payment_status:'pending',fulfillment_status:'awaiting',support_status:'none',archived_at:null};
test('uses real catalog price and weight, not amounts submitted by a client',()=>{
 const q=demoQuote([{id:'a',qty:2,price_cents:1},{id:'b',qty:1}],books,null);
 assert.equal(q.subtotal_cents,16270);assert.equal(q.weight_g,1080);assert.equal(q.illustrative,true);assert.equal(q.total_cents,q.subtotal_cents+q.freight_cents);
});
test('configured rates replace synthetic freight; a 2kg limit is enforced',()=>{
 const rates={bands:[{maxGrams:500,baseCents:1000},{maxGrams:2000,baseCents:2000}],registration_cents:405,delivery_days:10};
 const q=demoQuote([{id:'a',qty:1}],books,rates);assert.equal(q.freight_cents,1405);assert.equal(q.delivery_days,12);assert.equal(q.illustrative,false);
 assert.equal(demoQuote([{id:'b',qty:5}],books,rates),null);
 for(const raw of [[],[{id:'x',qty:1}],[{id:'a',qty:0}],[{id:'a',qty:1},{id:'a',qty:1}]])assert.equal(demoQuote(raw,books,rates),null);
});
test('pending or refused payments cannot be shipped; approved follows the workflow',()=>{
 assert.equal(demoTransition(base,'ship',null,now),null);
 assert.equal(demoTransition({...base,payment_status:'failed'},'ship',null,now),null);
 const paid={...base,...demoTransition(base,'approve',null,now)};
 assert.equal(paid.fulfillment_status,'preparing');assert.equal(demoTransition(paid,'deliver',null,now),null);
 const sent={...paid,...demoTransition(paid,'ship',null,now)};assert.equal(sent.fulfillment_status,'shipped');assert.equal(sent.tracking_code,'SIM-ABCDEF12');
 assert.equal(demoTransition(sent,'deliver',null,now).fulfillment_status,'delivered');
 assert.equal(demoReference(base.id),'TESTE-ABCDEF12');
});
test('post-sale is isolated and requires an approved purchase and sequential resolution',()=>{
 assert.equal(demoTransition(base,'support-open','avaria',now),null);
 const paid={...base,...demoTransition(base,'approve',null,now)};
 assert.equal(demoTransition(paid,'support-open','unknown',now),null);
 const open={...paid,...demoTransition(paid,'support-open','avaria',now)};
 assert.equal(demoTransition(open,'support-resolve',null,now),null);
 const review={...open,...demoTransition(open,'support-review',null,now)};
 assert.equal(demoTransition(review,'support-resolve',null,now).support_status,'resolved');
 const archived={...review,...demoTransition(review,'archive',null,now)};
 assert.equal(demoTransition(archived,'support-resolve',null,now),null);
});
