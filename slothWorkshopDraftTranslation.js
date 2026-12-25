// Copyright (C) 2026 AmbasaS2
// SPDX-License-Identifier: AGPL-3.0-only
// Translation is an explicit, read-only preview. Group related fields;
// reuse exact source/locale pairs only inside the current Workshop operation.
import {workshopEditableBlocks,makeWorkshopEditBaseline,planWorkshopReverseEdit,applyWorkshopReverseEdit,mountWorkshopInlineEditor} from './slothWorkshopEditor.js';
const GROUP='[data-sloth_mb-workshop-translation-group]';
const FIELD='[data-sloth_mb-workshop-translate]';
const encoder=new TextEncoder();

export function createSlothWorkshopTranslationCache(){
    const entries=new Map();let size=0;
    const key=(locale,source)=>String(locale)+'\0'+source;
    return {
        get(locale,source){return entries.get(key(locale,source))?.value;},
        set(locale,source,value){
            const id=key(locale,source),cost=id.length+value.length;
            if(cost>1000000)return;
            const old=entries.get(id);
            if(old){size-=old.cost;entries.delete(id);}
            while(entries.size>=256||size+cost>1000000){
                const first=entries.keys().next().value;
                size-=entries.get(first).cost;entries.delete(first);
            }
            entries.set(id,{value,cost});size+=cost;
        },
        clear(){entries.clear();size=0;},
    };
}

// Only skip a whole string where the script provides strong evidence. Latin
// script alone cannot establish English, French, Spanish, etc. For mixed or
// ambiguous text, the translation instruction preserves target-language spans.
export function isClearlyInWorkshopTarget(source,locale){
    const language=String(locale||'').toLowerCase().split(/[-_]/u)[0];
    const letters=source.match(/\p{L}/gu)||[];
    if(!letters.length)return true;
    if(language==='ko')return letters.every(c=>/\p{Script=Hangul}/u.test(c));
    if(language==='ja')return letters.some(c=>/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(c))&&
        letters.every(c=>/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(c));
    return false;
}

export function validateSlothWorkshopTranslations(raw,count,allowPartial=false){
    const results=new Map(),conflicts=new Set();
    for(const item of Array.isArray(raw?.translations)?raw.translations:[]){
        const id=item?.id;
        if(!Number.isSafeInteger(id)||id<1||id>count)continue;
        const text=typeof item.text==='string'&&item.text.trim()?item.text:null;
        if(results.has(id)&&results.get(id)!==text)conflicts.add(id);
        if(!conflicts.has(id))results.set(id,text);
    }
    const values=Array.from({length:count},(_,index)=>conflicts.has(index+1)?null:results.get(index+1)??null);
    if(!values.some(Boolean)||(!allowPartial&&values.includes(null)))
        throw Object.assign(new Error('Invalid Workshop translation mapping.'),{code:'STMB_SLOTH_TRANSLATION_INVALID'});
    return values;
}
export function estimateWorkshopTranslationOutput(sources){
    // Deliberately approximate; leave space for language expansion and JSON
    // overhead. The existing resolved provider capacity is checked separately.
    const bytes=sources.reduce((n,s)=>n+encoder.encode(s).length,0);
    return Math.ceil(bytes/3*1.5)+sources.length*24+64;
}

const budgetCodes=new Set(['STMB_SLOTH_INPUT_BUDGET','STMB_SLOTH_TRANSLATION_OUTPUT_BUDGET']);
// The strict edit/write path splits only when a preflight refused to send.
// Paid response recovery is restricted to the read-only preview below.
export async function requestSlothWorkshopTranslationParts(sources,request,signal,onTranslated=()=>{}){
    signal?.throwIfAborted();
    try{
        const result=await request(sources);
        signal?.throwIfAborted();
        onTranslated(sources,result);
        return result;
    }catch(error){
        if(!budgetCodes.has(error?.code)||sources.length<=1||signal?.aborted)throw error;
        const middle=Math.ceil(sources.length/2);
        const left=await requestSlothWorkshopTranslationParts(sources.slice(0,middle),request,signal,onTranslated);
        const right=await requestSlothWorkshopTranslationParts(sources.slice(middle),request,signal,onTranslated);
        return [...left,...right];
    }
}

// These fields are independent and preview-only. Retain validated results
// before correcting missing fields. Limit paid recovery and never retry a
// transport, authentication, context-provider or cancellation error.
const recoverableTranslationCodes=new Set([
    'STMB_SLOTH_TRANSLATION_INVALID','STMB_SLOTH_MALFORMED_JSON','STMB_SLOTH_EMPTY_RESPONSE',
    'STMB_SLOTH_WORKSHOP_INCOMPLETE','STMB_SLOTH_WORKSHOP_SCHEMA','STMB_SLOTH_WORKSHOP_EXTRACTION',
    'STMB_SLOTH_OUTPUT_TRUNCATED','STMB_SLOTH_OUTPUT_LIMIT_SUSPECTED',
]);
const protectedTranslationTokens=text=>text.match(/\{\{[^{}\r\n]+\}\}|<\/?[A-Za-z][^<>\r\n]*>|https?:\/\/[^\s<>]+|`[^`\r\n]+`/gu)??[];
function validPreviewTranslation(source,value){
    if(typeof value!=='string'||!value.trim())return false;
    const tokens=protectedTranslationTokens(source);
    const received=protectedTranslationTokens(value);
    if(tokens.length!==received.length)return false;
    // Preserve protected material exactly, without enforcing prose word order.
    for(const token of tokens){
        const index=received.indexOf(token);
        if(index<0)return false;
        received.splice(index,1);
    }
    return true;
}

export async function recoverSlothWorkshopTranslationParts(sources,{request,requestSingle,signal,onTranslated=()=>{},onStage,allowPartial=false}){
    const values=Array(sources.length).fill(null);
    let lastError;
    const invalid=()=>Object.assign(new Error('Invalid Workshop translation mapping.'),{code:'STMB_SLOTH_TRANSLATION_INVALID'});
    const check=()=>signal?.throwIfAborted();
    const remember=(indices,reply)=>{
        const resolved=indices.filter((index,i)=>{
            if(values[index]!==null||!validPreviewTranslation(sources[index],reply[i]))return false;
            values[index]=reply[i];return true;
        });
        if(resolved.length)onTranslated(resolved.map(i=>sources[i]),resolved.map(i=>values[i]));
    };
    const group=async(indices,correction=false)=>{
        if(!indices.length)return;
        check();
        let reply;
        try{
            reply=await request(indices.map(i=>sources[i]),correction);
            check();
            if(!Array.isArray(reply)||reply.length!==indices.length)throw invalid();
        }catch(error){
            check();
            if(budgetCodes.has(error?.code)&&indices.length>1){
                onStage?.(correction);
                const middle=Math.ceil(indices.length/2);
                await group(indices.slice(0,middle),correction);
                await group(indices.slice(middle),correction);
                return;
            }
            if(!budgetCodes.has(error?.code)&&!recoverableTranslationCodes.has(error?.code))throw error;
            lastError=error;
            return;
        }
        remember(indices,reply);
    };
    const missing=()=>values.flatMap((value,index)=>value===null?[index]:[]);
    await group(sources.map((_,index)=>index));
    const unresolved=missing();
    if(unresolved.length)onStage?.(true);
    // One correction pass, with smaller groups for a malformed/short reply.
    for(let start=0;start<unresolved.length;start+=8)await group(unresolved.slice(start,start+8),true);
    // Bound the per-operation cost of individual fallback calls.
    for(const index of missing().slice(0,12)){
        check();
        let value;
        try{value=await requestSingle(sources[index]);check();}
        catch(error){
            check();
            if(!budgetCodes.has(error?.code)&&!recoverableTranslationCodes.has(error?.code))throw error;
            lastError=error;
            continue;
        }
        remember([index],[value]);
    }
    if(values.includes(null)&&(!allowPartial||!values.some(Boolean)))throw lastError??invalid();
    return values;
}

export async function resolveSlothWorkshopTranslations(sources,{locale,cache,request,signal,page,onResolved}){
    signal?.throwIfAborted();
    const values=new Map(),missing=[];
    for(const source of new Set(sources)){
        const cached=page?.get(source)??cache.get(locale,source);
        if(cached!==undefined)values.set(source,cached);
        else if(!source.trim()||isClearlyInWorkshopTarget(source,locale)){values.set(source,source);cache.set(locale,source,source);}
        else missing.push(source);
    }
    if(values.size)onResolved?.(values);
    if(missing.length){
        const remember=(parts,translated)=>{
            signal?.throwIfAborted();
            if(!Array.isArray(translated)||translated.length!==parts.length)return;
            const resolved=new Map();
            parts.forEach((source,i)=>{
                if(typeof translated[i]!=='string'||!translated[i].trim())return;
                if(values.has(source))return;
                values.set(source,translated[i]);
                cache.set(locale,source,translated[i]);
                resolved.set(source,translated[i]);
            });
            if(resolved.size)onResolved?.(resolved);
        };
        try{
            const result=await request(missing,signal,remember);
            signal?.throwIfAborted();
            if(!Array.isArray(result)||result.length!==missing.length)
                throw Object.assign(new Error('Invalid Workshop translation.'),{code:'STMB_SLOTH_TRANSLATION_INVALID'});
            remember(missing,result);
        }catch(error){
            if(!page||signal?.aborted||!values.size&&!page.size)throw error;
        }
        if(!page&&missing.some(source=>!values.has(source)))
            throw Object.assign(new Error('Invalid Workshop translation.'),{code:'STMB_SLOTH_TRANSLATION_INVALID'});
    }
    return sources.map(source=>values.get(source));
}

export function createSlothWorkshopTranslationSession({labels,request,proposal=false,reverseRequest,renderMarkdown,onError,onStart,onPreview,onReverseStart,signal,locale='en',cache,verifyOrigin=()=>{},onStoredAvailability,progressivePage=false}){
    const ownsCache=!cache;
    cache??=createSlothWorkshopTranslationCache();
    const controller=new AbortController(),mounted=new WeakSet(),groups=new Set();
    let reverseBusy=false,applying=false,storedLookup=null,showStored=true;
    const refreshStored=()=>{
        let available=false;
        for(const state of groups){
            if(!state.group.isConnected)continue;
            available=state.refreshStored?.()||available;
        }
        onStoredAvailability?.(available);
    };
    const abort=()=>controller.abort();
    if(signal?.aborted)abort();
    else signal?.addEventListener('abort',abort,{once:true});

    const isSelected=group=>{
        const row=group.closest?.('.sloth_mb-retcon-card,.sloth_mb-sloth-side-draft');
        const checkbox=row?.querySelector('[data-retcon-select],.sloth_mb-sloth-side-save');
        return !checkbox||checkbox.checked;
    };
    const dirty=(onlyGroup=null,selectedOnly=true)=>[...groups].flatMap(state=>{
        if(!state.group.isConnected||onlyGroup&&state.group!==onlyGroup||selectedOnly&&!isSelected(state.group))return [];
        return state.fields.filter(field=>field.canEdit&&field.baseline&&field.translation&&
            field.translation.value!==field.baseline.text).map(field=>({state,field}));
    });
    async function flush({group=null,selectedOnly=true}={}){
        if(reverseBusy)throw new Error('Edited translation is already being applied.');
        const changed=dirty(group,selectedOnly);
        if(!changed.length)return;
        controller.signal.throwIfAborted();verifyOrigin();
        const plans=changed.map(({state,field})=>{
            if(field.source.value!==field.baseline.source)throw new Error('The original draft changed during translation.');
            return {state,field,edited:field.translation.value,plan:planWorkshopReverseEdit(field.baseline,field.translation.value,source=>isClearlyInWorkshopTarget(source,locale))};
        });
        const tasks=plans.flatMap(item=>item.plan.requests.map(({index,...task})=>task));
        reverseBusy=true;
        const locks=[];
        for(const state of groups){
            if(!state.group.isConnected)continue;
            const previous=state.button.disabled;
            state.button.disabled=true;locks.push(()=>{state.button.disabled=previous;});
            const discard=state.discard;
            if(discard){discard.disabled=true;locks.push(()=>{discard.disabled=false;});}
            for(const field of state.fields.filter(field=>field.canEdit)){
                if(field.editor){field.editor.setBusy(true);locks.push(()=>field.editor.setBusy(false));}
                else{
                    const original=field.source.readOnly,translated=field.translation?.readOnly;
                    field.source.readOnly=true;if(field.translation)field.translation.readOnly=true;
                    locks.push(()=>{field.source.readOnly=original;if(field.translation)field.translation.readOnly=translated;});
                }
            }
        }
        let finish;
        try{
            let replies=[];
            if(tasks.length){
                finish=onReverseStart?.()??onStart?.();
                replies=await reverseRequest(tasks,controller.signal);
            }
            controller.signal.throwIfAborted();verifyOrigin();
            if(!Array.isArray(replies)||replies.length!==tasks.length)throw new Error('Incomplete edited translation.');
            let offset=0;
            const staged=plans.map(item=>{
                if(!item.state.group.isConnected||item.field.source.value!==item.plan.baseline.source||
                    item.field.translation.value!==item.edited)throw new Error('The draft changed during edited translation.');
                const count=item.plan.requests.length;
                const result=replies.slice(offset,offset+count);
                const baseline=applyWorkshopReverseEdit(item.plan,item.field.source.tagName==='INPUT'?
                    result.map(value=>typeof value==='string'?value.replace(/[\r\n]+/gu,' '):value):result);
                offset+=count;
                return {...item,baseline};
            });
            // Update all local drafts only after every changed paragraph has
            // succeeded. Saving the actual lorebooks remains the caller's job.
            applying=true;
            try{
                for(const {state,field,baseline} of staged){
                    field.source.value=baseline.source;
                    field.baseline=baseline;
                    baseline.originals.forEach((source,i)=>cache.set(locale,source,baseline.translations[i]));
                    const EventClass=field.source.ownerDocument?.defaultView?.Event??globalThis.Event;
                    field.source.dispatchEvent(new EventClass('input',{bubbles:true}));
                    field.editor?.refresh();state.refreshDiscard?.();
                }
            }finally{applying=false;}
        }finally{
            finish?.();reverseBusy=false;
            for(const unlock of locks)unlock();
        }
    }

    // The proposal preview never writes into editable originals or reverse translates.
    let translated=false,pendingPage=false,page=null,partial=false;
    function preview(field){
        const original=field.read(),value=page?.get(original);
        if(field.displayOnly){field.displayTranslation=value??null;return;}
        if(value==null){field.translation?.remove();field.translation=null;return;}
        if(!field.translation){
            const node=field.source.ownerDocument.createElement(field.source.tagName);
            node.className='text_pole sloth_mb-workshop-translated-text';
            node.readOnly=true;
            node.setAttribute('aria-label',labels.translate);
            if(field.editor)node.classList.add('sloth_mb-workshop-edit-input');
            else if(field.source.rows)node.rows=field.source.rows;
            field.source.after(node);field.translation=node;
        }
        field.translation.value=value;
    }
    async function togglePage(extraSources){
        if(pendingPage||controller.signal.aborted)return translated;
        if(translated){
            translated=false;
            for(const state of groups)if(state.group.isConnected)state.view(false);
            return false;
        }
        pendingPage=true;
        try{
            verifyOrigin();
            const originals=new Map(),sources=new Set(extraSources?.()??[]);
            for(const state of groups)if(state.group.isConnected)for(const field of state.fields){
                const original=field.read()??'';
                if(field.editable)originals.set(field,original);
                if(original.trim())sources.add(original);
            }
            const next=new Map(),missing=[];
            for(const source of sources){
                if(!source?.trim())continue;
                const saved=storedLookup?.(source);
                if(saved)next.set(source,saved);
                else missing.push(source);
            }
            // Read-only collection previews can publish each validated response
            // in place, without rebuilding the dialog or reopening disclosures.
            const previous=page,fieldsBySource=new Map();
            if(progressivePage)for(const state of groups)if(state.group.isConnected)for(const field of state.fields){
                const original=field.read()??'';
                if(!fieldsBySource.has(original))fieldsBySource.set(original,[]);
                fieldsBySource.get(original).push({state,field});
            }
            const paint=progressivePage?entries=>{
                controller.signal.throwIfAborted();verifyOrigin();
                const affected=new Set();
                for(const [original,value] of entries){
                    next.set(original,value);
                    page=next;
                    for(const {state,field} of fieldsBySource.get(original)??[]){
                        if(!state.group.isConnected||!field.source.isConnected||field.read()!==original)continue;
                        preview(field);affected.add(state);
                    }
                }
                for(const state of affected)state.view(true);
            }:undefined;
            if(paint&&next.size)paint(next);
            const values=await resolveSlothWorkshopTranslations(missing,{locale,cache,request,signal:controller.signal,page:previous??next,onResolved:paint});
            controller.signal.throwIfAborted();verifyOrigin();
            for(const [field,original] of originals)if(!field.source.isConnected||field.read()!==original)return false;
            partial=false;
            missing.forEach((source,i)=>{
                if(values[i]===undefined)partial=true;
                else next.set(source,values[i]);
            });
            page=next;
            if(!progressivePage)for(const state of groups)if(state.group.isConnected){
                for(const field of state.fields)preview(field);
                state.view(true);
            }
            return translated=true;
        }finally{pendingPage=false;}
    }
    function mount(root){
        for(const state of groups)if(!state.group.isConnected)groups.delete(state);
        const matches=[...(root?.matches?.(GROUP)?[root]:[]),...(root?.querySelectorAll(GROUP)||[])];
        let addedStored=false;
        for(const group of matches){
            if(mounted.has(group))continue;
            const sources=[...group.querySelectorAll(FIELD)].filter(source=>source.closest(GROUP)===group);
            if(!sources.length)continue;
            mounted.add(group);
            const doc=group.ownerDocument;
            const fields=sources.map(source=>{
                const editable=source.tagName==='TEXTAREA'||source.tagName==='INPUT';
                const canEdit=!proposal&&!!reverseRequest&&editable&&source.hasAttribute?.('data-sloth_mb-workshop-editable');
                const displayOnly=!!renderMarkdown&&!editable;
                const markdown=displayOnly&&(source.tagName==='PRE'||source.matches?.('.sloth_mb-workshop-full-text'));
                const lazyBody=typeof source.stmbWorkshopBody==='string';
                const raw=lazyBody?source.stmbWorkshopBody:source.textContent;
                // Workshop read-only text keeps the same element, layout and
                // theme classes on both sides of a language toggle. Markdown
                // uses a block container, never a host-styled input/pre box.
                if(markdown&&source.tagName==='PRE'){
                    const view=doc.createElement('div');
                    for(const {name,value} of source.attributes)view.setAttribute(name,value);
                    if(!lazyBody)view.textContent=raw;
                    source.replaceWith(view);source=view;
                }
                const field={source,editable,canEdit,markdown,displayOnly,displayTranslation:null,storedTranslation:null,
                    read:()=>editable?source.value:displayOnly?raw:source.textContent,
                    translation:null,baseline:null,editor:null};
                if(displayOnly){
                    let value=raw,rendered,alternate;
                    const detail=markdown?source.closest('details'):null;
                    const render=()=>{
                        if(detail&&!detail.open)return;
                        if(value===rendered)return;
                        // Keep just the other side of an opened, read-only body
                        // while this dialog lives. Reuse its sanitized nodes.
                        if(markdown&&lazyBody&&rendered!==undefined){
                            const previous={value:rendered,nodes:[...source.childNodes]};
                            if(alternate?.value===value)source.replaceChildren(...alternate.nodes);
                            else renderMarkdown(source,value);
                            alternate=previous;
                        }else if(markdown)renderMarkdown(source,value);
                        else source.textContent=value;
                        rendered=value;
                    };
                    field.showDisplay=show=>{
                        value=field.storedTranslation?(showStored?field.storedTranslation:raw):(show?field.displayTranslation??raw:raw);
                        render();
                    };
                    if(markdown)source.classList.add('sloth_mb-workshop-markdown');
                    if(detail)detail.addEventListener('toggle',render);
                    render();
                }
                return field;
            });
            const button=doc.createElement('button');
            button.type='button';button.className='menu_button whitespacenowrap sloth_mb-sloth-side-translate sloth_mb-workshop-translate-button';
            const caption=group.querySelector(':scope > .checkbox_label,:scope > h3,:scope > h4,:scope > strong');
            const header=group.querySelector(':scope > .sloth_mb-workshop-item-header,:scope > .sloth_mb-workshop-heading');
            const summary=group.tagName==='DETAILS'?group.querySelector(':scope > summary'):null;
            const toolbar=group.querySelector(':scope > .sloth_mb-retcon-detail-body > [data-sloth_mb-workshop-translation-toolbar]');
            const reviewHeader=summary?.querySelector?.('.sloth_mb-collection-summary-inner');
            if(proposal)button.hidden=true;
            else if(reviewHeader)reviewHeader.append(button);
            else if(toolbar)toolbar.append(button);
            else if(header)header.append(button);
            else if(caption){
                const heading=doc.createElement('div');heading.className='sloth_mb-workshop-translation-heading';
                caption.before(heading);heading.append(caption,button);
            }else if(summary)summary.after(button);
            else group.prepend(button);

            let showing=false,pending=false;
            const state={group,button,fields};
            groups.add(state);
            let discard=null;
            if(fields.some(field=>field.canEdit)){
                discard=doc.createElement('button');discard.type='button';
                discard.className='menu_button sloth_mb-workshop-discard-edit';discard.hidden=true;
                discard.textContent=labels.discard;
                button.after(discard);
                discard.addEventListener('click',()=>{
                    if(reverseBusy)return;
                    for(const {field} of dirty(group,false)){
                        field.translation.value=field.baseline.text;field.editor?.refresh();
                    }
                    state.refreshDiscard();
                });
            }
            state.discard=discard;
            state.refreshDiscard=()=>{if(discard)discard.hidden=!showing||!dirty(group,false).length;};
            for(const field of fields)if((field.canEdit||proposal&&field.source.hasAttribute('data-sloth_mb-workshop-editable'))&&field.source.tagName==='TEXTAREA'&&renderMarkdown){
                field.editor=mountWorkshopInlineEditor(field,{labels,renderMarkdown,getShowing:()=>showing});
            }
            const view=show=>{
                showing=show;
                for(const field of fields){
                    if(field.displayOnly)field.showDisplay(show);
                    else if(field.editor)field.editor.refresh();
                    else{
                        field.source.hidden=show&&!!field.translation;
                        if(field.translation)field.translation.hidden=!show;
                    }
                }
                button.textContent=show?labels.original:labels.translate;
                button.setAttribute('aria-pressed',String(show));
                state.refreshDiscard();
            };
            state.view=view;
            state.refreshStored=()=>{
                for(const field of fields)if(field.displayOnly){
                    if(field.lookup!==storedLookup){
                        field.lookup=storedLookup;
                        field.storedTranslation=storedLookup?.(field.read())||null;
                    }
                    field.showDisplay(showing);
                }
                button.hidden=fields.every(field=>!!field.storedTranslation);
                return fields.some(field=>!!field.storedTranslation);
            };
            if(proposal&&translated)for(const field of fields)preview(field);
            view(proposal&&translated);
            for(const field of fields)if(field.editable)field.source.addEventListener('input',()=>{
                if(applying)return;
                field.baseline=null;
                // If an already-native-language field is edited in a
                // translated group, don't discard edits to its other fields.
                if(field.canEdit&&showing&&!field.translation){field.editor?.refresh();return;}
                view(false);
            });
            if(proposal){
                continue;
            }
            button.addEventListener('click',async event=>{
                if(reviewHeader){event?.preventDefault();event?.stopPropagation();}
                if(pending||reverseBusy||controller.signal.aborted||!group.isConnected)return;
                if(showing){
                    try{await flush({group,selectedOnly:false});view(false);}
                    catch(error){if(!controller.signal.aborted&&group.isConnected)onError?.(error,'reverse');}
                    return;
                }
                const originals=fields.map(f=>f.read()??'');
                if(!originals.some(s=>s.trim()))return;
                pending=true;button.disabled=true;button.setAttribute('aria-busy','true');
                try{
                    verifyOrigin();
                    // Editable drafts are translated as mapped paragraphs.
                    // Read-only references keep the established whole-field
                    // translation path and cache.
                    const jobs=fields.map((field,i)=>field.storedTranslation?{stored:true,parts:[]}:field.canEdit&&field.baseline?.source===originals[i]?
                        {cached:field.baseline,parts:[]}:
                        {parts:field.canEdit?workshopEditableBlocks(originals[i]):[originals[i]]});
                    const values=await resolveSlothWorkshopTranslations(jobs.flatMap(job=>job.parts),{locale,cache,signal:controller.signal,page:new Map(),
                        request:async(...args)=>{
                            const finish=onStart?.();
                            try{return await request(...args);}finally{finish?.();}
                        }});
                    if(controller.signal.aborted||!group.isConnected||fields.some((f,i)=>!f.source.isConnected||f.read()!==originals[i]))return;
                    verifyOrigin();
                    let offset=0,incomplete=false;
                    for(let i=0;i<fields.length;i++){
                        const field=fields[i],job=jobs[i];
                        if(job.stored)continue;
                        let translated=values.slice(offset,offset+job.parts.length);offset+=job.parts.length;
                        if(translated.some(value=>typeof value!=='string')){
                            // Never pair a partly translated paragraph sequence
                            // with an editable source baseline.
                            incomplete=true;field.displayTranslation=null;field.baseline=null;
                            field.translation?.remove();field.translation=null;
                            continue;
                        }
                        if(field.canEdit&&field.source.tagName==='INPUT')translated=translated.map(value=>value.replace(/[\r\n]+/gu,' '));
                        if(field.canEdit)field.baseline=job.cached??makeWorkshopEditBaseline(originals[i],translated);
                        const value=field.canEdit?field.baseline.text:translated[0];
                        if(field.displayOnly){
                            field.displayTranslation=value===originals[i]?null:value;
                            continue;
                        }
                        if(value===originals[i]){
                            if(field.translation){field.translation.remove();field.translation=null;}
                            continue;
                        }
                        if(!field.translation){
                            const inline=!field.editable&&['SPAN','STRONG','H3','H4'].includes(field.source.tagName);
                            const node=doc.createElement(field.editable?(field.source.tagName==='INPUT'?'input':'textarea'):inline?'span':'pre');
                            node.className=(inline?'sloth_mb-workshop-translated-inline':'text_pole')+' sloth_mb-workshop-translated-text';
                            if(field.editable){node.readOnly=!field.canEdit;node.rows=field.source.rows||4;}
                            if(field.editor)node.classList.add('sloth_mb-workshop-edit-input');
                            if(field.canEdit)node.addEventListener('input',state.refreshDiscard);
                            node.setAttribute('aria-label',labels.translate);
                            field.source.after(node);field.translation=node;
                        }
                        if(field.editable)field.translation.value=value;
                        else field.translation.textContent=value;
                    }
                    view(true);
                    if(fields.some(field=>field.translation||field.displayTranslation!==null))onPreview?.(fields.some(field=>field.canEdit&&field.translation));
                    if(incomplete)onError?.(Object.assign(Error('Some preview fields remain untranslated.'),{code:'STMB_SLOTH_TRANSLATION_PARTIAL'}));
                }catch(error){if(!controller.signal.aborted&&group.isConnected)onError?.(error);}
                finally{pending=false;button.disabled=false;button.setAttribute('aria-busy','false');}
            });
            if(storedLookup)addedStored=state.refreshStored()||addedStored;
        }
        if(addedStored)onStoredAvailability?.(true);
    }
    return {mount,flush,togglePage,get partial(){return partial;},setStoredLookup(lookup){storedLookup=lookup;if(!proposal)refreshStored();},setShowStored(show){showStored=show;refreshStored();},hasDirty:()=>dirty().length>0,get reverseBusy(){return reverseBusy;},abort,
        dispose(){abort();page=null;groups.clear();if(ownsCache)cache.clear();signal?.removeEventListener('abort',abort);}};
}
