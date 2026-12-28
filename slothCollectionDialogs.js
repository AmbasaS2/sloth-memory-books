// Copyright (C) 2026 AmbasaS2
// SPDX-License-Identifier: AGPL-3.0-only

import { Popup, POPUP_TYPE, POPUP_RESULT } from '../../../popup.js';
import { translate } from '../../../i18n.js';
import { escapeHtml } from '../../../utils.js';
import { parseSlothMiniRange } from './slothMiniMenu.js';
import { slothSourceRanges } from './nexusCollectionPolicy.js';
import { markStmbPopup } from './utils.js';

const tr = (key, fallback) => translate(fallback, 'sloth_mb_' + key);
const label = (key, fallback) => tr('SlothRun' + key, fallback);
const html = value => escapeHtml(String(value ?? ''));
const number = value => Number(value).toLocaleString();
const ranges = values => values.map(([a, b]) => a === b ? '#' + a : '#' + a + '–#' + b).join(', ') || '—';
const pair = (key, value) => '<dt>' + html(key) + '</dt><dd>' + html(value) + '</dd>';
const summary = contents => '<dl class="sloth_mb-mini-range-summary">' + contents + '</dl>';
const icon = name => '<i class="fa-solid fa-' + name + '" aria-hidden="true"></i>';
const heading = (title, glyph) => '<h3 class="sloth_mb-collection-heading">' + icon(glyph) + html(title) + '</h3>';

function firstSourceIndexAtOrAfter(messages, id, sourceSlot) {
    let low = 0, high = messages.length;
    while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if (sourceSlot(messages[middle].id) < id) low = middle + 1;
        else high = middle;
    }
    return low;
}

export async function showSlothCollectionPreflight(messages, {
    roleNames, profileName, promptName, maxResponseTokens, hideAfter, keepRecent, reviewSummaries, createOnSave,
    interactiveRange, localPreview=false, chatLength, markedRange, prepareRange, sourceSlot=id=>id, show,
}) {
    const title = interactiveRange ? tr('SlothMiniPartial', 'Collect a range') : tr('SlothCollectionTitle', 'Collect memories');
    const root = document.createElement('div');
    root.className = 'sloth_mb-sloth-review sloth_mb-mini-input sloth_mb-collection-preflight';
    root.innerHTML = heading(title, 'book') + '<section class="sloth_mb-collection-range-card">' +
        '<div class="sloth_mb-collection-range-line" data-sloth_mb-run-source aria-live="polite"></div>' + (interactiveRange
        ? '<div data-sloth_mb-run-remaining class="sloth_mb-collection-range-line" aria-live="polite"></div>' +
            '<label class="sloth_mb-sloth-edit">' + html(tr('SlothStatsRange', 'Message ranges')) +
            '<input class="text_pole" autofocus data-sloth_mb-run-range placeholder="' +
            html(tr('ExampleRange', 'Example) 120-145')) + '"></label>' +
            (markedRange ? '<button type="button" class="menu_button sloth_mb-mini-marked" data-sloth_mb-run-marked>' +
                html(tr('SlothMiniMarked', 'Use marked scene') + ' ' + ranges([markedRange])) + '</button>' : '')
        : '') +
        '<small>' + html(label('RangeHelp', 'Collected messages are skipped unless needed to revisit unfinished events. Unfinished source stays visible.')) + '</small>' +
        '</section>' +
        summary(pair(label('Destination', 'Save to'), createOnSave
            ? label('CreateDestination', 'Created and linked on the first save')
            : roleNames.nexus + ' + ' + roleNames.memory) +
            pair(label('Profile', 'Collection AI'), profileName) +
            pair(label('Prompt', 'Summary prompt'), promptName) +
            (Number.isSafeInteger(maxResponseTokens)&&maxResponseTokens>0?pair(tr('SlothMaxResponseTokens','Max response tokens'),number(maxResponseTokens)):'') +
            pair(label('Hide', 'Hide'), hideAfter
                ? label('HideOn', 'Keep {{count}} recent saved messages visible.').replace('{{count}}', number(keepRecent))
                : label('HideOff', 'Off'))) +
        (reviewSummaries ? '<small>' + html(tr('SlothSummaryReviewHelp', 'The selected summary review AI may make one extra request.')) + '</small>' : '') +
        '<label class="sloth_mb-sloth-edit">' + html(label('Focus', 'One-time collection request (optional)')) +
        '<textarea class="text_pole" rows="3" data-sloth_mb-run-focus></textarea></label>' +
        '<small>' + html(label('FocusHelp', 'Added to the selected summary prompt for this collection only.')) + '</small>';

    const rangeInput = root.querySelector('[data-sloth_mb-run-range]');
    const rangeSummary = root.querySelector('[data-sloth_mb-run-source]');
    const remainingSummary = root.querySelector('[data-sloth_mb-run-remaining]');
    const focus = root.querySelector('[data-sloth_mb-run-focus]');
    let confirmed = null;
    const slots=rows=>slothSourceRanges([...new Set(rows.map(m=>sourceSlot(m.id)))]);
    const selectRange = range => range ? messages.slice(firstSourceIndexAtOrAfter(messages, range[0],sourceSlot),
        firstSourceIndexAtOrAfter(messages, range[1] + 1,sourceSlot)) : [];
    const display = (rows, note = '', knownRanges = null) => {
        const count = number(rows.length);
        rangeSummary.innerHTML = '<div><small>' + html(label('Source', 'Messages to collect')+(localPreview?' ('+tr('Clip_FormatPreview','Preview')+')':'')) +
            '</small><strong>' + html(ranges(knownRanges??slots(rows))) + '</strong></div>' +
            '<span class="sloth_mb-collection-count">' + html(label('SourceCount', '{{count}} messages').replace('{{count}}', count)) + '</span>' +
            (note ? '<small class="sloth_mb-collection-range-note">' + html(note) + '</small>' : '');
    };
    const invalidRange = () => tr('Toast_InvalidRangeFormat', 'Invalid range format. Use X-Y');
    const emptyRange = () => tr('SlothNoSource', 'No new visible messages need collection.');
    const popup = markStmbPopup(new Popup(root, POPUP_TYPE.CONFIRM, '', {
        wide: false, allowVerticalScrolling: true,
        okButton: tr('SlothCollectionTitle', 'Collect memories'),
        cancelButton: tr('Cancel', 'Cancel'),
        onClosing: ({ result }) => {
            if (result !== POPUP_RESULT.AFFIRMATIVE || !rangeInput) return true;
            const range = parseSlothMiniRange(rangeInput.value, chatLength);
            const preview = selectRange(range);
            if (!range || !preview.length) {
                display(preview, !range ? invalidRange() : emptyRange());
                return false;
            }
            // The callback only checks the loaded chat. Never wait for book
            // reads, tokenizer requests or a second native Popup completion.
            try {
                confirmed = prepareRange(range, preview);
                return Boolean(confirmed);
            } catch (error) {
                confirmed = null;
                display(preview, error.message);
                return false;
            }
        },
    }));
    popup.dlg.classList.add('sloth_mb-mini-collection-popup');
    if (rangeInput) popup.dlg.classList.add('sloth_mb-range-picker');
    const ok = popup.dlg.querySelector('.popup-button-ok');
    const setDisabled = disabled => {
        ok.toggleAttribute('disabled', disabled);
        ok.setAttribute('aria-disabled', String(disabled));
    };
    const updateRange = () => {
        confirmed = null;
        const range = parseSlothMiniRange(rangeInput.value, chatLength);
        const selection = selectRange(range);
        setDisabled(!selection.length);
        display(selection, !range && rangeInput.value.trim() ? invalidRange() :
            range && !selection.length ? emptyRange() : '');
    };
    if (rangeInput) {
        // Only this static preview uses the local receipt; authoritative book
        // coverage will be checked after confirmation.
        const remaining = slots(messages);
        if (remainingSummary) remainingSummary.innerHTML = '<div><small>' +
            html(label('Remaining', 'Messages left ({{count}})').replace('{{count}}', number(messages.length)) +
                ' (' + tr('Clip_FormatPreview', 'Preview') + ')') + '</small><strong>' +
            html(ranges(remaining)) + '</strong></div>';
        // A gap in eligible source is not an incident boundary. Default to the
        // full remaining span and show only the actual eligible messages.
        if (remaining.length) rangeInput.value = remaining[0][0] + '-' + remaining.at(-1)[1];
        setDisabled(!remaining.length);
        display(messages, '', remaining);
        rangeInput.addEventListener('input', updateRange);
        root.querySelector('[data-sloth_mb-run-marked]')?.addEventListener('click', () => {
            rangeInput.value = markedRange.join('-');
            updateRange();
        });
    } else {
        display(messages);
    }
    if (await show(popup) !== POPUP_RESULT.AFFIRMATIVE) return null;
    if (rangeInput && !confirmed) throw new Error(invalidRange());
    return { oneTimeRequest: focus.value.trim(), ...(confirmed ?? {}) };
}

export function openSlothCollectionProgress(cancel, started = Date.now()) {
    const root = document.createElement('div');
    const steps = [
        label('Prepare', 'Prepare source'), label('Write', 'Write memories'), label('Verify', 'Save and verify results'),
    ];
    root.className = 'sloth_mb-sloth-review sloth_mb-mini-input sloth_mb-collection-progress';
    root.innerHTML = heading(label('InProgress', 'Collecting memories'), 'book') +
        '<progress max="3" value="0" aria-label="' + html(label('InProgress', 'Collecting memories')) + '"></progress>' +
        '<ol class="sloth_mb-collection-steps">' + steps.map(step =>
            '<li><span>' + html(step) + '</span><span data-sloth_mb-phase-status></span></li>').join('') + '</ol>' +
        '<div class="sloth_mb-collection-progress-line"><span role="status"></span><time></time></div>' +
        '<small data-sloth_mb-save-note hidden>' + html(label('SaveLocked', 'Collection cannot be canceled during saving.')) + '</small>';
    const cancelButton = document.createElement('button');
    cancelButton.type = 'button';
    cancelButton.className = 'menu_button';
    cancelButton.textContent = tr('SlothCancelCollection', 'Cancel memory collection');
    const progress = root.querySelector('progress');
    const rows = Array.from(root.querySelectorAll('[data-sloth_mb-phase-status]'));
    const phaseMessage = root.querySelector('[role="status"]');
    const clock = root.querySelector('time');
    const saveNote = root.querySelector('[data-sloth_mb-save-note]');
    let closing = false;
    let saving = false;
    let canceled = false;
    const requestCancel = () => {
        if (closing || saving || canceled) return;
        canceled = true;
        cancelButton.disabled = true;
        cancel();
    };
    cancelButton.addEventListener('click', requestCancel);
    const popup = markStmbPopup(new Popup(root, POPUP_TYPE.TEXT, '', {
        okButton: false, wide: false, allowVerticalScrolling: true,
        onClosing: () => {
            if (!closing) requestCancel();
            return closing;
        },
    }));
    popup.buttonControls.append(cancelButton);
    popup.dlg.classList.add('sloth_mb-mini-collection-popup', 'sloth_mb-collection-progress-popup');
    const tick = () => {
        const seconds = Math.floor((Date.now() - started) / 1000);
        if (document.hidden) return;
        const value = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
        if (clock.textContent !== value) clock.textContent = value;
    };
    tick();
    const shown = popup.show();
    const timer = setInterval(tick, 3000);
    return {
        update(phase, message, saveStarted = false) {
            saving ||= saveStarted;
            tick();
            progress.value = phase + 1;
            rows.forEach((row, i) => {
                const active = i === phase;
                row.parentElement.setAttribute('aria-current', active ? 'step' : 'false');
                row.textContent = i < phase ? label('StepDone', 'Done')
                    : active ? label('StepActive', 'In progress') : label('StepWaiting', 'Waiting');
            });
            phaseMessage.textContent = message;
            cancelButton.disabled = saving || canceled;
            saveNote.hidden = !saving;
        },
        async close() {
            clearInterval(timer);
            closing = true;
            if (popup.dlg.open) await popup.completeCancelled();
            await shown;
        },
    };
}

function localizedSlothIssue(reason) {
    const rules=[
        [/^Scene source range is invalid\./,'Range','The original message range is invalid.'],
        [/^Scene (?:has no recorded outcome|body or outcome is missing or invalid|completion is missing or invalid)\./,'Scene','The memory body, outcome or completion field is missing or invalid.'],
        [/^Conflicting completed and unfinished classification\./,'Conflict','The same incident is marked both complete and unfinished.'],
        [/^Nexus (?:UID .*ambiguous\/missing|edit needs existing numeric UID)/,'Target','The target lorebook entry is missing or ambiguous.'],
        [/^Nexus exact text does not match uniquely:/,'Span','The existing text to replace could not be located uniquely.'],
        [/^Special\/disabled Nexus entry cannot be edited\./,'Protected','The destination is a protected or disabled entry.'],
        [/^Historical source slice cannot change live continuity\./,'Historical','An older source range cannot change the live continuity.'],
        [/^Nexus UID does not match the requested role:/,'Role','The target does not match the requested memory role.'],
        [/^(?:Invalid or oversized Nexus edits array|Nexus edit has empty text|Invalid Nexus entry kind|Invalid Nexus edit action)/,'Format','The proposed edit has a missing or invalid field.'],
    ];
    const known=rules.find(([pattern])=>pattern.test(reason));
    return known?tr('SlothIssue'+known[1],known[2]):reason;
}
export function renderSlothRecoveryIssues(issues) {
    if(!Array.isArray(issues)||!issues.length)return '';
    const rows=issues.slice(0,80).map(issue=>{
        const row=Number.isSafeInteger(issue?.row)?' #'+issue.row:'';
        const kind=issue?.type==='scene'?label('Scenes','New Scenes'):label('NexusChanges','Nexus changes');
        const title=typeof issue?.title==='string'&&issue.title.trim()?' · '+issue.title.slice(0,180):'';
        const reason=String(issue?.reason??'');
        return '<li><strong>'+html(kind+row+title)+'</strong> · '+html(localizedSlothIssue(reason).slice(0,500))+'</li>';
    }).join('');
    return '<details><summary>'+html(tr('SlothRecoveryIssueTitle','Validation details'))+' ('+html(String(issues.length))+')</summary><ul>'+rows+'</ul></details>';
}

// Keep the review popup and its translation session alive if the user
// backs out of cancellation. Never await nested UI in the host close hook:
// Popup.complete keeps mutable result state until that hook returns.
export async function confirmSlothCollectionDiscard(signal,{side=false}={}) {
    if(signal?.aborted)return true;
    const root=document.createElement('div');
    root.className='sloth_mb-sloth-review sloth_mb-sloth-confirm-review sloth_mb-collection-discard';
    root.innerHTML=heading(side?label('SideDiscardTitle','Cancel Side Prompts?'):label('DiscardTitle','Cancel memory collection?'),'circle-question')+
        '<p>'+html(side?label('SideDiscardBody','The Side Prompt changes from this run will not be saved.'):label('DiscardBody','The memories and Side Prompt changes from this collection will not be saved.'))+'</p>'+
        '<p>'+html(label('DiscardHide','The original chat will remain unchanged. No messages will be hidden.'))+'</p>';
    const confirmation=markStmbPopup(new Popup(root,POPUP_TYPE.CONFIRM,'',{
        wide:false,allowVerticalScrolling:true,
        okButton:side?label('SideDiscardAction','Cancel Side Prompts'):tr('SlothCancelCollection','Cancel memory collection'),
        cancelButton:label('ContinueReview','Continue reviewing'),
        defaultResult:POPUP_RESULT.NEGATIVE,
    }));
    const close=()=>{void confirmation.completeCancelled();};
    signal?.addEventListener('abort',close,{once:true});
    try{return await confirmation.show()===POPUP_RESULT.AFFIRMATIVE||!!signal?.aborted;}
    finally{signal?.removeEventListener('abort',close);}
}

/** Local close guard shared by memory and Side Prompt previews. The parent
 * remains mounted (including edits and translations) until discard is confirmed. */
export function createSlothReviewCloseGuard(getPopup,{signal,side=false,valid=()=>true}={}){
    let confirming=false,discardConfirmed=false;
    return ({result})=>{
        if(signal?.aborted||discardConfirmed)return true;
        if(confirming)return false;
        if(result===POPUP_RESULT.AFFIRMATIVE)return valid();
        confirming=true;
        void (async()=>{
            try{
                const discard=await confirmSlothCollectionDiscard(signal,{side});
                if(discard||signal?.aborted){
                    discardConfirmed=true;
                    const popup=getPopup();
                    if(popup.dlg.open)await popup.completeCancelled();
                }
            }catch(error){console.warn('🦥 STMemoryBooks','Could not confirm collection cancellation.',error);}
            finally{confirming=false;}
        })();
        return false;
    };
}

export function nexusHoldReason(item){
    const reason={
        Target:['Target','Missing or ambiguous target'],
        Conflict:['Conflict','Conflicting changes to the same entry'],
        Protected:['Protected','Protected entry or archive'],
        Singleton:['Singleton','Core or Current Continuity already exists'],
        Dependency:['Dependency','A required change is missing or held'],
        Body:['Body','Missing or incomplete replacement text'],
    }[item.reason]??['Target','Missing or ambiguous target'];
    return [item.title||item.kind,item.uid!=null?'UID '+item.uid:'',tr('NexusHold'+reason[0],reason[1])].filter(Boolean).join(' · ');
}
export async function showSlothCollectionResult(result, { review = false, signal, show = popup => popup.show() } = {}) {
    const { status, message, scenes = [], reused = 0, nexusChanges = [], heldNexus = [], savedRanges = [],
        remainingRanges = [], remainingInRange = 0, remainingCount = remainingInRange, unclassifiedRanges = [], openRanges = [], hiddenMessages, hiddenRanges = [], hideAfter, elapsed,
        skippedScenes = 0, skippedNexusEdits = 0, undoId = '', canRetry = false, sideCount = 0 } = result;
    const {sideMessage,retrySides,noWrites}=result;
    const title = review ? label('ReviewTitle', 'Review collected memories') : label('Result', 'Collection result');
    const statusText = review ? label('ReviewPending', 'Ready to save') : ({
        saved: label('SavedToBooks', 'Saved to lorebooks'),
        recovered: tr('SlothStatsRecovered', 'Recovered'),
        partial: label('Partial', 'Partially completed'),
        held: tr('SlothStatsHeld', 'Held for recovery'),
        empty: tr('SlothStatsEmpty', 'Nothing to save'),
        failed: tr('SlothStatsFailed', 'Failed'),
        cancelled: tr('SlothStatsCancelled', 'Cancelled'),
        uncertain: tr('SlothStatsUncertain', 'Save unverified'),
        blocked: tr('SlothStatsBlocked', 'Blocked before sending'),
    })[status];
    const sceneRows = scenes.map(entry => '<details data-sloth_mb-workshop-translation-group><summary class="sloth_mb-collection-review-summary"><span class="sloth_mb-collection-summary-inner"><span class="sloth_mb-collection-summary-title"><span data-sloth_mb-workshop-translate>' + html(entry.comment) + '</span>' +
        (entry.STMB_sourceRanges?.length ? '<small>' + html(ranges(entry.STMB_sourceRanges)) + '</small>' : '') +
        '</span></span></summary><pre data-sloth_mb-workshop-translate>' + html(entry.content) + '</pre></details>').join('');
    const nexusRows = nexusChanges.map(change => '<details data-sloth_mb-workshop-translation-group><summary class="sloth_mb-collection-review-summary"><span class="sloth_mb-collection-summary-inner"><span class="sloth_mb-collection-summary-title"><span data-sloth_mb-workshop-translate>' + html(change.title) + '</span></span></span></summary>' +
        (change.before ? '<h4>' + html(tr('SlothHealthReviewBefore', 'Before')) + '</h4><pre data-sloth_mb-workshop-translate>' + html(change.before) + '</pre>' : '') +
        '<h4>' + html(tr('SlothHealthReviewAfter', 'After')) + '</h4><pre data-sloth_mb-workshop-translate>' + html(change.after) + '</pre></details>').join('');
    const metric = (text, count) => '<div><small>' + html(text) + '</small><strong>' + html(number(count)) + '</strong></div>';
    const complete = hiddenMessages !== undefined;
    // Compare actual message coverage rather than array shape (adjacent
    // ranges may have been partitioned differently).
    const normalizedRanges=values=>{
        const merged=[];
        for(const [a,b] of [...values].sort((x,y)=>x[0]-y[0]||x[1]-y[1])){
            const last=merged.at(-1);
            if(last&&a<=last[1]+1)last[1]=Math.max(last[1],b);
            else merged.push([a,b]);
        }
        return JSON.stringify(merged);
    };
    const same=(a,b)=>normalizedRanges(a)===normalizedRanges(b);
    const combined=complete&&hideAfter&&hiddenMessages!==null&&savedRanges.length>0&&same(savedRanges,hiddenRanges);
    const combinedOpen=(remainingCount||complete)&&remainingRanges.length>0&&same(remainingRanges,openRanges);
    const root = document.createElement('div');
    root.className = 'sloth_mb-sloth-review sloth_mb-mini-input sloth_mb-collection-result';
    root.innerHTML = (review ? '<div class="sloth_mb-collection-review-heading"><h3 class="sloth_mb-collection-heading">' + icon('book') +
        '<span>' + html(title) + '</span><button type="button" class="sloth_mb-collection-review-help-toggle" aria-expanded="false" aria-controls="sloth_mb-collection-review-help" aria-label="' + html(statusText) + '">' +
        icon('circle-info') + '</button></h3></div><p id="sloth_mb-collection-review-help" class="sloth_mb-collection-review-help" hidden>' +
        html(label('ReviewHelp', 'Translate all previews new Scenes and Nexus changes together. Save keeps the original text. Cancel discards this collection.')) + '</p>' :
        heading(title, 'book') + '<div class="sloth_mb-collection-result-state" data-status="' + html(status) + '"><strong>' +
        icon(review ? 'circle-info' : ['saved', 'recovered'].includes(status) ? 'circle-check' : ['empty', 'cancelled'].includes(status) ? 'circle-info' : 'triangle-exclamation') +
        html(statusText) + '</strong>' + (message ? '<p>' + html(message) + '</p>' : '') + '</div>') +
        (review && sideMessage ? '<p data-side-warning>' + html(tr('SideHeld', 'Not saved')+' · '+sideMessage) + '</p>' : '') +
        (review || complete || status === 'empty' ? '<div class="sloth_mb-collection-metrics">' +
            metric(label('Scenes', 'New Scenes'), scenes.length) + metric(label('NexusChanges', 'Nexus changes'), nexusChanges.length) +
            metric(label('RemainingMetric', 'Uncollected messages'), remainingCount) + '</div>' : '') +
        (sceneRows ? '<section><h4>' + html(label('SavedScenes', 'New memories')) + '</h4>' + sceneRows + '</section>' : '') +
        (reused ? '<small>' + html(label('Reused', '{{count}} already saved Scenes reused.').replace('{{count}}', number(reused))) + '</small>' : '') +
        (nexusRows ? '<section><h4>' + html(label('NexusChanges', 'Nexus changes')) + '</h4>' + nexusRows + '</section>' : '') +
        (heldNexus.length?'<section class="sloth_mb-sloth-warning"><h4>'+html(tr('NexusHoldTitle','Held Nexus proposals'))+' · '+number(heldNexus.length)+'</h4>'+
            heldNexus.map(item=>'<details><summary>'+html(nexusHoldReason(item))+'</summary><pre>'+html(item.content)+'</pre></details>').join('')+
            '<small>'+html(tr('NexusHoldHint','Review held Nexus proposals in Memory Books.'))+'</small></section>':'')+
        summary((combined ? pair(review ? label('ProposedSavedHidden', 'Save and hide') : label('SavedHidden', 'Saved and hidden'), ranges(savedRanges)) :
            (review ? pair(label('ProposedRange', 'Ranges to save'), ranges(savedRanges)) : complete ? pair(label('SavedRange', 'Saved ranges'), ranges(savedRanges)) : '') +
            (hiddenMessages === undefined ? '' : pair(review ? label('ProposedHide', 'Ranges to hide') : label('Hide', 'Hide'),
                !hideAfter ? label('HideOff', 'Off') : hiddenMessages === null
                    ? tr('SlothStatsNotVerified', 'Not verified') : ranges(hiddenRanges)))) +
            (remainingCount || hiddenMessages !== undefined
                ? pair(combinedOpen ? label('RemainingOpen', 'Uncollected messages (unfinished)') : label('RemainingMetric', 'Uncollected messages'), ranges(remainingRanges)) : '') +
            (openRanges.length&&!combinedOpen ? pair(label('OpenSource', 'Unfinished events (kept visible)'), ranges(openRanges)) : '') +
            (unclassifiedRanges.length ? pair(label('Unclassified', 'Not classified by AI (still uncollected)'), ranges(unclassifiedRanges)) : '') +
            (review && sideCount ? pair(tr('SlothSidePromptAction', 'Run Side Prompts'), number(sideCount)) : '') +
            (!review ? pair(tr('SlothStatsElapsed', 'Total elapsed time'), (Math.round(elapsed / 100) / 10).toLocaleString() + ' s') : '')) +
        (skippedScenes ? '<small>' + html(tr('SlothCollectionSkippedScenes', '{{count}} planned memories were incomplete and were skipped.')
            .replace('{{count}}', number(skippedScenes))) + '</small>' : '') +
        (skippedNexusEdits && !heldNexus.length ? '<small>' + html(tr('SlothCollectionSkippedNexus', 'Skipped {{count}} Nexus changes that could not be verified.')
            .replace('{{count}}', number(skippedNexusEdits))) + '</small>' : '') +
        (review ? '' : '<div class="sloth_mb-collection-result-actions"><button type="button" class="menu_button" data-sloth_mb-run-result="2">' +
        icon('chart-column') + '<span>' + html(tr('SlothStatsTitle', 'Collection statistics')) + '</span></button>' +
        (undoId ? '<button type="button" class="menu_button" data-sloth_mb-run-result="3">' +
            icon('rotate-left') + '<span>' + html(label('Undo', 'Undo this collection')) + '</span></button>' : '') + '</div>');
    const popup = markStmbPopup(new Popup(root, review ? POPUP_TYPE.CONFIRM : POPUP_TYPE.TEXT, '', {
        wide: false, allowVerticalScrolling: true, okButton: review&&!noWrites ? tr('Save', 'Save') : tr('Confirm', 'OK'),
        ...(review ? {
            cancelButton:tr('Cancel','Cancel'),
        } : {}),
        customButtons: review && retrySides ? [{text:tr('SideRetryOnly','Retry failed notes'), result: 6}] :
            !review && canRetry ? [{text: label('Retry', 'Retry the same request'), result: 5}] : [],
    }));
    popup.dlg.classList.add('sloth_mb-mini-collection-popup', 'sloth_mb-collection-result-popup');
    if (review) {
        const helpToggle = root.querySelector('.sloth_mb-collection-review-help-toggle');
        const help = root.querySelector('#sloth_mb-collection-review-help');
        helpToggle.addEventListener('click', () => {
            help.hidden = !help.hidden;
            helpToggle.setAttribute('aria-expanded', String(!help.hidden));
        });
    }
    for (const button of root.querySelectorAll('[data-sloth_mb-run-result]')) {
        button.addEventListener('click', () => void popup.complete(Number(button.dataset.sloth_mbRunResult)));
    }
    const answer = await show(popup);
    if(review&&retrySides&&answer===6)return 'retry-side';
    return review ? answer === POPUP_RESULT.AFFIRMATIVE ? 'save' : 'cancel' : ({2: 'stats', 3: 'undo', 5: 'retry'})[answer];
}
