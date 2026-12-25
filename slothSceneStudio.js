import {mountPromptLibrary,mountSlothCollectionPrompts,mountSlothSidePromptSettings} from './slothSettingsDialogs.js';
import {extension_settings} from '../../../extensions.js';
import {getCurrentLocale} from '../../../i18n.js';
import {saveSettings} from '../../../../script.js';
import {getSlothCompressionInstructions} from './nexusSceneCompression.js';
import {composeSlothMergedScene,suggestStoredSlothSceneSplit} from './nexusCollectionAI.js';
// SPDX-License-Identifier: AGPL-3.0-only
// Only the settings buttons are mounted eagerly. No chat reads or background jobs.
export function sceneStudio(){
    const ko=/^ko/i.test(getCurrentLocale());
    const tr=(a,b)=>ko?a:b;
    const labels={summary:tr('요약','Summary'),side:tr('사이드','Side'),compress:tr('압축','Compress'),merge:tr('병합','Merge'),split:tr('분할','Split')};
    const title=tr('프롬프트 관리','Prompt manager'),advanced=tr('고급 설정','Advanced settings');
    const el=(tag,text,cls='')=>{
        const node=document.createElement(tag);
        if(cls)node.className=cls;
        if(text!==undefined)node.textContent=text;
        return node;
    };
    function btn(text,action,cls='menu_button'){
        const b=el('button',text,cls);b.type='button';b.addEventListener('click',action);return b;
    }
    const line=()=>el('div',undefined,'mbs-line');
    const builtins={"compress":"Rewrite the saved Scene in its language as a shorter record of what mattered to the characters and future roleplay. Select by importance, not sentence by sentence.\nCombine related facts in chronological past-tense prose. Keep meaningful paragraph breaks between distinct stages; do not force extra paragraphs.","merge":"Silently pool facts by moment across records. Write a concise new account from that chronology, not a sequence of source summaries. Never copy a setup paragraph. Fold shared setting, repeated actions and feelings into the turning point they explain. Skip incidental scenery.\nKeep every distinct consequential action, choice, telling quote with its speaker, emotional or relationship change, promise, secret, knowledge gap and outcome, even if mentioned only once. Fidelity comes before brevity.\nUse each heading once. Timeline gives dates. Scene tells how events unfolded in self-contained paragraphs separated by blank lines at meaningful shifts. Put each fact where it belongs: a promise in Scene, whether it was kept in Result. Do not repeat the ending. Keep keywords outside content.","split":"Do not split merely because date, location, dialogue, or tone changes. Each part must be a distinct completed event with its own supported result."}; 
    const defaultName=tr('기본 프롬프트','Default prompt');
    const settings=()=>extension_settings.sloth_mb.moduleSettings;
    function presets(kind){
        const data=settings().sceneWriting?.[kind];
        const list=[{id:'',name:defaultName,text:builtins[kind]},...(data?.items||[])];
        return {list,active:list.find(p=>p.id===data?.active)||list[0]};
    }
    function choice(kind,id){
        const {list,active}=presets(kind);
        return list.find(p=>p.id===id)||active;
    }
    function fill(node,kind,id){
        const {list,active}=presets(kind);
        node.replaceChildren(...list.map(p=>new Option(p.name+(p===active?' ✓':''),p.id)));
        node.value=choice(kind,id).id;
    }
    function shell(host,heading){
        const dlg=el('dialog',undefined,'mbs-dialog');
        dlg.setAttribute('aria-label',heading);
        const style=el('style',`
dialog.mbs-dialog{position:fixed;inset:0;margin:auto;padding:0;width:min(94vw,500px);height:fit-content;max-width:94vw;max-height:88dvh;box-sizing:border-box;background:var(--SmartThemeBlurTintColor,#252525);color:var(--SmartThemeBodyColor,inherit);border:1px solid var(--SmartThemeBorderColor,#888);border-radius:14px;box-shadow:0 12px 46px #0004;backdrop-filter:blur(24px);text-align:start;overflow:hidden}
dialog.mbs-dialog[open]{display:flex;flex-direction:column}
.mbs-dialog::backdrop{background:#0005}
.mbs-dialog .mbs-line{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.mbs-dialog>.mbs-line{padding:10px 14px;flex-shrink:0}
.mbs-dialog>.mbs-line:first-of-type,.mbs-dialog>.mbs-line:last-child{justify-content:space-between}
.mbs-dialog .mbs-body{flex:0 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;padding:12px 16px;overflow-wrap:anywhere}
.mbs-dialog .mbs-tabs{border-bottom:1px solid var(--SmartThemeBorderColor,#8886);display:flex;padding:0 10px;gap:4px;flex-wrap:wrap}
.mbs-dialog button.mbs-tab,.mbs-dialog button.mbs-plain{color:inherit;background:none;border:none;cursor:pointer;font:inherit;padding:7px 4px;min-height:34px}
.mbs-dialog button.mbs-tab{border-bottom:2px solid transparent;opacity:.72;flex:1;white-space:nowrap}
.mbs-dialog button.mbs-tab[aria-pressed=true]{font-weight:700;border-color:currentColor;opacity:1}
.mbs-dialog .mbs-body>.mbs-line{margin:8px 0}
.mbs-dialog>.mbs-line:empty,.mbs-dialog .mbs-body>small:empty{display:none}
.mbs-dialog .sloth_mb-prompt-library{margin-block:0;min-width:0;grid-template-columns:minmax(0,1fr)}
.mbs-dialog .sloth_mb-prompt-library textarea.text_pole{height:auto;min-height:0;max-height:42dvh;resize:vertical}
.mbs-dialog .sloth_mb-prompt-library .sloth_mb-prompt-icon.menu_button{display:inline-flex;flex:0 0 max(24px,1.75em);align-items:center;justify-content:center;width:max(24px,1.75em);min-width:24px;min-height:24px;height:max(24px,1.75em);padding:2px;font-size:.9em;margin:0;box-sizing:border-box;white-space:nowrap}
.mbs-dialog .sloth_mb-prompt-library .sloth_mb-prompt-selection select{width:0;flex:1 1 0;min-width:0}
.mbs-dialog .sloth_mb-prompt-library .sloth_mb-prompt-status:empty{display:none}
.mbs-dialog .mbs-tabs{flex-shrink:0}
.mbs-dialog .mbs-alert{flex-shrink:0}
.mbs-dialog .mbs-body>details>pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}
.mbs-dialog .mbs-line>.menu_button{width:auto;margin:0;max-width:100%;min-height:34px}
.mbs-dialog .mbs-line>select{flex:1;min-width:0;margin:0}
.mbs-dialog .mbs-alert{padding:14px;text-align:center;border-top:1px solid currentColor}
.mbs-dialog .mbs-alert .mbs-line{justify-content:center;margin-top:8px}
.mbs-dialog .mbs-mask{display:none!important}
.mbs-dialog .mbs-body>#sloth_mb-sloth-advanced{margin:0;border:0;padding:0}
.mbs-dialog #sloth_mb-sloth-advanced>summary,.mbs-dialog .sloth_mb-sloth-advanced-group>summary{display:none!important}
.mbs-dialog .mbs-body:focus{outline:none}
@media(max-width:480px){dialog.mbs-dialog{max-height:89dvh}.mbs-dialog button.mbs-tab{padding:7px 3px;font-size:.90em}.mbs-dialog .mbs-body{padding:10px}.mbs-dialog>.mbs-line{padding:8px 10px}}
`);
        const top=line(),tabs=el('div',undefined,'mbs-tabs'),body=el('div',undefined,'mbs-body'),foot=line();
        const x=btn('×',()=>view.close(),'mbs-plain');
        x.setAttribute('aria-label',tr('닫기','Close'));x.style.fontSize='1.4em';
        top.append(el('strong',heading),x);
        body.tabIndex=-1;
        dlg.append(style,top,tabs,body,foot);
        host.append(dlg);
        const view={dlg,tabs,body,foot,close:()=>dlg.close(),show(){dlg.showModal();body.focus();}};
        dlg.addEventListener('cancel',e=>{e.preventDefault();view.close();});
        dlg.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'&&e.target.tagName==='INPUT'&&!e.isComposing)e.preventDefault();});
        dlg.addEventListener('close',()=>dlg.remove(),{once:true});
        return view;
    }
    function tabs(view,items,select){
        const entries=Object.entries(items).map(([key,name])=>{
            const button=btn(name,()=>select(key),'mbs-tab');view.tabs.append(button);return {key,button};
        });
        return current=>{for(const {key,button} of entries)button.setAttribute('aria-pressed',String(current===key));view.body.scrollTop=0;};
    }
    function openAdvanced(node){
        const parent=node.parentElement,marker=document.createComment('advanced');
        node.before(marker);
        const v=shell(parent,advanced);
        const groups=['ai','chat','mini'].map(key=>node.querySelector('#sloth_mb-sloth-advanced-'+key));
        const debug=node.querySelector('[data-sloth-debug]');
        const pages={ai:tr('AI 설정','AI'),chat:tr('기억 관리','Memory'),mini:tr('표시 및 알림','Display')};
        if(debug)pages.debug=tr('디버그','Debug');
        const old=groups.map(g=>g?.open);
        const paint=tabs(v,pages,display);
        function display(key){
            paint(key);
            groups.forEach((g,i)=>{if(g){g.classList.toggle('mbs-mask',i!==Object.keys(pages).indexOf(key));g.open=i===Object.keys(pages).indexOf(key);}});
            debug?.classList.toggle('mbs-mask',key!=='debug');
        }
        v.body.append(node);
        node.style.removeProperty('display');node.open=true;
        v.foot.remove();
        v.dlg.addEventListener('close',()=>{
            groups.forEach((g,i)=>{if(g){g.open=old[i];g.classList.remove('mbs-mask');}});
            debug?.classList.remove('mbs-mask');
            node.open=false;node.style.setProperty('display','none','important');marker.replaceWith(node);
        });
        display('ai');v.show();
    }
    function install(root,summaryMount,settingsObject){
        const node=root.querySelector('#sloth_mb-sloth-advanced');
        if(!node||node.dataset.studioMounted)return;
        node.dataset.studioMounted='1';
        const open=key=>editor(node.parentElement,key,root);
        const bar=line();
        bar.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin:8px 0';
        bar.append(btn(title,()=>open('summary')),btn(advanced,()=>openAdvanced(node)));
        for(const b of bar.children)b.style.cssText='flex:1;margin:0;width:auto;white-space:nowrap';
        const compact=el('style',`
#sloth_mb-sloth-collection-settings [data-sloth_mb-prompt-library-slot="summary"] :is(.sloth_mb-prompt-tools,textarea,[data-prompt-action="copy"],[data-prompt-action="rename"]){display:none!important}
#sloth_mb-sloth-collection-settings [data-sloth_mb-prompt-library-slot="summary"] .sloth_mb-prompt-selection{display:flex;align-items:center;gap:6px}
#sloth_mb-sloth-collection-settings [data-sloth_mb-prompt-library-slot="summary"] select{flex:1;min-width:0}
#sloth_mb-sloth-collection-settings .mbs-quick{display:inline-flex}
.mbs-dialog .mbs-quick{display:none!important}
`);
        node.before(compact,bar);node.style.setProperty('display','none','important');
        for(const key of ['summary','side']){
            const slot=root.querySelector('[data-sloth_mb-prompt-library-slot="'+key+'"]');
            if(!slot)continue;
            slot.studioOpen=()=>open(key);
            if(key==='summary')slot.studioQuick=()=>quick(slot,key);
            const controls=key==='side'?slot.parentElement.querySelector('.sloth_mb-side-controls'):slot.querySelector('.sloth_mb-prompt-selection');
            if(controls&&!controls.querySelector('.mbs-quick'))controls.append(quick(slot,key));
        }
    }
    function quick(slot,key){
        const b=btn('',()=>slot.studioOpen?.(),'menu_button sloth_mb-prompt-icon mbs-quick');
        b.title=labels[key]+' · '+title;b.setAttribute('aria-label',b.title);
        const icon=el('i',undefined,'fa-solid fa-pen-to-square');icon.setAttribute('aria-hidden','true');b.append(icon);
        return b;
    }
    function mountScene(target,key,initial,oneRun){
        const {list,active}=presets(key);
        const idOf=id=>id||'@default';
        const records=list.map(item=>({...item,id:idOf(item.id),builtin:!item.id}));
        const persist=async(items,id)=>{
            const prefs=settings(),previous=prefs.sceneWriting;
            prefs.sceneWriting={...previous,[key]:{items,active:id}};
            try{await saveSettings();}catch(error){prefs.sceneWriting=previous;throw error;}
        };
        target.studioConfig={
            suffix:'studio-'+key,scene:key,oneRun,initial:idOf(choice(key,initial).id),
            download(record){
                const data={format:'sloth-scene-writing-v1',kind:key,name:record.name,text:record.text};
                const a=el('a');a.download='sloth-'+key+'.json';
                a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
                document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
            },
            expand(area,readonly){mountPreview(area,readonly,key);}
        };
        mountPromptLibrary({target,title:labels[key]+tr(' 프롬프트',' prompt'),records,
            appliedId:idOf(active.id),format:'sloth-scene-writing-v1',
            async save(draft,activate){
                const id=draft.id||'user-'+crypto.getRandomValues(new Uint32Array(4)).join('-');
                const {list,active}=presets(key);
                const items=list.slice(1);
                if(id!=='@default'){
                    const next={id,name:draft.name,text:draft.text};
                    const pos=items.findIndex(p=>p.id===id);
                    if(pos<0)items.push(next);else items[pos]=next;
                }
                await persist(items,activate&&!oneRun?(id==='@default'?'':id):active.id);
                return id;
            },
            async remove(id){
                const {list,active}=presets(key);
                await persist(list.slice(1).filter(p=>p.id!==id),active.id===id?'':active.id);
            }
        });
    }
    function mountPreview(area,readonly,key){
            const vars=el('details'),preview=el('details'),pre=el('pre');
            vars.append(el('summary',tr('사용 가능한 변수와 자동 입력 항목','Variables and automatic inputs')),el('small',{
                compress:tr('Scene 본문 · 목표 분량 · 보존 요소 · 이번 작업 추가 지침','Scene body, length, priorities and one-time details'),
                merge:tr('선택한 Scene 전체 · 제목 · 키워드 · 자동 탐색 시 판단 근거','Selected Scenes, titles, keywords and automatic discovery evidence'),
                split:tr('선택한 Scene 제목과 본문 · 분할 근거 및 출력 규칙','Saved title and body, evidence and output rules')
            }[key]));
            const variables=line();
            for(const token of (key==='compress'?['{{keep_percent}}','{{target_chars}}']:['{{scene_count}}'])){
                const insert=btn(token,()=>{
                    area.setRangeText(token,area.selectionStart,area.selectionEnd,'end');
                    area.dispatchEvent(new Event('input',{bubbles:true}));area.focus();preview.open=false;
                });
                insert.disabled=readonly;variables.append(insert);
            }
            vars.append(variables,el('small',key==='compress'?tr('유지 비율(숫자) · 목표 글자 수','Percent to keep · Target characters'):tr('이번 요청에 포함된 Scene 수','Number of source Scenes')));
            preview.append(el('summary',tr('전체 프롬프트 미리보기','Full prompt preview')),el('small',key==='compress'?tr('예시 원문 1,000자 · 55% 유지 · AI 호출 없음','Sample 1,000 characters · 55% · No AI calls'):tr('예시 원문 기준 · AI 호출 없음','Example data only · No AI calls')),pre);
            preview.ontoggle=async()=>{
                if(!preview.open)return;
                const writing=readonly?'':area.value.trim();
                const sample='{{Scene}}';
                try{
                    if(key==='compress'){
                        const sampleText='{{Scene}} '.repeat(100);
                        pre.textContent=getSlothCompressionInstructions(sampleText,55,['voice','relationships','recall'],'',writing).instructions+'\n\nSaved Scene:\n'+sample;
                    }else if(key==='merge'){
                        const candidate={plan:{sourceEntries:[1,2].map(uid=>({uid,comment:'{{Title '+uid+'}}',content:'{{Scene '+uid+'}}',key:[]}))},reason:'{{Reason}}',evidence:['{{Evidence}}']};
                        const examples=await Promise.all([true,false].map(direct=>composeSlothMergedScene({candidate,direct,settings:extension_settings.sloth_mb,writing,previewOnly:true})));
                        pre.textContent=tr('직접 선택','Manual')+'\n'+examples[0]+'\n\n'+tr('자동 탐색','Automatic')+'\n'+examples[1];
                    }else pre.textContent=await suggestStoredSlothSceneSplit({plan:{sourceTitle:'{{Title}}',sourceContent:sample},writing,previewOnly:true});
                }catch{pre.textContent=tr('미리보기를 만들 수 없습니다.','Preview unavailable.');}
            };
            pre.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;font:inherit';
            area.after(vars,preview);
            area.addEventListener('input',()=>{preview.open=false;});
    }
    function editor(host,start,root=null,initial,done){
        const v=shell(host,title),{body,foot,dlg}=v;
        const marker=document.createComment('summary');
        let slot,kind,previousRows,sideOpened=false,notice,save,dirty=()=>false,busy=false,restoring=false;
        const chosen={ [start]:initial };
        function restore(){
            if(!slot)return;
            delete slot.studioGuard;
            if(builtins[kind]){
                const id=slot.studioState.selected();
                chosen[kind]=id==='@default'?'':id;
            }
            const area=slot.querySelector('textarea');
            if(area)area.rows=previousRows;
            if(marker.parentNode)marker.replaceWith(slot);
        }
        dlg.addEventListener('close',()=>{restore();
            if(sideOpened)root?.querySelector('[data-sloth_mb-prompt-library-slot="side"]')?.studioRefresh?.();
            done?.(chosen[start]);});
        const warn=msg=>{notice.textContent=msg;notice.scrollIntoView?.({block:'nearest'});};
        function question(message,choices){
            const box=el('div',undefined,'mbs-alert');
            const row=line();
            box.append(el('strong',message),row);
            const back=btn(tr('계속 편집','Keep editing'),dismiss,'mbs-plain');
            function dismiss(){
                box.remove();for(const item of dlg.children)item.inert=false;
                restoring=false;body.focus();
            }
            for(const [label,action] of choices)row.append(btn(label,()=>{dismiss();action();}));
            for(const item of dlg.children)item.inert=true;
            box.append(back);dlg.append(box);restoring=true;back.focus();
        }
        async function commit(){
            if(busy)return false;
            busy=true;body.inert=foot.inert=v.tabs.inert=true;
            try{return await save();}
            catch{warn(tr('저장하지 못했습니다. 다시 시도해 주세요.','Save failed. Please retry.'));return false;}
            finally{busy=false;body.inert=foot.inert=v.tabs.inert=false;}
        }
        function guard(next,closing=false){
            if(restoring){dlg.querySelector('.mbs-alert .mbs-plain')?.click();return;}
            if(busy||slot?.studioState?.busy())return;
            if(!dirty())return next();
            question(tr('변경사항을 저장할까요?','Save changes?'),[
                [closing?tr('저장 후 닫기','Save and close'):tr('저장 후 이동','Save and continue'),async()=>{if(await commit())next();}],
                [closing?tr('저장 없이 닫기','Discard and close'):tr('저장 없이 이동','Discard changes'),()=>{slot.studioState?.discard();next();}]
            ]);
        }
        v.close=()=>guard(()=>dlg.close(),true);
        const paint=tabs(v,labels,key=>{if(key!==kind)guard(()=>render(key));});
        function render(key){
            restore();kind=key;paint(key);body.replaceChildren();
            slot=key==='summary'&&root?.querySelector('[data-sloth_mb-prompt-library-slot="summary"]')||el('div');
            if(slot.parentNode)slot.before(marker);
            body.append(slot);
            if(key==='summary'){
                if(!slot.firstElementChild)mountSlothCollectionPrompts(slot,extension_settings.sloth_mb);
            }else if(key==='side'){
                slot.studioConfig={side:true,suffix:'studio-side'};
                mountSlothSidePromptSettings(slot,extension_settings.sloth_mb);
                sideOpened=true;
            }else mountScene(slot,key,chosen[key],!!done);
            const area=slot.querySelector('textarea');
            if(area){previousRows=area.rows;area.rows=7;}
            notice=el('small');notice.setAttribute('role','status');body.append(notice);
            slot.studioGuard=guard;
            dirty=()=>slot.studioState.dirty();
            save=async()=>{await slot.studioState.save();return !dirty();};
        }
        render(start);v.show();
    }
    function picker(popup,options){
        const key=options.kind,host=popup.dlg;
        const anchor=host.querySelector('.sloth_mb-workshop-mode-choices')||host.querySelector('#sloth_mb-sloth-compress-length')?.closest('label');
        if(!anchor||host.querySelector('[data-scene-writing]'))return;
        const row=line();row.dataset.sceneWriting=key;row.style.cssText='display:flex;align-items:center;gap:8px;margin:10px 0;flex-wrap:wrap';
        const label=el('label',labels[key]+tr(' · 이번 작업',' · This run'));
        const select=el('select',undefined,'text_pole');select.id='sloth_mb-writing-'+key;label.htmlFor=select.id;
        select.style.cssText='flex:1;min-width:80px;width:auto;margin:0';
        const update=id=>{fill(select,key,id);const p=choice(key,select.value);options.sceneWriting=p.id?p.text:'';};
        select.onchange=()=>update(select.value);update();
        const edit=btn('⚙',()=>editor(host,key,null,select.value,update));edit.title=title;edit.setAttribute('aria-label',title);
        row.append(label,select,edit);anchor.before(row);
    }
    return {install,picker,quick};
}
