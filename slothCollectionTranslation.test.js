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


test('request progress updates one notice, counts only reported sends and clears on close',()=>{
    const start=source.indexOf('function createCollectionTranslationProgress(');
    const ctx={};vm.runInNewContext(source.slice(start,source.indexOf('function mountCollectionTranslation(')),ctx);
    let shown=0,cleared=0,closed=false;
    const button={},messages=[],notice={find:()=>({text:value=>messages.push(value)}),stop(){}};
    const toastr={info:value=>{shown++;messages.push(value);return notice;},clear:value=>{assert.equal(value,notice);cleared++;}};
    const progress=ctx.createCollectionTranslationProgress({querySelector:()=>button},null,()=>closed,(_,value)=>value,toastr);
    assert.equal(shown,0);
    progress.next();progress.next();progress.next();
    assert.equal(shown,1);assert.deepEqual(messages,['Translation request 1…','Translation request 2…','Translation request 3…']);
    assert.equal(button.textContent,'Translating… (3)');
    closed=true;progress.next();progress.finish();progress.finish();
    assert.equal(messages.length,3);assert.equal(cleared,1);
});
