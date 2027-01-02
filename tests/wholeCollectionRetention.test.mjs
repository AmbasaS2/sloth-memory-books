// SPDX-License-Identifier: AGPL-3.0-only
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseWholeSlothCollection,prepareWholeSlothScenes} from '../slothSingleRecovery.js';

const ids=[5,6,16,17];
const good={scene:'Kept',segments:[[5,6]]};
const collect=(raw,full={})=>prepareWholeSlothScenes(
    parseWholeSlothCollection(typeof raw==='string'?raw:JSON.stringify(raw),'Single collection',full),ids);

test('bad siblings and optional fields do not veto usable prose',()=>{
    const result=collect({events:[null,good,{}],edits:'none',deferred:[null]});
    assert.equal(result.skippedScenes,2);
    assert.equal(result.scenes.length,1);
    assert.match(result.scenes[0].content,/Kept/);
    assert.deepEqual(result.pendingRanges,[[16,17]]);
});

test('invalid IDs use prompt IDs only and preserve deferred source',()=>{
    const result=collect({events:[{...good,segments:[[99,100]]}],deferred:[{segments:[[16,17]]}]});
    assert.deepEqual(result.scenes[0].messageIds,ids);
    assert.deepEqual(result.scenes[0].collectedRanges,[[5,6]]);
    assert.deepEqual(result.pendingRanges,[[16,17]]);
});

test('a cut-off answer retains closed scenes without consuming source or applying partial edits',()=>{
    const raw='{"events":['+JSON.stringify(good)+',{"scene":"unfinished';
    const result=collect(raw,{finish_reason:'length'});
    assert.equal(result.scenes.length,1);
    assert.deepEqual(result.scenes[0].collectedRanges,[]);
    assert.deepEqual(result.pendingRanges,[[5,6],[16,17]]);
    assert.deepEqual(parseWholeSlothCollection('{"events":['+JSON.stringify(good)+'],"edits":[{"content":"incomplete').edits,[]);
});

test('do not promote reasoning, incomplete prose, or ambiguous responses',()=>{
    const response=JSON.stringify({events:[good]});
    for(const raw of ['<think>'+response+'</think>',response+' '+response,'{"events":[{"scene":"cut']){
        assert.throws(()=>collect(raw));
    }
    assert.equal(collect({events:[{...good,complete:false}]}).scenes.length,0);
});
