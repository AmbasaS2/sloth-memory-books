// Copyright (C) 2026 AmbasaS2
// SPDX-License-Identifier: AGPL-3.0-only

import {stableHashString} from './clipReviewPolicy.js';

// A fixed-width record keeps all 12 content bytes and 4 timestamp bytes.
// Standard base64 never contains a hyphen, so an absent date stays distinct.
const WIDTH=22, NO_DATE='------';
function compactTurn(hex){
    const undated=hex.endsWith('--------');
    if(undated)hex=hex.slice(0,24);
    let encoded;
    if(Uint8Array.fromHex&&Uint8Array.prototype.toBase64){
        encoded=Uint8Array.fromHex(hex).toBase64({omitPadding:true});
    }else{
        let binary='';
        for(let i=0;i<hex.length;i+=2)binary+=String.fromCharCode(Number.parseInt(hex.slice(i,i+2),16));
        encoded=btoa(binary).slice(0,WIDTH);
    }
    return undated?encoded+NO_DATE:encoded;
}

// A collection addresses original turns. Host selections and visibility operations
// address rows. Never assign message numbers or flags to an inline archive.
const cache = new WeakMap();
export function invalidateSourceView(rows) { cache.delete(rows); }

function originals(row) {
    const a=row?.ILS_Data?.OriginalMessages, b=row?.extra?.ILS_Data?.OriginalMessages;
    if(a==null && b==null)return null;
    if(a && b && a!==b && JSON.stringify(a)!==JSON.stringify(b))return [];
    const children=a??b;
    return Array.isArray(children)?children:[];
}

export function sourceView(rows) {
    let view=cache.get(rows);
    // Native Hide can toggle an archive in place without a chat event.
    // Check only wrappers, never their source trees, on a cache hit.
    if(!view || view.length>rows.length || view.first!==rows[0] || view.last!==rows[view.length-1] ||
        view.archives?.some(({row,hidden})=>!!row.is_system!==hidden)){
        view={chat:rows,length:0,first:rows[0],stamps:[],blocks:[],alignments:new WeakMap(),
            start(i){return this.starts?.[i]??i;},
            slot(i){return i===this.chat.length?rows.length:this.slots?.[i]??i;},
            range(pair){return pair && this.starts?[this.start(pair[0]),this.start(pair[1]+1)-1]:pair;},
            plain(i){return this.chat[i]===rows[this.slot(i)];},
            // Hide is never forwarded to an archive or to the row containing it.
            visibleRanges(ranges){
                if(!this.slots)return ranges;
                const out=[];
                for(const [a,b] of ranges)for(let i=a;i<=b;i++)if(this.plain(i))add(out,i);
                return out;
            },
            // A compact index for count-only reads. Writes and Hide always
            // recheck the individual witnesses and the saved host snapshot.
            blocksThrough(count){
                let result='';
                for(let i=0;i<count;i+=32){
                    const end=Math.min(i+32,count);
                    if(!this.blocks[end]){
                        let block='';
                        for(let j=i;j<end;j++){
                            const m=this.chat[j];
                            block+=stableHashString(JSON.stringify([m?.name,m?.is_user,m?.original_avatar,m?.send_date,m?.extra?.gen_id]))+
                                stableHashString(m?.mes);
                        }
                        this.blocks[end]=stableHashString(block);
                    }
                    result+=this.blocks[end];
                }
                return result;
            },
            stamp(i,hash){
                const m=this.chat[i];
                if(!m || typeof m.mes!=='string')return '';
                return this.stamps[i]??=compactTurn(hash(JSON.stringify([m.name,m.mes,m.is_user,m.original_avatar??null])).slice(0,24)+
                    (m.send_date==null?'--------':hash(JSON.stringify([m.send_date,m.extra?.gen_id??null])).slice(0,8)));
            },
        };
        cache.set(rows,view);
    }
    for(let i=view.length;i<rows.length;i++){
        const children=originals(rows[i]);
        if(!children&&!view.slots)continue;
        if(!view.slots){
            view.chat=rows.slice(0,i);
            view.slots=Array.from(view.chat.keys());
            view.starts=view.slots.slice();
        }
        view.starts[i]=view.chat.length;
        if(!children){
            view.chat.push(rows[i]);
            view.slots.push(i);
            view.starts[i+1]=view.chat.length;
            continue;
        }
        const pending=[{m:rows[i],hidden:false}];
        while(pending.length){
            const {m,hidden}=pending.pop(),group=originals(m);
            if(group?.length){
                (view.archives??=[]).push({row:m,hidden:!!m.is_system});
                for(let j=group.length-1;j>=0;j--)pending.push({m:group[j],hidden:hidden||!!m.is_system});
            }else{
                if(group)view.ambiguous=true;
                view.chat.push(group?null:hidden&&m?{...m,is_system:true}:m);
                view.slots.push(i);
            }
        }
        view.starts[i+1]=view.chat.length;
    }
    view.last=rows.at(-1);
    view.length=rows.length;
    return view;
}

function add(ranges,id){
    const last=ranges.at(-1);
    if(last && last[1]+1===id)last[1]=id;
    else ranges.push([id,id]);
}

// The host supplies a per-chat integrity token. File names can be reused.
// Keep compact witnesses in chat metadata, never in the messages or a shared book.
export function linkSources(view,through,hash,owner){
    let turns='';
    for(let id=0;id<=through;id++)turns+=view.stamp(id,hash)||' '.repeat(WIDTH);
    return {owner,encoding:'b64',turns,blocks:view.blocksThrough(through+1)};
}

function align(view,links,hash,preview){
    if(view.alignments.has(links))return view.alignments.get(links);
    const remember=value=>{view.alignments.set(links,value);return value;};
    const {turns,encoding}=links;
    const width=encoding==='b64'?WIDTH:32, count=turns.length/width;
    if((encoding!==undefined&&encoding!=='b64')||!Number.isInteger(count))throw Error('Invalid collection links');
    if(preview&&links.blocks&&count<=view.chat.length&&view.blocksThrough(count)===links.blocks)return {same:true};
    // Read old receipts without rewriting them or changing undo snapshots.
    const old=i=>{
        const value=turns.slice(i*width,i*width+width);
        if(encoding)return value;
        if(value===' '.repeat(32))return ' '.repeat(WIDTH);
        if(!/^[0-9a-f]{24}(?:[0-9a-f]{8}|--------)$/.test(value))throw Error('Invalid collection links');
        return compactTurn(value);
    };
    let first=0;
    while(first<count){
        const current=view.stamp(first,hash), stored=old(first);
        // Older messages may acquire a timestamp when the host normalizes
        // the whole chat. Only tolerate this in an otherwise intact sequence.
        if(current!==stored&&!(stored.endsWith(NO_DATE)&&current.slice(0,16)===stored.slice(0,16)))break;
        first++;
    }
    if(first===count)return remember({same:true});
    // On a mismatch resolve individual unique, ordered witnesses. Never infer
    // a translation for the entire suffix from a single surviving message.
    const positions=new Map(),seen=new Set(),duplicates=new Set();
    for(let i=0;i<view.chat.length;i++){
        const token=view.stamp(i,hash);
        positions.set(token,positions.has(token)?-1:i);
    }
    for(let i=0;i<count;i++){
        const token=old(i);
        if(seen.has(token))duplicates.add(token);
        seen.add(token);
    }
    const mapping=new Map();
    let last=-1;
    for(let i=0;i<count;i++){
        const token=old(i),id=positions.get(token);
        if(id>last&&!duplicates.has(token)&&!token.endsWith(NO_DATE)){
            mapping.set(i,id);
            last=id;
        }
    }
    mapping.sourceLength=count;
    return remember({mapping});
}

function project(ranges,mapping,missing){
    const result=[];
    for(const [a,b] of ranges??[]){
        if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||a<0||b<a||b>=mapping.sourceLength)
            throw Error('Invalid source coverage');
        for(let i=a;i<=b;i++){
            if(mapping.has(i))add(result,mapping.get(i));
            else if(missing)add(missing,i);
        }
    }
    return result;
}

export function sourceState(rows,markers,key,owner,hash,reviewHash,preview=false){
    const view=sourceView(rows);
    const receipt=markers?.slothCollection, start=markers?.slothManualBoundary;
    const local=receipt?.chatKey===key;
    const saved=view.lastProjection;
    if(saved&&saved.receipt===receipt&&saved.owner===owner&&saved.key===key&&saved.start===start&&
        saved.review===markers?.slothLegacyCoverage&&saved.auto===markers?.slothAutomatic&&saved.markers===markers&&
        saved.conflict===markers?.slothSourceConflict&&(!saved.preview||preview))return saved.result;
    let next=markers;
    const set=(field,value)=>{
        if(next===markers)next={...markers};
        if(value)next[field]=value;
        else delete next[field];
    };
    if(local&&receipt.links){
        if(receipt.links.owner!==owner){
            for(const field of ['slothCollection','slothAutomatic','slothManualBoundary','slothLegacyCoverage','slothSourceConflict'])set(field);
        }else{
            const {mapping}=align(view,receipt.links,hash,preview);
            if(mapping){
                const review=[],savedRanges=project(receipt.savedRanges,mapping,review);
                const copy={...receipt,savedRanges,routes:[...(receipt.routes??[]),route(mapping)],openRanges:project(receipt.openRanges,mapping),
                    hideTail:(receipt.hideTail??[]).filter(([id])=>mapping.has(id)).map(([id,d])=>[mapping.get(id),d])};
                if(review.length)copy.reviewRanges=[...(receipt.reviewRanges??[]),...review];
                delete copy.sourceThrough;
                delete copy.sourceAnchor;
                set('slothCollection',copy);
                set('slothAutomatic');
            }
        }
    }
    if(start?.chatKey===key&&start.links){
        if(start.links.owner!==owner)set('slothManualBoundary');
        else{
            const {mapping}=align(view,start.links,hash,preview);
            if(mapping&&!mapping.has(start.anchor))set('slothManualBoundary',{...start,anchor:-1});
            else if(mapping?.has(start.anchor)){
                const anchor=mapping.get(start.anchor);
                set('slothManualBoundary',{...start,anchor,start:anchor+start.start-start.anchor,
                    fingerprint:reviewHash(view.chat,[[anchor,anchor]],true)});
            }
        }
    }
    for(const [pair,record] of Object.entries(next?.slothLegacyCoverage??{})){
        if(record?.chatKey!==key||!record.links)continue;
        const coverage={...next.slothLegacyCoverage};
        if(record.links.owner!==owner)delete coverage[pair];
        else{
            const {mapping}=align(view,record.links,hash,preview);
            if(!mapping)continue;
            const ranges=project(record.ranges,mapping);
            if(ranges.length)coverage[pair]={...record,ranges,fingerprint:reviewHash(view.chat,ranges,true)};
            else delete coverage[pair];
        }
        set('slothLegacyCoverage',coverage);
    }
    const result={view,markers:next,owner};
    view.lastProjection={receipt,owner,key,start,markers,review:markers?.slothLegacyCoverage,
        auto:markers?.slothAutomatic,conflict:markers?.slothSourceConflict,preview,result};
    return result;
}

// Keep the book's original ranges immutable. A route records only surviving
// runs, including their old and new offsets, since the previous collection.
function route(mapping){
    const runs=[];
    for(const [old,id] of mapping){
        const prev=runs.at(-1);
        if(prev&&old===prev[1]+1&&id-old===prev[2])prev[1]=old;
        else runs.push([old,old,id-old]);
    }
    return runs;
}

export function sceneSourceIds(entry,ids,receipt){
    for(const runs of receipt?.routes?.slice(entry.STMB_sourceRevision??0)??[]){
        let j=0;
        const moved=[];
        for(const id of ids){
            while(j<runs.length&&runs[j][1]<id)j++;
            if(!runs[j]||runs[j][0]>id)return null;
            moved.push(id+runs[j][2]);
        }
        ids=moved;
    }
    return ids;
}

// A pre-link receipt may still have independent witnesses in its inverse
// journal. Accept only unique, ordered matches for that exact transaction.
export function recoverJournal(view,receipt,journal,hash,owner){
    if(!owner||!receipt.undoTransactionId||journal?.phase!=='ready'||
        journal.id!==receipt.undoTransactionId||journal.chatKey!==receipt.chatKey||
        journal.roles?.nexus!==receipt.books.nexus||journal.roles?.memory!==receipt.books.memory||
        !Array.isArray(journal.source)||!journal.source.length)return null;
    const byDigest=new Map(),used=new Set(),mapping=new Map();
    for(const [id,m] of view.chat.entries()){
        if(!m?.send_date)continue;
        for(const swipe of m.swipe_id==null||m.swipe_id===0?[null,0]:[m.swipe_id]){
            const digest=hash(JSON.stringify([m.name,m.mes,m.is_user,false,m.send_date,swipe]));
            byDigest.set(digest,byDigest.has(digest)?-1:id);
        }
    }
    let last=-1;
    for(const [old,proof] of journal.source){
        const id=byDigest.get(proof);
        if(used.has(proof))return null;
        used.add(proof);
        if(id>=0){
            if(id<=last)return null;
            last=id;
            mapping.set(old,id);
        }
    }
    if(!mapping.size)return null;
    mapping.sourceLength=journal.source.at(-1)[0]+1;
    if([...(receipt.savedRanges??[]),...(receipt.openRanges??[])].some(pair=>pair[1]>=mapping.sourceLength))return null;
    const review=[],savedRanges=project(receipt.savedRanges,mapping,review);
    if(!savedRanges.length)return null;
    const next={...receipt,savedRanges,openRanges:project(receipt.openRanges,mapping),
        routes:[route(mapping)],links:linkSources(view,last,hash,owner),
        hideTail:(receipt.hideTail??[]).filter(([id])=>mapping.has(id)).map(([id,d])=>[mapping.get(id),d])};
    if(review.length)next.reviewRanges=review;
    delete next.sourceThrough;
    delete next.sourceAnchor;
    delete next.undoTransactionId;
    return next;
}
