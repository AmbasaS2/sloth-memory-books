// SPDX-License-Identifier: AGPL-3.0-only
import {extension_settings} from '../../../extensions.js';
import {getCurrentLocale} from '../../../i18n.js';
import {getSlothCompressionInstructions} from './nexusSceneCompression.js';
import {composeWholeSlothCollection,composeSlothMergedScene,suggestStoredSlothSceneSplit} from './nexusCollectionAI.js';
import {previewSlothSidePrompt} from './sidePrompts.js';

// The preview is rendered only on demand and never reads the active conversation.
export async function previewSlothWriting(kind,record,text,format,keyword,settings){
    const writing=record.builtin?'':text.trim();
    const json=data=>JSON.stringify(data,null,2);
    if(kind==='side')return {full:previewSlothSidePrompt(text,format,keyword),format};
    if(kind==='summary'){
        const draft={...record,id:record.builtin?record.id:'preview-summary',text};
        const previewSettings={moduleSettings:{...settings.moduleSettings,slothSummaryPresets:[draft],slothSummaryPresetId:draft.id}};
        const full=await composeWholeSlothCollection({previewOnly:true,settings:previewSettings,
            messages:[1,2,3].map(id=>({id,name:'{{Speaker}}',mes:'{{Message '+id+'}}',is_user:id===2})),
            characterContext:'{{Character}}',memory:{entries:{}},nexus:{entries:{7:{uid:7,comment:'Core Memory',content:'{{Known fact}}',key:[]}}}});
        const schema=full.match(/Schema: (\{"events":\[.*?\],"edits":\[\]\})\./);
        if(!schema)throw Error('Missing summary schema');
        const example=JSON.parse(schema[1]);
        example.edits.push({uid:7,content:'Complete revised body'},
            {action:'create',kind:'lt',title:'New subject',content:'Complete new body',keywords:['recall cue']});
        return {full,format:json(example)};
    }
    if(kind==='compress'){
        const sample='{{Scene}} '.repeat(100);
        const data=getSlothCompressionInstructions(sample,55,['voice','relationships','recall'],'',writing);
        return {full:data.instructions+'\n\nSaved Scene:\n{{Scene}}',format:json({scene:'…'})};
    }
    if(kind==='merge'){
        const candidate={plan:{sourceEntries:[1,2].map(uid=>({uid,comment:'{{Title '+uid+'}}',content:'{{Scene '+uid+'}}',key:[]}))},reason:'{{Reason}}',evidence:['{{Evidence}}']};
        const [manual,auto]=await Promise.all([true,false].map(direct=>composeSlothMergedScene({candidate,direct,settings,writing,previewOnly:true})));
        const content='**Timeline**: …\n\n**Scene**\n…\n\n**Result**\n…';
        const data={title:'…',content,keywords:['…']};
        return {manual,auto,manualFormat:json(data),autoFormat:json({possible:true,...data}),rejected:json({possible:false})};
    }
    const full=await suggestStoredSlothSceneSplit({plan:{sourceTitle:'{{Title}}',sourceContent:'{{Scene}}'},writing,previewOnly:true});
    const part=n=>({title:'{{Title '+n+'}}',complete:true,reason:'…',evidence:'{{Quote '+n+'}}',content:'**Timeline**: …\n\n**Scene**\n…\n\n**Result**\n…',keywords:['…']});
    return {full,format:json({parts:[part(1),part(2)]}),rejected:json({parts:[]})};
}

export function mountSlothPromptExpansion(area,{kind,record,format,keyword,initial}){
    const ko=/^ko/i.test(getCurrentLocale());
    const tr=(a,b)=>ko?a:b;
    const doc=area.ownerDocument,wrap=area.parentElement;
    const create=(tag,text,cls)=>{
        const element=doc.createElement(tag);
        if(cls)element.className=cls;
        if(text)element.textContent=text;
        return element;
    };
    const tabs=create('div','','mbx-tabs');
    const notice=create('small','','mbx-note');
    const extra=create('div','','mbx-tools');
    const response=create('textarea','','text_pole');
    const full=create('textarea','','text_pole');
    const side=kind==='side';
    const names=[tr('작성 지침','Instructions'),tr('응답 형식','Response format'),tr('전체 프롬프트','Full prompt')];
    const fields=[area,response,full];
    response.readOnly=!side||area.readOnly;response.value=format||'';
    response.placeholder=tr('원하는 응답 형식을 입력하세요. 비워 두어도 됩니다.','Optional response format');
    full.readOnly=true;
    fields.forEach((field,i)=>{
        field.setAttribute('aria-label',names[i]);field.spellcheck=false;field.rows=14;
        field.classList.add('mbx-field');
    });
    const style=create('style',`
.sloth_mb-prompt-expanded .mbx-tabs,.sloth_mb-prompt-expanded .mbx-tools{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px}
.sloth_mb-prompt-expanded .mbx-tabs button{flex:1 1 auto;color:inherit;font:inherit;cursor:pointer;padding:7px 2px;background:none;border:none;border-bottom:2px solid transparent;opacity:.72}
.sloth_mb-prompt-expanded .mbx-tabs button[aria-pressed=true]{font-weight:600;opacity:1;border-bottom-color:currentColor}
.sloth_mb-prompt-expanded .mbx-tools button{margin:0;width:auto;font-size:.9em}
.sloth_mb-prompt-expanded .mbx-note{display:block;text-align:start;line-height:1.45;margin:4px 0 8px;white-space:pre-wrap;overflow-wrap:anywhere}
.sloth_mb-prompt-expanded textarea.mbx-field.text_pole{height:clamp(160px,48dvh,590px)!important;max-height:55dvh;min-height:0;width:100%;overflow:auto;resize:vertical;box-sizing:border-box;line-height:1.5;white-space:pre-wrap}
.sloth_mb-prompt-expanded .mbx-field[hidden],.sloth_mb-prompt-expanded .mbx-tools[hidden],.sloth_mb-prompt-expanded .mbx-note:empty{display:none!important}
@media(max-width:430px){.sloth_mb-prompt-expanded .mbx-tabs button{font-size:.89em}.sloth_mb-prompt-expanded .mbx-tabs{gap:2px}}
`);
    area.before(style,tabs,notice,extra);area.after(response,full);
    const tokens=kind==='compress'?['{{keep_percent}}','{{target_chars}}']:['merge','split'].includes(kind)?['{{scene_count}}']:[];
    for(const token of tokens){
        const button=create('button',token,'menu_button');
        button.type='button';button.disabled=area.readOnly;
        button.onclick=()=>{area.setRangeText(token,area.selectionStart,area.selectionEnd,'end');area.focus();};
        extra.append(button);
    }
    let revision=0,cache=null;
    const buttons=names.map((label,i)=>{
        const button=create('button',label);button.type='button';
        button.onclick=()=>show(i);tabs.append(button);return button;
    });
    async function show(index){
        const turn=++revision;
        fields.forEach((field,i)=>{field.hidden=index!==i;buttons[i].setAttribute('aria-pressed',String(index===i));});
        extra.hidden=index!==0||!tokens.length;
        const locked=tr('읽기 전용','Read only');
        notice.textContent='';
        if(index===0){
            if(tokens.length)notice.textContent=kind==='compress'?tr('유지 비율(숫자) · 목표 글자 수','Percent to keep · Target characters'):tr('이번 요청의 원본 Scene 수','Number of source Scenes');
            return;
        }
        if(index===1&&side){
            notice.textContent=area.readOnly?tr('기본·공유 프롬프트는 복사 후 수정할 수 있어요.','Copy this preset to edit it.'):tr('선택 사항 · 적용 후 원래 편집기에서 저장하세요.','Optional · Apply, then save in the editor.');
            if(keyword)notice.textContent+='\n'+tr('키워드 호출 시 자동으로 감싸는 형식','Automatic keyword wrapper')+'  {"content":"…","keywords":["…"]}';
            return;
        }
        const out=fields[index];
        out.value='';
        try{
            if(!cache||cache.text!==area.value||cache.format!==response.value){
                cache={text:area.value,format:response.value,result:previewSlothWriting(kind,record,area.value,response.value,keyword,extension_settings.sloth_mb)};
            }
            const data=await cache.result;
            if(turn!==revision)return;
            const example=tr('예시 입력 · 실제 대화와 API를 사용하지 않습니다.','Sample input · No live chat or API request.');
            const manual=tr('직접 선택','Manual'),auto=tr('자동 탐색','Automatic');
            if(index===2){
                notice.textContent=example+(kind==='summary'?tr(' 수집 범위와 설정에 따라 기존 기억, 미완료 사건, 일회성 지침 등이 달라집니다.','Earlier memories, open events and one-time instructions depend on the source range and settings.'):kind==='compress'?tr(' 1,000자 기준 55% 유지.',' 55% of 1,000 characters.'):'');
                out.value=kind==='merge'?manual+'\n'+data.manual+'\n\n'+auto+'\n'+data.auto:data.full;
            }else{
                notice.textContent=locked+' · '+({
                    summary:tr('segments는 원문 메시지 번호 범위입니다(양 끝 포함). 미완료 사건은 결과를 생략합니다. edits는 변경이 없으면 []입니다. 수정은 기존 uid와 본문 전체, 생성은 create와 사용 가능한 kind(core, continuity, lt)를 사용합니다.','segments uses inclusive message IDs. Open events omit the outcome. Use [] for no edits, an existing uid and full content for updates, or create with an available kind (core, continuity, lt).'),
                    compress:tr('제목과 결과를 제외한 Scene 본문만 반환합니다.','Only the Scene body, without title or result.'),
                    merge:tr('자동 탐색은 병합 가능 여부도 반환합니다.','Automatic discovery also reports feasibility.'),
                    split:tr('독립된 사건 2~16개를 반환합니다. 분할할 수 없으면 빈 배열입니다.','Return 2–16 events, or an empty array if unsplittable.')
                })[kind];
                out.value=kind==='merge'?manual+'\n'+data.manualFormat+'\n\n'+auto+'\n'+data.autoFormat+'\n\n'+tr('병합 불가','Cannot merge')+'\n'+data.rejected:
                    kind==='split'?data.format+'\n\n'+tr('분할 불가','Cannot split')+'\n'+data.rejected:data.format;
            }
            out.scrollTop=0;
        }catch{
            if(turn===revision){cache=null;notice.textContent=tr('미리보기를 불러오지 못했어요. 작성 내용은 유지됩니다.','Preview unavailable. Your edits are preserved.');}
        }
    }
    show(initial);
    return response;
}
