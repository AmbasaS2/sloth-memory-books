// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as summary from './slothSummaryPrompts.js';

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const dialogs=read('slothSettingsDialogs.js');
const mount=dialogs.slice(dialogs.indexOf('function mountSlothCollectionPrompts('),dialogs.indexOf('export function mountSlothSidePromptSettings'));
const writes=read('slothPromptWrites.js').replace(/^import .*$/m,'').replaceAll('export ','');
const original={id:'alpha',name:'Example',text:'Sample'};
function editors(){
    let sequence=0,count=0,stored,fail=false;
    const settings={moduleSettings:{slothSummaryPresets:[{...original}],slothSummaryPresetId:original.id}};
    const listeners=new Set();
    const context=vm.createContext({...summary,randomId:()=>String(++sequence),t:v=>v,
        event_types:{SETTINGS_UPDATED:'saved'},eventSource:{
            on:(key,fn)=>listeners.add(fn),removeListener:(key,fn)=>listeners.delete(fn)
        },
        saveSettings:async()=>{
            count++;await Promise.resolve();
            if(fail)return;
            stored=JSON.parse(JSON.stringify(settings.moduleSettings));
            for(const fn of listeners)fn();
        },
        mountPromptLibrary:config=>{context.config=config;}
    });
    vm.runInContext(writes+mount,context);
    const open=()=>{context.mountSlothCollectionPrompts({},settings);return context.config;};
    return {open,settings,stored:()=>stored,count:()=>count,fail:value=>{fail=value;},listeners,
        check:context.checkPromptRevision,queue:context.queuePromptWrite};
}
test('two summary editors preserve independent additions, edits, activation and deletions',async()=>{
    const h=editors(),a=h.open(),b=h.open();
    const id=await b.save({name:'New',text:'Extra'},true);
    await a.save({...original,text:'Changed'},true);
    assert.deepEqual(h.stored().slothSummaryPresets,[{...original,text:'Changed'},{id,name:'New',text:'Extra'}]);
    const c=h.open();
    await b.save({id,name:'Renamed',text:'Extra'},false);
    assert.equal(h.stored().slothSummaryPresetId,original.id);
    await c.remove(original.id);
    assert.deepEqual(h.stored().slothSummaryPresets,[{id,name:'Renamed',text:'Extra'}]);
    await a.save({name:'Copy',text:'Extra'},true);
    assert.equal(h.stored().slothSummaryPresets.length,2);
    assert.ok(!h.open().records.some(row=>row.id===original.id));
    assert.equal(h.listeners.size,0);
});
test('stale writes and stale deletes conflict by ID, including side format changes',()=>{
    const {check}=editors();
    for(const changed of [[],[{...original,text:'Different'}],[{...original,responseFormat:'Structured'}]]){
        for(const draft of [undefined,original])assert.throws(()=>check(changed,original,draft),{code:'PROMPT_CHANGED'});
    }
    assert.doesNotThrow(()=>check([original],original,{...original,name:'Rename'}));
});
test('unconfirmed host saves roll back, no-op writes skip, queued saves recover',async()=>{
    const h=editors(),a=h.open();
    await a.save(original,true);
    assert.equal(h.count(),0);
    h.fail(true);
    await assert.rejects(a.remove(original.id));
    assert.deepEqual(h.settings.moduleSettings.slothSummaryPresets,[original]);
    assert.equal(h.settings.moduleSettings.slothSummaryPresetId,original.id);
    assert.equal(h.listeners.size,0);
    h.fail(false);
    await Promise.all(['B','C'].map(name=>h.queue(()=>a.save({name,text:name},true))));
    assert.deepEqual(h.stored().slothSummaryPresets.map(p=>p.name),['Example','B','C']);
    assert.equal(h.stored().slothSummaryPresetId,'2');
});

test('activating each default never serializes a built-in or overwrites a custom prompt',async()=>{
    const h=editors(),a=h.open();
    for(const preset of summary.SLOTH_BUILTIN_SUMMARY_PRESETS){
        await a.save(preset,true);
        assert.equal(h.stored().slothSummaryPresetId,preset.id);
        assert.deepEqual(h.stored().slothSummaryPresets,[original]);
    }
});
