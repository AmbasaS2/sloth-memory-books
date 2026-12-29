// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import {planSlothCollectionRestart,ignoresSlothBookCoverage,isVerifiedEmptySlothMemory} from './slothCollectionReset.js';
import {createSlothBoundaryResolver,summarizeSlothUncollectedMessages} from './slothMemoryBoundary.js';

const chatKey='example-chat',roles={nexus:'N',memory:'M'};
const chat=Array.from({length:13},(_,i)=>({mes:'Fictional turn '+i}));
const pair=JSON.stringify(['N','M']);
const foreignPair=JSON.stringify(['Other N','Other M']);
const receipt={chatKey,books:roles,savedRanges:[[0,24]]};
const markers={slothCollection:receipt,slothSourceConflict:{version:1,chatKey,books:roles,reason:'delete',from:13},
    slothManualBoundary:{chatKey,start:8},slothAutomatic:{chatKey,books:roles,through:24},
    slothLegacyCoverage:{[pair]:{chatKey,ranges:[[0,12]]},[foreignPair]:{chatKey,ranges:[[0,4]]}},
    slothTrackerCheckpoints:{diary:{through:3}}};
const oldBook={entries:{1:{uid:1,STMB_chatId:chatKey,STMB_collectedRanges:[[0,12]]}}};
const emptyBook={entries:{},extensions:{stmbWorkshopCoverage:{version:1,records:[{uid:1,STMB_chatId:chatKey,STMB_collectedRanges:[[0,12]]}]}}};

test('manual restart and verified full deletion make truncated, previously collected chat eligible again',()=>{
    for(const options of [{},{emptyBook}]){
        const reset=planSlothCollectionRestart(markers,chatKey,roles,options);
        const resolver=createSlothBoundaryResolver(()=> '');
        const ranges=resolver.coverage({chat,chatKey,roles,markers:reset,memoryBook:options.emptyBook??oldBook,chatIds:[chatKey]});
        assert.deepEqual(ranges,[]);
        assert.deepEqual(summarizeSlothUncollectedMessages(chat,ranges),{count:13,first:0,last:12});
        assert.equal(reset.slothCollection,undefined);
        assert.equal(reset.slothSourceConflict,undefined);
        assert.equal(reset.slothManualBoundary,undefined);
        assert.equal(reset.slothAutomatic,undefined);
        assert.deepEqual(reset.slothLegacyCoverage[foreignPair],markers.slothLegacyCoverage[foreignPair]);
        assert.deepEqual(reset.slothTrackerCheckpoints,markers.slothTrackerCheckpoints);
        assert.equal(ignoresSlothBookCoverage(reset,'other-chat',roles),false);
        assert.equal(ignoresSlothBookCoverage(reset,chatKey,{nexus:'X',memory:'Y'}),false);
        const reloaded=JSON.parse(JSON.stringify(reset));
        reloaded.slothCollection={chatKey,books:roles,savedRanges:[[0,4]]};
        const next=resolver.coverage({chat,chatKey,roles,markers:reloaded,memoryBook:oldBook,chatIds:[chatKey]});
        assert.deepEqual(summarizeSlothUncollectedMessages(chat,next),{count:8,first:5,last:12});
    }
});
test('partial deletion, missing data, malformed data, and fresh manual start are not auto-reset',()=>{
    for(const book of [oldBook,null,{}, {entries:[]},{entries:null}])
        assert.equal(planSlothCollectionRestart(markers,chatKey,roles,{emptyBook:book}),null);
    assert.equal(isVerifiedEmptySlothMemory(emptyBook),true);
    assert.equal(planSlothCollectionRestart({slothManualBoundary:{chatKey,start:8}},chatKey,roles,{emptyBook}),null);
    assert.equal(planSlothCollectionRestart(markers,'other-chat',roles,{emptyBook}),null);
});
