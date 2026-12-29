// SPDX-License-Identifier: AGPL-3.0-only
// Reset eligibility without rewriting any lorebook or other chat.
const pairKey=roles=>roles?.nexus&&roles?.memory&&roles.nexus!==roles.memory?JSON.stringify([roles.nexus,roles.memory]):null;
const matches=(record,chatKey,roles)=>record?.chatKey===chatKey&&record.books?.nexus===roles?.nexus&&record.books?.memory===roles?.memory;
export function ignoresSlothBookCoverage(markers,chatKey,roles){
    const pair=pairKey(roles);
    return !!pair&&markers?.slothCollectionRestart?.[pair]===chatKey;
}
export function hasSlothCollectionHistory(markers,chatKey,roles){
    const pair=pairKey(roles);
    return !!pair&&(matches(markers?.slothCollection,chatKey,roles)||
        matches(markers?.slothSourceConflict,chatKey,roles)||
        markers?.slothLegacyCoverage?.[pair]?.chatKey===chatKey);
}
// Never treat an unreadable/malformed/partially deleted book as empty.
export function isVerifiedEmptySlothMemory(book){
    return !!book?.entries&&typeof book.entries==='object'&&!Array.isArray(book.entries)&&Object.keys(book.entries).length===0;
}
export function planSlothCollectionRestart(markers,chatKey,roles,{emptyBook}={}){
    const pair=pairKey(roles);
    if(!chatKey||!markers|| (emptyBook!==undefined&&
        (!isVerifiedEmptySlothMemory(emptyBook)||!hasSlothCollectionHistory(markers,chatKey,roles))))return null;
    const next={...markers};
    for(const field of ['slothCollection','slothSourceConflict','slothAutomatic','slothManualBoundary','slothCollectionDraft']){
        const record=markers[field];
        // Manual reset explicitly clears this chat's history. An automatic
        // reset never clears another role pair's receipt.
        if(emptyBook===undefined||matches(record,chatKey,roles)||
            (field==='slothManualBoundary'&&record?.chatKey===chatKey)||
            (field==='slothCollectionDraft'&&matches(markers.slothCollection,chatKey,roles)))delete next[field];
    }
    if(pair){
        if(next.slothLegacyCoverage){
            const legacy={...next.slothLegacyCoverage};delete legacy[pair];
            if(Object.keys(legacy).length)next.slothLegacyCoverage=legacy;else delete next.slothLegacyCoverage;
        }
        next.slothCollectionRestart={...next.slothCollectionRestart,[pair]:chatKey};
    }
    return next;
}
