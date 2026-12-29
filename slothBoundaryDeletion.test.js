import {ignoresSlothBookCoverage, isVerifiedEmptySlothMemory, hasSlothCollectionHistory, planSlothCollectionRestart} from './slothCollectionReset.js';
import {sourceView,sourceState,invalidateSourceView,linkSources} from './slothSources.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {getSlothSourceConflict,stageSlothSourceRepair,repairSlothSourceMarkers,
    verifiedSlothDeletionRebase,makeSlothDeletionRebase} from './slothSourceIntegrity.js';
import {readSlothBookCoverage,mergeSlothCoverageRanges} from './slothMemoryBoundary.js';

const src=readFileSync(new URL('./nexusCollectorRuntime.js',import.meta.url),'utf8');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const code=cut('function manualSlothBoundary','function readableSegments')+
    cut('function slothReceiptAnchor','async function updateCollectedLedger')+
    cut('export function getSlothCollectionBoundary','export async function reviewSlothLegacyCoverage').replaceAll('export ','');
const hash=v=>createHash('sha256').update(v).digest('hex');
function fixture(){
    const chatKey='chat',ref={type:'character',fileName:chatKey},roles={nexus:'N',memory:'M'};
    const chat=Array.from({length:9},(_,id)=>({mes:'msg '+(id+4),name:'A'}));
    const other={uid:2,STMB_chatId:'other',STMB_collectedRanges:[[0,6]],content:'other'};
    const state={key:chatKey,writes:0,book:{entries:{
        1:{uid:1,STMB_chatId:chatKey,STMB_collectedRanges:[[0,6]],constant:true,content:'kept'},2:other}},
        markers:{slothSourceConflict:{version:1,chatKey,books:roles,reason:'delete',from:0},
            slothAutomatic:{through:6},slothCollection:{chatKey,books:roles,savedRanges:[[0,6]]}}};
    const noop=()=>{},json=JSON.stringify;
    const env={ignoresSlothBookCoverage,isVerifiedEmptySlothMemory,hasSlothCollectionHistory,planSlothCollectionRestart,sourceView,linkSources,getSlothSourceState:()=>({view:sourceView(chat),markers:state.markers,owner:null}),structuredClone,chat,collectorBusy:false,extension_settings:{sloth_mb:{}},
        isSlothRoleSyncPending:()=>false,getStmbChatKey:r=>r?.fileName??state.key,getSceneMarkers:()=>state.markers,
        getNexusRoleResolutionForChatRef:role=>({state:'ready',name:roles[role]}),getSlothRecentCollectionResult:()=>false,getMemoryBooksMode:()=>'sloth',hasLocalSlothUndoPending:()=>false,waitForProgressChatSave:noop,
        readStoredSlothChat:async()=>[{chat_metadata:{sloth_mb:state.markers}}],
        patchVerifiedSlothMetadata:async(_,fn)=>{state.markers=structuredClone(fn(structuredClone(state.markers)));return state.markers;},
        fingerprintSlothReviewedRanges:(c,rs)=>json(rs.map(([id])=>c[id]?.mes)),sha256:hash,
        getSlothSourceConflict,stageSlothSourceRepair,repairSlothSourceMarkers,verifiedSlothDeletionRebase,
        readSlothBookCoverage,mergeSlothCoverageRanges,getSlothLegacyCoverage:()=>null,
        normalizeSlothWriteMarkers:x=>x,canonicalSlothWriteSnapshot:json,stringify:json,
        assertSlothBookRoles:noop,assertSideRenameReady:noop,assertReviewedCache:noop,
        readCurrentSlothChatForWrite:async()=>[{chat_metadata:{sloth_mb:state.markers}}],loadServerWorld:async()=>structuredClone(state.book),
        assertSlothLegacyCoverage:noop,slothWriteConflict:()=>Error('conflict'),t:x=>x,
        reloadEditor:noop,invalidateSlothAutomaticProgress:noop,
        commitSlothNexusMigration:async({staged},{verifyOrigin})=>{
            verifyOrigin();state.writes++;if(state.fail)throw Error('save failed');state.book=structuredClone(staged);
        }};
    vm.runInNewContext(code,env);
    return {env,state,roles,chat,other,ref,save:n=>env.setSlothCollectionBoundary(n,ref),
        ids:()=>Array.from(env.activeSource(ref,state.book,roles).source,x=>x.id)};
}
test('one start selection repairs deletion without a range form or fabricated coverage',async()=>{
    for(const start of [0,2,3,9]){
        const {state,save,ids,other,chat}=fixture();
        await save(start);
        assert.equal(state.writes,1);
        assert.equal(state.markers.slothSourceConflict,undefined);
        assert.equal(state.markers.slothAutomatic,undefined);
        assert.deepEqual(state.markers.slothCollection.savedRanges,[]);
        assert.equal(state.book.entries[1].content,'kept');
        assert.equal(state.book.entries[1].constant,true);
        assert.deepEqual(state.book.entries[2],other);
        assert.deepEqual(ids(),chat.map((_,i)=>i).slice(start));
        await save(start);
        assert.equal(state.writes,1);
        await save(null);
        assert.equal(ids()[0],0);
    }
});
test('missed deletion detected during save uses same single action',async()=>{
    const {state,save,ids}=fixture();
    delete state.markers.slothSourceConflict;
    state.markers.slothCollection.sourceAnchor={id:6,digest:hash('old')};
    await save(3);
    assert.deepEqual(ids(),[3,4,5,6,7,8]);
});
test('intact verified scene shifts to 0-2 and does not get collected twice',async()=>{
    const {state,save,ids,chat,roles}=fixture();
    state.book.entries[1].STMB_collectedRanges=[[4,6]];
    state.markers.slothCollection.savedRanges=[[4,6]];
    state.markers.slothSourceConflict.rebase=makeSlothDeletionRebase(
        {exact:true,start:0,end:3,count:4,previousLength:13,currentLength:9},chat,hash,'proof',
        {markers:state.markers,memoryBook:state.book,roles,chatIds:['chat']});
    await save(2);
    assert.deepEqual(ids(),[3,4,5,6,7,8]);
    assert.deepEqual(state.book.entries[1].STMB_collectedRanges,[[0,2]]);
});
test('edit, unchanged chat and write failure cannot discard valid coverage without explicit reset',async()=>{
    const {state,save,ids}=fixture();
    state.markers.slothSourceConflict.reason='edit';
    await assert.rejects(save(3),{code:'STMB_SLOTH_SOURCE_CONFLICT'});
    assert.equal(state.writes,0);
    state.markers.slothSourceConflict.reason='delete';
    state.fail=true;
    await assert.rejects(save(3),/save failed/);
    assert.ok(state.markers.slothSourceConflict);
    assert.equal(state.markers.slothManualBoundary,undefined);
    delete state.markers.slothSourceConflict;
    await save(3);
    assert.deepEqual(ids(),[7,8]);
});
test('switch or mutation during read aborts before any write',async()=>{
    for(const field of ['chat','key']){
        const {state,env,save,chat}=fixture();
        env.loadServerWorld=async()=>{
            if(field==='chat')chat[5].mes='modified';
            else state.key='other';
            return state.book;
        };
        await assert.rejects(save(3),/conflict/);
        assert.equal(state.writes,0);
        assert.ok(state.markers.slothSourceConflict);
    }
});

test('uncertain anchor keeps original ranges and visibility evidence when a manual start is set',async()=>{
    const {state,save}=fixture();
    delete state.markers.slothSourceConflict;
    const prior=state.markers.slothCollection;
    prior.sourceAnchor={id:6,digest:hash('unavailable')};
    prior.hideTail=[[5,hash('visibility')]];
    const snapshot=structuredClone(prior);
    assert.equal((await save(7)).needsReview,true);
    assert.deepEqual(state.markers.slothCollection,snapshot);
    assert.equal(state.markers.slothManualBoundary.start,7);
    assert.equal(state.markers.slothSourceConflict.reason,'verify');
    assert.equal(state.writes,0);
});

test('explicit restart clears collected coverage even without a manual boundary, preserving the books',async()=>{
    const {state,save,ids,chat}=fixture();
    const original=structuredClone(state.book);
    delete state.markers.slothSourceConflict;
    assert.deepEqual(ids(),[7,8]);
    await save(null);
    assert.deepEqual(ids(),chat.map((_,id)=>id));
    assert.equal(state.markers.slothCollection,undefined);
    assert.equal(state.markers.slothAutomatic,undefined);
    assert.deepEqual(state.book,original);
    assert.equal(state.writes,0);
});

test('empty Memory is reconciled against server contents, but a nonempty book or failed read cannot reset',async()=>{
    const f=fixture();
    f.env.getCurrentStmbChatRef=()=>f.ref;
    const saved=structuredClone(f.state.markers);
    assert.equal(await f.env.reconcileEmptySlothMemory('M'),false);
    assert.deepEqual(f.state.markers,saved);
    f.env.loadServerWorld=async()=>{throw Error('unavailable');};
    await assert.rejects(f.env.reconcileEmptySlothMemory('M'),/unavailable/);
    assert.deepEqual(f.state.markers,saved);
    f.state.book={entries:{},extensions:{stmbWorkshopCoverage:{version:1,records:[]}}};
    f.env.loadServerWorld=async()=>structuredClone(f.state.book);
    assert.equal(await f.env.reconcileEmptySlothMemory('M'),true);
    assert.deepEqual(f.ids(),f.chat.map((_,id)=>id));
    assert.equal(f.state.markers.slothCollection,undefined);
    assert.equal(f.state.markers.slothSourceConflict,undefined);
    assert.equal(await f.env.reconcileEmptySlothMemory('M'),false);
    assert.equal(f.state.writes,0);
});

test('empty-Memory reset aborts if the chat changes during the server read',async()=>{
    const f=fixture();f.env.getCurrentStmbChatRef=()=>f.ref;
    const before=structuredClone(f.state.markers);
    f.env.loadServerWorld=async()=>{f.state.key='another-chat';return {entries:{}};};
    await assert.rejects(f.env.reconcileEmptySlothMemory('M'),/conflict/);
    assert.deepEqual(f.state.markers,before);
});
