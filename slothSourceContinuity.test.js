import test from 'node:test';
import assert from 'node:assert/strict';
import {createMessageDeletionTracker} from './memoryRollback.js';
import {inspectSlothSourceMutation,stageSlothSourceRepair,repairSlothSourceMarkers} from './slothSourceIntegrity.js';
import {fingerprintSlothReviewedRanges} from './nexusCollectionPolicy.js';
import {createSlothBoundaryResolver} from './slothMemoryBoundary.js';

const make=()=>Array.from({length:21},(_,i)=>({name:'Narrator',is_user:false,mes:'Line '+i,send_date:String(i)}));
const roles={nexus:'N',memory:'M'};
test('a source snapshot ignores visibility, metadata and unchanged swipes but not a changed turn',()=>{
    const chat=make(),tracker=createMessageDeletionTracker();
    tracker.snapshot('room',chat);
    for(const fields of [{send_date:'today'},{swipe_id:0},{is_system:true},{extra:{display_text:'translation'}},{swipe_id:1}]){
        Object.assign(chat[19],fields);
        assert.equal(tracker.sourceState('room',chat,19),'same');
        tracker.snapshot('room',chat,19);
    }
    assert.equal(tracker.sourceState('other',chat,19),'unknown');
    chat[19].mes+='!';
    assert.equal(tracker.sourceState('room',chat,19),'changed');
    tracker.snapshot('room',chat,19);
    chat[19].name='Another';
    assert.equal(tracker.sourceState('room',chat,19),'changed');
    chat.push({mes:'New'});
    assert.equal(tracker.sourceState('room',chat,21),'new');
    assert.equal(tracker.sourceState('room',chat,19),'unknown');
});

test('Hide does not invalidate proof of an exact deletion, but a changed survivor does',()=>{
    for(const changed of [false,true]){
        const chat=make(),tracker=createMessageDeletionTracker();
        tracker.snapshot('room',chat);
        chat[0].is_system=true;
        if(changed)chat[0].mes+='!';
        chat.pop();
        assert.equal(tracker.detect('room',chat,{includeExactProof:true}).exact,!changed);
    }
});

test('verified in-place edits retain other ranges and recent visible turns',()=>{
    const markers={slothCollection:{books:roles,chatKey:'r',savedRanges:[[0,19]],hideTail:[[17,'x'],[18,'y'],[19,'z']]}};
    const memory={entries:{a:{STMB_chatId:'r',STMB_collectedRanges:[[0,9]]},b:{STMB_chatId:'r',STMB_collectedRanges:[[10,16]]},
        c:{STMB_chatId:'elsewhere',STMB_collectedRanges:[[0,9]]}}};
    for(const start of [4,18])markers.slothSourceConflict=inspectSlothSourceMutation({markers,chatKey:'r',roles,
        change:{kind:'edit',inPlace:true,start}});
    const conflict=markers.slothSourceConflict;
    const repaired=stageSlothSourceRepair(memory,['r'],4,null,null,conflict);
    assert.deepEqual(repaired.changed,['a']);
    assert.deepEqual(repaired.staged.entries.b,memory.entries.b);
    const next=repairSlothSourceMarkers(markers,conflict,roles,null);
    assert.deepEqual(next.slothCollection.savedRanges,[[0,3],[5,17],[19,19]]);
    assert.deepEqual(next.slothCollection.hideTail,[[17,'x'],[19,'z']]);
    assert.deepEqual(markers.slothCollection.savedRanges,[[0,19]]);
    const unknown=inspectSlothSourceMutation({markers,chatKey:'r',roles,change:{kind:'verify',start:0}});
    assert.equal(unknown.reason,'verify');
    assert.equal(unknown.edits,undefined);
});

test('reviewed sources remain tied to their text and speaker across a new session',()=>{
    const chat=make(),ranges=[[0,19]],fingerprint=fingerprintSlothReviewedRanges(chat,ranges,true);
    const markers={slothLegacyCoverage:{'["N","M"]':{version:1,sourceVersion:2,ranges,chatKey:'r',fingerprint}}};
    const coverage=()=>createSlothBoundaryResolver(fingerprintSlothReviewedRanges).coverage({markers,roles,chat,chatKey:'r'});
    chat[12].swipe_id=0;chat[12].send_date='yesterday';chat[19].is_system=true;
    assert.deepEqual(coverage(),ranges);
    chat[12].mes='Replacement';
    assert.deepEqual(coverage(),[]);
});
