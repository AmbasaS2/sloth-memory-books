// Copyright (C) 2024–2026 Aiko Hanasaki
// SPDX-License-Identifier: AGPL-3.0-only

import { Popup, POPUP_TYPE, POPUP_RESULT } from '../../../popup.js';
import { DOMPurify } from '../../../../lib.js';
import { escapeHtml } from '../../../utils.js';
import { extension_settings } from '../../../extensions.js';
import { usesGroupSidePromptDefault } from './groupChatPolicy.js';
import { chat_metadata, saveSettingsDebounced } from '../../../../script.js';
import { METADATA_KEY, world_names } from '../../../world-info.js';
import {
    listTemplates,
    getTemplate,
    upsertTemplate,
    duplicateTemplate,
    removeTemplate,
    exportToJSON as exportSidePromptsJSON,
    importFromJSON as importSidePromptsJSON,
    recreateBuiltInSidePrompt,
    recreateBuiltInSidePrompts,
    listSets,
    getSet,
    upsertSet,
    duplicateSet,
    removeSet,
} from './sidePromptsManager.js';
import { sidePromptsTableTemplate } from './templatesSidePrompts.js';
import { getPopupSort, mountTableSort } from './viewSort.js';
import { translate, applyLocale } from '../../../i18n.js';
import { tr } from './i18nHelpers.js';
import { applySidePromptMacros, collectTemplateRuntimeMacros, extractMacroTokens } from './sidePromptMacros.js';
import { getSceneMarkers, saveMetadataForCurrentContext } from './sceneManager.js';
import { showStmbEntryReviewPopup } from './clipManager.js';
import {
    getCurrentManualLorebookResolution,
    getCurrentMemoryBooksContext,
    markStmbPopup,
    withGoBackButton,
} from './utils.js';
import { listContextSettings } from './contextSettingsManager.js';
import {
    SIDE_PROMPT_AFTER_MEMORY_SET_KEY,
    clearDeletedSidePromptSetReferences,
    getDefaultSidePromptSetKey,
    normalizeSidePromptSetKey,
} from './sidePromptSetDefaults.js';
import { normalizeMemoryAssistanceMode } from './clipReviewPolicy.js';

const SIDE_PROMPT_CONTEXT_FOLLOW_CHAT = '__follow_chat__';
const SIDE_PROMPT_SET_MODE_INHERIT = 'mode:inherit';
const SIDE_PROMPT_SET_MODE_INDIVIDUAL = 'mode:individual';
const SIDE_PROMPT_SET_VALUE_PREFIX = 'set:';

/**
 * Build a human-readable triggers summary array for display/search
 * @param {any} tpl
 * @returns {string[]}
 */
function getTriggersSummary(tpl) {
    if (tpl?.specialKind === 'clipReview') {
        const mode = getMemoryAssistanceMode();
        const label = mode === 'automatic'
            ? translate('Automatic', 'sloth_mb_ClipReview_ModeAutomatic')
            : mode === 'update_and_suggest'
                ? translate('Update and Suggest', 'sloth_mb_ClipReview_ModeUpdateAndSuggest')
                : mode === 'suggest'
                    ? translate('Suggest', 'sloth_mb_ClipReview_ModeSuggest')
                : mode === 'update'
                    ? translate('Update', 'sloth_mb_ClipReview_ModeUpdate')
                    : translate('Off', 'sloth_mb_ClipReview_ModeOff');
        return [`Memory Assistance: ${label}`];
    }
    const badges = [];
    const trig = tpl?.triggers || {};
    if (trig.onInterval && Number(trig.onInterval.visibleMessages) >= 1) {
        badges.push(`${translate('Interval', 'sloth_mb_Interval')}:${Number(trig.onInterval.visibleMessages)}`);
    }
    if (trig.onAfterMemory && !!trig.onAfterMemory.enabled) {
        badges.push(translate('AfterMemory', 'sloth_mb_AfterMemory'));
    }
    if (Array.isArray(trig.commands) && trig.commands.some(c => String(c).toLowerCase() === 'sideprompt')) {
        badges.push(translate('Manual', 'sloth_mb_Manual'));
    }
    return badges;
}

function getMemoryAssistanceMode() {
    const settings = extension_settings?.sloth_mb?.moduleSettings || {};
    return normalizeMemoryAssistanceMode(settings.memoryAssistanceMode, settings.clipReviewAlwaysAfterMemory === true);
}

function setMemoryAssistanceMode(mode) {
    const settings = extension_settings.sloth_mb.moduleSettings;
    settings.memoryAssistanceMode = normalizeMemoryAssistanceMode(mode);
    settings.clipReviewAlwaysAfterMemory = false;
    saveSettingsDebounced();
}

function getMacroValidationToastOptions() {
    return {
        timeOut: 0,
        extendedTimeOut: 0,
        tapToDismiss: true,
        closeButton: true,
    };
}

function getRuntimeMacroStrippedToastOptions() {
    return {
        timeOut: 0,
        extendedTimeOut: 0,
        tapToDismiss: true,
        closeButton: true,
    };
}

function validateRuntimeMacroTriggerConfig({ name, prompt, responseFormat, titleOverride, intervalOn, afterOn }) {
    const runtimeMacros = collectTemplateRuntimeMacros({
        prompt,
        responseFormat,
        settings: {
            lorebook: {
                entryTitleOverride: String(titleOverride || ''),
            },
        },
    });
    if (runtimeMacros.length === 0) {
        return { ok: true, runtimeMacros, strippedAutoTriggers: [] };
    }

    const strippedAutoTriggers = [];
    if (intervalOn) strippedAutoTriggers.push(translate('Run on visible message interval', 'sloth_mb_RunOnVisibleMessageInterval'));
    if (afterOn) strippedAutoTriggers.push(translate('Run automatically after memory', 'sloth_mb_RunAutomaticallyAfterMemory'));

    if (strippedAutoTriggers.length === 0) {
        return { ok: true, runtimeMacros, strippedAutoTriggers };
    }

    const displayName = String(name || translate('Untitled Side Prompt', 'sloth_mb_UntitledSidePrompt'));
    const usage = `/sloth_mb-sideprompt "${displayName}" ${runtimeMacros.map(token => `${token}="value"`).join(' ')}`;
    const message = tr(
        'sloth_mb_RuntimeMacroTriggersStripped',
        'Stripped {{triggers}} from "{{name}}" because it contains custom runtime macros: {{macros}}. Run it manually with {{usage}}.',
        {
            triggers: strippedAutoTriggers.join(', '),
            name: displayName,
            macros: runtimeMacros.join(', '),
            usage,
        },
    );
    toastr.warning(message, translate('STMemoryBooks', 'index.toast.title'), getMacroValidationToastOptions());
    return { ok: true, runtimeMacros, strippedAutoTriggers };
}

function formatStrippedTriggerLabel(triggerKey) {
    if (triggerKey === 'onInterval') {
        return translate('Run on visible message interval', 'sloth_mb_RunOnVisibleMessageInterval');
    }
    if (triggerKey === 'onAfterMemory') {
        return translate('Run automatically after memory', 'sloth_mb_RunAutomaticallyAfterMemory');
    }
    return triggerKey;
}

function showRuntimeMacroImportNormalizationToast(strippedDetails) {
    if (!Array.isArray(strippedDetails) || strippedDetails.length === 0) {
        return;
    }

    const details = strippedDetails
        .map(({ name, triggers }) => {
            const triggerLabels = Array.isArray(triggers) ? triggers.map(formatStrippedTriggerLabel).join(', ') : '';
            return `"${String(name || translate('Untitled Side Prompt', 'sloth_mb_UntitledSidePrompt'))}" (${triggerLabels})`;
        })
        .join('; ');

    const message = tr(
        'sloth_mb_RuntimeMacroImportStripped',
        'Stripped automatic triggers from imported side prompts because they contain custom runtime macros: {{details}}.',
        { details },
    );
    toastr.warning(message, translate('STMemoryBooks', 'index.toast.title'), getRuntimeMacroStrippedToastOptions());
}

function isStandardKeywordMacro(token) {
    const unresolved = extractMacroTokens(applySidePromptMacros(String(token || '')));
    return !unresolved.includes(token);
}

function validateKeywordsMacroConfig({ prompt, responseFormat, keywordsTemplate }) {
    const normalizedKeywords = String(keywordsTemplate || '').trim();
    if (!normalizedKeywords) {
        return { ok: true };
    }

    const allowedMacros = new Set([
        ...extractMacroTokens(prompt),
        ...extractMacroTokens(responseFormat),
    ]);
    const disallowedMacros = extractMacroTokens(normalizedKeywords).filter(token => !allowedMacros.has(token) && !isStandardKeywordMacro(token));
    if (disallowedMacros.length === 0) {
        return { ok: true };
    }

    toastr.error(
        tr(
            'sloth_mb_SidePromptKeywordsInvalidMacros',
            'Lorebook Entry Keywords may only use ST standard macros or macros already defined in Prompt or Response Format: {{macros}}.',
            { macros: disallowedMacros.join(', ') },
        ),
        translate('STMemoryBooks', 'index.toast.title'),
    );
    return { ok: false, disallowedMacros };
}

function getMemoryLorebookName() {
    const settings = extension_settings?.sloth_mb;
    return settings?.moduleSettings?.manualModeEnabled
        ? getCurrentManualLorebookResolution({ settings }).lorebookName
        : (chat_metadata?.[METADATA_KEY] || null);
}

function getChatSidePromptLorebookOverrides() {
    const markers = getSceneMarkers() || {};
    return markers.sidePromptLorebookOverrides && typeof markers.sidePromptLorebookOverrides === 'object'
        ? markers.sidePromptLorebookOverrides
        : {};
}

function setChatSidePromptLorebookOverride(key, lorebookName) {
    const normalizedKey = String(key || '').trim();
    if (!normalizedKey) return;

    const markers = getSceneMarkers() || {};
    if (!markers.sidePromptLorebookOverrides || typeof markers.sidePromptLorebookOverrides !== 'object') {
        markers.sidePromptLorebookOverrides = {};
    }

    const normalizedLorebook = String(lorebookName || '').trim();
    if (normalizedLorebook) {
        markers.sidePromptLorebookOverrides[normalizedKey] = normalizedLorebook;
    } else {
        delete markers.sidePromptLorebookOverrides[normalizedKey];
        if (Object.keys(markers.sidePromptLorebookOverrides).length === 0) {
            delete markers.sidePromptLorebookOverrides;
        }
    }

    saveMetadataForCurrentContext();
}

function getChatAfterMemorySetSelection() {
    const markers = getSceneMarkers() || {};
    const hasOverride = Object.hasOwn(markers, SIDE_PROMPT_AFTER_MEMORY_SET_KEY);
    return {
        hasOverride,
        setKey: hasOverride
            ? normalizeSidePromptSetKey(markers[SIDE_PROMPT_AFTER_MEMORY_SET_KEY])
            : '',
    };
}

function setChatAfterMemorySetMode(mode) {
    const markers = getSceneMarkers() || {};
    if (mode === SIDE_PROMPT_SET_MODE_INHERIT) {
        delete markers[SIDE_PROMPT_AFTER_MEMORY_SET_KEY];
    } else if (mode === SIDE_PROMPT_SET_MODE_INDIVIDUAL) {
        markers[SIDE_PROMPT_AFTER_MEMORY_SET_KEY] = '';
    } else if (mode.startsWith(SIDE_PROMPT_SET_VALUE_PREFIX)) {
        markers[SIDE_PROMPT_AFTER_MEMORY_SET_KEY] = normalizeSidePromptSetKey(
            decodeURIComponent(mode.slice(SIDE_PROMPT_SET_VALUE_PREFIX.length)),
        );
    } else {
        return;
    }
    saveMetadataForCurrentContext();
}

function getSidePromptLorebookTargetInfo(tpl) {
    const key = String(tpl?.key || '').trim();
    const chatOverrides = getChatSidePromptLorebookOverrides();
    const hasChatOverride = key && Object.hasOwn(chatOverrides, key);
    const chatOverride = hasChatOverride ? String(chatOverrides[key] || '').trim() : '';
    const templateOverride = String(tpl?.settings?.lorebook?.targetLorebookName || '').trim();
    const memoryLorebook = getMemoryLorebookName();

    if (hasChatOverride && chatOverride === '__memory__') {
        return {
            value: memoryLorebook || '',
            source: 'chat',
            sourceLabel: translate('Chat override', 'sloth_mb_SidePromptLorebookSourceChat'),
        };
    }

    if (hasChatOverride && chatOverride && Array.isArray(world_names) && world_names.includes(chatOverride)) {
        return {
            value: chatOverride,
            source: 'chat',
            sourceLabel: translate('Chat override', 'sloth_mb_SidePromptLorebookSourceChat'),
        };
    }

    if (templateOverride && Array.isArray(world_names) && world_names.includes(templateOverride)) {
        return {
            value: templateOverride,
            source: 'template',
            sourceLabel: translate('Side prompt setting', 'sloth_mb_SidePromptLorebookSourceTemplate'),
        };
    }

    return {
        value: memoryLorebook || '',
        source: 'memory',
        sourceLabel: translate('Memory book default', 'sloth_mb_SidePromptLorebookSourceMemory'),
    };
}

function getLorebookTargetSelectValue(tpl) {
    const key = String(tpl?.key || '').trim();
    const chatOverrides = getChatSidePromptLorebookOverrides();
    const hasChatOverride = key && Object.hasOwn(chatOverrides, key);
    const chatOverride = hasChatOverride ? String(chatOverrides[key] || '').trim() : '';
    if (hasChatOverride && chatOverride === '__memory__') {
        return '__memory__';
    }
    if (hasChatOverride && chatOverride && Array.isArray(world_names) && world_names.includes(chatOverride)) {
        return chatOverride;
    }

    const templateOverride = String(tpl?.settings?.lorebook?.targetLorebookName || '').trim();
    if (templateOverride && Array.isArray(world_names) && world_names.includes(templateOverride)) {
        return templateOverride;
    }

    return '__memory__';
}

function buildLorebookTargetBlock({ idPrefix, tpl = null, slothNexusName = null }) {
    const targetInfo = getSidePromptLorebookTargetInfo(tpl);
    const selectedValue = getLorebookTargetSelectValue(tpl);
    const memoryLorebook = getMemoryLorebookName();
    const currentTarget = targetInfo.value || translate('None selected', 'sloth_mb_NoneSelected');
    const isSloth = slothNexusName !== null;
    const memoryLabel = isSloth ? (slothNexusName ? `Nexus (${slothNexusName})` : 'Nexus') : memoryLorebook
        ? tr('sloth_mb_SidePromptLorebookSameAsMemoryNamed', 'Same as memory lorebook ({{name}})', { name: memoryLorebook })
        : translate('Same as memory lorebook (none selected)', 'sloth_mb_SidePromptLorebookSameAsMemoryNone');
    const options = [
        `<option value="__memory__" ${selectedValue === '__memory__' ? 'selected' : ''}>${escapeHtml(memoryLabel)}</option>`,
        ...((Array.isArray(world_names) ? world_names : []).map(name =>
            `<option value="${escapeHtml(name)}" ${selectedValue === name ? 'selected' : ''}>${escapeHtml(name)}</option>`
        )),
    ].join('');

    return `
        <div class="world_entry_form_control sloth_mb-sp-lorebook-target">
            <h4>${escapeHtml(translate('Lorebook Target', 'sloth_mb_SidePromptLorebookTarget'))}</h4>
            ${isSloth ? '' : `<div class="info-block">
                <small class="opacity50p">${escapeHtml(translate('Current Target:', 'sloth_mb_SidePromptLorebookCurrentTarget'))}</small>
                <h5 id="${idPrefix}-target-current">${escapeHtml(currentTarget)}</h5>
                <small class="opacity50p">${escapeHtml(translate('Source:', 'sloth_mb_SidePromptLorebookSource'))}</small>
                <h5 id="${idPrefix}-target-source">${escapeHtml(targetInfo.sourceLabel)}</h5>
            </div>`}
            <label for="${idPrefix}-target-select">
                <h5 style="margin: 8px 0 4px 0;">${escapeHtml(translate('Save side prompt entry to:', 'sloth_mb_SidePromptLorebookSaveTo'))}</h5>
                <select id="${idPrefix}-target-select" class="text_pole" data-original-value="${escapeHtml(selectedValue)}">
                    ${options}
                </select>
            </label>
            <small class="opacity70p">${escapeHtml(translate('Changing this target will ask whether to save it for this chat only or for this side prompt going forward.', 'sloth_mb_SidePromptLorebookHelp'))}</small>
        </div>
    `;
}

function buildAdditionalContextOptions(contextSettings = [], selectedValue = SIDE_PROMPT_CONTEXT_FOLLOW_CHAT) {
    const settings = Array.isArray(contextSettings) ? contextSettings : [];
    const hasSelectedSetting = selectedValue !== SIDE_PROMPT_CONTEXT_FOLLOW_CHAT
        && settings.some(setting => setting.key === selectedValue);
    const options = [
        `<option value="${SIDE_PROMPT_CONTEXT_FOLLOW_CHAT}" ${selectedValue === SIDE_PROMPT_CONTEXT_FOLLOW_CHAT ? 'selected' : ''}>${escapeHtml(translate('Follow chat', 'sloth_mb_SidePromptAdditionalContextFollowChat'))}</option>`,
        ...(hasSelectedSetting || selectedValue === SIDE_PROMPT_CONTEXT_FOLLOW_CHAT ? [] : [`<option value="${escapeHtml(selectedValue)}" selected>${escapeHtml(tr('sloth_mb_ContextSettings_MissingOption', 'Missing setting: {{key}}', { key: selectedValue }))}</option>`]),
        ...settings.map(setting =>
            `<option value="${escapeHtml(setting.key)}" ${selectedValue === setting.key ? 'selected' : ''}>${escapeHtml(setting.name)}</option>`
        ),
    ];
    return options.join('');
}

function buildAdditionalContextBlock({ idPrefix, settings = {}, contextSettings = [] }) {
    const additionalContext = settings?.additionalContext || {};
    const enabled = !!additionalContext.enabled;
    const fixedKey = String(additionalContext.contextSettingKey || '').trim();
    const selectedValue = enabled && additionalContext.mode === 'fixed' && fixedKey
        ? fixedKey
        : SIDE_PROMPT_CONTEXT_FOLLOW_CHAT;

    return `
        <div class="world_entry_form_control sloth_mb-sp-additional-context">
            <label class="checkbox_label">
                <input type="checkbox" id="${idPrefix}-ac-enabled" ${enabled ? 'checked' : ''}>
                <span>${escapeHtml(translate('Use additional context', 'sloth_mb_SidePromptUseAdditionalContext'))}</span>
            </label>
            <div id="${idPrefix}-ac-container" style="display:${enabled ? 'block' : 'none'}; margin-left:28px;">
                <label for="${idPrefix}-ac-select">
                    <h5 style="margin: 4px 0;">${escapeHtml(translate('Additional Context Source', 'sloth_mb_SidePromptAdditionalContextSource'))}</h5>
                    <select id="${idPrefix}-ac-select" class="text_pole">
                        ${buildAdditionalContextOptions(contextSettings, selectedValue)}
                    </select>
                </label>
                <small class="opacity70p">${escapeHtml(translate("Follow chat uses this chat's Additional Context. Choosing a named context setting overrides it for this side prompt.", 'sloth_mb_SidePromptAdditionalContextHelp'))}</small>
            </div>
        </div>
    `;
}

function attachAdditionalContextHandlers(dlg, idPrefix) {
    const checkbox = dlg.querySelector(`#${idPrefix}-ac-enabled`);
    const container = dlg.querySelector(`#${idPrefix}-ac-container`);
    checkbox?.addEventListener('change', () => {
        if (container) container.style.display = checkbox.checked ? 'block' : 'none';
    });
}

function readAdditionalContextSettings(dlg, idPrefix) {
    const enabled = !!dlg.querySelector(`#${idPrefix}-ac-enabled`)?.checked;
    if (!enabled) return null;

    const selectedValue = String(dlg.querySelector(`#${idPrefix}-ac-select`)?.value || SIDE_PROMPT_CONTEXT_FOLLOW_CHAT).trim();
    if (!selectedValue || selectedValue === SIDE_PROMPT_CONTEXT_FOLLOW_CHAT) {
        return {
            enabled: true,
            mode: 'followChat',
        };
    }

    return {
        enabled: true,
        mode: 'fixed',
        contextSettingKey: selectedValue,
    };
}

async function promptLorebookTargetSaveScope() {
    const content = DOMPurify.sanitize(`
        <h3>${escapeHtml(translate('Save Lorebook Target', 'sloth_mb_SaveLorebookTarget'))}</h3>
        <div class="world_entry_form_control">
            <p>${escapeHtml(translate('Save this side prompt lorebook target for this chat only, or for this side prompt going forward?', 'sloth_mb_SaveLorebookTargetDesc'))}</p>
        </div>
    `);
    const popup = new Popup(content, POPUP_TYPE.TEXT, '', {
        okButton: false,
        cancelButton: translate('Cancel', 'sloth_mb_Cancel'),
        customButtons: [
            {
                text: translate('This chat only', 'sloth_mb_ThisChatOnly'),
                result: POPUP_RESULT.CUSTOM1,
                appendAtEnd: true,
            },
            {
                text: translate('This side prompt going forward', 'sloth_mb_ThisSidePromptGoingForward'),
                result: POPUP_RESULT.CUSTOM2,
                appendAtEnd: true,
            },
        ],
    });
    markStmbPopup(popup);

    const result = await popup.show();
    if (result === POPUP_RESULT.CUSTOM1) return 'chat';
    if (result === POPUP_RESULT.CUSTOM2) return 'template';
    return null;
}

/**
 * Render the templates table HTML using Handlebars
 * @param {Array} templates
 * @returns {string}
 */
function renderTemplatesTable(templates) {
    const items = (templates || []).map(t => ({
        key: String(t.key || ''),
        name: String(t.name || ''),
        enabled: t.enabled === true,
        special: t.specialKind === 'clipReview',
        modeOff: t.specialKind === 'clipReview' && getMemoryAssistanceMode() === 'off',
        modeUpdate: t.specialKind === 'clipReview' && getMemoryAssistanceMode() === 'update',
        modeSuggest: t.specialKind === 'clipReview' && getMemoryAssistanceMode() === 'suggest',
        modeUpdateAndSuggest: t.specialKind === 'clipReview' && getMemoryAssistanceMode() === 'update_and_suggest',
        modeAutomatic: t.specialKind === 'clipReview' && getMemoryAssistanceMode() === 'automatic',
        badges: getTriggersSummary(t),
    }));
    return sidePromptsTableTemplate({ items });
}

async function openEditClipReviewTemplate(parentPopup, tpl) {
    const profiles = extension_settings?.sloth_mb?.profiles || [];
    let profileIndex = Number(tpl?.settings?.overrideProfileIndex ?? extension_settings?.sloth_mb?.defaultProfile ?? 0);
    if (!(profileIndex >= 0 && profileIndex < profiles.length)) profileIndex = 0;
    const overrideEnabled = !!tpl?.settings?.overrideProfileEnabled;
    const mode = getMemoryAssistanceMode();
    const profileOptions = profiles.map((profile, index) => `<option value="${index}" ${index === profileIndex ? 'selected' : ''}>${escapeHtml(profile?.name || `Profile ${index + 1}`)}</option>`).join('');
    const popup = new Popup(DOMPurify.sanitize(`
        <h3>${escapeHtml(translate('Edit Memory Assistance', 'sloth_mb_ClipReview_EditTitle'))}</h3>
        <label class="world_entry_form_control"><h4>${escapeHtml(translate('Mode', 'sloth_mb_ClipReview_Mode'))}</h4><select id="sloth_mb-clip-review-mode" class="text_pole"><option value="off" ${mode === 'off' ? 'selected' : ''}>${escapeHtml(translate('Off', 'sloth_mb_ClipReview_ModeOff'))}</option><option value="update" ${mode === 'update' ? 'selected' : ''}>${escapeHtml(translate('Update', 'sloth_mb_ClipReview_ModeUpdate'))}</option><option value="suggest" ${mode === 'suggest' ? 'selected' : ''}>${escapeHtml(translate('Suggest', 'sloth_mb_ClipReview_ModeSuggest'))}</option><option value="update_and_suggest" ${mode === 'update_and_suggest' ? 'selected' : ''}>${escapeHtml(translate('Update and Suggest', 'sloth_mb_ClipReview_ModeUpdateAndSuggest'))}</option><option value="automatic" ${mode === 'automatic' ? 'selected' : ''}>${escapeHtml(translate('Automatic', 'sloth_mb_ClipReview_ModeAutomatic'))}</option></select></label>
        <label class="world_entry_form_control"><h4>${escapeHtml(translate('Update Prompt', 'sloth_mb_ClipReview_UpdatePrompt'))}</h4><textarea id="sloth_mb-clip-review-prompt" class="text_pole textarea_compact" rows="16">${escapeHtml(tpl.prompt || '')}</textarea></label>
        <label class="world_entry_form_control"><h4>${escapeHtml(translate('Topic Suggestions Prompt', 'sloth_mb_ClipSuggestions_Prompt'))}</h4><textarea id="sloth_mb-clip-suggestions-prompt" class="text_pole textarea_compact" rows="16">${escapeHtml(tpl.settings?.suggestionsPrompt || '')}</textarea></label>
        <label class="checkbox_label"><input id="sloth_mb-clip-review-override" type="checkbox" ${overrideEnabled ? 'checked' : ''}><span>${escapeHtml(translate('Use a connection profile override', 'sloth_mb_ClipReview_ProfileOverride'))}</span></label>
        <div id="sloth_mb-clip-review-profile-row" class="world_entry_form_control" ${overrideEnabled ? '' : 'hidden'}><select id="sloth_mb-clip-review-profile" class="text_pole">${profileOptions}</select></div>
        <div class="info_block">${escapeHtml(translate('Update saves existing-Clip changes for approval. Update and Suggest first discovers new Topical Clip topics, then performs the same update review. Automatic directly applies ordinary Clip additions and leaves Topical Clip replacements for approval. Both response contracts remain fixed for safe validation.', 'sloth_mb_ClipReview_FixedContractHelp'))} ${escapeHtml(translate('Suggest discovers new Topical Clip topics without updating existing Clips.', 'sloth_mb_ClipReview_SuggestHelp'))}</div>
    `), POPUP_TYPE.TEXT, '', withGoBackButton({ wide: true, large: true, allowVerticalScrolling: true, okButton: translate('Save', 'sloth_mb_Save'), cancelButton: translate('Cancel', 'sloth_mb_Cancel') }));
    const showPromise = popup.show();
    popup.dlg?.querySelector('#sloth_mb-clip-review-override')?.addEventListener('change', event => {
        const row = popup.dlg?.querySelector('#sloth_mb-clip-review-profile-row');
        if (row) row.hidden = !event.target.checked;
    });
    if (await showPromise !== POPUP_RESULT.AFFIRMATIVE) return;
    const prompt = String(popup.dlg?.querySelector('#sloth_mb-clip-review-prompt')?.value || '').trim();
    const suggestionsPrompt = String(popup.dlg?.querySelector('#sloth_mb-clip-suggestions-prompt')?.value || '').trim();
    if (!prompt || !suggestionsPrompt) {
        toastr.error(translate('Prompt cannot be empty', 'sloth_mb_PromptCannotBeEmpty'), 'STMemoryBooks');
        return;
    }
    const selectedMode = popup.dlg?.querySelector('#sloth_mb-clip-review-mode')?.value || 'off';
    const useOverride = !!popup.dlg?.querySelector('#sloth_mb-clip-review-override')?.checked;
    const settings = { ...(tpl.settings || {}), overrideProfileEnabled: useOverride, suggestionsPrompt };
    if (useOverride) settings.overrideProfileIndex = Number(popup.dlg?.querySelector('#sloth_mb-clip-review-profile')?.value || 0);
    else delete settings.overrideProfileIndex;
    setMemoryAssistanceMode(selectedMode);
    await upsertTemplate({ key: tpl.key, name: tpl.name, enabled: false, specialKind: 'clipReview', prompt, responseFormat: '', settings, triggers: {} });
    await refreshList(parentPopup, tpl.key);
}

/**
 * Refresh the list in the open popup
 * @param {Popup} popup
 * @param {string|null} preserveKey
 */
async function refreshList(popup, preserveKey = null) {
    const listContainer = popup?.dlg?.querySelector('#sloth_mb-sp-list');
    if (!listContainer) return;

    const searchTerm = (popup?.dlg?.querySelector('#sloth_mb-sp-search')?.value || '').toLowerCase();

    const templates = await listTemplates();
    const filtered = searchTerm
        ? templates.filter(t => {
            const nameMatch = t.name.toLowerCase().includes(searchTerm);
            const trigStr = getTriggersSummary(t).join(' ').toLowerCase();
            return nameMatch || trigStr.includes(searchTerm);
        })
        : templates;

    listContainer.innerHTML = DOMPurify.sanitize(renderTemplatesTable(filtered));
    try { applyLocale(listContainer); } catch (e) { /* no-op */ }
    mountTableSort(listContainer.querySelector('table'), getPopupSort(popup, 'prompts'),
        ['name', 'triggers', null], {
            name: row => row.cells[0]?.textContent.trim(),
            triggers: row => row.cells[1]?.textContent.trim(),
        });

    // Restore selection
    if (preserveKey) {
        const row = listContainer.querySelector(`tr[data-tpl-key="${CSS.escape(preserveKey)}"]`);
        if (row) {
            row.style.backgroundColor = 'var(--cobalt30a)';
            row.style.border = '';
        }
    }
}

function renderAfterMemorySetMode(sets) {
    const { hasOverride, setKey: selectedKey } = getChatAfterMemorySetSelection();
    const sceneContext = getCurrentMemoryBooksContext();
    const defaultSetKey = getDefaultSidePromptSetKey(
        extension_settings?.sloth_mb?.moduleSettings,
        sceneContext,
    );
    const defaultSet = (sets || []).find(set => set.key === defaultSetKey);
    const inheritLabel = usesGroupSidePromptDefault(extension_settings?.sloth_mb?.moduleSettings, sceneContext)
        ? translate('Inherit group chat default', 'sloth_mb_InheritGroupSidePromptDefault')
        : translate('Inherit solo chat default', 'sloth_mb_InheritSoloSidePromptDefault');
    const inheritedMissingLabel = !defaultSet && defaultSetKey
        ? ` — ${tr('sloth_mb_MissingSidePromptSetOption', 'Missing set: {{key}}', { key: defaultSetKey })}`
        : '';
    const hasSelected = selectedKey && (sets || []).some(set => set.key === selectedKey);
    const options = [
        `<option value="${SIDE_PROMPT_SET_MODE_INHERIT}" ${!hasOverride ? 'selected' : ''}>${escapeHtml(inheritLabel + inheritedMissingLabel)}</option>`,
        `<option value="${SIDE_PROMPT_SET_MODE_INDIVIDUAL}" ${hasOverride && !selectedKey ? 'selected' : ''}>${escapeHtml(translate('Use individually-enabled side prompts', 'sloth_mb_UseIndividuallyEnabledSidePrompts'))}</option>`,
        ...(hasSelected ? [] : selectedKey ? [`<option value="${SIDE_PROMPT_SET_VALUE_PREFIX}${encodeURIComponent(selectedKey)}" selected>${escapeHtml(tr('sloth_mb_MissingSidePromptSetOption', 'Missing set: {{key}}', { key: selectedKey }))}</option>`] : []),
        ...(sets || []).map(set => `<option value="${SIDE_PROMPT_SET_VALUE_PREFIX}${encodeURIComponent(set.key)}" ${hasOverride && selectedKey === set.key ? 'selected' : ''}>${escapeHtml(set.name)}</option>`),
    ].join('');

    return `
        <div class="world_entry_form_control">
            <label for="sloth_mb-sp-after-memory-set-mode">
                <h4>${escapeHtml(translate('After-memory side prompt mode for this chat', 'sloth_mb_AfterMemorySidePromptMode'))}</h4>
                <select id="sloth_mb-sp-after-memory-set-mode" class="text_pole">
                    ${options}
                </select>
            </label>
            <small class="opacity70p">${escapeHtml(translate('Inherit uses the matching solo or group default. You can explicitly use individually-enabled side prompts or select a specific set for this chat.', 'sloth_mb_SidePromptSetModeHelp'))}</small>
        </div>
    `;
}

function renderSetsList(sets) {
    const rows = (sets || []).map(set => `
        <tr data-set-key="${escapeHtml(set.key)}" style="border-bottom: 1px solid var(--SmartThemeBorderColor);">
            <td style="padding: 8px;">${escapeHtml(set.name)}</td>
            <td style="padding: 8px;">${Number(set.items?.length || 0)}</td>
            <td style="padding: 8px; text-align:right;">
                <span class="sloth_mb-sp-inline-actions" style="display: inline-flex; gap: 10px;">
                    <button class="sloth_mb-sp-set-action sloth_mb-sp-set-action-edit" title="${escapeHtml(translate('Edit', 'sloth_mb_Edit'))}" aria-label="${escapeHtml(translate('Edit', 'sloth_mb_Edit'))}" style="background:none;border:none;cursor:pointer;"><i class="fa-solid fa-pen"></i></button>
                    <button class="sloth_mb-sp-set-action sloth_mb-sp-set-action-duplicate" title="${escapeHtml(translate('Duplicate', 'sloth_mb_Duplicate'))}" aria-label="${escapeHtml(translate('Duplicate', 'sloth_mb_Duplicate'))}" style="background:none;border:none;cursor:pointer;"><i class="fa-solid fa-copy"></i></button>
                    <button class="sloth_mb-sp-set-action sloth_mb-sp-set-action-delete" title="${escapeHtml(translate('Delete', 'sloth_mb_Delete'))}" aria-label="${escapeHtml(translate('Delete', 'sloth_mb_Delete'))}" style="background:none;border:none;cursor:pointer;color:var(--redColor);"><i class="fa-solid fa-trash"></i></button>
                </span>
            </td>
        </tr>
    `).join('');

    return `
        <div class="world_entry_form_control">
            <h4>${escapeHtml(translate('Side Prompt Sets', 'sloth_mb_SidePromptSets'))}</h4>
            <small class="opacity70p">${escapeHtml(translate('Sets define which side prompts run instead of individually-enabled after-memory side prompts when a chat selects that set.', 'sloth_mb_SidePromptSetsHelp'))}</small>
            <div style="max-height: 220px; overflow-y: auto; margin-top: 8px;">
                <table style="width: 100%; border-collapse: collapse;">
                    <thead>
                        <tr>
                            <th style="text-align:left;">${escapeHtml(translate('Name', 'sloth_mb_Name'))}</th>
                            <th style="width: 80px; text-align:left;">${escapeHtml(translate('Items', 'sloth_mb_Items'))}</th>
                            <th style="width: 120px; text-align:right;">${escapeHtml(translate('Actions', 'sloth_mb_Actions'))}</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rows || `<tr><td colspan="3"><div class="opacity50p">${escapeHtml(translate('No side prompt sets available', 'sloth_mb_NoSidePromptSetsAvailable'))}</div></td></tr>`}
                    </tbody>
                </table>
            </div>
            <div class="buttons_block justifyCenter gap10px whitespacenowrap" style="margin-top: 8px;">
                <button id="sloth_mb-sp-new-set" class="menu_button whitespacenowrap">${escapeHtml(translate('New Set', 'sloth_mb_NewSidePromptSet'))}</button>
            </div>
        </div>
    `;
}

async function refreshSetControls(popup) {
    const container = popup?.dlg?.querySelector('#sloth_mb-sp-set-controls');
    if (!container) return;
    const sets = await listSets();
    container.innerHTML = DOMPurify.sanitize(renderAfterMemorySetMode(sets) + renderSetsList(sets));
    try { applyLocale(container); } catch (e) { /* no-op */ }
    mountTableSort(container.querySelector('table'), getPopupSort(popup, 'sets'),
        ['name', 'items', null], {
            name: row => row.cells[0]?.textContent.trim(),
            items: row => Number(row.cells[1]?.textContent.trim()) || 0,
        });

    container.querySelector('#sloth_mb-sp-after-memory-set-mode')?.addEventListener('change', (e) => {
        setChatAfterMemorySetMode(e.target.value);
        toastr.success(translate('After-memory side prompt mode saved for this chat.', 'sloth_mb_SidePromptSetModeSaved'), translate('STMemoryBooks', 'index.toast.title'));
    });
    container.querySelector('#sloth_mb-sp-new-set')?.addEventListener('click', async () => {
        await openEditSet(popup, null);
    });
}

function makeSetItemId() {
    return `item-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function getTemplateOptions(templates, selectedKey) {
    return (templates || []).map(tpl =>
        `<option value="${escapeHtml(tpl.key)}" ${selectedKey === tpl.key ? 'selected' : ''}>${escapeHtml(tpl.name)}</option>`
    ).join('');
}

function buildSetItemMacroFields(tpl, item) {
    const macros = tpl ? collectTemplateRuntimeMacros(tpl) : [];
    if (macros.length === 0) {
        return `<small class="opacity50p">${escapeHtml(translate('No runtime macros for this side prompt.', 'sloth_mb_NoRuntimeMacrosForSidePrompt'))}</small>`;
    }
    return macros.map(token => `
        <label style="display:block; margin-top: 6px;">
            <small>${escapeHtml(token)}</small>
            <input type="text" class="text_pole sloth_mb-sp-set-item-macro" data-token="${escapeHtml(token)}" value="${escapeHtml(item?.runtimeMacros?.[token] || '')}" placeholder="${escapeHtml(translate('Literal value or set macro, e.g. {{npc_1}}', 'sloth_mb_SetMacroValuePlaceholder'))}">
        </label>
    `).join('');
}

function renderSetItemRow(item, templates) {
    const tpl = (templates || []).find(t => t.key === item.promptKey) || templates?.[0] || null;
    const promptKey = item.promptKey || tpl?.key || '';
    return `
        <div class="sloth_mb-sp-set-item" data-item-id="${escapeHtml(item.id || makeSetItemId())}" style="border:1px solid var(--SmartThemeBorderColor); padding:8px; margin-bottom:8px;">
            <div class="flex-container" style="gap:8px; align-items:end; flex-wrap:wrap;">
                <label style="flex: 1 1 220px;">
                    <h5 style="margin:0 0 4px 0;">${escapeHtml(translate('Side Prompt', 'sloth_mb_SidePrompt'))}</h5>
                    <select class="text_pole sloth_mb-sp-set-item-prompt">
                        ${getTemplateOptions(templates, promptKey)}
                    </select>
                </label>
                <label style="flex: 1 1 220px;">
                    <h5 style="margin:0 0 4px 0;">${escapeHtml(translate('Row Label / Title', 'sloth_mb_SetItemLabel'))}</h5>
                    <input type="text" class="text_pole sloth_mb-sp-set-item-label" value="${escapeHtml(item.label || '')}" placeholder="${escapeHtml(translate('Optional title for this row', 'sloth_mb_SetItemLabelPlaceholder'))}">
                </label>
                <button class="menu_button sloth_mb-sp-set-item-up" type="button" title="${escapeHtml(translate('Move up', 'sloth_mb_MoveUp'))}"><i class="fa-solid fa-arrow-up"></i></button>
                <button class="menu_button sloth_mb-sp-set-item-down" type="button" title="${escapeHtml(translate('Move down', 'sloth_mb_MoveDown'))}"><i class="fa-solid fa-arrow-down"></i></button>
                <button class="menu_button sloth_mb-sp-set-item-copy" type="button" title="${escapeHtml(translate('Duplicate', 'sloth_mb_Duplicate'))}"><i class="fa-solid fa-copy"></i></button>
                <button class="menu_button sloth_mb-sp-set-item-delete" type="button" title="${escapeHtml(translate('Delete', 'sloth_mb_Delete'))}"><i class="fa-solid fa-trash"></i></button>
            </div>
            <div class="sloth_mb-sp-set-item-macros" style="margin-top:8px;">
                <h5 style="margin:0 0 4px 0;">${escapeHtml(translate('Macro Values', 'sloth_mb_MacroValues'))}</h5>
                ${buildSetItemMacroFields(tpl, item)}
            </div>
        </div>
    `;
}

function collectSetItemFromRow(row) {
    const runtimeMacros = {};
    row.querySelectorAll('.sloth_mb-sp-set-item-macro').forEach(input => {
        const token = input.dataset.token;
        if (token) runtimeMacros[token] = input.value || '';
    });
    return {
        id: row.dataset.itemId || makeSetItemId(),
        promptKey: row.querySelector('.sloth_mb-sp-set-item-prompt')?.value || '',
        label: row.querySelector('.sloth_mb-sp-set-item-label')?.value?.trim() || '',
        runtimeMacros,
    };
}

function collectSetItemsFromDialog(dlg) {
    return Array.from(dlg.querySelectorAll('.sloth_mb-sp-set-item'))
        .map(collectSetItemFromRow)
        .filter(item => item.promptKey);
}

async function openEditSet(parentPopup, key = null) {
    const templates = (await listTemplates()).filter(template => template.specialKind !== 'clipReview');
    if (!templates.length) {
        toastr.error(translate('Create a side prompt before creating a set.', 'sloth_mb_CreateSidePromptBeforeSet'), translate('STMemoryBooks', 'index.toast.title'));
        return;
    }
    const existing = key ? await getSet(key) : null;
    const initialItems = existing?.items?.length
        ? existing.items
        : [{ id: makeSetItemId(), promptKey: templates[0].key, label: '', runtimeMacros: {} }];
    const rows = initialItems.map(item => renderSetItemRow(item, templates)).join('');
    const content = `
        <h3>${escapeHtml(existing ? translate('Edit Side Prompt Set', 'sloth_mb_EditSidePromptSet') : translate('New Side Prompt Set', 'sloth_mb_NewSidePromptSet'))}</h3>
        <div class="world_entry_form_control">
            <label for="sloth_mb-sp-set-name">
                <h4>${escapeHtml(translate('Set Name', 'sloth_mb_SetName'))}</h4>
                <input id="sloth_mb-sp-set-name" class="text_pole" type="text" value="${escapeHtml(existing?.name || '')}">
            </label>
        </div>
        <div class="world_entry_form_control">
            <small class="opacity70p">${escapeHtml(translate('Each row runs one side prompt. You can use literal macro values or set-level macros like {{npc_1}} for /sloth_mb-sideprompt-macroset.', 'sloth_mb_SetEditorHelp'))}</small>
        </div>
        <div id="sloth_mb-sp-set-items">${rows}</div>
        <div class="buttons_block justifyCenter gap10px whitespacenowrap">
            <button id="sloth_mb-sp-set-add-item" class="menu_button whitespacenowrap" type="button">${escapeHtml(translate('Add Row', 'sloth_mb_AddSetItem'))}</button>
        </div>
    `;

    const setPopup = new Popup(DOMPurify.sanitize(content), POPUP_TYPE.TEXT, '', withGoBackButton({
        wide: true,
        large: true,
        allowVerticalScrolling: true,
        okButton: translate('Save', 'sloth_mb_Save'),
        cancelButton: translate('Cancel', 'sloth_mb_Cancel'),
    }));

    const attachHandlers = () => {
        const dlg = setPopup.dlg;
        if (!dlg) return;
        const rowsContainer = dlg.querySelector('#sloth_mb-sp-set-items');
        const refreshRowMacros = (row) => {
            const item = collectSetItemFromRow(row);
            const tpl = templates.find(t => t.key === item.promptKey) || templates[0];
            const macroContainer = row.querySelector('.sloth_mb-sp-set-item-macros');
            if (macroContainer) {
                macroContainer.innerHTML = DOMPurify.sanitize(`<h5 style="margin:0 0 4px 0;">${escapeHtml(translate('Macro Values', 'sloth_mb_MacroValues'))}</h5>${buildSetItemMacroFields(tpl, item)}`);
            }
        };
        dlg.querySelector('#sloth_mb-sp-set-add-item')?.addEventListener('click', () => {
            rowsContainer.insertAdjacentHTML('beforeend', DOMPurify.sanitize(renderSetItemRow({ id: makeSetItemId(), promptKey: templates[0].key, label: '', runtimeMacros: {} }, templates)));
        });
        dlg.addEventListener('change', (e) => {
            const row = e.target.closest('.sloth_mb-sp-set-item');
            if (row && e.target.classList.contains('sloth_mb-sp-set-item-prompt')) {
                refreshRowMacros(row);
            }
        });
        dlg.addEventListener('click', (e) => {
            const row = e.target.closest('.sloth_mb-sp-set-item');
            if (!row) return;
            if (e.target.closest('.sloth_mb-sp-set-item-delete')) {
                row.remove();
            } else if (e.target.closest('.sloth_mb-sp-set-item-copy')) {
                const item = collectSetItemFromRow(row);
                item.id = makeSetItemId();
                row.insertAdjacentHTML('afterend', DOMPurify.sanitize(renderSetItemRow(item, templates)));
            } else if (e.target.closest('.sloth_mb-sp-set-item-up')) {
                const prev = row.previousElementSibling;
                if (prev) row.parentElement.insertBefore(row, prev);
            } else if (e.target.closest('.sloth_mb-sp-set-item-down')) {
                const next = row.nextElementSibling;
                if (next) row.parentElement.insertBefore(next, row);
            }
        });
    };

    const showPromise = setPopup.show();
    attachHandlers();
    const result = await showPromise;
    if (result !== POPUP_RESULT.AFFIRMATIVE) return;

    const dlg = setPopup.dlg;
    const name = dlg.querySelector('#sloth_mb-sp-set-name')?.value?.trim() || '';
    const items = collectSetItemsFromDialog(dlg);
    if (!items.length) {
        toastr.error(translate('Add at least one side prompt to the set.', 'sloth_mb_SetNeedsItem'), translate('STMemoryBooks', 'index.toast.title'));
        return;
    }

    try {
        await upsertSet({ key: existing?.key || null, name, items });
        toastr.success(translate('Side prompt set saved.', 'sloth_mb_SidePromptSetSaved'), translate('STMemoryBooks', 'index.toast.title'));
        window.dispatchEvent(new CustomEvent('sloth_mb-sideprompts-updated'));
        await refreshSetControls(parentPopup);
    } catch (err) {
        console.error('🦥 STMemoryBooks', 'STMemoryBooks: Error saving side prompt set:', err);
        toastr.error(translate('Failed to save side prompt set.', 'sloth_mb_FailedToSaveSidePromptSet'), translate('STMemoryBooks', 'index.toast.title'));
    }
}

/**
 * Open editor for an existing template (triggers-based)
 * @param {Popup} parentPopup
 * @param {string} key
 */
async function openEditTemplate(parentPopup, key, slothNexusName) {
    try {
        const tpl = await getTemplate(key);
        if (!tpl) {
            toastr.error(tr('sloth_mb_TemplateNotFound', 'Template "{{key}}" not found', { key }), translate('STMemoryBooks', 'index.toast.title'));
            return;
        }
        if (tpl.specialKind === 'clipReview') {
            await openEditClipReviewTemplate(parentPopup, tpl);
            return;
        }

        const currentEnabled = !!tpl.enabled;
        const s = tpl.settings || {};
        const trig = tpl.triggers || {};

        const intervalEnabled = !!(trig.onInterval && Number(trig.onInterval.visibleMessages) >= 1);
        const intervalVal = intervalEnabled ? Math.max(1, Number(trig.onInterval.visibleMessages)) : 50;
        const afterEnabled = !!(trig.onAfterMemory && trig.onAfterMemory.enabled);
            const manualEnabled = Array.isArray(trig.commands)
            ? trig.commands.some(c => String(c).toLowerCase() === 'sideprompt')
            : false; // default to false for manual when not specified

        // Per-template override controls
        const profiles = extension_settings?.sloth_mb?.profiles || [];
        let idx = Number.isFinite(s.overrideProfileIndex) ? Number(s.overrideProfileIndex) : (extension_settings?.sloth_mb?.defaultProfile ?? 0);
        if (!(idx >= 0 && idx < profiles.length)) idx = 0;
        const overrideEnabled = !!s.overrideProfileEnabled;
        const options = profiles.map((p, i) =>
            `<option value="${i}" ${i === idx ? 'selected' : ''}>${escapeHtml(p?.name || ('Profile ' + (i + 1)))}</option>`
        ).join('');

        const overrideHtml = `
            <div class="world_entry_form_control">
                <label class="checkbox_label">
                    <input type="checkbox" id="sloth_mb-sp-edit-override-enabled" ${overrideEnabled ? 'checked' : ''}>
                    <span>${escapeHtml(translate('Override default memory profile', 'sloth_mb_OverrideDefaultMemoryProfile'))}</span>
                </label>
            </div>
            <div class="world_entry_form_control" id="sloth_mb-sp-edit-override-container" style="display: ${overrideEnabled ? 'block' : 'none'};">
                <label for="sloth_mb-sp-edit-override-index">
                    <h4>${escapeHtml(translate('Connection Profile:', 'sloth_mb_ConnectionProfile'))}</h4>
                    <select id="sloth_mb-sp-edit-override-index" class="text_pole">
                        ${options}
                    </select>
                </label>
            </div>
        `;

        // Lorebook entry settings (defaults with safe fallbacks)
        const prevMemCount = Number.isFinite(s.previousMemoriesCount) ? Number(s.previousMemoriesCount) : 0;
        const lb = (s && s.lorebook) || {};
        const lbMode = lb.constVectMode || 'link';
        const lbPosition = Number.isFinite(lb.position) ? Number(lb.position) : 0;
        const lbOrderManual = lb.orderMode === 'manual';
        const lbOrderValue = Number.isFinite(lb.orderValue) ? Number(lb.orderValue) : 100;
        const lbPrevent = lb.preventRecursion !== false;
        const lbDelay = !!lb.delayUntilRecursion;
        const lbIgnoreBudget = !!lb.ignoreBudget;
        const lbEntryTitleOverride = String(lb.entryTitleOverride || '');
        const lbEntryKeywords = String(lb.entryKeywords || '');
        const contextSettings = await listContextSettings();

        const content = `
            <h3>${escapeHtml(translate('Edit Side Prompt', 'sloth_mb_EditSidePrompt'))}</h3>
            <div class="world_entry_form_control">
                <small>${escapeHtml(translate('Key:', 'sloth_mb_Key'))} <code>${escapeHtml(tpl.key)}</code></small>
            </div>
            <div class="world_entry_form_control">
                <label for="sloth_mb-sp-edit-name">
                    <h4>${escapeHtml(translate('Name:', 'sloth_mb_Name'))}</h4>
                    <input type="text" id="sloth_mb-sp-edit-name" class="text_pole" value="${escapeHtml(tpl.name)}" />
                </label>
            </div>
            <div class="world_entry_form_control">
                <label class="checkbox_label">
                    <input type="checkbox" id="sloth_mb-sp-edit-enabled" ${currentEnabled ? 'checked' : ''}>
                    <span>${escapeHtml(translate('Enabled', 'sloth_mb_Enabled'))}</span>
                </label>
            </div>
            <div class="world_entry_form_control">
                <label class="checkbox_label"><input type="checkbox" id="sloth_mb-sp-edit-save-all-versions" ${s.saveAllVersions === true ? 'checked' : ''}> <span>${escapeHtml(translate('Save all versions', 'sloth_mb_SaveAllSidePromptVersions'))}</span></label>
                <small class="opacity70p">${escapeHtml(translate('Requires Enable sideprompt versioning in the Side Prompt Manager. Older versions are kept disabled.', 'sloth_mb_SidePromptVersioningTemplateHelp'))}</small>
            </div>
            <div class="world_entry_form_control">
                <h4>${escapeHtml(translate('Triggers:', 'sloth_mb_Triggers'))}</h4>
                <label class="checkbox_label">
                    <input type="checkbox" id="sloth_mb-sp-edit-trg-interval" ${intervalEnabled ? 'checked' : ''}>
                    <span>${escapeHtml(translate('Run on visible message interval', 'sloth_mb_RunOnVisibleMessageInterval'))}</span>
                </label>
                <div id="sloth_mb-sp-edit-interval-container" style="display:${intervalEnabled ? 'block' : 'none'}; margin-left:28px;">
                    <label for="sloth_mb-sp-edit-interval">
                        <h4 style="margin: 0 0 4px 0;">${escapeHtml(translate('Interval (visible messages):', 'sloth_mb_IntervalVisibleMessages'))}</h4>
                        <input type="number" id="sloth_mb-sp-edit-interval" class="text_pole" min="1" step="1" value="${intervalVal}">
                    </label>
                </div>
                <label class="checkbox_label">
                    <input type="checkbox" id="sloth_mb-sp-edit-trg-aftermem" ${afterEnabled ? 'checked' : ''}>
                    <span>${escapeHtml(translate('Run automatically after memory', 'sloth_mb_RunAutomaticallyAfterMemory'))}</span>
                </label>
                <label class="checkbox_label">
                    <input type="checkbox" id="sloth_mb-sp-edit-trg-manual" ${manualEnabled ? 'checked' : ''}>
                    <span>${escapeHtml(translate('Allow manual run via /sloth_mb-sideprompt', 'sloth_mb_AllowManualRunViaSideprompt'))}</span>
                </label>
            </div>

            <div class="world_entry_form_control">
                <label for="sloth_mb-sp-edit-prev-mem-count">
                    <h5>${escapeHtml(translate('Previous memories for context:', 'sloth_mb_PreviousMemoriesForContext'))}</h5>
                    <input type="number" id="sloth_mb-sp-edit-prev-mem-count" class="text_pole" min="0" max="7" step="1" value="${prevMemCount}">
                </label>
                <small class="opacity70p">${escapeHtml(translate('Number of previous memory entries to include before scene text (0 = none).', 'sloth_mb_PreviousMemoriesHelp'))}</small>
            </div>

            ${buildAdditionalContextBlock({ idPrefix: 'sloth_mb-sp-edit', settings: s, contextSettings })}

            ${buildLorebookTargetBlock({ idPrefix: 'sloth_mb-sp-edit-lb', tpl, slothNexusName })}

            <div class="world_entry_form_control">
                <label for="sloth_mb-sp-edit-prompt">
                    <h4>${escapeHtml(translate('Prompt:', 'sloth_mb_PromptTitle'))}</h4>
                    <i class="editor_maximize fa-solid fa-maximize right_menu_button" data-for="sloth_mb-sp-edit-prompt" title="Expand the editor" data-i18n="[title]sloth_mb_ExpandEditor"></i>
                    <textarea id="sloth_mb-sp-edit-prompt" class="text_pole textarea_compact" rows="10">${escapeHtml(tpl.prompt || '')}</textarea>
                </label>
            </div>
            <div class="world_entry_form_control">
                <label for="sloth_mb-sp-edit-response-format">
                    <h4>${escapeHtml(translate('Response Format (optional):', 'sloth_mb_ResponseFormatOptional'))}</h4>
                    <i class="editor_maximize fa-solid fa-maximize right_menu_button" data-for="sloth_mb-sp-edit-response-format" title="Expand the editor" data-i18n="[title]sloth_mb_ExpandEditor"></i>
                    <textarea id="sloth_mb-sp-edit-response-format" class="text_pole textarea_compact" rows="6">${escapeHtml(tpl.responseFormat || '')}</textarea>
                </label>
            </div>
            <div class="world_entry_form_control">
                <h4 class="sloth_mb-section-title">${escapeHtml(translate('Lorebook Entry Settings', 'sloth_mb_LorebookEntrySettings'))}</h4>
                <label for="sloth_mb-sp-edit-lb-entry-title-override">
                    <h5 style="margin: 8px 0 4px 0;">${escapeHtml(translate('Lorebook Entry Title Override', 'sloth_mb_LorebookEntryTitleOverride'))}</h5>
                    <small class="opacity70p">${escapeHtml(translate('Optional. Standard ST macros and required runtime macros are resolved here, and STMB still appends (STMB SidePrompt).', 'sloth_mb_LorebookEntryTitleOverrideHelp'))}</small>
                    <input type="text" id="sloth_mb-sp-edit-lb-entry-title-override" class="text_pole" value="${escapeHtml(lbEntryTitleOverride)}" placeholder="${escapeHtml(translate('Optional title template (e.g., NPC {{npcname}})', 'sloth_mb_LorebookEntryTitleOverridePlaceholder'))}">
                </label>
                <label for="sloth_mb-sp-edit-lb-entry-keywords">
                    <h5 style="margin: 8px 0 4px 0;">${escapeHtml(translate('Lorebook Entry Keywords', 'sloth_mb_LorebookEntryKeywords'))}</h5>
                    <small class="opacity70p">${escapeHtml(translate('Optional. If filled in, these keywords are applied to the upserted lorebook entry. You may only use macros already present in Prompt or Response Format.', 'sloth_mb_LorebookEntryKeywordsHelp'))}</small>
                    <input type="text" id="sloth_mb-sp-edit-lb-entry-keywords" class="text_pole" value="${escapeHtml(lbEntryKeywords)}" placeholder="${escapeHtml(translate('Optional comma-separated keywords', 'sloth_mb_LorebookEntryKeywordsPlaceholder'))}" title="${escapeHtml(translate('You can only use ST standard macros or macros already defined in Prompt or Response Format.', 'sloth_mb_LorebookEntryKeywordsTooltip'))}">
                </label>
            </div>
            <div class="world_entry_form_control">
                <div class="flex-container" style="gap:12px; flex-wrap: wrap;">
                    <label>
                        <h5 style="margin: 0 0 4px 0;">${escapeHtml(translate('Activation Mode', 'sloth_mb_ActivationMode'))}</h5>
                        <select id="sloth_mb-sp-edit-lb-mode" class="text_pole">
                            <option value="link" ${lbMode === 'link' ? 'selected' : ''}>${escapeHtml(translate('🔗 Vectorized (Default)', 'sloth_mb_Vectorized'))}</option>
                            <option value="green" ${lbMode === 'green' ? 'selected' : ''}>${escapeHtml(translate('🟢 Normal', 'sloth_mb_Normal'))}</option>
                            <option value="blue" ${lbMode === 'blue' ? 'selected' : ''}>${escapeHtml(translate('🔵 Constant', 'sloth_mb_Constant'))}</option>
                        </select>
                    </label>
                </div>
            </div>
            <div class="world_entry_form_control">
                <div class="flex-container" style="gap:12px; flex-wrap: wrap;">
                    <label>
                        <h5 style="margin: 12px 0 4px 0;">${escapeHtml(translate('Insertion Position:', 'sloth_mb_InsertionPosition'))}</h5>
                        <select id="sloth_mb-sp-edit-lb-position" class="text_pole">
                            <option value="0" ${lbPosition === 0 ? 'selected' : ''}>${escapeHtml(translate('↑Char', 'sloth_mb_CharUp'))}</option>
                            <option value="1" ${lbPosition === 1 ? 'selected' : ''}>${escapeHtml(translate('↓Char', 'sloth_mb_CharDown'))}</option>
                            <option value="5" ${lbPosition === 5 ? 'selected' : ''}>${escapeHtml(translate('↑EM', 'sloth_mb_EMUp'))}</option>
                            <option value="6" ${lbPosition === 6 ? 'selected' : ''}>${escapeHtml(translate('↓EM', 'sloth_mb_EMDown'))}</option>
                            <option value="2" ${lbPosition === 2 ? 'selected' : ''}>${escapeHtml(translate('↑AN', 'sloth_mb_ANUp'))}</option>
                            <option value="3" ${lbPosition === 3 ? 'selected' : ''}>${escapeHtml(translate('↓AN', 'sloth_mb_ANDown'))}</option>
                            <option value="7" ${lbPosition === 7 ? 'selected' : ''}>${escapeHtml(translate('Outlet', 'sloth_mb_Outlet'))}</option>
                        </select>
                        <div id="sloth_mb-sp-edit-lb-outlet-name-container" style="display:${lbPosition === 7 ? 'block' : 'none'}; margin-top: 8px;">
                            <label>
                                <h5 style="margin: 0 0 4px 0;">${escapeHtml(translate('Outlet Name:', 'sloth_mb_OutletName'))}</h5>
                                <input type="text" id="sloth_mb-sp-edit-lb-outlet-name" class="text_pole" placeholder="${escapeHtml(translate('Outlet name', 'sloth_mb_OutletNamePlaceholder'))}" value="${escapeHtml(lb.outletName || '')}">
                            </label>
                        </div>
                    </label>
                </div>
                <div class="world_entry_form_control" style="margin-top: 8px;">
                    <h5>${escapeHtml(translate('Insertion Order:', 'sloth_mb_InsertionOrder'))}</h5>
                    <label class="radio_label">
                        <input type="radio" name="sloth_mb-sp-edit-lb-order-mode" id="sloth_mb-sp-edit-lb-order-auto" value="auto" ${lbOrderManual ? '' : 'checked'}>
                        <span>${escapeHtml(translate('Auto (uses memory #)', 'sloth_mb_AutoOrder'))}</span>
                    </label>
                    <label class="radio_label"">
                        <input type="radio" name="sloth_mb-sp-edit-lb-order-mode" id="sloth_mb-sp-edit-lb-order-manual" value="manual" ${lbOrderManual ? 'checked' : ''}>
                        <span>${escapeHtml(translate('Manual', 'sloth_mb_ManualOrder'))}</span>
                    </label>
                </div>
                <div class="world_entry_form_control" style="margin-top: 8px;">
                    <div id="sloth_mb-sp-edit-lb-order-value-container" style="display:${lbOrderManual ? 'block' : 'none'}; margin-top: 8px;">
                        <label>
                            <h5>${escapeHtml(translate('Order Value:', 'sloth_mb_OrderValue'))}</h5>
                            <input type="number" id="sloth_mb-sp-edit-lb-order-value" class="text_pole" step="1" value="${lbOrderValue}">
                        </label>
                    </div>
                </div>
                <div class="world_entry_form_control" style="margin-top: 8px;">
                    <label class="checkbox_label">
                        <input type="checkbox" id="sloth_mb-sp-edit-lb-prevent" ${lbPrevent ? 'checked' : ''}>
                        <span>${escapeHtml(translate('Prevent Recursion', 'sloth_mb_PreventRecursion'))}</span>
                    </label>
                    <label class="checkbox_label"">
                        <input type="checkbox" id="sloth_mb-sp-edit-lb-delay" ${lbDelay ? 'checked' : ''}>
                        <span>${escapeHtml(translate('Delay Until Recursion', 'sloth_mb_DelayUntilRecursion'))}</span>
                    </label>
                    <label class="checkbox_label">
                        <input type="checkbox" id="sloth_mb-sp-edit-lb-ignore-budget" ${lbIgnoreBudget ? 'checked' : ''}>
                        <span>${escapeHtml(translate('Ignore Budget', 'sloth_mb_IgnoreBudget'))}</span>
                    </label>
                </div>
            </div>

            <div class="world_entry_form_control">
                <h5>${escapeHtml(translate('Overrides:', 'sloth_mb_Overrides'))}</h5>
                ${overrideHtml}
            </div>
        `;

        const editPopup = new Popup(DOMPurify.sanitize(content), POPUP_TYPE.TEXT, '', withGoBackButton({
            wide: true,
            large: true,
            allowVerticalScrolling: true,
            okButton: translate('Save', 'sloth_mb_Save'),
            cancelButton: translate('Cancel', 'sloth_mb_Cancel')
        }));

        // Attach dynamic handlers before show
        const attachHandlers = () => {
            const dlg = editPopup.dlg;
            if (!dlg) return;

            const cbInterval = dlg.querySelector('#sloth_mb-sp-edit-trg-interval');
            const intervalCont = dlg.querySelector('#sloth_mb-sp-edit-interval-container');
            cbInterval?.addEventListener('change', () => {
                if (intervalCont) intervalCont.style.display = cbInterval.checked ? 'block' : 'none';
                if (cbInterval.checked) dlg.querySelector('#sloth_mb-sp-edit-interval')?.focus();
            });

            const cbOverride = dlg.querySelector('#sloth_mb-sp-edit-override-enabled');
            const overrideCont = dlg.querySelector('#sloth_mb-sp-edit-override-container');
            cbOverride?.addEventListener('change', () => {
                if (overrideCont) overrideCont.style.display = cbOverride.checked ? 'block' : 'none';
            });
            attachAdditionalContextHandlers(dlg, 'sloth_mb-sp-edit');

            // Lorebook order mode visibility
            const orderAuto = dlg.querySelector('#sloth_mb-sp-edit-lb-order-auto');
            const orderManual = dlg.querySelector('#sloth_mb-sp-edit-lb-order-manual');
            const orderValCont = dlg.querySelector('#sloth_mb-sp-edit-lb-order-value-container');
            const syncOrderVisibility = () => {
                if (orderValCont) orderValCont.style.display = orderManual?.checked ? 'block' : 'none';
            };
            orderAuto?.addEventListener('change', syncOrderVisibility);
            orderManual?.addEventListener('change', syncOrderVisibility);

            // Toggle Outlet Name based on position
            const posSel = dlg.querySelector('#sloth_mb-sp-edit-lb-position');
            const outletCont = dlg.querySelector('#sloth_mb-sp-edit-lb-outlet-name-container');
            posSel?.addEventListener('change', () => {
                if (outletCont) outletCont.style.display = posSel.value === '7' ? 'block' : 'none';
            });
        };

        const showPromise = editPopup.show();
        attachHandlers();
        const result = await showPromise;
        if (result === POPUP_RESULT.AFFIRMATIVE) {
            const dlg = editPopup.dlg;
            const newName = dlg.querySelector('#sloth_mb-sp-edit-name')?.value.trim() || '';
            const newPrompt = dlg.querySelector('#sloth_mb-sp-edit-prompt')?.value.trim() || '';
            const newResponseFormat = dlg.querySelector('#sloth_mb-sp-edit-response-format')?.value.trim() || '';
            const lorebookEntryTitleOverride = dlg.querySelector('#sloth_mb-sp-edit-lb-entry-title-override')?.value.trim() || '';
            const lorebookEntryKeywords = dlg.querySelector('#sloth_mb-sp-edit-lb-entry-keywords')?.value.trim() || '';
            const lorebookTargetSelect = dlg.querySelector('#sloth_mb-sp-edit-lb-target-select');
            const selectedLorebookTarget = lorebookTargetSelect?.value || '__memory__';
            const originalLorebookTarget = lorebookTargetSelect?.dataset?.originalValue || '__memory__';
            const newEnabled = !!dlg.querySelector('#sloth_mb-sp-edit-enabled')?.checked;

            if (!newPrompt) {
                toastr.error(translate('Prompt cannot be empty', 'sloth_mb_PromptCannotBeEmpty'), translate('STMemoryBooks', 'index.toast.title'));
                return;
            }
            if (!newName) {
                toastr.info(translate('Name was empty. Keeping previous name.', 'sloth_mb_NameEmptyKeepPrevious'), translate('STMemoryBooks', 'index.toast.title'));
            }
            if (!validateKeywordsMacroConfig({ prompt: newPrompt, responseFormat: newResponseFormat, keywordsTemplate: lorebookEntryKeywords }).ok) {
                return;
            }

            const effectiveName = newName || tpl.name;

            // Triggers
            const triggers = {};
            const intervalOn = !!dlg.querySelector('#sloth_mb-sp-edit-trg-interval')?.checked;
            const afterOn = !!dlg.querySelector('#sloth_mb-sp-edit-trg-aftermem')?.checked;
            const manualOn = !!dlg.querySelector('#sloth_mb-sp-edit-trg-manual')?.checked;

            const validation = validateRuntimeMacroTriggerConfig({
                name: effectiveName,
                prompt: newPrompt,
                responseFormat: newResponseFormat,
                titleOverride: lorebookEntryTitleOverride,
                intervalOn,
                afterOn,
            });
            const forceManual = validation.runtimeMacros.length > 0;
            const allowAutoTriggers = validation.runtimeMacros.length === 0;

            if (intervalOn && allowAutoTriggers) {
                const intervalRaw = parseInt(dlg.querySelector('#sloth_mb-sp-edit-interval')?.value ?? '50', 10);
                const vis = Math.max(1, isNaN(intervalRaw) ? 50 : intervalRaw);
                triggers.onInterval = { visibleMessages: vis };
            }
            if (afterOn && allowAutoTriggers) {
                triggers.onAfterMemory = { enabled: true };
            }
            if (manualOn || forceManual) {
                triggers.commands = ['sideprompt'];
            }

            // Overrides in settings
            const settings = { ...(tpl.settings || {}) };
            settings.saveAllVersions = !!dlg.querySelector('#sloth_mb-sp-edit-save-all-versions')?.checked;
            const overrideEnabled2 = !!dlg.querySelector('#sloth_mb-sp-edit-override-enabled')?.checked;
            settings.overrideProfileEnabled = overrideEnabled2;
            if (overrideEnabled2) {
                const oidx = parseInt(dlg.querySelector('#sloth_mb-sp-edit-override-index')?.value ?? '', 10);
                if (!isNaN(oidx)) settings.overrideProfileIndex = oidx;
            } else {
                delete settings.overrideProfileIndex;
            }

            // Lorebook settings
            const lbModeSel = dlg.querySelector('#sloth_mb-sp-edit-lb-mode')?.value || 'link';
            const lbPosRaw = parseInt(dlg.querySelector('#sloth_mb-sp-edit-lb-position')?.value ?? '0', 10);
            const lbOrderManual2 = !!dlg.querySelector('#sloth_mb-sp-edit-lb-order-manual')?.checked;
            const lbOrderValRaw = parseInt(dlg.querySelector('#sloth_mb-sp-edit-lb-order-value')?.value ?? '100', 10);
            const lbPrevent2 = !!dlg.querySelector('#sloth_mb-sp-edit-lb-prevent')?.checked;
            const lbDelay2 = !!dlg.querySelector('#sloth_mb-sp-edit-lb-delay')?.checked;
            const lbIgnoreBudget2 = !!dlg.querySelector('#sloth_mb-sp-edit-lb-ignore-budget')?.checked;
            const outletNameVal = lbPosRaw === 7 ? (dlg.querySelector('#sloth_mb-sp-edit-lb-outlet-name')?.value?.trim() || '') : '';

            const prevCountRaw = parseInt(dlg.querySelector('#sloth_mb-sp-edit-prev-mem-count')?.value ?? '0', 10);
            settings.previousMemoriesCount = Number.isFinite(prevCountRaw) && prevCountRaw > 0 ? Math.min(prevCountRaw, 7) : 0;
            const additionalContextSettings = readAdditionalContextSettings(dlg, 'sloth_mb-sp-edit');
            if (additionalContextSettings) {
                settings.additionalContext = additionalContextSettings;
            } else {
                delete settings.additionalContext;
            }

            let targetLorebookName = String(lb.targetLorebookName || '');
            if (selectedLorebookTarget !== originalLorebookTarget) {
                const targetScope = await promptLorebookTargetSaveScope();
                if (!targetScope) return;

                const targetName = selectedLorebookTarget === '__memory__' ? '' : selectedLorebookTarget;
                if (targetScope === 'chat') {
                    setChatSidePromptLorebookOverride(tpl.key, selectedLorebookTarget);
                } else {
                    targetLorebookName = targetName;
                    setChatSidePromptLorebookOverride(tpl.key, '');
                }
            }

            settings.lorebook = {
                constVectMode: ['link', 'green', 'blue'].includes(lbModeSel) ? lbModeSel : 'link',
                position: Number.isFinite(lbPosRaw) ? lbPosRaw : 0,
                orderMode: lbOrderManual2 ? 'manual' : 'auto',
                orderValue: Number.isFinite(lbOrderValRaw) ? lbOrderValRaw : 100,
                preventRecursion: lbPrevent2,
                delayUntilRecursion: lbDelay2,
                ignoreBudget: lbIgnoreBudget2,
                ...(lbPosRaw === 7 && outletNameVal ? { outletName: outletNameVal } : {}),
                ...(lorebookEntryTitleOverride ? { entryTitleOverride: lorebookEntryTitleOverride } : {}),
                ...(lorebookEntryKeywords ? { entryKeywords: lorebookEntryKeywords } : {}),
                ...(targetLorebookName ? { targetLorebookName } : {}),
            };

            await upsertTemplate({
                key: tpl.key,
                name: newName,
                enabled: newEnabled,
                prompt: newPrompt,
                responseFormat: newResponseFormat,
                settings,
                triggers,
            });
            toastr.success(tr('sloth_mb_Toast_SidePromptUpdated', 'SidePrompt "{{name}}" updated.', { name: newName || tpl.name }), translate('STMemoryBooks', 'index.toast.title'));
            window.dispatchEvent(new CustomEvent('sloth_mb-sideprompts-updated'));
            await refreshList(parentPopup, tpl.key);
        }
    } catch (err) {
        console.error('🦥 STMemoryBooks', 'STMemoryBooks: Error editing side prompt:', err);
        toastr.error(translate('Failed to edit SidePrompt', 'sloth_mb_FailedToEditSidePrompt'), translate('STMemoryBooks', 'index.toast.title'));
    }
}

/**
 * Open create-new template dialog (triggers-based)
 * @param {Popup} parentPopup
 */
async function openNewTemplate(parentPopup, slothNexusName) {
    // Default triggers: manual enabled; others off
    const profiles = extension_settings?.sloth_mb?.profiles || [];
    let idx = Number(extension_settings?.sloth_mb?.defaultProfile ?? 0);
    if (!(idx >= 0 && idx < profiles.length)) idx = 0;

    const options = profiles.map((p, i) =>
        `<option value="${i}" ${i === idx ? 'selected' : ''}>${escapeHtml(p?.name || ('Profile ' + (i + 1)))}</option>`
    ).join('');
    const contextSettings = await listContextSettings();

    const content = `
        <h3>${escapeHtml(translate('New Side Prompt', 'sloth_mb_NewSidePrompt'))}</h3>
        <div class="world_entry_form_control">
            <label for="sloth_mb-sp-new-name">
                <h4>${escapeHtml(translate('Name:', 'sloth_mb_Name'))}</h4>
                <input type="text" id="sloth_mb-sp-new-name" class="text_pole" placeholder="${escapeHtml(translate('My Side Prompt', 'sloth_mb_MySidePromptPlaceholder'))}" />
            </label>
        </div>
        <div class="world_entry_form_control">
            <label class="checkbox_label">
                <input type="checkbox" id="sloth_mb-sp-new-enabled">
                <span>${escapeHtml(translate('Enabled', 'sloth_mb_Enabled'))}</span>
            </label>
        </div>
        <div class="world_entry_form_control">
            <label class="checkbox_label"><input type="checkbox" id="sloth_mb-sp-new-save-all-versions"> <span>${escapeHtml(translate('Save all versions', 'sloth_mb_SaveAllSidePromptVersions'))}</span></label>
            <small class="opacity70p">${escapeHtml(translate('Requires Enable sideprompt versioning in the Side Prompt Manager. Older versions are kept disabled.', 'sloth_mb_SidePromptVersioningTemplateHelp'))}</small>
        </div>
        <div class="world_entry_form_control">
            <h4>${escapeHtml(translate('Triggers:', 'sloth_mb_Triggers'))}</h4>
            <label class="checkbox_label">
                <input type="checkbox" id="sloth_mb-sp-new-trg-interval">
                <span>${escapeHtml(translate('Run on visible message interval', 'sloth_mb_RunOnVisibleMessageInterval'))}</span>
            </label>
            <div id="sloth_mb-sp-new-interval-container" class="displayNone" style="margin-left:28px;">
                <label for="sloth_mb-sp-new-interval">
                    <h4 style="margin: 0 0 4px 0;">${escapeHtml(translate('Interval (visible messages):', 'sloth_mb_IntervalVisibleMessages'))}</h4>
                    <input type="number" id="sloth_mb-sp-new-interval" class="text_pole" min="1" step="1" value="50">
                </label>
            </div>
            <label class="checkbox_label">
                <input type="checkbox" id="sloth_mb-sp-new-trg-aftermem">
                <span>${escapeHtml(translate('Run automatically after memory', 'sloth_mb_RunAutomaticallyAfterMemory'))}</span>
            </label>
            <label class="checkbox_label">
                <input type="checkbox" id="sloth_mb-sp-new-trg-manual" checked>
                <span>${escapeHtml(translate('Allow manual run via /sloth_mb-sideprompt', 'sloth_mb_AllowManualRunViaSideprompt'))}</span>
            </label>
        </div>
        <div class="world_entry_form_control">
            <label for="sloth_mb-sp-new-prompt">
                <h4>${escapeHtml(translate('Prompt:', 'sloth_mb_PromptTitle'))}</h4>
                <i class="editor_maximize fa-solid fa-maximize right_menu_button" data-for="sloth_mb-sp-new-prompt" title="Expand the editor" data-i18n="[title]sloth_mb_ExpandEditor"></i>
                <textarea id="sloth_mb-sp-new-prompt" class="text_pole textarea_compact" rows="8" placeholder="${escapeHtml(translate('Enter your prompt here...', 'sloth_mb_EnterPromptPlaceholder'))}"></textarea>
            </label>
        </div>
        <div class="world_entry_form_control">
            <label for="sloth_mb-sp-new-response-format">
                <h4>${escapeHtml(translate('Response Format (optional):', 'sloth_mb_ResponseFormatOptional'))}</h4>
                <i class="editor_maximize fa-solid fa-maximize right_menu_button" data-for="sloth_mb-sp-new-response-format" title="Expand the editor" data-i18n="[title]sloth_mb_ExpandEditor"></i>
                <textarea id="sloth_mb-sp-new-response-format" class="text_pole textarea_compact" rows="6" placeholder="${escapeHtml(translate('Optional response format', 'sloth_mb_ResponseFormatPlaceholder'))}"></textarea>
            </label>
        </div>
        ${buildLorebookTargetBlock({ idPrefix: 'sloth_mb-sp-new-lb', slothNexusName })}
        <div class="world_entry_form_control">
            <h4>${escapeHtml(translate('Lorebook Entry Settings', 'sloth_mb_LorebookEntrySettings'))}:</h4>
            <label for="sloth_mb-sp-new-lb-entry-title-override">
                <h4 style="margin: 8px 0 4px 0;">${escapeHtml(translate('Lorebook Entry Title Override', 'sloth_mb_LorebookEntryTitleOverride'))}</h4>
                <input type="text" id="sloth_mb-sp-new-lb-entry-title-override" class="text_pole" placeholder="${escapeHtml(translate('Optional title template (e.g., NPC {{npcname}})', 'sloth_mb_LorebookEntryTitleOverridePlaceholder'))}">
            </label>
            <small class="opacity70p">${escapeHtml(translate('Optional. Standard ST macros and required runtime macros are resolved here, and STMB still appends (STMB SidePrompt).', 'sloth_mb_LorebookEntryTitleOverrideHelp'))}</small>
            <label for="sloth_mb-sp-new-lb-entry-keywords">
                <h4 style="margin: 8px 0 4px 0;">${escapeHtml(translate('Lorebook Entry Keywords', 'sloth_mb_LorebookEntryKeywords'))}</h4>
                <input type="text" id="sloth_mb-sp-new-lb-entry-keywords" class="text_pole" placeholder="${escapeHtml(translate('Optional comma-separated keywords', 'sloth_mb_LorebookEntryKeywordsPlaceholder'))}" title="${escapeHtml(translate('You can only use ST standard macros or macros already defined in Prompt or Response Format.', 'sloth_mb_LorebookEntryKeywordsTooltip'))}">
            </label>
            <small class="opacity70p">${escapeHtml(translate('Optional. If filled in, these keywords are applied to the upserted lorebook entry. You may only use macros already present in Prompt or Response Format.', 'sloth_mb_LorebookEntryKeywordsHelp'))}</small>
            <div class="flex-container" style="gap:12px; flex-wrap: wrap;">
                <label>
                    <h4 style="margin: 0 0 4px 0;">${escapeHtml(translate('Activation Mode', 'sloth_mb_ActivationMode'))}:</h4>
                    <select id="sloth_mb-sp-new-lb-mode" class="text_pole">
                        <option value="link" selected>${escapeHtml(translate('🔗 Vectorized (Default)', 'sloth_mb_Vectorized'))}</option>
                        <option value="green">${escapeHtml(translate('🟢 Normal', 'sloth_mb_Normal'))}</option>
                        <option value="blue">${escapeHtml(translate('🔵 Constant', 'sloth_mb_Constant'))}</option>
                    </select>
                </label>
                <label>
                    <h4 style="margin: 0 0 4px 0;">${escapeHtml(translate('Insertion Position:', 'sloth_mb_InsertionPosition'))}</h4>
                    <select id="sloth_mb-sp-new-lb-position" class="text_pole">
                        <option value="0" selected>${escapeHtml(translate('↑Char', 'sloth_mb_CharUp'))}</option>
                        <option value="1">${escapeHtml(translate('↓Char', 'sloth_mb_CharDown'))}</option>
                        <option value="2">${escapeHtml(translate('↑AN', 'sloth_mb_ANUp'))}</option>
                        <option value="3">${escapeHtml(translate('↓AN', 'sloth_mb_ANDown'))}</option>
                        <option value="4">${escapeHtml(translate('↑EM', 'sloth_mb_EMUp'))}</option>
                        <option value="5">${escapeHtml(translate('↓EM', 'sloth_mb_EMDown'))}</option>
                        <option value="7">${escapeHtml(translate('Outlet', 'sloth_mb_Outlet'))}</option>
                    </select>
                    <div id="sloth_mb-sp-new-lb-outlet-name-container" class="displayNone" style="margin-top: 8px;">
                        <label>
                            <h4 style="margin: 0 0 4px 0;">${escapeHtml(translate('Outlet Name:', 'sloth_mb_OutletName'))}</h4>
                            <input type="text" id="sloth_mb-sp-new-lb-outlet-name" class="text_pole" placeholder="${escapeHtml(translate('Outlet name (e.g., ENDING)', 'sloth_mb_OutletNamePlaceholder'))}">
                        </label>
                    </div>
                </label>
            </div>
            <div class="world_entry_form_control" style="margin-top: 8px;">
                <h4>${escapeHtml(translate('Insertion Order:', 'sloth_mb_InsertionOrder'))}</h4>
                <label class="radio_label">
                    <input type="radio" name="sloth_mb-sp-new-lb-order-mode" id="sloth_mb-sp-new-lb-order-auto" value="auto" checked>
                    <span>${escapeHtml(translate('Auto (uses memory #)', 'sloth_mb_AutoOrder'))}</span>
                </label>
                <label class="radio_label">
                    <input type="radio" name="sloth_mb-sp-new-lb-order-mode" id="sloth_mb-sp-new-lb-order-manual" value="manual">
                    <span>${escapeHtml(translate('Manual', 'sloth_mb_ManualOrder'))}</span>
                </label>
                <div id="sloth_mb-sp-new-lb-order-value-container" style="display:none; margin-top: 8px;">
                    <label>
                        <h4>${escapeHtml(translate('Order Value:', 'sloth_mb_OrderValue'))}</h4>
                        <input type="number" id="sloth_mb-sp-new-lb-order-value" class="text_pole" step="1" value="100">
                    </label>
                </div>
            </div>
            <div class="world_entry_form_control" style="margin-top: 8px;">
                <label class="checkbox_label">
                    <input type="checkbox" id="sloth_mb-sp-new-lb-prevent" checked>
                    <span>${escapeHtml(translate('Prevent Recursion', 'sloth_mb_PreventRecursion'))}</span>
                </label>
                <label class="checkbox_label">
                    <input type="checkbox" id="sloth_mb-sp-new-lb-delay">
                    <span>${escapeHtml(translate('Delay Until Recursion', 'sloth_mb_DelayUntilRecursion'))}</span>
                </label>
                <label class="checkbox_label">
                    <input type="checkbox" id="sloth_mb-sp-new-lb-ignore-budget">
                    <span>${escapeHtml(translate('Ignore Budget', 'sloth_mb_IgnoreBudget'))}</span>
                </label>
            </div>
        </div>

        <div class="world_entry_form_control">
            <label for="sloth_mb-sp-new-prev-mem-count">
                <h4>${escapeHtml(translate('Previous memories for context:', 'sloth_mb_PreviousMemoriesForContext'))}</h4>
<input type="number" id="sloth_mb-sp-new-prev-mem-count" class="text_pole" min="0" max="7" step="1" value="0">
            </label>
            <small class="opacity70p">${escapeHtml(translate('Number of previous memory entries to include before scene text (0 = none).', 'sloth_mb_PreviousMemoriesHelp'))}</small>
        </div>

        ${buildAdditionalContextBlock({ idPrefix: 'sloth_mb-sp-new', settings: {}, contextSettings })}

        <div class="world_entry_form_control">
            <h4>${escapeHtml(translate('Overrides:', 'sloth_mb_Overrides'))}</h4>
            <div class="world_entry_form_control">
                <label class="checkbox_label">
                    <input type="checkbox" id="sloth_mb-sp-new-override-enabled">
                    <span>${escapeHtml(translate('Override default memory profile', 'sloth_mb_OverrideDefaultMemoryProfile'))}</span>
                </label>
            </div>
            <div class="world_entry_form_control" id="sloth_mb-sp-new-override-container" style="display: none;">
                <label for="sloth_mb-sp-new-override-index">
                    <h4>${escapeHtml(translate('Connection Profile:', 'sloth_mb_ConnectionProfile'))}</h4>
                    <select id="sloth_mb-sp-new-override-index" class="text_pole">
                        ${options}
                    </select>
                </label>
            </div>
        </div>
    `;

    const newPopup = new Popup(DOMPurify.sanitize(content), POPUP_TYPE.TEXT, '', withGoBackButton({
        wide: true,
        large: true,
        allowVerticalScrolling: true,
        okButton: translate('Create', 'sloth_mb_Create'),
        cancelButton: translate('Cancel', 'sloth_mb_Cancel')
    }));

    const attachHandlers = () => {
        const dlg = newPopup.dlg;

        const cbInterval = dlg.querySelector('#sloth_mb-sp-new-trg-interval');
        const intervalCont = dlg.querySelector('#sloth_mb-sp-new-interval-container');
        cbInterval?.addEventListener('change', () => {
            if (intervalCont) intervalCont.style.display = cbInterval.checked ? 'block' : 'none';
            if (cbInterval.checked) dlg.querySelector('#sloth_mb-sp-new-interval')?.focus();
        });

        const cbOverride = dlg.querySelector('#sloth_mb-sp-new-override-enabled');
        const overrideCont = dlg.querySelector('#sloth_mb-sp-new-override-container');
        cbOverride?.addEventListener('change', () => {
            if (overrideCont) overrideCont.style.display = cbOverride.checked ? 'block' : 'none';
        });
        attachAdditionalContextHandlers(dlg, 'sloth_mb-sp-new');

        // Lorebook order mode visibility
        const orderAuto = dlg.querySelector('#sloth_mb-sp-new-lb-order-auto');
        const orderManual = dlg.querySelector('#sloth_mb-sp-new-lb-order-manual');
        const orderValCont = dlg.querySelector('#sloth_mb-sp-new-lb-order-value-container');
        const syncOrderVisibility = () => {
            if (orderValCont) orderValCont.style.display = orderManual?.checked ? 'block' : 'none';
        };
        orderAuto?.addEventListener('change', syncOrderVisibility);
        orderManual?.addEventListener('change', syncOrderVisibility);

        // Toggle Outlet Name based on position
        const posSelNew = dlg.querySelector('#sloth_mb-sp-new-lb-position');
        const outletContNew = dlg.querySelector('#sloth_mb-sp-new-lb-outlet-name-container');
        posSelNew?.addEventListener('change', () => {
            if (outletContNew) outletContNew.classList.toggle('displayNone', posSelNew.value !== '7');
        });
    };

    const showPromise = newPopup.show();
    attachHandlers();
    const result = await showPromise;
    if (result === POPUP_RESULT.AFFIRMATIVE) {
        const dlg = newPopup.dlg;
        const name = dlg.querySelector('#sloth_mb-sp-new-name')?.value.trim() || '';
        const enabled = !!dlg.querySelector('#sloth_mb-sp-new-enabled')?.checked;
        const prompt = dlg.querySelector('#sloth_mb-sp-new-prompt')?.value.trim() || '';
        const responseFormat = dlg.querySelector('#sloth_mb-sp-new-response-format')?.value.trim() || '';
        const lorebookEntryTitleOverride = dlg.querySelector('#sloth_mb-sp-new-lb-entry-title-override')?.value.trim() || '';
        const lorebookEntryKeywords = dlg.querySelector('#sloth_mb-sp-new-lb-entry-keywords')?.value.trim() || '';
        const lorebookTargetSelect = dlg.querySelector('#sloth_mb-sp-new-lb-target-select');
        const selectedLorebookTarget = lorebookTargetSelect?.value || '__memory__';
        const originalLorebookTarget = lorebookTargetSelect?.dataset?.originalValue || '__memory__';

        if (!prompt) {
            toastr.error(translate('Prompt cannot be empty', 'sloth_mb_PromptCannotBeEmpty'), translate('STMemoryBooks', 'index.toast.title'));
            return;
        }
        if (!name) {
            toastr.info(tr('sloth_mb_SidePrompts_NoNameProvidedUsingUntitled', 'No name provided. Using "{{name}}".', { name: translate('Untitled Side Prompt', 'sloth_mb_UntitledSidePrompt') }), translate('STMemoryBooks', 'index.toast.title'));
        }
        if (!validateKeywordsMacroConfig({ prompt, responseFormat, keywordsTemplate: lorebookEntryKeywords }).ok) {
            return;
        }

        const effectiveName = name || translate('Untitled Side Prompt', 'sloth_mb_UntitledSidePrompt');

        // Build triggers
        const triggers = {};
        const intervalOn = !!dlg.querySelector('#sloth_mb-sp-new-trg-interval')?.checked;
        const afterOn = !!dlg.querySelector('#sloth_mb-sp-new-trg-aftermem')?.checked;
        const manualOn = !!dlg.querySelector('#sloth_mb-sp-new-trg-manual')?.checked;

        const validation = validateRuntimeMacroTriggerConfig({
            name: effectiveName,
            prompt,
            responseFormat,
            titleOverride: lorebookEntryTitleOverride,
            intervalOn,
            afterOn,
        });
        const forceManual = validation.runtimeMacros.length > 0;
        const allowAutoTriggers = validation.runtimeMacros.length === 0;

        if (intervalOn && allowAutoTriggers) {
            const intervalRaw = parseInt(dlg.querySelector('#sloth_mb-sp-new-interval')?.value ?? '50', 10);
            const vis = Math.max(1, isNaN(intervalRaw) ? 50 : intervalRaw);
            triggers.onInterval = { visibleMessages: vis };
        }
        if (afterOn && allowAutoTriggers) {
            triggers.onAfterMemory = { enabled: true };
        }
        if (manualOn || forceManual) {
            triggers.commands = ['sideprompt'];
        }

        // Settings - overrides
        const settings = {};
        settings.saveAllVersions = !!dlg.querySelector('#sloth_mb-sp-new-save-all-versions')?.checked;
        const overrideEnabled = !!dlg.querySelector('#sloth_mb-sp-new-override-enabled')?.checked;
        settings.overrideProfileEnabled = overrideEnabled;
        if (overrideEnabled) {
            const oidx = parseInt(dlg.querySelector('#sloth_mb-sp-new-override-index')?.value ?? '', 10);
            if (!isNaN(oidx)) settings.overrideProfileIndex = oidx;
        }

        // Settings - lorebook
        const lbModeSel = dlg.querySelector('#sloth_mb-sp-new-lb-mode')?.value || 'link';
        const lbPosRaw = parseInt(dlg.querySelector('#sloth_mb-sp-new-lb-position')?.value ?? '0', 10);
        const lbOrderManual2 = !!dlg.querySelector('#sloth_mb-sp-new-lb-order-manual')?.checked;
        const lbOrderValRaw = parseInt(dlg.querySelector('#sloth_mb-sp-new-lb-order-value')?.value ?? '100', 10);
        const lbPrevent2 = !!dlg.querySelector('#sloth_mb-sp-new-lb-prevent')?.checked;
        const lbDelay2 = !!dlg.querySelector('#sloth_mb-sp-new-lb-delay')?.checked;
        const lbIgnoreBudget2 = !!dlg.querySelector('#sloth_mb-sp-new-lb-ignore-budget')?.checked;
        const outletNameVal = lbPosRaw === 7 ? (dlg.querySelector('#sloth_mb-sp-new-lb-outlet-name')?.value?.trim() || '') : '';

        const prevCountRaw = parseInt(dlg.querySelector('#sloth_mb-sp-new-prev-mem-count')?.value ?? '0', 10);
        settings.previousMemoriesCount = Number.isFinite(prevCountRaw) && prevCountRaw > 0 ? Math.min(prevCountRaw, 7) : 0;
        const additionalContextSettings = readAdditionalContextSettings(dlg, 'sloth_mb-sp-new');
        if (additionalContextSettings) {
            settings.additionalContext = additionalContextSettings;
        }

        let targetScope = null;
        const targetName = selectedLorebookTarget === '__memory__' ? '' : selectedLorebookTarget;
        if (selectedLorebookTarget !== originalLorebookTarget) {
            targetScope = await promptLorebookTargetSaveScope();
            if (!targetScope) return;
        }

        settings.lorebook = {
            constVectMode: ['link', 'green', 'blue'].includes(lbModeSel) ? lbModeSel : 'link',
            position: Number.isFinite(lbPosRaw) ? lbPosRaw : 0,
            orderMode: lbOrderManual2 ? 'manual' : 'auto',
            orderValue: Number.isFinite(lbOrderValRaw) ? lbOrderValRaw : 100,
            preventRecursion: lbPrevent2,
            delayUntilRecursion: lbDelay2,
            ignoreBudget: lbIgnoreBudget2,
            ...(lbPosRaw === 7 && outletNameVal ? { outletName: outletNameVal } : {}),
            ...(lorebookEntryTitleOverride ? { entryTitleOverride: lorebookEntryTitleOverride } : {}),
            ...(lorebookEntryKeywords ? { entryKeywords: lorebookEntryKeywords } : {}),
            ...(targetScope === 'template' && targetName ? { targetLorebookName: targetName } : {}),
        };

        try {
            const key = await upsertTemplate({ name, enabled, prompt, responseFormat, settings, triggers });
            if (targetScope === 'chat') {
                setChatSidePromptLorebookOverride(key, selectedLorebookTarget);
            }
            toastr.success(translate('SidePrompt created', 'sloth_mb_SidePromptCreated'), translate('STMemoryBooks', 'index.toast.title'));
            await refreshList(parentPopup, key);
        } catch (err) {
            console.error('🦥 STMemoryBooks', 'STMemoryBooks: Error creating side prompt:', err);
            toastr.error(translate('Failed to create SidePrompt', 'sloth_mb_FailedToCreateSidePrompt'), translate('STMemoryBooks', 'index.toast.title'));
        }
    }
}

/**
 * Export templates to JSON and download
 */
async function exportTemplates() {
    try {
        const json = await exportSidePromptsJSON();
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'sloth_mb-side-prompts.json';
        a.click();
        URL.revokeObjectURL(url);
        toastr.success(translate('Side prompts exported successfully', 'sloth_mb_SidePromptsExported'), translate('STMemoryBooks', 'index.toast.title'));
    } catch (err) {
        console.error('🦥 STMemoryBooks', 'STMemoryBooks: Error exporting side prompts:', err);
        toastr.error(translate('Failed to export side prompts', 'sloth_mb_FailedToExportSidePrompts'), translate('STMemoryBooks', 'index.toast.title'));
    }
}

/**
 * Import templates from JSON text
 * @param {Event} event
 * @param {Popup} parentPopup
 */
async function importTemplates(event, parentPopup) {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
        const text = await file.text();
        const res = await importSidePromptsJSON(text);
        if (res && typeof res === 'object') {
            const { added = 0, renamed = 0, setsAdded = 0, setsRenamed = 0, strippedDetails = [] } = res;
            const detail = renamed > 0 ? tr('sloth_mb_ImportedSidePromptsRenamedDetail', ' ({{count}} renamed due to key conflicts)', { count: renamed }) : '';
            const setDetail = setsAdded > 0
                ? tr('sloth_mb_ImportedSidePromptSetsDetail', '; sets: {{setsAdded}} added{{setsDetail}}', {
                    setsAdded,
                    setsDetail: setsRenamed > 0 ? tr('sloth_mb_ImportedSidePromptsRenamedDetail', ' ({{count}} renamed due to key conflicts)', { count: setsRenamed }) : '',
                })
                : '';
            toastr.success(tr('sloth_mb_ImportedSidePromptsDetail', 'Imported side prompts: {{added}} added{{detail}}{{setDetail}}', { added, detail, setDetail }), translate('STMemoryBooks', 'index.toast.title'));
            showRuntimeMacroImportNormalizationToast(strippedDetails);
        } else {
            toastr.success(translate('Imported side prompts', 'sloth_mb_ImportedSidePrompts'), translate('STMemoryBooks', 'index.toast.title'));
        }
        await refreshList(parentPopup);
        await refreshSetControls(parentPopup);
    } catch (err) {
        console.error('🦥 STMemoryBooks', 'STMemoryBooks: Error importing side prompts:', err);
        toastr.error(tr('sloth_mb_FailedToImportSidePrompts', 'Failed to import: {{message}}', { message: formatSlothException(err) }), translate('STMemoryBooks', 'index.toast.title'));
    }
}

/**
 * Show the Side Prompts popup (list view with Edit/Copy/Trash and New/Export/Import)
 */
export async function showSidePromptsPopup({ slothNexusName = null } = {}) {
    try {
        let content = '<h3 data-i18n="sloth_mb_SidePrompts_Title">🎡 Trackers & Side Prompts</h3>';
        content += '<div class="world_entry_form_control">';
        content += '<p class="opacity70p" data-i18n="sloth_mb_SidePrompts_Desc">Create and manage side prompts for trackers and other behind-the-scenes functions.</p>';
        content += '</div>';

        content += '<div id="sloth_mb-sp-set-controls"></div>';

        content += `<div class="world_entry_form_control"><label class="checkbox_label"><input type="checkbox" id="sloth_mb-sp-versioning-enabled" ${extension_settings?.sloth_mb?.moduleSettings?.sidePromptVersioningEnabled === true ? 'checked' : ''}> <span>${escapeHtml(translate('Enable sideprompt versioning', 'sloth_mb_EnableSidePromptVersioning'))}</span></label><small class="opacity70p">${escapeHtml(translate('Check this box to enable individual sideprompt versioning settings. If this box is unchecked, no new versions will be created; existing version history is retained and the latest output is updated.', 'sloth_mb_SidePromptVersioningHelp'))}</small></div>`;

        // Search/filter box
        content += '<div class="world_entry_form_control">';
        content += '<input type="text" id="sloth_mb-sp-search" class="text_pole" data-i18n="[placeholder]sloth_mb_SearchSidePrompts;[aria-label]sloth_mb_SearchSidePrompts" placeholder="Search side prompts..." aria-label="Search side prompts" />';
        content += '</div>';

        // Global setting: max concurrent side prompts
        content += '<div class="world_entry_form_control">';
        content += `<label for="sloth_mb-sp-max-concurrent"><h4>${escapeHtml(translate('How many concurrent prompts to run at once', 'sloth_mb_SidePrompts_MaxConcurrentLabel'))}</h4></label>`;
        content += '<input type="number" id="sloth_mb-sp-max-concurrent" class="text_pole" min="1" max="10" step="1" value="2">';
        content += `<small class="opacity70p">${escapeHtml(translate('Range 1–10. Defaults to 2.', 'sloth_mb_SidePrompts_MaxConcurrentHelp'))}</small>`;
        content += '</div>';

        // List container
        content += '<div id="sloth_mb-sp-list" class="padding10 marginBot10" style="max-height: 400px; overflow-y: auto;"></div>';

        // Action buttons
        content += '<div class="buttons_block justifyCenter gap10px whitespacenowrap">';
        content += `<button id="sloth_mb-sp-new" class="menu_button whitespacenowrap">${escapeHtml(translate('New', 'sloth_mb_SidePrompts_New'))}</button>`;
        content += `<button id="sloth_mb-sp-review-entries" class="menu_button whitespacenowrap">${escapeHtml(translate('Compact / Review', 'sloth_mb_Clip_CompactReview'))}</button>`;
        content += `<button id="sloth_mb-sp-export" class="menu_button whitespacenowrap">${escapeHtml(translate('Export JSON', 'sloth_mb_SidePrompts_ExportJSON'))}</button>`;
        content += `<button id="sloth_mb-sp-import" class="menu_button whitespacenowrap">${escapeHtml(translate('Import JSON', 'sloth_mb_SidePrompts_ImportJSON'))}</button>`;
        content += `<button id="sloth_mb-sp-recreate-builtins" class="menu_button whitespacenowrap">${escapeHtml(translate('♻️ Recreate Built-in Side Prompts', 'sloth_mb_SidePrompts_RecreateBuiltIns'))}</button>`;
        content += '</div>';

        // Hidden file input for import
        content += '<input type="file" id="sloth_mb-sp-import-file" accept=".json" style="display: none;" />';

        const popup = new Popup(DOMPurify.sanitize(content), POPUP_TYPE.TEXT, '', withGoBackButton({
            wide: true,
            large: true,
            allowVerticalScrolling: true,
            okButton: false,
            cancelButton: translate('Close', 'sloth_mb_Close')
        }));

        // Attach handlers before show
        const attachHandlers = () => {
            const dlg = popup.dlg;
            if (!dlg) return;

            // Max concurrent control
            const spMaxInput = dlg.querySelector('#sloth_mb-sp-max-concurrent');
            dlg.querySelector('#sloth_mb-sp-versioning-enabled')?.addEventListener('change', (event) => {
                if (!extension_settings.sloth_mb) extension_settings.sloth_mb = { moduleSettings: {} };
                if (!extension_settings.sloth_mb.moduleSettings) extension_settings.sloth_mb.moduleSettings = {};
                extension_settings.sloth_mb.moduleSettings.sidePromptVersioningEnabled = event.target.checked;
                saveSettingsDebounced();
            });
            if (spMaxInput) {
                const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
                const current = clamp(Number(extension_settings?.sloth_mb?.moduleSettings?.sidePromptsMaxConcurrent ?? 2), 1, 10);
                spMaxInput.value = String(current);
                const persist = () => {
                    const raw = parseInt(spMaxInput.value, 10);
                    const val = clamp(isNaN(raw) ? 2 : raw, 1, 10);
                    spMaxInput.value = String(val);
                    // Ensure settings objects exist
                    if (!extension_settings.sloth_mb) extension_settings.sloth_mb = { moduleSettings: {} };
                    if (!extension_settings.sloth_mb.moduleSettings) extension_settings.sloth_mb.moduleSettings = {};
                    extension_settings.sloth_mb.moduleSettings.sidePromptsMaxConcurrent = val;
                    saveSettingsDebounced();
                };
                spMaxInput.addEventListener('change', persist);
            }

            // Search
            dlg.querySelector('#sloth_mb-sp-search')?.addEventListener('input', () => refreshList(popup));

            refreshSetControls(popup);

            // Buttons
            dlg.querySelector('#sloth_mb-sp-new')?.addEventListener('click', async () => {
                await openNewTemplate(popup, slothNexusName);
            });
            dlg.querySelector('#sloth_mb-sp-review-entries')?.addEventListener('click', async () => {
                await showStmbEntryReviewPopup({ showGoBack: true });
            });
            dlg.querySelector('#sloth_mb-sp-export')?.addEventListener('click', async () => {
                await exportTemplates();
            });
            dlg.querySelector('#sloth_mb-sp-import')?.addEventListener('click', () => {
                dlg.querySelector('#sloth_mb-sp-import-file')?.click();
            });
            dlg.querySelector('#sloth_mb-sp-import-file')?.addEventListener('change', async (e) => {
                await importTemplates(e, popup);
            });

            // Recreate built-in side prompts (localized to current locale)
            dlg.querySelector('#sloth_mb-sp-recreate-builtins')?.addEventListener('click', async () => {
                const warning = `<div class="info_block">${escapeHtml(translate('This will overwrite the built-in Side Prompts (Plotpoints, Status, Cast of Characters, Assess, Memory Assistance) with the current versions. Custom/user-created prompts are not touched. This action cannot be undone.', 'sloth_mb_SidePrompts_RecreateWarning'))}</div>`;
                const confirmPopup = new Popup(
                    `<h3>${escapeHtml(translate('Recreate Built-in Side Prompts', 'sloth_mb_SidePrompts_RecreateTitle'))}</h3>${warning}`,
                    POPUP_TYPE.CONFIRM,
                    '',
                    { okButton: translate('Recreate', 'sloth_mb_SidePrompts_RecreateOk'), cancelButton: translate('Cancel', 'sloth_mb_Cancel') }
                );
                const res = await confirmPopup.show();
                if (res === POPUP_RESULT.AFFIRMATIVE) {
                    try {
                        const r = await recreateBuiltInSidePrompts('overwrite');
                        const count = Number(r?.replaced || 0);
                        toastr.success(tr('sloth_mb_SidePrompts_RecreateSuccess', 'Recreated {{count}} built-in side prompts from current locale', { count }), translate('STMemoryBooks', 'index.toast.title'));
                        window.dispatchEvent(new CustomEvent('sloth_mb-sideprompts-updated'));
                        await refreshList(popup);
                    } catch (err) {
                        console.error('🦥 STMemoryBooks', 'STMemoryBooks: Error recreating built-in side prompts:', err);
                        toastr.error(translate('Failed to recreate built-in side prompts', 'sloth_mb_SidePrompts_RecreateFailed'), translate('STMemoryBooks', 'index.toast.title'));
                    }
                }
            });

            dlg.addEventListener('change', async (e) => {
                const modeSelect = e.target.closest('.sloth_mb-sp-special-mode');
                if (!modeSelect) return;
                e.stopPropagation();
                setMemoryAssistanceMode(modeSelect.value);
                await refreshList(popup, modeSelect.closest('tr[data-tpl-key]')?.dataset.tplKey || null);
            });

            // Row selection and inline actions
            dlg.addEventListener('click', async (e) => {
                const setActionBtn = e.target.closest('.sloth_mb-sp-set-action');
                const setRow = e.target.closest('tr[data-set-key]');
                if (setActionBtn && setRow) {
                    e.preventDefault();
                    e.stopPropagation();
                    const setKey = setRow.dataset.setKey;
                    if (setActionBtn.classList.contains('sloth_mb-sp-set-action-edit')) {
                        await openEditSet(popup, setKey);
                    } else if (setActionBtn.classList.contains('sloth_mb-sp-set-action-duplicate')) {
                        try {
                            await duplicateSet(setKey);
                            toastr.success(translate('Side prompt set duplicated.', 'sloth_mb_SidePromptSetDuplicated'), translate('STMemoryBooks', 'index.toast.title'));
                            window.dispatchEvent(new CustomEvent('sloth_mb-sideprompts-updated'));
                            await refreshSetControls(popup);
                        } catch (err) {
                            console.error('🦥 STMemoryBooks', 'STMemoryBooks: Error duplicating side prompt set:', err);
                            toastr.error(translate('Failed to duplicate side prompt set.', 'sloth_mb_FailedToDuplicateSidePromptSet'), translate('STMemoryBooks', 'index.toast.title'));
                        }
                    } else if (setActionBtn.classList.contains('sloth_mb-sp-set-action-delete')) {
                        const set = await getSet(setKey);
                        const confirmPopup = new Popup(
                            `<h3>${escapeHtml(tr('sloth_mb_DeleteSidePromptSetTitle', 'Delete Side Prompt Set', { name: set?.name || setKey }))}</h3><p>${escapeHtml(tr('sloth_mb_DeleteSidePromptSetConfirm', 'Delete "{{name}}"? Chats inheriting a matching default, and this chat if it explicitly uses the set, will reset to individually-enabled after-memory side prompts. Other chats with an explicit override to this set will keep a missing selection until another mode is chosen.', { name: set?.name || setKey }))}</p>`,
                            POPUP_TYPE.CONFIRM,
                            '',
                            { okButton: translate('Delete', 'sloth_mb_Delete'), cancelButton: translate('Cancel', 'sloth_mb_Cancel') }
                        );
                        const res = await confirmPopup.show();
                        if (res === POPUP_RESULT.AFFIRMATIVE) {
                            try {
                                await removeSet(setKey);
                                const cleanup = clearDeletedSidePromptSetReferences(
                                    extension_settings?.sloth_mb?.moduleSettings,
                                    getSceneMarkers() || {},
                                    setKey,
                                );
                                if (cleanup.settingsChanged) saveSettingsDebounced();
                                if (cleanup.chatChanged) saveMetadataForCurrentContext();
                                toastr.success(translate('Side prompt set deleted.', 'sloth_mb_SidePromptSetDeleted'), translate('STMemoryBooks', 'index.toast.title'));
                                window.dispatchEvent(new CustomEvent('sloth_mb-sideprompts-updated'));
                                await refreshSetControls(popup);
                            } catch (err) {
                                console.error('🦥 STMemoryBooks', 'STMemoryBooks: Error deleting side prompt set:', err);
                                toastr.error(translate('Failed to delete side prompt set.', 'sloth_mb_FailedToDeleteSidePromptSet'), translate('STMemoryBooks', 'index.toast.title'));
                            }
                        }
                    }
                    return;
                }

                const actionBtn = e.target.closest('.sloth_mb-sp-action');
                const row = e.target.closest('tr[data-tpl-key]');
                if (!row) return;
                const tplKey = row.dataset.tplKey;

                // Highlight selected row
                dlg.querySelectorAll('tr[data-tpl-key]').forEach(r => {
                    r.classList.remove('ui-state-active');
                    r.style.backgroundColor = '';
                    r.style.border = '';
                });
                row.style.backgroundColor = 'var(--cobalt30a)';
                row.style.border = '';

                if (actionBtn) {
                    e.preventDefault();
                    e.stopPropagation();

                    if (actionBtn.classList.contains('sloth_mb-sp-action-toggle')) {
                        if (actionBtn.dataset.pending === 'true') return;
                        actionBtn.dataset.pending = 'true';
                        actionBtn.disabled = true;
                        try {
                            const tpl = await getTemplate(tplKey);
                            if (!tpl) throw new Error(`Template "${tplKey}" not found`);
                            await upsertTemplate({ key: tpl.key, enabled: !tpl.enabled });
                            window.dispatchEvent(new CustomEvent('sloth_mb-sideprompts-updated'));
                            await refreshList(popup, tplKey);
                        } catch (err) {
                            actionBtn.disabled = false;
                            delete actionBtn.dataset.pending;
                            console.error('🦥 STMemoryBooks', 'STMemoryBooks: Error toggling side prompt:', err);
                            toastr.error(translate('Failed to change Side Prompt enabled state.', 'sloth_mb_FailedToToggleSidePrompt'), translate('STMemoryBooks', 'index.toast.title'));
                        }
                    } else if (actionBtn.classList.contains('sloth_mb-sp-action-edit')) {
                        await openEditTemplate(popup, tplKey, slothNexusName);
                    } else if (actionBtn.classList.contains('sloth_mb-sp-action-reset')) {
                        const warning = `<div class="info_block">${escapeHtml(translate('This will reset only Memory Assistance to its built-in prompts and settings. Its current mode will not change. This action cannot be undone.', 'sloth_mb_ClipReview_ResetWarning'))}</div>`;
                        const confirmPopup = new Popup(
                            `<h3>${escapeHtml(translate('Reset Prompt', 'sloth_mb_ClipReview_ResetPrompt'))}</h3>${warning}`,
                            POPUP_TYPE.CONFIRM,
                            '',
                            { okButton: translate('Reset Prompt', 'sloth_mb_ClipReview_ResetPrompt'), cancelButton: translate('Cancel', 'sloth_mb_Cancel') },
                        );
                        if (await confirmPopup.show() !== POPUP_RESULT.AFFIRMATIVE) return;
                        try {
                            await recreateBuiltInSidePrompt(tplKey);
                            toastr.success(tr('sloth_mb_SidePrompts_RecreateSuccess', 'Recreated {{count}} built-in side prompt from the current locale', { count: 1 }), translate('STMemoryBooks', 'index.toast.title'));
                            window.dispatchEvent(new CustomEvent('sloth_mb-sideprompts-updated'));
                            await refreshList(popup, tplKey);
                        } catch (err) {
                            console.error('🦥 STMemoryBooks', 'STMemoryBooks: Error resetting Memory Assistance:', err);
                            toastr.error(translate('Failed to reset Memory Assistance', 'sloth_mb_SidePrompts_RecreateFailed'), translate('STMemoryBooks', 'index.toast.title'));
                        }
                    } else if (actionBtn.classList.contains('sloth_mb-sp-action-duplicate')) {
                        try {
                            const newKey = await duplicateTemplate(tplKey);
                            toastr.success(translate('SidePrompt duplicated', 'sloth_mb_SidePromptDuplicated'), translate('STMemoryBooks', 'index.toast.title'));
                            await refreshList(popup, newKey);
                        } catch (err) {
                            console.error('🦥 STMemoryBooks', 'STMemoryBooks: Error duplicating side prompt:', err);
                            toastr.error(translate('Failed to duplicate SidePrompt', 'sloth_mb_FailedToDuplicateSidePrompt'), translate('STMemoryBooks', 'index.toast.title'));
                        }
                    } else if (actionBtn.classList.contains('sloth_mb-sp-action-delete')) {
                        const confirmPopup = new Popup(
                            `<h3>${escapeHtml(tr('sloth_mb_DeleteSidePromptTitle', 'Delete Side Prompt', { name: tplKey }))}</h3><p>${escapeHtml(tr('sloth_mb_DeleteSidePromptConfirm', 'Are you sure you want to delete this template?', { name: tplKey }))}</p>`,
                            POPUP_TYPE.CONFIRM,
                            '',
                            { okButton: translate('Delete', 'sloth_mb_Delete'), cancelButton: translate('Cancel', 'sloth_mb_Cancel') }
                        );
                        const res = await confirmPopup.show();
                        if (res === POPUP_RESULT.AFFIRMATIVE) {
                            try {
                                await removeTemplate(tplKey);
                                toastr.success(translate('SidePrompt deleted', 'sloth_mb_SidePromptDeleted'), translate('STMemoryBooks', 'index.toast.title'));
                                await refreshList(popup);
                            } catch (err) {
                                console.error('🦥 STMemoryBooks', 'STMemoryBooks: Error deleting side prompt:', err);
                                toastr.error(translate('Failed to delete SidePrompt', 'sloth_mb_FailedToDeleteSidePrompt'), translate('STMemoryBooks', 'index.toast.title'));
                            }
                        }
                    }
                    return;
                }
            });
        };

        // Prepare and show popup
        attachHandlers();
        // Initial render BEFORE show so the table appears immediately
        await refreshList(popup);
        await popup.show();
        try { applyLocale(popup); } catch (e) { /* no-op */ }
    } catch (error) {
        console.error('🦥 STMemoryBooks', 'STMemoryBooks: Error showing Side Prompts:', error);
        toastr.error(translate('Failed to open Side Prompts', 'sloth_mb_FailedToOpenSidePrompts'), translate('STMemoryBooks', 'index.toast.title'));
    }
}

import { slothToastr as toastr, formatSlothException } from './sloth-notifications.js';
