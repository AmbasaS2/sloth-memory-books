// SPDX-License-Identifier: AGPL-3.0-only
import {eventSource,event_types,saveSettings} from '../../../../script.js';

// All open editors share the host's settings payload. Compare at the head
// of the queue, including after a confirmation dialog has been dismissed.
let tail;
export function queuePromptWrite(task){
    const result=(tail??Promise.resolve()).then(task);
    tail=result.catch(()=>{});
    return result;
}

export function checkPromptRevision(records,prior,draft){
    const conflict=()=>{throw Object.assign(new Error('Prompt changed'),{code:'PROMPT_CHANGED'});};
    if(prior?.id){
        const matches=records.filter(item=>item.id===prior.id);
        if(matches.length!==1||['name','text','responseFormat','writingMode','sharedKey','builtin']
            .some(key=>(matches[0][key]||'')!==(prior[key]||'')))conflict();
    }
    if(draft&&(!prior||prior.name!==draft.name)&&records.some(item=>item.id!==draft.id&&
        item.name.toLocaleLowerCase()===draft.name.toLocaleLowerCase()))conflict();
}

export async function commitPromptSettings(params,changes){
    const previous=new Map();
    for(const [key,value] of Object.entries(changes)){
        if(JSON.stringify(params[key])===JSON.stringify(value))continue;
        previous.set(key,params[key]);
        if(value===undefined)delete params[key];else params[key]=value;
    }
    if(!previous.size)return;
    // The host can consume HTTP errors and resolve without saving.
    let confirmed=false;
    const saved=()=>{confirmed=true;};
    eventSource.on(event_types.SETTINGS_UPDATED,saved);
    try{
        await saveSettings();
        if(!confirmed)throw new Error('Settings save not confirmed');
    }catch(error){
        for(const [key,value] of previous){
            if(params[key]!==changes[key])continue;
            if(value===undefined)delete params[key];else params[key]=value;
        }
        throw error;
    }finally{eventSource.removeListener(event_types.SETTINGS_UPDATED,saved);}
}
