import { test } from 'node:test';
import assert from 'node:assert/strict';
import {parseModicoForm, modicoPrice, modicoWeightGrams, validModicoRates} from '../lib/registro-modico.ts';

// Synthetic prices ONLY for testing; not Correios tariffs.
const rates = parseModicoForm('300;5,00\n500;8,20\n1000;12,00\n2000;20,00','4,05','20');
test('national rates use inclusive packed-weight bands plus one registration',()=>{
 assert.ok(rates);
 assert.equal(modicoPrice(rates,300),905);
 assert.equal(modicoPrice(rates,301),1225);
 assert.equal(modicoPrice(rates,2000),2405);
 assert.equal(modicoPrice(rates,2001),null);
 assert.equal(modicoPrice(rates,0),null);
});
test('weights are calculated by integer grams and quantities',()=>{
 assert.equal(modicoWeightGrams([{weight:.300,quantity:2},{weight:.260,quantity:1}]),860);
 assert.equal(modicoWeightGrams([{weight:.480,quantity:5}]),2400);
 assert.equal(modicoWeightGrams([{weight:.300,quantity:0}]),null);
});
test('reject incomplete, malformed, descending and missing rate data',()=>{
 assert.equal(validModicoRates(null),null);
 for(const table of ['', '300;5', '2000;0', '300;5\n300;6\n2000;20', '300;5\n2000;4', '2000;5.555']) assert.equal(parseModicoForm(table,'4,05','20'),null);
 assert.equal(parseModicoForm('2000;20','4,05','0'),null);
 assert.equal(parseModicoForm('2000;20','0','20'),null);
});
