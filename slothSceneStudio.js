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
    const labels={summary:tr('기억 수집','Collection'),compress:tr('압축','Compress'),merge:tr('병합','Merge'),split:tr('분할','Split')};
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
dialog.mbs-dialog{position:fixed;inset:0;margin:auto;padding:0;width:min(94vw,720px);height:min(86dvh,760px);max-width:96vw;max-height:92dvh;background:var(--SmartThemeBlurTintColor,#252525);color:var(--SmartThemeBodyColor,inherit);border:1px solid var(--SmartThemeBorderColor,#888);border-radius:14px;box-shadow:0 12px 46px #0004;backdrop-filter:blur(24px);text-align:start;overflow:hidden}
dialog.mbs-dialog[open]{display:flex;flex-direction:column}
.mbs-dialog::backdrop{background:#0005}
.mbs-dialog .mbs-line{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.mbs-dialog>.mbs-line{padding:10px 14px;flex-shrink:0}
.mbs-dialog>.mbs-line:first-of-type,.mbs-dialog>.mbs-line:last-child{justify-content:space-between}
.mbs-dialog .mbs-body{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:12px 16px;overflow-wrap:anywhere}
.mbs-dialog .mbs-tabs{border-bottom:1px solid var(--SmartThemeBorderColor,#8886);display:flex;padding:0 10px;gap:4px;flex-wrap:wrap}
.mbs-dialog button.mbs-tab,.mbs-dialog button.mbs-plain{color:inherit;background:none;border:none;cursor:pointer;font:inherit;padding:8px;min-height:36px}
.mbs-dialog button.mbs-tab{border-bottom:2px solid transparent;opacity:.72;flex:1;white-space:nowrap}
.mbs-dialog button.mbs-tab[aria-pressed=true]{font-weight:700;border-color:currentColor;opacity:1}
.mbs-dialog .mbs-body>.mbs-line{margin:8px 0}
.mbs-dialog .mbs-body>textarea{width:100%;min-height:25dvh;line-height:1.45;resize:vertical}
.mbs-dialog .mbs-body>details>pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}
.mbs-dialog .mbs-line>.menu_button{width:auto;margin:0;max-width:100%;min-height:34px}
.mbs-dialog .mbs-line>select{flex:1;min-width:0;margin:0}
.mbs-dialog .mbs-alert{padding:14px;text-align:center;border-top:1px solid currentColor}
.mbs-dialog .mbs-alert .mbs-line{justify-content:center;margin-top:8px}
.mbs-dialog .mbs-mask{display:none!important}
.mbs-dialog .mbs-body>#sloth_mb-sloth-advanced{margin:0;border:0;padding:0}
.mbs-dialog #sloth_mb-sloth-advanced>summary,.mbs-dialog .sloth_mb-sloth-advanced-group>summary{display:none!important}
.mbs-dialog .mbs-body:focus{outline:none}
@media(max-width:480px){dialog.mbs-dialog{height:89dvh}.mbs-dialog button.mbs-tab{padding:7px 3px;font-size:.90em}.mbs-dialog .mbs-body{padding:10px}.mbs-dialog>.mbs-line{padding:8px 10px}}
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
        v.foot.append(el('small',tr('변경 즉시 저장됩니다.','Changes save immediately.')),btn(tr('닫기','Close'),v.close));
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
        const bar=line();
        bar.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin:8px 0';
        const manage=btn(title,()=>{
            const slot=root.querySelector('[data-sloth_mb-prompt-library-slot="summary"]');
            if(slot&&!slot.firstElementChild)summaryMount(slot,settingsObject);
            editor(node.parentElement,slot?'summary':'compress',slot);
        });
        bar.append(manage,btn(advanced,()=>openAdvanced(node)));
        for(const b of bar.children)b.style.cssText='flex:1;margin:0;width:auto;white-space:nowrap';
        const compact=el('style',`
#sloth_mb-sloth-collection-settings [data-sloth_mb-prompt-library-slot="summary"] :is(.sloth_mb-prompt-tools,textarea,[data-prompt-action="copy"],[data-prompt-action="rename"]){display:none!important}
#sloth_mb-sloth-collection-settings [data-sloth_mb-prompt-library-slot="summary"] .sloth_mb-prompt-selection{display:flex;align-items:center;gap:6px}
#sloth_mb-sloth-collection-settings [data-sloth_mb-prompt-library-slot="summary"] select{flex:1;min-width:0}
`);
        node.before(compact,bar);node.style.setProperty('display','none','important');
    }
    function editor(host,start,slot=null,initial,done){
        const v=shell(host,title),{body,foot,dlg}=v;
        const marker=document.createComment('summary');
        let kind,record,notice,save,dirty=()=>false,busy=false,restoring=false;
        const chosen={ [start]:initial };
        function restore(){
            if(marker.parentNode)marker.replaceWith(slot);
        }
        dlg.addEventListener('close',()=>{restore();done?.(chosen[start]);});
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
                [closing?tr('저장 없이 닫기','Discard and close'):tr('저장 없이 이동','Discard changes'),()=>{if(kind==='summary')slot.studioState?.discard();next();}]
            ]);
        }
        v.close=()=>guard(()=>dlg.close(),true);
        const paint=tabs(v,slot?labels:Object.fromEntries(Object.entries(labels).filter(([k])=>k!=='summary')),key=>{
            if(key!==kind)guard(()=>render(key));
        });
        function render(key,draft=null){
            restore();kind=key;paint(key);body.replaceChildren();foot.replaceChildren();
            const close=btn(tr('닫기','Close'),()=>v.close());
            notice=el('small');notice.setAttribute('role','status');
            if(kind==='summary'){
                slot.before(marker);body.append(slot);foot.append(notice,close);
                dirty=()=>slot.studioState?.dirty();
                save=async()=>{await slot.studioState.save();return !dirty();};
                return;
            }
            record=draft||choice(kind,chosen[kind]);
            const current=record;
            const readonly=current.id==='';
            const pick=el('select',undefined,'text_pole');
            pick.setAttribute('aria-label',labels[kind]);
            fill(pick,kind,current.id);if(draft)pick.selectedIndex=-1;
            const row=line();row.append(pick);
            pick.onchange=()=>{const id=pick.value;pick.value=current.id??'__draft';guard(()=>{chosen[key]=id;render(key);});};
            const name=el('input',undefined,'text_pole');
            name.maxLength=80;name.type='text';name.placeholder=tr('프롬프트 이름','Prompt name');name.setAttribute('aria-label',name.placeholder);
            name.value=current.name;name.hidden=readonly;
            const area=el('textarea',undefined,'text_pole');area.rows=9;area.spellcheck=false;area.readOnly=readonly;
            area.setAttribute('aria-label',tr('작성 지침','Writing instructions'));area.value=current.text;
            const active=el('input');active.type='checkbox';
            const initialActive=current.id===presets(key).active.id;
            active.checked=initialActive;
            const check=el('label',undefined,'checkbox_label');
            check.append(active,document.createTextNode(tr('기본으로 사용','Use by default')));
            dirty=()=>!!draft||name.value!==current.name||area.value!==current.text||active.checked!==initialActive;
            const tools=line();
            function fresh(text='',label=''){
                render(key,{name:label,text,id:null});body.querySelector('input[type=text]').focus();
            }
            const file=el('input');file.type='file';file.accept='.json,application/json';file.hidden=true;
            file.onchange=async()=>{
                const f=file.files[0];file.value='';if(!f)return;
                try{
                    if(f.size>500000)throw Error();
                    const p=JSON.parse(await f.text());
                    if(!file.isConnected)return;
                    if(p.format!=='sloth-scene-writing-v1'||p.kind!==key||typeof p.text!=='string'||!p.text.trim()||typeof p.name!=='string')throw Error();
                    guard(()=>fresh(p.text,p.name.slice(0,80)));
                }catch{warn(tr('이 작업에 맞는 프롬프트 JSON을 선택해 주세요.','Select a matching prompt JSON file.'));}
            };
            function download(){
                const blob=new Blob([JSON.stringify({format:'sloth-scene-writing-v1',kind:key,name:name.value,text:area.value},null,2)],{type:'application/json'});
                const a=el('a');a.href=URL.createObjectURL(blob);a.download='sloth-'+key+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
            }
            tools.append(btn(tr('복사해 수정','Copy'),()=>fresh(area.value,(name.value.slice(0,70)+tr(' 복사본',' copy')))),
                btn(tr('새로 만들기','New'),()=>guard(()=>fresh())),btn(tr('가져오기','Import'),()=>file.click()),btn(tr('내보내기','Export'),download));
            const hint=el('small',tr('작성 지침만 변경됩니다. 원문과 응답 형식은 자동으로 붙습니다.','Edit writing instructions only. Sources and response format are added automatically.'));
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
                    area.focus();preview.open=false;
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
            area.oninput=()=>{preview.open=false;};
            async function persist(items,id){
                const prefs=settings(),old=prefs.sceneWriting;
                prefs.sceneWriting={...old,[key]:{items,active:id}};
                try{await saveSettings();}catch(e){prefs.sceneWriting=old;throw e;}
            }
            save=async()=>{
                const {list,active:previous}=presets(key);
                let items=list.slice(1);
                const label=name.value.trim(),text=area.value.trim();
                if(!label||!text||label.length>80||list.some(p=>p.id!==current.id&&p.name===label)){
                    warn(tr('중복되지 않는 이름과 작성 지침을 입력해 주세요.','Enter a unique name and instructions.'));return false;
                }
                const id=current.id??('user-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8));
                if(!readonly){
                    const item={id,name:label,text};
                    if(current.id==null)items.push(item);
                    else items=items.map(p=>p.id===id?item:p);
                }
                await persist(items,active.checked?id:previous.id===id?'':previous.id);
                chosen[key]=id;return true;
            };
            if(current.id)tools.append(btn(tr('삭제','Delete'),()=>question(tr('이 프롬프트를 삭제할까요?','Delete this prompt?'),[[tr('삭제','Delete'),async()=>{
                const {list,active}=presets(key);
                try{await persist(list.slice(1).filter(p=>p.id!==current.id),active.id===current.id?'':active.id);delete chosen[key];render(key);}
                catch{warn(tr('삭제하지 못했습니다.','Delete failed.'));}
            }]])));
            if(initialActive&&readonly)active.disabled=true;
            body.append(row,tools,file);if(!readonly)body.append(name);
            body.append(area,check,hint,vars,preview,notice);
            const actions=line();
            actions.append(btn(tr('저장','Save'),async()=>{if(await commit()){render(key);notice.textContent=tr('저장했습니다.','Saved.');}}),close);
            foot.append(btn(tr('기본값 복원','Restore default'),()=>guard(()=>{chosen[key]='';render(key);const box=body.querySelector('input[type=checkbox]');box.checked=true;notice.textContent=tr('저장하면 기본 프롬프트가 적용됩니다.','Save to apply the default prompt.');}),'mbs-plain'),actions);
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
    return {install,picker};
}
