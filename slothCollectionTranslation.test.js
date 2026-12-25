import { wireText } from './request-text.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('./nexusCollectorRuntime.js',import.meta.url),'utf8');
const setup=source.slice(source.indexOf('function mountCollectionTranslation('),source.indexOf('async function showWorkshopPopup('));
function fixture(togglePage){
    const env={};
    vm.runInNewContext(setup,env);
    const attrs=new Map();
    const button={dataset:{},setAttribute:(k,v)=>attrs.set(k,v),getAttribute:k=>attrs.get(k),
        removeAttribute:k=>attrs.delete(k),addEventListener:(_,fn)=>{button.click=fn;}};
    const heading={after(){}},title={closest:()=>heading,after(){}};
    const root={ownerDocument:{createElement:()=>button},querySelector:key=>key==='.sloth_mb-collection-heading'?title:null};
    const status={setAttribute(){}};
    env.mountCollectionTranslation(root,{togglePage},status,null,()=>false,()=>{status.hidden=false;},x=>x,(_,x)=>x);
    return {button,status,attrs};
}

test('collection preview requests the full page only on click and ignores concurrent clicks',async()=>{
    let calls=0;
    const {button,attrs}=fixture(async()=>++calls===1);
    assert.equal(calls,0);
    assert.equal(button.textContent,'Translate all');
    await Promise.all([button.click(),button.click()]);
    assert.equal(calls,1);
    assert.equal(button.textContent,'View original');
    assert.equal(attrs.get('aria-pressed'),'true');
    await button.click();
    assert.equal(button.textContent,'Translate all');
    assert.equal(attrs.get('aria-pressed'),'false');
});

test('collection translation can be retried after a failed request',async()=>{
    let fail=true;
    const {button,status}=fixture(async()=>{if(fail)throw Error('offline');return true;});
    await button.click();
    assert.equal(button.disabled,false);
    assert.equal(status.hidden,false);
    fail=false;
    await button.click();
    assert.equal(status.hidden,true);
    assert.equal(button.textContent,'View original');
});


function preview(fetch){
    const ctx={wireText,fetch,AbortController,setTimeout,clearTimeout,getRequestHeaders:()=>({})};
    vm.runInNewContext(source.slice(source.indexOf('async function googleCollectionPreview('),
        source.indexOf('function mountCollectionTranslation(')),ctx);
    return ctx;
}

test('translation stages count unique completed sources and update one notice until close',()=>{
    let shown=0,cleared=0,closed=false;
    const button={},messages=[],notice={find:()=>({text:value=>messages.push(value)}),stop(){}};
    const toastr={info:value=>{shown++;messages.push(value);return notice;},clear:value=>{assert.equal(value,notice);cleared++;}};
    const progress=preview().createCollectionTranslationProgress({querySelector:()=>button},null,()=>closed,(_,value)=>value,toastr,['x','x','y','z']);
    assert.equal(button.textContent,'Translating…');
    progress.next(false);
    progress.translated(['x','x','y'],['a','a',null]);
    progress.next(false);
    progress.translated(['y'],['b']);
    progress.next(true);
    progress.translated(['z'],['c']);
    assert.equal(shown,1);
    assert.deepEqual(messages,['Translating…','Translating (0/3)','Translating (1/3)','Translating (2/3)','Correcting translation (2/3)','Correcting translation (3/3)']);
    assert.equal(button.textContent,messages.at(-1));
    closed=true;progress.next();progress.finish();progress.finish();
    assert.equal(messages.length,6);assert.equal(cleared,1);
});

const texts=Array.from({length:8},(_,i)=>'sentence'+i);
async function translate(respond,sources=texts){
    const requests=[],seen=[],stages=[];
    let active=0;
    const ctx=preview(async(_,options)=>{
        assert.ok(++active<=2);
        const {text}=JSON.parse(options.body);
        requests.push(text);
        try{
            const answer=await respond(text,requests.length,options);
            return typeof answer==='number'?{ok:false,status:answer}:{ok:true,text:async()=>answer};
        }finally{active--;}
    });
    const result=await ctx.googleCollectionPreview(sources,'ko',null,()=>{},keys=>seen.push(...keys),()=>stages.push(seen.length));
    return {result:Array.from(result),requests,seen,stages};
}
const ok=text=>text.replaceAll('sentence','translation');
test('Google keeps completed batches and recovers only the failed batch',async()=>{
    const baseline=await translate(ok);
    assert.equal(baseline.requests.length,2);
    assert.deepEqual(baseline.result,texts.map(ok));
    for(const fail of [()=>503,()=>'',()=>{throw TypeError('offline');},()=> 'no mapping',
        text=>ok(text).replace('72392','72393')]){
        const {requests,seen,stages,result}=await translate((text,n)=>n===1?fail(text):ok(text));
        assert.equal(requests.length,4);
        assert.ok(requests.slice(2).every(text=>!text.includes('sentence4')));
        assert.deepEqual(stages,[4]);
        assert.deepEqual(result,baseline.result);
        assert.equal(new Set(seen).size,8);
    }
});
test('Google repairs empty slots individually, respects request limits and bounds failures',async()=>{
    const one=await translate((text,n)=>n===1?ok(text).replace('translation2',''):ok(text));
    assert.deepEqual(one.requests.slice(2),['sentence2']);
    assert.deepEqual(one.result,texts.map(ok));
    for(const status of [401,403,429]){
        const limited=await translate((text,n)=>n===1?status:ok(text));
        assert.equal(limited.requests.length,2);
        assert.equal(limited.seen.length,4);
        assert.deepEqual(limited.stages,[]);
    }
    const many=Array.from({length:40},(_,i)=>'sentence'+i);
    const partial=await translate((text,n)=>n===2?ok(text):500,many);
    assert.equal(partial.requests.length,22);
    assert.equal(partial.result.filter(Boolean).length,4);
    await assert.rejects(translate(()=>503),{code:'STMB_GOOGLE_PREVIEW'});
});
test('an aborted preview or changed origin never paints a late batch',async()=>{
    for(const change of [true,false]){
        let stale=false;
        const controller=new AbortController();
        const ctx=preview(async()=>({ok:true,text:async()=>{
            if(change)stale=true;else controller.abort();
            return 'late';
        }}));
        let paints=0;
        await assert.rejects(ctx.googleCollectionPreview(['source'],'ko',controller.signal,()=>{if(stale)throw Error('changed');},()=>paints++));
        assert.equal(paints,0);
    }
});

test('only AI previews can reach an enabled companion and never mutate originals',async()=>{
    const {notifyCollected,createCollectionPreviewCache}=await import('./collectionCompanions.js');
    const choose=source.match(/cache:(googlePreview\?undefined:translationCache)/)[1];
    const calls=[];
    const previous=globalThis.__slbLoreLibraryBridge;
    globalThis.__slbLoreLibraryBridge={apiVersion:1,onMemoriesSaved:books=>calls.push(books)};
    try{
        for(const googlePreview of [false,true])for(const translateCollected of [false,true]){
            calls.length=0;
            const preview=createCollectionPreviewCache();
            const cache=vm.runInNewContext(choose,{googlePreview,translationCache:preview});
            cache?.set('ko','Source','번역');
            const scene={uid:3,comment:'Example',content:'Source'};
            await notifyCollected({options:{translateCollected},roles:{memory:'Book'},scenes:[scene],edits:[],
                states:[{name:'Book',original:{entries:{}},staged:{entries:{3:scene}}}],preview});
            assert.equal(calls.length,Number(translateCollected));
            assert.equal(calls[0]?.[0].changes[0].preview?.fields.content.text,translateCollected&&!googlePreview?'번역':undefined);
            assert.equal(scene.content,'Source');
        }
    }finally{globalThis.__slbLoreLibraryBridge=previous;}
});

test('a timed out Google request cannot publish its late result and gets one bounded recovery',async()=>{
    let requests=0,seen=0;
    const ctx=preview(async(_,options)=>{
        requests++;
        if(requests===1)return new Promise((_,reject)=>options.signal.addEventListener('abort',()=>reject(Error('timeout'))));
        return {ok:true,text:async()=>'Recovered'};
    });
    ctx.setTimeout=fn=>setTimeout(fn,1);
    const result=await ctx.googleCollectionPreview(['Sample'],'ko',null,()=>{},()=>seen++);
    assert.equal(requests,2);
    assert.equal(seen,1);
    assert.equal(result[0],'Recovered');
});

test('budget splits stay in translation until the mapping needs correction',async()=>{
    const {recoverSlothWorkshopTranslationParts}=await import('./slothWorkshopDraftTranslation.js');
    const stages=[],calls=[];
    const result=await recoverSlothWorkshopTranslationParts(['first','second','third'],{
        onStage:repair=>stages.push(repair),
        request:async(parts,repair)=>{
            if(parts.length===3)throw Object.assign(Error('split'),{code:'STMB_SLOTH_INPUT_BUDGET'});
            calls.push([parts,repair]);
            return parts.map(part=>part==='second'&&!repair?null:part.toUpperCase());
        },
        requestSingle:()=>assert.fail('unexpected fallback')
    });
    assert.deepEqual(stages,[false,true]);
    assert.deepEqual(calls,[[['first','second'],false],[['third'],false],[['second'],true]]);
    assert.deepEqual(result,['FIRST','SECOND','THIRD']);
});
