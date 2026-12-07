import {test} from 'node:test';
import assert from 'node:assert/strict';
import { productShippingReady,requiresPackageDimensions } from '../lib/registro-modico.ts';

const book = {weight_g:300,width_mm:null,height_mm:null,length_mm:null};
test('Registro Módico accepts books without measurements and still requires packed weight',()=>{
 assert.equal(requiresPackageDimensions(undefined),false);
 assert.equal(productShippingReady(book,undefined),true);
 assert.equal(productShippingReady(book,'registro-modico'),true);
 for(const weight_g of [null,0,-1]) assert.equal(productShippingReady({...book,weight_g},'registro-modico'),false);
});
test('alternative shipping still requires all positive dimensions',()=>{
 assert.equal(productShippingReady(book,'melhor-envio'),false);
 assert.equal(productShippingReady({...book,width_mm:150,height_mm:25,length_mm:220},'melhor-envio'),true);
 assert.equal(productShippingReady({...book,width_mm:150,height_mm:0,length_mm:220},'melhor-envio'),false);
});
