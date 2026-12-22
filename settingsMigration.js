// SPDX-License-Identifier: AGPL-3.0-only
// Never share nested settings with an independently running installation.
export async function importLegacySettings(settings,save,headers) {
    if (Object.hasOwn(settings,'sloth_mb')) return;
    const previous = settings.STMemoryBooks;
    if (!previous || typeof previous !== 'object' || Array.isArray(previous)) return;
    const copy = structuredClone(previous);
    settings.sloth_mb = copy;
    await save();
    const result = await fetch('/api/settings/get',{method:'POST',headers:headers(),cache:'no-store'});
    if (!result.ok) throw Error('Cannot verify imported sloth_mb settings.');
    const document = JSON.parse((await result.json()).settings);
    if (JSON.stringify(document?.extension_settings?.sloth_mb) !== JSON.stringify(copy)) {
        throw Error('Could not verify imported sloth_mb settings. Reload before editing.');
    }
}

// The file API has no cross-device compare-and-swap. Recheck the destination
// under the same-origin lock and never replace an existing document.
export async function importPromptFiles(headers) {
    const names = ['summary-prompts','side-prompts','arc-prompts','context-settings'];
    const get = name => fetch('/user/files/'+name,{headers:headers(),cache:'no-store'});
    const post = (action,body) => fetch('/api/files/'+action,{
        method:'POST',headers:headers(),body:JSON.stringify(body),
    });
    const migrate = async () => {
        const urls = names.flatMap(key => ['stmb-','sloth_mb-'].map(prefix=>'/user/files/'+prefix+key+'.json'));
        const response = await post('verify',{urls});
        if (!response.ok) throw Error('Cannot check legacy prompt files.');
        const found = await response.json();
        for (const key of names) {
            const name='sloth_mb-'+key+'.json', source='stmb-'+key+'.json';
            if (typeof found['/user/files/'+source] !== 'boolean' ||
                typeof found['/user/files/'+name] !== 'boolean') throw Error('Incomplete prompt file inventory.');
            if (!found['/user/files/'+source] || found['/user/files/'+name]) continue;
            const old = await get(source);
            if (!old.ok) throw Error('Cannot read legacy prompt file.');
            const text = await old.text();
            JSON.parse(text);
            const current = await get(name);
            if (current.ok) continue;
            if (current.status !== 404) throw Error('Cannot verify prompt destination.');
            const upload = await post('upload',{name,data:btoa(unescape(encodeURIComponent(text)))});
            if (!upload.ok) throw Error('Cannot copy legacy prompt file.');
            const stored = await get(name);
            if (!stored.ok || await stored.text() !== text) throw Error('Prompt migration verification failed.');
        }
    };
    return navigator.locks?.request ? navigator.locks.request('sloth_mb:import',migrate) : migrate();
}

// Hydrate an independent working copy from the already-loaded chat. A normal
// host chat save persists it, and the next normal load reads it back. Never
// save or fetch a whole chat solely to initialize this namespace.
export function importChatMetadata(meta, hasChat) {
    if (!hasChat || !meta || Object.hasOwn(meta,'sloth_mb')) return false;
    const previous = meta.STMemoryBooks;
    if (!previous || typeof previous !== 'object' || Array.isArray(previous)) return false;
    meta.sloth_mb = structuredClone(previous);
    return true;
}
