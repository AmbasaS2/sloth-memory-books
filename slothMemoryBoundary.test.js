import {ignoresSlothBookCoverage} from './slothCollectionReset.js';
import {sourceView} from './slothSources.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {resolveSlothMemoryBoundary,createSlothBoundaryResolver,summarizeSlothUncollectedMessages} from './slothMemoryBoundary.js';

const roles={nexus:'N',memory:'M'}, chatKey='chat';
const receipt=savedRanges=>({chatKey,books:roles,savedRanges});
const resolve=(savedRanges,chatLength=100,extra={})=>resolveSlothMemoryBoundary({chatLength,chatKey,roles,receipt:receipt(savedRanges),...extra});
test('boundary uses the first genuine gap and is after the last fully collected message',()=>{
    assert.deepEqual(resolve([[0,60]]),{id:61,after:false});
    assert.deepEqual(resolve([[0,30],[40,60]]),{id:31,after:false});
    assert.deepEqual(resolve([[0,30],[31,60]]),{id:61,after:false});
    assert.deepEqual(resolve([[20,60]]),{id:0,after:false});
    assert.deepEqual(resolve([[0,60]],61),{id:60,after:true});
    assert.equal(resolve([]),null);
    assert.equal(resolve([[0,100]]),null);
    assert.equal(resolve([[0,60]],100,{receipt:{...receipt([[0,60]]),chatKey:'another'}}),null);
    assert.equal(resolve([[0,60]],100,{roles:{nexus:'N',memory:'different'}}),null);
});
test('reviewed ranges are fingerprinted once and only relevant message events invalidate them',()=>{
    let checks=0,actual='valid';
    const resolver=createSlothBoundaryResolver(()=>{checks++;return actual;});
    const chat=Array.from({length:100},()=>({mes:'x'}));
    const reviewed={version:1,chatKey,ranges:[[0,29]],fingerprint:'valid'};
    const markers={slothCollection:receipt([[30,60]]),slothLegacyCoverage:{'["N","M"]':reviewed},slothManualBoundary:{start:90}};
    const read=()=>resolver.resolve({chat,chatKey,roles,markers});
    assert.deepEqual(read(),{id:61,after:false});
    for(let i=0;i<100;i++){chat.push({mes:'new'});assert.equal(resolver.invalidate(chat.length-1),false);read();}
    assert.equal(checks,1);
    actual='changed';assert.equal(resolver.invalidate(15),true);
    assert.deepEqual(read(),{id:0,after:false});assert.equal(checks,2);
    assert.deepEqual(read(),{id:0,after:false});assert.equal(checks,2);
    const noReceipts=resolver.resolve({chat,chatKey,roles,markers:{slothManualBoundary:{start:90}}});
    assert.equal(noReceipts,null);
});
test('shared divider and jump target use the same mode-aware reader; unchanged DOM is not rewritten',()=>{
    const source=readFileSync(new URL('./index.js',import.meta.url),'utf8');
    const segment=source.slice(source.indexOf('const slothBoundaryResolver ='),source.indexOf('function clampMemoryBoundaryButtonPosition'));
    let mode='sloth',markers={slothCollection:receipt([[0,60]])},writes=0,queries=0,scrolls=[],enabled=true;
    const chat=Array.from({length:100},()=>({mes:'x'}));
    const container={children:[]};
    const node=(id)=>({
        id,children:[],parentElement:null,classList:{add(){},contains(){return false;}},
        get previousElementSibling(){return this.parentElement?.children[this.parentElement.children.indexOf(this)-1]??null;},
        get nextElementSibling(){return this.parentElement?.children[this.parentElement.children.indexOf(this)+1]??null;},
        before(n){writes++;n.parentElement=this.parentElement;this.parentElement.children.splice(this.parentElement.children.indexOf(this),0,n);},
        after(n){writes++;n.parentElement=this.parentElement;this.parentElement.children.splice(this.parentElement.children.indexOf(this)+1,0,n);},
        setAttribute(){},remove(){writes++;if(this.parentElement){const p=this.parentElement;p.children=p.children.filter(x=>x!==this);this.parentElement=null;}},
        scrollIntoView(o){scrolls.push([id,o.block]);}
    });
    const messages=chat.map((_,i)=>node(i));container.children=[...messages];
    for(const m of messages)m.parentElement=container;
    const dividers=()=>container.children.filter(n=>n.id==='divider');
    const assertBoundary=(id,after=false)=>{
        assert.equal(dividers().length,1);
        const adjacent=after?messages[id].nextElementSibling:messages[id].previousElementSibling;
        assert.equal(adjacent,dividers()[0]);assert.equal(adjacent.parentElement,container);
        assert.ok(messages.every(m=>m.children.length===0));
    };
    const env={ignoresSlothBookCoverage,chat,getSlothSourceState:()=>({view:sourceView(chat),markers}),createSlothBoundaryResolver,fingerprintSlothReviewedRanges:()=>'',isOriginalMemoryBooksChat:()=>mode==='original',getSceneMarkers:()=>markers,getCurrentStmbChatRef:()=>({}),getStmbChatKey:()=>chatKey,
        worldInfoHost:{worldInfoCache:new Map()},extension_settings:{sloth_mb:{}},getNexusRoleResolutionForChatRef:role=>({state:'ready',name:roles[role]}),getHighestMemoryProcessed:()=>10,isMemoryBoundaryDividerEnabled:()=>enabled,
        document:{querySelector(q){queries++;return messages[Number(q.match(/mesid="(\d+)"/)[1])];},createElement(){return node('divider');}},
        translate:s=>s,showNoMemoryBoundaryToast(){throw Error('unexpected toast');},toastr:{info(){}},tr:()=>''};
    const jump=source.slice(source.indexOf('function scrollToMemoryBoundaryTarget()'),source.indexOf('function handleMemoryBoundaryButtonPointerMove'));
    const api=vm.runInNewContext(segment+jump+'\n({getMemoryBoundaryTarget,refreshMemoryBoundaryDivider,scrollToMemoryBoundaryTarget})',env);
    api.refreshMemoryBoundaryDivider();assertBoundary(61);
    const firstWrites=writes;for(let i=0;i<100;i++)api.refreshMemoryBoundaryDivider();
    assert.equal(writes,firstWrites);
    api.scrollToMemoryBoundaryTarget();assert.deepEqual(scrolls.at(-1),['divider','start']);
    // Host re-renders or removes the divider: heal the adjacency, without duplication.
    dividers()[0].remove();api.refreshMemoryBoundaryDivider();assertBoundary(61);
    const old=messages[61];const replacement=node(61);replacement.parentElement=container;
    container.children[container.children.indexOf(old)]=replacement;old.parentElement=null;messages[61]=replacement;
    api.refreshMemoryBoundaryDivider();assertBoundary(61);
    markers={slothCollection:receipt([[0,99]])};api.refreshMemoryBoundaryDivider();assertBoundary(99,true);
    api.scrollToMemoryBoundaryTarget();assert.deepEqual(scrolls.at(-1),['divider','end']);
    mode='original';api.refreshMemoryBoundaryDivider();assertBoundary(11);
    api.scrollToMemoryBoundaryTarget();assert.deepEqual(scrolls.at(-1),['divider','start']);
    enabled=false;api.refreshMemoryBoundaryDivider();assert.equal(dividers().length,0);
    api.scrollToMemoryBoundaryTarget();assert.deepEqual(scrolls.at(-1),[11,'start']);
    enabled=true;api.refreshMemoryBoundaryDivider();assertBoundary(11);
    mode='sloth';markers={};api.refreshMemoryBoundaryDivider();assert.equal(dividers().length,0);
    const emptyWrites=writes;api.refreshMemoryBoundaryDivider();assert.equal(writes,emptyWrites);
    assert.ok(queries<125);
});

test('collector and divider share exact same-chat stored coverage, not reference-only or other chat ranges',()=>{
    const chat=Array.from({length:100},()=>({mes:'x'}));
    const markers={slothCollection:receipt([[0,9]])};
    const book={entries:{
        a:{STMB_chatId:'a',STMB_sourceRanges:[[10,20]],STMB_collectedRanges:[[10,14]]},
        b:{STMB_chatId:'a',STMB_sourceRanges:[[15,19]],STMB_collectedRanges:[]},
        c:{STMB_chatId:'b',STMB_sourceRanges:[[15,80]]},
        d:{STMB_chatId:'a',STMB_sourceRanges:[[15,18]]},
    }};
    let reads=0;
    const wrapped={get entries(){reads++;return book.entries;}};
    const resolver=createSlothBoundaryResolver(()=>{throw Error('no reviewed ranges');});
    const args={chat,chatKey,roles,markers,memoryBook:wrapped,chatIds:['a']};
    assert.deepEqual(resolver.resolve(args),{id:19,after:false});
    for(let i=0;i<100;i++){chat.push({mes:'new'});resolver.resolve(args);resolver.resolve(args);}
    assert.equal(reads,1);
    book.entries.d.STMB_sourceRanges=[[15,25]];
    assert.equal(resolver.invalidateBook('M'),true);
    assert.deepEqual(resolver.resolve(args),{id:26,after:false});
    assert.equal(reads,2);
    assert.deepEqual(resolver.resolve({...args,chatKey:'other',chatIds:['b']}),{id:0,after:false});
});

test('the home count and range exclude covered, empty and hidden messages after the collection start',()=>{
    const messages = [{mes:'before'}, {mes:'next'}, {mes:'hidden',is_system:true}, {mes:'saved'},
        {mes:'   '}, {mes:'gap'}, {mes:'last saved'}];
    assert.deepEqual(summarizeSlothUncollectedMessages(messages,[[3,3],[6,6]],1), {count:2,first:1,last:5});
    assert.deepEqual(summarizeSlothUncollectedMessages(messages,[[3,6]],3), {count:0,first:null,last:null});
});

test('actual Sloth context reuses read-only host cache across replies and notices replaced or invalidated books',()=>{
    const source=readFileSync(new URL('./index.js',import.meta.url),'utf8');
    const contextSource=source.slice(source.indexOf('function getSlothCoverageContext('),source.indexOf('function getMemoryBoundaryTarget('));
    let clones=0,reads=0;
    class HostCache extends Map {
        get(name){clones++;return structuredClone(super.get(name));}
    }
    const cache=new HostCache();
    const entries=Object.freeze({a:Object.freeze({STMB_chatId:'a',STMB_collectedRanges:Object.freeze([Object.freeze([0,29])])})});
    const book=Object.freeze({get entries(){reads++;return entries;}});
    cache.set('M',book);
    const chat=Array.from({length:100},()=>({mes:'x'}));
    const worldInfoHost={worldInfoCache:cache};
    const getContext=vm.runInNewContext(contextSource+'\ngetSlothCoverageContext',{
        ignoresSlothBookCoverage,Map,worldInfoHost,chat,getSlothSourceState:()=>({view:sourceView(chat),markers:{}}),getSceneMarkers:()=>({}),getCurrentStmbChatRef:()=>({fileName:'a',chatId:'a'}),
        getStmbChatKey:()=>chatKey,extension_settings:{sloth_mb:{}},
        getNexusRoleResolutionForChatRef:role=>({state:'ready',name:roles[role]}),
    });
    const resolver=createSlothBoundaryResolver(()=>{throw Error('no reviewed ranges');});
    for(let i=0;i<100;i++){
        chat.push({mes:'new'});
        assert.equal(resolver.resolve(getContext()).id,30);
    }
    assert.equal(clones,0);
    assert.equal(reads,1);
    assert.equal(resolver.invalidateBook('M'),true);
    assert.equal(resolver.resolve(getContext()).id,30);
    assert.equal(reads,2);
    cache.set('M',{entries:{a:{STMB_chatId:'a',STMB_collectedRanges:[[0,49]]}}});
    assert.equal(resolver.resolve(getContext()).id,50);
    cache.delete('M');
    assert.equal(resolver.resolve(getContext()),null);
    worldInfoHost.worldInfoCache={get:()=>book};
    assert.equal(resolver.resolve(getContext()).id,30);
    worldInfoHost.worldInfoCache=undefined;
    assert.equal(resolver.resolve(getContext()),null);
});
