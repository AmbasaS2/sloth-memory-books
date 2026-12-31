// SPDX-License-Identifier: AGPL-3.0-only
import {objectEnd,parseCollectionJson,repairAnswerEnvelope} from './slothSingleRecovery.js';

function fail(code){
    throw Object.assign(new Error('Invalid Workshop response.'),{code:'STMB_SLOTH_'+code});
}
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const number=x=>typeof x==='string'&&/^\d+$/.test(x.trim())&&Number.isSafeInteger(Number(x))?Number(x):x;
const key=s=>s.replace(/[_ -]/g,'').toLowerCase();

// Prefer the actual answer channel. Some adapters concatenate every text
// block, including reasoning. Do not use the reasoning channel as a fallback.
function answerText(raw,full){
    const choice=full?.choices?.[0],message=choice?.message;
    const content=message?.content??full?.content;
    if(Array.isArray(content)&&content.some(b=>/reason|think|analysis/i.test(b?.type))){
        return content.filter(b=>!b?.type||['text','output_text'].includes(b.type))
            .map(b=>typeof b?.text==='string'?b.text:'').join('');
    }
    if(typeof message?.content==='string'&&message.content.trim())return message.content;
    if(!content&&message?.reasoning_content&&raw===message.reasoning_content)return '';
    if(!content&&message?.reasoning&&raw===message.reasoning)return '';
    if(typeof raw==='string'&&raw.trim())return raw;
    const args=message?.tool_calls?.length===1&&message.tool_calls[0]?.function?.arguments;
    return typeof args==='string'?args:'';
}

// Repairs affect syntax only. In particular, never synthesize a closing
// quote, delimiter, missing body or identifier.
function readValue(source){
    try{return parseCollectionJson(source);}catch{
        const repaired=source.replace(/"(?:\\[\s\S]|[^"\\])*"|([{,])\s*([A-Za-z_]\w*)\s*:/g,
            (token,open,name)=>open?open+'"'+name+'":':token.replace(/[\r\n\t]/g,c=>JSON.stringify(c).slice(1,-1)));
        if(repaired!==source)return parseCollectionJson(repaired);
        return fail('MALFORMED_JSON');
    }
}

// Canonicalize only fields belonging to the current contract. A display
// number, an array position or an arbitrary "id" is never a Scene UID.
function fields(value,spec){
    if(!record(value))return value;
    const out={...value};
    const keys=Object.keys(value).map(k=>[k,key(k)]);
    for(const [name,aliases] of Object.entries(spec)){
        const expected=key(name);
        const names=keys.filter(([,k])=>k===expected||aliases.includes(k)).map(([k])=>k);
        if(!names.length)continue;
        // Optional presentation aliases may coexist (e.g. title and displayTitle).
        if(names.length>1&&names.some(k=>value[k]!==value[names[0]])){
            if(name==='reason'||name==='displayTitle'){
                out[name]=names.map(k=>value[k]).find(v=>typeof v==='string'&&v.trim())??'';
                continue;
            }
            return null;
        }
        for(const k of names)delete out[k];
        out[name]=value[names[0]];
    }
    return out;
}

const uidFields={uid:['sceneuid','sourceuid','entryuid','targetuid']};
const bodyFields={content:['body'],keywords:['keys']};
function draft(row){
    const value=fields(row,{...bodyFields,complete:[],possible:[],scene:[],title:[],result:[],timeline:[]});
    if(record(value)&&typeof value.complete==='string'&&/^(true|false)$/i.test(value.complete))
        value.complete=value.complete.toLowerCase()==='true';
    if(record(value)&&typeof value.possible==='string'&&/^(true|false)$/i.test(value.possible))
        value.possible=value.possible.toLowerCase()==='true';
    return value;
}
function candidate(row,merge){
    const value=fields(row,merge
        ?{uids:['sceneuids','sourceuids','entryuids'],displayTitle:['title'],reason:['explanation'],evidence:['citations']}
        :{...uidFields,reason:['explanation'],events:[]});
    if(!record(value))return value;
    if(!merge)return {...value,uid:number(value.uid)};
    if(typeof value.uids==='string'&&/^\s*\d+(?:\s*[,;]\s*\d+)+\s*$/.test(value.uids))value.uids=value.uids.split(/[,;]/);
    if(Array.isArray(value.uids))value.uids=[...new Set(value.uids.map(number))];
    if(typeof value.reason!=='string')value.reason='';
    if(typeof value.evidence==='string')value.evidence=value.evidence.split(/\r?\n/);
    if(Array.isArray(value.evidence))value.evidence=value.evidence.map(line=>{
        if(!record(line))return line;
        const text=line.text??line.quote??line.evidence;
        const uid=number(line.uid);
        return Number.isSafeInteger(uid)?'uid '+uid+': '+(typeof text==='string'?text:''):line;
    });
    return value;
}

function normalize(value,phase){
    if(!phase)return record(value)?value:null;
    let root,alternates=[],map;
    switch(phase){
        case 'Existing Scene merge candidates':
        case 'Workshop Scene split discovery': {
            const merge=phase==='Existing Scene merge candidates';
            root='candidates';alternates=merge?['mergecandidates']:['splitcandidates'];
            map=row=>candidate(row,merge);break;
        }
        case 'Workshop Scene split draft':
        case 'Scene causal split plan':
            root='parts';alternates=['splitparts'];map=draft;break;
        case 'Workshop keywords':
            root='results';map=row=>fields(row,{keys:['keywords'],reason:['explanation'],id:[],changes:[]});break;
        case 'Workshop draft translation':
            root='translations';map=row=>{
                const item=fields(row,{id:[],text:['translation']});
                return record(item)?{...item,id:number(item.id)}:item;
            };break;
        case 'Nexus health review':
            root='findings';map=row=>{
                const item=fields(row,{refs:['references'],reason:['explanation'],change:[]});
                if(record(item?.change)){
                    const change=fields(item.change,{edits:[],disableUids:[]});
                    if(!change)return null;
                    if(Array.isArray(change.edits))change.edits=change.edits.map(edit=>fields(edit,{...uidFields,content:['body']}));
                    item.change=change;
                }
                return item;
            };break;
        case 'Memory revision': {
            const item=fields(value,{edits:[],creates:[]});
            if(!record(item)||(!Array.isArray(item.edits)&&!Array.isArray(item.creates)))return null;
            for(const k of ['edits','creates'])if(Array.isArray(item[k]))
                item[k]=item[k].map(edit=>fields(edit,{id:[],uid:['targetuid'],content:['body']}));
            return item;
        }
        case 'Combined Scene draft':
        case 'Workshop Scene draft':
        case 'Shorten saved Scene': {
            const item=draft(value);
            return record(item)&&(item.possible===false||typeof (item.content??item.scene)==='string')?item:null;
        }
        default:return null;
    }
    const list=Array.isArray(value)?value:fields(value,{[root]:alternates})?.[root];
    if(!Array.isArray(list))return null;
    const rows=list.map(map);
    if(Array.isArray(value)&&(!rows.length||!rows.some(row=>record(row)&&(
        root==='candidates'?('uids' in row||'uid' in row):
        root==='parts'?('content' in row||'segments' in row):
        root==='findings'?('refs' in row||'change' in row):'id' in row))))return null;
    return {[root]:rows};
}

// Recovery is confined to independent, read-only discovery rows. Never
// salvage an unterminated list, a body, a sequence of edits or a split draft.
function discoveryRows(source,phase){
    if(!['Existing Scene merge candidates','Workshop Scene split discovery'].includes(phase))return null;
    const header=/^\{\s*"candidates"\s*:\s*\[/i.exec(source);
    if(!header||!/\]\s*\}$/.test(source))return null;
    const list=source.slice(header[0].length,source.lastIndexOf(']'));
    const candidates=[];
    let pos=0;
    while(pos<list.length){
        while(/\s/.test(list[pos]))pos++;
        if(pos===list.length)break;
        if(list[pos]!=='{')return null;
        const end=objectEnd(list,pos);
        if(end<0){
            // A fused row can unbalance its own brackets. Resync only at a
            // physical row boundary in an otherwise complete line-delimited list.
            const newline=list.indexOf('\n',pos);
            if(newline<0||!/\}\s*,\s*$/.test(list.slice(pos,newline)))return null;
            candidates.push(null);
            pos=newline+1;
            continue;
        }
        const row=list.slice(pos,end);
        let parsed=null;
        try{parsed=readValue(row);}catch{
            // GLM sometimes emits "displayTitle":"…":"…","evidence":…
            // Only the second display string is unlabelled, never a source field.
            const fixed=row.replace(/("displayTitle"\s*:\s*"(?:\\.|[^"\\])*")\s*:\s*("(?:\\.|[^"\\])*")(?=\s*,\s*"evidence"\s*:)/,
                '$1,"reason":$2');
            if(fixed!==row&&!/"reason"\s*:/.test(row)){
                try{parsed=readValue(fixed);}catch{ /* retain the rejected slot */ }
            }
        }
        candidates.push(parsed);
        pos=end;
        while(/\s/.test(list[pos]))pos++;
        if(pos<list.length&&list[pos++]!==',')return null;
    }
    return candidates.some(record)?{candidates}:null;
}

function match(value,phase){
    const direct=normalize(value,phase);
    if(direct||!record(value))return direct;
    const wrapped=['result','data','answer','output'].filter(k=>Object.hasOwn(value,k));
    if(wrapped.length===1){
        const inner=value[wrapped[0]];
        if(typeof inner!=='string')return normalize(inner,phase);
        try{return normalize(JSON.parse(inner),phase);}catch{return null;}
    }
    return null;
}

// Only an explicitly requested, read-only translation preview may preserve
// whole independent rows when the enclosing JSON was malformed or cut off.
// Stop at an ambiguous boundary; never complete a string or infer an ID.
function completeTranslationRows(source){
    const header=/^(?:\{\s*(?:"translations"|translations)\s*:\s*)?\[/i.exec(source);
    if(!header)return null;
    const translations=[];
    let pos=header[0].length;
    while(pos<source.length){
        while(/\s/.test(source[pos]))pos++;
        if(source[pos]!=='{')break;
        const end=objectEnd(source,pos);
        if(end<0)break;
        try{translations.push(readValue(source.slice(pos,end)));}catch{/* A damaged row is not accepted. */}
        pos=end;
        while(/\s/.test(source[pos]))pos++;
        if(source[pos++]!==',')break;
    }
    return translations.length?normalize({translations},'Workshop draft translation'):null;
}

export function parseWorkshopTranslationPreview(raw,phase,full){
    return parseWorkshopObject(raw,phase,full,{recoverTranslations:true});
}

// A last-resort, single-field request uses the answer channel, never reasoning.
// A JSON answer is still handled as a mapping; plain output is accepted only
// when the provider finished the response (checked by the caller).
export function parseWorkshopPlainTranslation(raw,phase,full){
    let input=answerText(raw,full).trim();
    while(/^<(think|analysis|reasoning)\b/i.test(input)){
        const tag=/^<(think|analysis|reasoning)\b[^>]*>/i.exec(input);
        const end=tag&&new RegExp('</'+tag[1]+'>','i').exec(input.slice(tag[0].length));
        if(!end)return fail('WORKSHOP_INCOMPLETE');
        input=input.slice(tag[0].length+end.index+end[0].length).trim();
    }
    if(!input||/^<\/(think|analysis|reasoning)>/i.test(input))return fail('EMPTY_RESPONSE');
    if(/^(?:```(?:json)?\s*)?(?:\{\s*(?:"translations"|translations)\s*:|\[\s*\{\s*"id"\s*:)/i.test(input)){
        const rows=parseWorkshopObject(input,'Workshop draft translation').translations;
        if(rows.length!==1||rows[0]?.id!==1||typeof rows[0]?.text!=='string')return fail('WORKSHOP_SCHEMA');
        return rows[0].text;
    }
    return input;
}

// Scan complete top-level values. Skip markup and examples with unrelated
// schemas. Quoted strings inside a value are opaque, including literal tags.
// Classify an unfinished fragment by its grammar, independently of engine error text.
// The completed probe is never returned as a response or used for recovery.
function incompleteJsonPrefix(body){
    const closers=[];
    let quoted=false,escape=-1;
    for(let i=0;i<body.length;i++){
        const c=body[i];
        if(quoted){
            if(escape===i-1)continue;
            if(c==='\\')escape=i;
            else if(c==='"')quoted=false;
        }else if(c==='"')quoted=true;
        else if(c==='{'||c==='[')closers.push(c==='{'?'}':']');
        else if((c==='}'||c===']')&&closers.pop()!==c)return false;
    }
    if(!closers.length)return false;
    const close=closers.reverse().join('');
    let tail='';
    if(quoted){
        const partial=escape<0?'':body.slice(escape+1);
        if(escape===body.length-1)tail='\\';
        else if(/^u[\da-f]{0,3}$/i.test(partial))tail='0'.repeat(5-partial.length);
        tail+='"';
    }else{
        const last=body.trimEnd().at(-1);
        if(last===':')tail='null';
        else if(last===',')tail=close[0]==='}'?'"":null':'null';
        else if(/(?:[.\d][eE][+-]?|\d\.|-)$/.test(body))tail='0';
        else{
            const word=/[a-z]{1,4}$/.exec(body)?.[0];
            if(word)tail=['true','false','null'].find(value=>value.startsWith(word))?.slice(word.length)??'';
        }
    }
    const probe=body+tail;
    try{JSON.parse(probe+close);return true;}catch{
        if(close[0]!=='}'||!probe.trimEnd().endsWith('"'))return false;
        try{JSON.parse(probe+':null'+close);return true;}catch{return false;}
    }
}

export function parseWorkshopObject(raw,phase,full,{recoverTranslations=false}={}){
    recoverTranslations=recoverTranslations&&phase==='Workshop draft translation';
    const input=repairAnswerEnvelope(answerText(raw,full),full).trim();
    if(!input)return fail('EMPTY_RESPONSE');
    if(input.startsWith('"')&&input.endsWith('"')){
        let decoded;
        try{decoded=JSON.parse(input);}catch{ /* quoted prose surrounding a value */ }
        if(typeof decoded==='string'){
            let value;
            try{value=readValue(decoded);}catch{return fail('WORKSHOP_EXTRACTION');}
            return match(value,phase)??fail('WORKSHOP_SCHEMA');
        }
    }
    if(/^\[\s*\]$/.test(input)&&['Existing Scene merge candidates','Workshop Scene split discovery'].includes(phase))return {candidates:[]};
    const starts=/<(\/?)(think|analysis|reasoning)\b[^>]*>|[\[{]/gi;
    let found,issue='WORKSHOP_EXTRACTION',token,reasoning;
    while((token=starts.exec(input))){
        if(token[2]){
            if(token[1]){
                if(!reasoning)found=undefined;
                if(reasoning===token[2].toLowerCase())reasoning=null;
            }else reasoning=token[2].toLowerCase();
            continue;
        }
        const start=token.index;
        let pos=start+1;
        while(/\s/.test(input[pos]))pos++;
        if(token[0]==='['&&!['{',']','"','['].includes(input[pos]))continue;
        if(token[0]==='{'&&!['"','}'].includes(input[pos])&&!/^[A-Za-z_]\w*\s*:/.test(input.slice(pos,pos+80)))continue;
        const end=objectEnd(input,start);
        if(reasoning){
            if(end>0)starts.lastIndex=end;
            continue;
        }
        if(end<0){
            const body=input.slice(start);
            const recovered=recoverTranslations&&completeTranslationRows(body);
            if(recovered){
                if(found)return fail('WORKSHOP_EXTRACTION');
                return recovered;
            }
            const lines=/^\{\s*"candidates"\s*:\s*\[[^\S\n]*\n(?:[ \t]*\{[^\n]*\}[ \t]*,?[ \t]*\r?\n)+[ \t]*\]\s*\}/.exec(body);
            const partial=lines&&discoveryRows(lines[0],phase);
            if(partial){
                if(found)return fail('WORKSHOP_EXTRACTION');
                found=normalize(partial,phase);
                starts.lastIndex=start+lines[0].length;
                continue;
            }
            issue=incompleteJsonPrefix(body)?'WORKSHOP_INCOMPLETE':'MALFORMED_JSON';
            if(!found)break;
            continue;
        }
        starts.lastIndex=end;
        const source=input.slice(start,end);
        let value;
        try{value=readValue(source);}catch{
            value=discoveryRows(source,phase);
            if(!value&&recoverTranslations){
                const recovered=completeTranslationRows(source);
                if(recovered){
                    if(found)return fail('WORKSHOP_EXTRACTION');
                    found=recovered;
                    continue;
                }
            }
            if(!value){issue='MALFORMED_JSON';continue;}
        }
        const result=match(value,phase);
        if(!result){
            if(phase||source===input)issue='WORKSHOP_SCHEMA';
            continue;
        }
        if(found){
            if(phase&&JSON.stringify(found)===JSON.stringify(result))continue;
            return fail('WORKSHOP_EXTRACTION');
        }
        found=result;
    }
    return found??fail(issue);
}
