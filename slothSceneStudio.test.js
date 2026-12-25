// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {getSlothCompressionInstructions} from './nexusSceneCompression.js';
import {renderPromptBlocks} from './promptBlockOrder.js';

const source=readFileSync(new URL('./nexusCollectionAI.js',import.meta.url),'utf8');
function draft(name,send){
    const begin=source.indexOf('export async function '+name+'(');
    assert.ok(begin>=0);
    const end=source.indexOf('\n}',begin);
    assert.ok(end>begin);
    return vm.runInNewContext('('+source.slice(begin+7,end+2)+')',{
        renderPromptBlocks,workshopLanguage:()=> 'Use the configured language.',
        requester:()=>send, validateStoredSplitDraft:(_,answer)=>answer
    });
}

test('compression keeps structure, priorities and actual targets with custom instructions',()=>{
    for(const amount of [35,55,75]){
        const args=['A'.repeat(1000),amount,['relationships'],'retain promise'];
        const original=getSlothCompressionInstructions(...args);
        assert.deepEqual(original,getSlothCompressionInstructions(...args,''));
        const custom=getSlothCompressionInstructions(...args,'USER {{keep_percent}} {{target_chars}}');
        assert.equal(custom.target,original.target);
        assert.ok(custom.instructions.includes('USER '+amount+' '+original.target));
        assert.match(custom.instructions,/retain promise/);
        assert.match(custom.instructions,/JSON/);
        assert.doesNotMatch(custom.instructions,/Combine related facts/);
    }
});
test('manual and causal merge preview match each request without sending preview data',async()=>{
    const candidate={plan:{sourceEntries:[{uid:1,content:'First'},{uid:2,content:'Second'}]},evidence:['First'],reason:'One event'};
    for(const direct of [true,false]){
        let calls=[];
        const merge=draft('composeSlothMergedScene',async prompt=>{calls.push(prompt);throw Error('sent');});
        const options={candidate,direct,writing:'USER {{scene_count}}'};
        const preview=await merge({...options,previewOnly:true});
        assert.equal(calls.length,0);
        assert.match(preview,/USER 2/);
        for(const token of ['First','Second','keywords','Timeline','Result'])assert.ok(preview.includes(token));
        if(!direct)assert.match(preview,/possible/);
        assert.doesNotMatch(preview,/Silently pool/);
        await assert.rejects(merge(options),/sent/);
        assert.deepEqual(calls,[preview]);
        assert.match(await merge({candidate,direct,previewOnly:true}),/Silently pool/);
    }
});
test('split keeps evidence constraints and does not persist the one-run instruction',async()=>{
    const calls=[];
    const split=draft('suggestStoredSlothSceneSplit',async p=>calls.push(p));
    const options={plan:{sourceContent:'Exact text',sourceTitle:'Past'},writing:'USER {{scene_count}}'};
    const preview=await split({...options,previewOnly:true});
    assert.equal(calls.length,0);
    for(const token of ['Exact text','USER 1','evidence','parts','complete'])assert.ok(preview.includes(token));
    await split(options);
    assert.deepEqual(calls,[preview]);
    assert.doesNotMatch(await split({plan:options.plan,previewOnly:true}),/USER 1/);
});

test('studio side library reads saved and shared templates without a current chat or slot bindings',()=>{
    const code=readFileSync(new URL('./slothSettingsDialogs.js',import.meta.url),'utf8');
    const begin=code.indexOf('function mountSlothSidePromptSettings(');
    assert.ok(begin>=0);
    const mount=vm.runInNewContext('('+code.slice(begin,code.indexOf('\n}',begin)+2)+')',{
        mountPromptLibrary:options=>options,
        getSlothSidePresets:()=>['diary','quotes','saved','shared','npc-placeholder'].map(id=>({id,name:id,text:id})),
        SLOTH_NPC_RECORDS_ID:'npc-placeholder',SLOTH_NPC_DIRECTORY_ID:'directory',
        SLOTH_DIARY_ID:'diary',SLOTH_QUOTES_ID:'quotes',t:value=>value,
    });
    const settings={moduleSettings:{slothSideSlots:{character:['saved']}}};
    const options=mount({studioConfig:{side:true}},settings);
    assert.deepEqual(Array.from(options.records,item=>item.id),['diary','quotes','saved','shared']);
    assert.equal(options.card,undefined);
    assert.deepEqual(settings.moduleSettings.slothSideSlots.character,['saved']);
});

test('summary manager can open independently and keeps earlier instructions alongside named presets',()=>{
    const code=readFileSync(new URL('./slothSettingsDialogs.js',import.meta.url),'utf8');
    const begin=code.indexOf('function mountSlothCollectionPrompts(');
    assert.ok(begin>=0);
    let library;
    const mount=vm.runInNewContext('('+code.slice(begin,code.indexOf('\n}',begin)+2)+')',{
        mountPromptLibrary:options=>{library=options;},
        getActiveSlothSummaryPreset:s=>s.moduleSettings.slothSummaryPresetId?{id:'custom'}:{id:'previous',text:'older'},
        getSlothSummaryPresets:()=>[{id:'custom',text:'my summary'}],
        SLOTH_BUILTIN_SUMMARY_PRESETS:[{id:'builtin',name:'Default'}],t:value=>value,
    });
    mount({},{moduleSettings:{slothSummaryPresetId:'custom',slothCollectionPrompt:'older'}});
    assert.deepEqual(Array.from(library.records,item=>item.id),['builtin','custom','previous']);
    assert.equal(library.appliedId,'custom');
});

test('expanded summary uses the collection response schema without an AI request',async()=>{
    const start=source.indexOf('export async function composeWholeSlothCollection(');
    const compose=vm.runInNewContext('('+source.slice(start+7,source.indexOf('\n}',start)+2)+')',{
        isSlothRecallScene:()=>false,getActiveSlothSummaryPreset:s=>s.moduleSettings.slothSummaryPresets[0],
        DEFAULT_SLOTH_COLLECTION_PROMPTS:{plan:'Classify'},compact:JSON.stringify,
        SCENE_KEYWORD_GUIDANCE:'Keywords',wholeSlothNexusGuidance:()=> 'Nexus',renderPromptBlocks
    });
    const module=readFileSync(new URL('./slothPromptExpansion.js',import.meta.url),'utf8');
    const i=module.indexOf('async function previewSlothWriting(');
    const preview=vm.runInNewContext('('+module.slice(i,module.indexOf('\n}',i)+2)+')',{composeWholeSlothCollection:compose});
    for(const boundedWriting of [true,false]){
        const result=await preview('summary',{boundedWriting},'DRAFT','','',{moduleSettings:{}});
        const schema=JSON.parse(result.format);
        assert.equal(schema.events.length,2);
        assert.equal(schema.events[1].complete,false);
        assert.equal(schema.edits[0].uid,7);
        assert.equal(schema.edits[1].action,'create');
        assert.equal(schema.edits[1].kind,'lt');
        assert.match(result.full,/DRAFT/);
        assert.match(result.full,/Message 1/);
    }
});

test('expanded side preview preserves macros, uses draft format and adds keyword wrapper only when needed',()=>{
    const source=readFileSync(new URL('./sidePrompts.js',import.meta.url),'utf8');
    const start=source.indexOf('function previewSlothSidePrompt(');
    const end=source.indexOf('\n}',source.indexOf('function buildPrompt(',start));
    const preview=vm.runInNewContext(source.slice(start,end+2)+';previewSlothSidePrompt',{
        renderPromptBlocks,extension_settings:{sloth_mb:{moduleSettings:{useRegex:true}}},
        translate:x=>x,appendSidePromptAdditionalContext:()=>{}
    });
    const plain=preview('DRAFT {{char}}','MY FORMAT',false);
    assert.match(plain,/DRAFT \{\{char\}\}/);
    assert.match(plain,/MY FORMAT/);
    assert.doesNotMatch(plain,/"keywords"/);
    assert.match(preview('DRAFT','MY FORMAT',true),/"keywords"/);
    assert.doesNotMatch(preview('DRAFT','',false),/RESPONSE FORMAT/);
});
