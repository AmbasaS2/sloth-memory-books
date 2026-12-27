import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {sourceView,sourceState,linkSources,sceneSourceIds,recoverJournal} from './slothSources.js';
import {fingerprintSlothReviewedRanges as reviewed} from './nexusCollectionPolicy.js';

const hash=value=>createHash('sha256').update(value).digest('hex');
const turns=n=>Array.from({length:n},(_,i)=>({name:'Courier',is_user:false,
    mes:'Delivery '+i,send_date:100+i,extra:{}}));
const fold=(rows,legacy=false)=>{
    const data={ILS_Data:{OriginalMessages:rows}};
    return {mes:'Archive',...(legacy?{extra:data}:data)};
};
const state=(rows,markers,owner='session',key='room',preview=false)=>
    sourceState(rows,markers,key,owner,hash,reviewed,preview).markers;
const ledger=(rows,ranges)=>{
    const links=linkSources(sourceView(rows),rows.length-1,hash,'session');
    return {slothCollection:{links,chatKey:'room',books:{nexus:'N',memory:'M'},savedRanges:ranges}};
};

test('both archive layouts can nest without affecting stored rows or visibility',()=>{
    for(const legacy of [false,true]){
        const source=turns(8);
        const rows=[source[0],fold([fold(source.slice(1,4),legacy),...source.slice(4,7)],!legacy),source[7]];
        const snapshot=structuredClone(rows);
        const v=sourceView(rows);
        assert.deepEqual(v.chat,source);
        assert.deepEqual(v.range([1,1]),[1,6]);
        assert.deepEqual(v.range([2,2]),[7,7]);
        assert.deepEqual(v.visibleRanges([[0,7]]),[[0,0],[7,7]]);
        assert.equal(v.slot(8),3);
        assert.deepEqual(rows,snapshot);
    }
});

test('a deleted turn and one edited turn do not discard the rest of a block',()=>{
    const rows=turns(66),markers=ledger(rows,[[8,65]]);
    markers.slothCollection.hideTail=[[65,'last'],[21,'edited']];
    markers.slothCollection.openRanges=[[40,41]];
    markers.slothManualBoundary={chatKey:'room',anchor:7,start:7,links:markers.slothCollection.links};
    markers.slothLegacyCoverage={pair:{chatKey:'room',ranges:[[3,6]],links:markers.slothCollection.links}};
    const snapshot=structuredClone(markers);
    const next=structuredClone(rows);
    next[21].mes='Changed';
    next.splice(1,1);
    next.push({name:'Courier',mes:'Delivery 65',send_date:801});
    const result=state(next,markers);
    assert.deepEqual(result.slothCollection.savedRanges,[[7,19],[21,64]]);
    assert.deepEqual(result.slothCollection.reviewRanges,[[21,21]]);
    assert.deepEqual(result.slothCollection.hideTail,[[64,'last']]);
    assert.deepEqual(result.slothCollection.openRanges,[[39,40]]);
    assert.deepEqual(result.slothLegacyCoverage.pair.ranges,[[2,5]]);
    assert.equal(result.slothManualBoundary.start,6);
    assert.deepEqual(sceneSourceIds({},[8,9,65],result.slothCollection),[7,8,64]);
    assert.equal(sceneSourceIds({},[21],result.slothCollection),null);
    assert.deepEqual(markers,snapshot);
    assert.equal(state(rows,markers,'other').slothCollection,undefined);
    assert.equal(state(rows,markers,'other').slothManualBoundary,undefined);
    assert.equal(state(rows,markers,'other').slothLegacyCoverage,undefined);
});

test('duplicate witnesses never transfer a pending Hide to a guessed location',()=>{
    const rows=turns(6),markers=ledger(rows,[[2,5]]);
    markers.slothCollection.hideTail=[[3,'proof']];
    const changed=[...rows.slice(1),structuredClone(rows[3])];
    const record=state(changed,markers).slothCollection;
    assert.deepEqual(record.hideTail,[]);
    assert.deepEqual(record.reviewRanges,[[3,3]]);
    assert.deepEqual(record.savedRanges,[[1,1],[3,4]]);
});

test('appending messages does not read an unchanged prefix again',()=>{
    const rows=turns(1000),markers=ledger(rows,[[0,999]]);
    let reads=0;
    const restored=rows.map(r=>({...r,get mes(){reads++;return r.mes;}}));
    state(restored,markers,'session','room',true);
    const initial=reads;
    for(let i=0;i<60;i++){restored.push({mes:'Append '+i});state(restored,markers,'session','room',true);}
    assert.equal(reads,initial);
    assert.ok(initial>=1000);
});

test('old local history needs matching journal identity and independent source proofs',()=>{
    const rows=turns(8);
    const receipt={chatKey:'room',books:{memory:'M',nexus:'N'},undoTransactionId:'txn',savedRanges:[[3,7]]};
    const journal={chatKey:'room',roles:receipt.books,id:'txn',phase:'ready',
        source:rows.map((m,i)=>[i,hash(JSON.stringify([m.name,m.mes,m.is_user,false,m.send_date,null]))]).slice(3)};
    const view=sourceView(rows.slice(1));
    assert.equal(recoverJournal(view,receipt,{...journal,id:'unrelated'},hash,'session'),null);
    assert.deepEqual(recoverJournal(view,receipt,journal,hash,'session').savedRanges,[[2,6]]);
});

test('a missing start cannot transfer to a new turn with the same text',()=>{
    const rows=turns(6),markers=ledger(rows,[[0,1]]);
    markers.slothManualBoundary={chatKey:'room',anchor:3,start:3,links:markers.slothCollection.links};
    const next=structuredClone(rows);
    next[3].send_date+=600;
    assert.equal(state(next,markers).slothManualBoundary.anchor,-1);
});

test('an archive with conflicting source arrays never supplies a guessed body',()=>{
    const rows=[{...fold(turns(4)),...fold(turns(3),true)}];
    const view=sourceView(rows);
    assert.equal(view.ambiguous,true);
    assert.deepEqual(view.visibleRanges([[0,0]]),[]);
});

test('toggling visibility on a nested archive leaves the original turns untouched',()=>{
    const rows=turns(3),child=fold(rows.slice(1),true),chat=[fold([rows[0],child])];
    assert.deepEqual(sourceView(chat).chat,rows);
    child.is_system=true;
    assert.deepEqual(sourceView(chat).chat.map(m=>!!m.is_system),[false,true,true]);
    chat[0].is_system=true;
    assert.ok(sourceView(chat).chat.every(m=>m.is_system));
    child.is_system=chat[0].is_system=false;
    assert.deepEqual(sourceView(chat).chat,turns(3));
    assert.deepEqual(rows,turns(3));
});

test('packed links preserve each content and date byte and read legacy receipts without mutation',()=>{
    const rows=turns(97);
    delete rows[3].send_date;
    rows[7].extra.gen_id=4;
    const markers=ledger(rows,[[1,96]]);
    const links=markers.slothCollection.links;
    assert.equal(links.turns.length,22*rows.length);
    const legacy=rows.map((m,i)=>{
        const value=links.turns.slice(i*22,i*22+22);
        const expected=hash(JSON.stringify([m.name,m.mes,m.is_user,null])).slice(0,24)+
            (m.send_date==null?'--------':hash(JSON.stringify([m.send_date,m.extra.gen_id??null])).slice(0,8));
        const decoded=m.send_date==null?Buffer.from(value.slice(0,16),'base64').toString('hex')+'--------':
            Buffer.from(value,'base64').toString('hex');
        assert.equal(decoded,expected);
        if(m.send_date==null)assert.ok(value.endsWith('------'));
        return expected;
    }).join('');
    markers.slothCollection.hideTail=[[9,'proof']];
    markers.slothManualBoundary={chatKey:'room',anchor:7,start:7,links};
    markers.slothLegacyCoverage={pair:{chatKey:'room',ranges:[[3,6]],links}};
    const old=structuredClone(markers);
    delete old.slothCollection.links.encoding;
    old.slothCollection.links.turns=legacy;
    const before=structuredClone(old);
    for(const changed of [false,true]){
        const next=structuredClone(rows);
        if(changed){next.splice(1,1);next[13].mes='Edited';}
        const pick=m=>{const s=state(next,m);return [s.slothCollection.savedRanges,s.slothCollection.reviewRanges,
            s.slothCollection.hideTail,s.slothManualBoundary.start,s.slothLegacyCoverage.pair.ranges]};
        assert.deepEqual(pick(old),pick(markers));
    }
    assert.deepEqual(old,before);
    const bad=structuredClone(markers);
    bad.slothCollection.links.encoding='unknown';
    assert.throws(()=>state(rows,bad),/Invalid collection links/);
});
