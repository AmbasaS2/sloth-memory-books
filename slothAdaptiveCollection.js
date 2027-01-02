// Copyright (C) 2026 AmbasaS2
// SPDX-License-Identifier: AGPL-3.0-only
import { slothSourceRanges } from './nexusCollectionPolicy.js';

// Bound raw source by tokens. The full prompt has a separate model preflight.
export const SLOTH_SOURCE_WINDOW_TOKENS=60000;

// A token estimate only if the host tokenizer is unavailable. No byte ceiling.
function estimateSourceTokens(text) {
    let count=0;
    for(const char of text)count+=char.codePointAt(0)<128?.35:1.2;
    return Math.ceil(count);
}
// Replans can revisit exactly the same source ranges. Only reuse successful
// counts for a known, unchanged tokenizer; never retain joined prompt strings.
function createSourceWindowCounter(countSourceTokens,getSourceTokenContext){
    const retained=new Map();
    let context;
    const readContext=()=>{
        try{return getSourceTokenContext?.()??null;}catch{return null;}
    };
    return async (rows,a,b,signal)=>{
        const current=readContext();
        if(current!==context){retained.clear();context=current;}
        const range=rows.slice(a,b);
        const parts=range.map(m=>String(m.mes??''));
        const key=current===null?null:JSON.stringify(range.map(m=>m.id));
        const prior=key===null?null:retained.get(key);
        signal?.throwIfAborted();
        if(prior&&prior.parts.length===parts.length&&prior.parts.every((part,i)=>part===parts[i]))
            return prior.value;
        const text=parts.join('\n');
        let measured;
        try{measured=await countSourceTokens?.(text);}catch{}
        signal?.throwIfAborted();
        if(Number.isFinite(measured)&&measured>0){
            if(key!==null&&readContext()===current){
                if(retained.size>=128&&!retained.has(key))retained.delete(retained.keys().next().value);
                retained.set(key,{parts,value:measured});
            }
            return measured;
        }
        return estimateSourceTokens(text);
    };
}
// Plan only when collection starts or carried source/capacity changes the remainder.
async function planSourceWindows(messages,start,carry,limit,countWindow,signal) {
    const rows=[...carry,...messages.slice(start)], length=rows.length;
    if(length<=carry.length)return [];
    const firstMin=carry.length+1;
    const cache=new Map();
    const count=async (a,b)=>{
        const key=a+':'+b;
        if(cache.has(key))return cache.get(key);
        const value=await countWindow(rows,a,b,signal);
        cache.set(key,value);
        return value;
    };
    const fits=async(a,b)=>b-a===1||await count(a,b)<=limit;
    // Find a largest intact prefix/suffix with the existing raw-source ceiling.
    // Oversized single messages retain the existing indivisible-message behavior.
    let probe=length;
    const fit=async(anchor,max,reverse=false)=>{
        if(!max)return 0;
        const valid=take=>reverse?fits(anchor-take,anchor):fits(anchor,anchor+take);
        // Grow probes by token fit. Never tokenize the whole remaining transcript
        // on every turn of a long multi-window collection.
        let low=1,high=Math.min(max,probe);
        while(await valid(high)){
            low=high;
            if(high===max)return max;
            high=Math.min(max,high*2);
        }
        high--;
        while(low<high){
            const mid=Math.ceil((low+high)/2);
            if(await valid(mid))low=mid;else high=mid-1;
        }
        return low;
    };
    const toTakes=windows=>windows.map(([a,b],i)=>b-a-(i===0?carry.length:0));
    const feasible=[];
    let at=0;
    while(at<length){
        const take=await fit(at,length-at);
        if(at===0&&take<firstMin)return [];
        feasible.push([at,at+take]);
        at+=take;
        probe=take;
    }
    if(feasible.length<=1)return toTakes(feasible);
    const tokens=[];
    for(const [a,b] of feasible)tokens.push(await count(a,b));
    const average=tokens.reduce((a,b)=>a+b,0)/tokens.length;
    if(tokens.every(value=>Math.abs(value-average)<=average*.05))return toTakes(feasible);
    // Reverse greedy bounds tell us how early a cut may be moved while still
    // leaving enough capacity for the remaining number of windows.
    const suffixStarts=[length];
    for(let n=1;n<feasible.length;n++){
        const end=suffixStarts[n-1];
        suffixStarts.push(end-await fit(end,end,true));
    }
    let remainingTokens=tokens.reduce((a,b)=>a+b,0);
    const balanced=[];at=0;
    for(let left=feasible.length;left>0;left--){
        if(left===1){
            if(!await fits(at,length))return toTakes(feasible);
            balanced.push([at,length]);break;
        }
        const max=await fit(at,length-at-left+1);
        const low=Math.max(at+(at===0?firstMin:1),suffixStarts[left-1]),high=at+max;
        if(low>high)return toTakes(feasible);
        const pressure=async end=>{
            const t=await count(at,end);
            return {
                here:t,
                later:Math.max(0,remainingTokens-t)/(left-1),
                t,
            };
        };
        let lo=low,hi=high;
        while(lo<hi){
            const mid=Math.floor((lo+hi)/2),p=await pressure(mid);
            if(p.here<p.later)lo=mid+1;else hi=mid;
        }
        let cut=lo,p=await pressure(cut);
        if(cut>low){
            const prev=await pressure(cut-1);
            if(Math.max(prev.here,prev.later)+1e-9<Math.max(p.here,p.later)){cut--;p=prev;}
        }
        if(!await fits(at,cut))return toTakes(feasible);
        balanced.push([at,cut]);at=cut;remainingTokens=Math.max(0,remainingTokens-p.t);
    }
    return toTakes(balanced);
}
export function isSlothProviderContextRejection(error){
    // Only explicit rejection, never paid truncation, auth, rate limit or 5xx.
    let provider=false,status=null,knownCode=false,detail=[];
    for(let part=error,depth=0;part&&depth<6;part=part.cause,depth++){
        provider||=part.code==='STMB_PROVIDER_REQUEST_FAILED';
        if(Number.isInteger(part.status))status=part.status;
        if(/^(?:context_length_exceeded|context_window_exceeded|input_too_long|max_context_length_exceeded)$/iu.test(String(part.code||'')))knownCode=true;
        if(typeof part.providerBody==='string'){
            detail.push(part.providerBody);
            try{
                const data=JSON.parse(part.providerBody);
                if(/^(?:context_length_exceeded|context_window_exceeded|input_too_long|max_context_length_exceeded)$/iu.test(String(data?.error?.code??data?.code??'')))knownCode=true;
            }catch{}
        }
        detail.push(String(part.message||''));
    }
    if(!provider||status!==null&&![400,413,422].includes(status))return false;
    // ST's non-streaming ChatCompletionService forwards the provider message
    // but drops status and error.code. Require explicit overflow wording here.
    if(status===null)return knownCode||/context[_ -](?:length|window)[_ -]exceeded|max(?:imum)? context length (?:is |of )?\d+ tokens|too many input tokens|input_too_long/iu.test(detail.join(' '));
    return knownCode||(/context[_ -]length[_ -]exceeded|maximum context length|context window (?:limit|exceeded|is too small)|prompt (?:is )?too long|input (?:token count |length )?exceeds[^.]*limit|too many input tokens|(?:input|prompt) tokens[^.]*exceed[^.]*context/iu.test(detail.join(' ')));
}
export const slothCapacityRejected=(error,phase)=>error?.slothCollectionPhase===phase&&
    error.code==='STMB_SLOTH_INPUT_BUDGET';
const preflightBlocked = error => slothCapacityRejected(error,'Single collection');
const fitsNothing = ({code,budget}={}) => code==='STMB_SLOTH_INPUT_BUDGET'&&budget?.limit && budget.output >= budget.limit;
function smaller(tokens,error) {
    const b=error?.budget;
    const fraction=b?.input>0&&b.limit ? (b.limit-b.output-b.reserve)/b.input : 0.5;
    return Math.max(0,Math.min(tokens-1,Math.floor(tokens*Math.min(.8,Math.max(.1,fraction*.85)))));
}
const coveredIds = scenes => {
    const covered = new Set();
    for (const scene of scenes) for (const [a,b] of scene.collectedRanges ?? scene.segments)
        for (const id of scene.messageIds) if (id>=a && id<=b) covered.add(id);
    return covered;
};

/**
 * A local preflight can reduce token windows. A confirmed output cutoff can
 * continue on uncollected IDs. Provider refusals never trigger paid retries.
 * Each successful window stages its own Nexus changes against the preceding in-memory draft.
 * No caller-visible writes occur here; the ordinary approval/commit still owns all persistence.
 */
export async function collectWithAdaptiveSource({messages,initial,partialSource,run,advance,initialState,signal,
    verifyOrigin=()=>{},onBatch=()=>{},countSourceTokens,getSourceTokenContext}) {
    const check=()=>{signal?.throwIfAborted();verifyOrigin();};
    check();
    let limit=SLOTH_SOURCE_WINDOW_TOKENS;
    const countWindow=createSourceWindowCounter(countSourceTokens,getSourceTokenContext);
    let plan=await planSourceWindows(messages,0,[],limit,countWindow,signal);
    if(!messages.length)return run(messages,initialState,{initial,partialSource,splitContinuation:false});
    let direct=plan.length===1,shrankAfterCut=false;
    const resuming=new Set(),resumingOpen=new Set();
    let cursor=0,state=initialState,carry=[],rounds=0;
    const scenes=[],held=[],changesByUid=new Map(),unclassified=new Set(),parkedOpen=new Set(),earlierCovered=new Set();
    let partialReply=false,inputTokens=0,inputTokensExact=true,reviewFailed=false,skippedScenes=0,skippedNexusEdits=0,sceneProposed=0,nexusProposed=0;
    const sourceIds=messages.map(m=>m.id);
    while(cursor<messages.length) {
        check();
        if(!plan.length)plan=await planSourceWindows(messages,cursor,carry,limit,countWindow,signal);
        const take=plan[0]??0;
        if(!take&&carry.length){
            // The carried incident does not fit with even one new message.
            // Leave it pending rather than forcing completion or losing source.
            for(const m of carry)parkedOpen.add(m.id);
            carry=[];
            plan=[];
            limit=SLOTH_SOURCE_WINDOW_TOKENS;
            continue;
        }
        const fresh=messages.slice(cursor,cursor+take),window=[...carry,...fresh];
        const last=cursor+take===messages.length;
        check();
        if(!direct)onBatch({start:window[0].id,end:window.at(-1).id,
            done:sourceIds.length-messages.length+cursor,total:sourceIds.length});
        let result;
        try {
            result=await run(window,state,{initial:initial&&rounds===0,partialSource:partialSource||!last,
                splitContinuation:rounds>0});
        } catch(error) {
            if(signal?.aborted||error?.name==='AbortError')throw error;
            check();
            direct=false;
            // With no closed row there is no safe checkpoint. Try a smaller
            // token window once, and never repeat the same paid input.
            if(error?.code==='STMB_SLOTH_OUTPUT_TRUNCATED'&&!shrankAfterCut&&take>1){
                const tokens=await countWindow(window,0,window.length,signal);
                const reduced=Math.floor(Math.min(limit,tokens)/2);
                if(reduced<tokens){
                    const split=await planSourceWindows(window,0,[],reduced,countWindow,signal);
                    if(split.length>1&&split[0]>carry.length){
                        split[0]-=carry.length;
                        plan=[...split,...plan.slice(1)];
                        shrankAfterCut=true;
                        continue;
                    }
                }
            }
            // Keep preceding drafts on a bad later response. The unread tail stays pending.
            const continuationFailed=window.some(m=>resuming.has(m.id))&&
                (error?.cause?.code==='STMB_PROVIDER_REQUEST_FAILED'||error?.code==='STMB_SLOTH_PROVIDER_CONTEXT'||
                 error?.code==='STMB_PROVIDER_REQUEST_FAILED'||Number.isInteger(error?.status));
            if(scenes.length&&(continuationFailed||['STMB_SLOTH_MALFORMED_JSON','STMB_SLOTH_EMPTY_RESPONSE','STMB_SLOTH_OUTPUT_TRUNCATED','STMB_SLOTH_OUTPUT_LIMIT_SUSPECTED','STMB_SLOTH_SCENE_BODY'].includes(error?.code))){
                for(const message of messages.slice(cursor))unclassified.add(message.id);
                partialReply=true;
                skippedScenes++;
                break;
            }
            if (!preflightBlocked(error)||fitsNothing(error)) throw error;
            if(take>1){
                const tokens=await countWindow(window,0,window.length,signal);
                limit=smaller(Math.min(limit,tokens),error);
                plan=[];
                continue;
            }
            if(carry.length){
                // A long unresolved incident no longer fits; leave it pending.
                for(const m of carry)parkedOpen.add(m.id);
                carry=[];
                plan=[];
                limit=SLOTH_SOURCE_WINDOW_TOKENS;
                continue;
            }
            throw error;
        }
        check();
        if(direct&&!result.outputLimited)return result;
        // Carry forward explicitly open incidents, plus earlier open source not yet covered.
        // Ordinary omitted source remains pending and is never falsely marked collected.
        const covered=coveredIds(result.scenes);
        const boundary=window.at(-2)?.id??window.at(-1)?.id;
        const open=new Set(),retiredOpen=new Set();
        for(const event of result.plan?.deferred??[]){
            const ids=event.messageIds??[];
            const active=ids.some(id=>id>=boundary||!covered.has(id)&&!earlierCovered.has(id));
            for(const id of ids)(active?open:retiredOpen).add(id);
        }
        // Only a provider cutoff can resume this window. A complete response
        // with genuinely deferred incidents must not re-request those by itself.
        const progress=[...covered].some(id=>!earlierCovered.has(id));
        const remainder=result.outputLimited&&!result.uncertainSources&&progress
            ?window.filter(m=>!covered.has(m.id)&&!earlierCovered.has(m.id)):[];
        const resume=remainder.some(m=>!open.has(m.id));
        if(direct&&!resume)return result;
        direct=false;
        if(progress)shrankAfterCut=false;
        const assigned=new Set([...covered,...open,...result.scenes.flatMap(scene=>scene.messageIds??[])]);
        for(const m of window){
            if(assigned.has(m.id))unclassified.delete(m.id);
            else unclassified.add(m.id);
        }
        const priorCarry=new Set([...carry.map(m=>m.id),...resumingOpen]);
        for(const m of window){resuming.delete(m.id);resumingOpen.delete(m.id);}
        const nextCarry=window.filter(m=>open.has(m.id)||(priorCarry.has(m.id)&&!covered.has(m.id)&&!retiredOpen.has(m.id)));
        for(const id of covered)earlierCovered.add(id);
        const staged=advance(state,result);
        state=staged.state;
        if(staged.held)held.push(...staged.held);
        for(const change of staged.changes) {
            const previous=changesByUid.get(change.uid);
            changesByUid.set(change.uid,previous?{...change,action:previous.action,before:previous.before}:change);
        }
        scenes.push(...result.scenes);
        carry=nextCarry;
        inputTokens=inputTokens===null||!Number.isFinite(result.inputTokens)?null:inputTokens+result.inputTokens;
        inputTokensExact&&=result.inputTokensExact===true;
        reviewFailed||=result.reviewFailed===true;
        partialReply||=result.partialReply===true;
        skippedScenes+=result.skippedScenes??0;
        skippedNexusEdits+=result.skippedNexusEdits??0;
        sceneProposed+=result.collectionProposals?.scenes??result.scenes.length;
        nexusProposed+=result.collectionProposals?.nexusEdits??result.edits.length;
        rounds++;
        plan.shift();
        if(resume){
            // Requeue exact gaps ahead of untouched windows. Never modify the
            // caller's source array or send already completed IDs a second time.
            for(const m of nextCarry)if(earlierCovered.has(m.id))parkedOpen.add(m.id);
            for(const m of remainder){
                resuming.add(m.id);
                if(open.has(m.id)||priorCarry.has(m.id))resumingOpen.add(m.id);
            }
            messages=[...messages.slice(0,cursor),...remainder,...messages.slice(cursor+take)];
            plan.unshift(remainder.length);
            carry=[];
            continue;
        }
        cursor+=take;
        if(carry.length)plan=[];
    }
    check();
    // A parked incident did not fit into a later window and could not be
    // reconsidered safely. Preserve it rather than assuming completion.
    const covered=earlierCovered;
    const openIds=new Set([...carry.map(m=>m.id),...parkedOpen,...resumingOpen]);
    const openRanges=slothSourceRanges([...openIds].sort((a,b)=>a-b));
    scenes.sort((a,b)=>a.end-b.end||a.start-b.start);
    const changes=[...changesByUid.values()].filter(c=>c.action==='create'||c.before!==c.after);
    return {scenes,edits:changes,preparedNexus:{staged:state.nexus,changes,held},pendingRanges:slothSourceRanges(sourceIds.filter(id=>!covered.has(id))),openRanges,
        unclassifiedRanges:slothSourceRanges(sourceIds.filter(id=>unclassified.has(id)&&!covered.has(id)&&!parkedOpen.has(id))),
        partialReply,skippedScenes,skippedNexusEdits,reviewFailed,inputTokens,inputTokensExact:inputTokens!==null&&inputTokensExact,
        collectionProposals:{scenes:sceneProposed,nexusEdits:nexusProposed},splitBatches:rounds};
}

export async function reviewSlothDraftGroups(scenes,messages,ask,check=()=>{}){
    const review=async group=>{
        check();
        const ids=new Set(group.flatMap(scene=>scene.messageIds));
        const source=messages.filter(message=>ids.has(message.id));
        try{
            const response=await ask(group,source);
            check();
            const allowed=new Set(group.map(scene=>scene.id));
            if(!Array.isArray(response?.repairs)||response.repairs.some(row=>!allowed.has(row?.id)))throw Error('Summary review returned invalid repairs.');
            return response;
        }catch(error){
            check();
            if(!slothCapacityRejected(error,'Summary review')||group.length<2)throw error;
            const mid=Math.ceil(group.length/2);
            const left=await review(group.slice(0,mid));
            const right=await review(group.slice(mid));
            return {repairs:[...left.repairs,...right.repairs]};
        }
    };
    return review(scenes);
}
