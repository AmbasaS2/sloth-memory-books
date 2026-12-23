// Copyright (C) 2024–2026 Aiko Hanasaki
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Localization data for Memory Books extension
 * This file contains translation strings for the UI
 *
 * Usage: Import this and call addLocaleData() during extension initialization
 */

import {
    DEFAULT_COMPACTION_PROMPT_TEMPLATE,
    DEFAULT_TOPICAL_CLIP_PROMPT_TEMPLATE,
} from './clipPromptDefaults.js';
import { DEFAULT_CONSOLIDATION_KEYWORD_PROMPT } from './consolidationPromptDefaults.js';

/**
 * Runtime JSON loader for locales that don't support JSON import assertions
 */
export async function loadLocaleJson(lang) {
    const alias = {
        // Chinese (both already match ST base)
        'zh': 'zh-cn',
        'zh_cn': 'zh-cn',
        'zh_tw': 'zh-tw',
        'zh.tw': 'zh-tw',
        'zh-cn': 'zh-cn',
        'zh-tw': 'zh-tw',
        'zh-CN': 'zh-cn',
        'zh-TW': 'zh-tw',

        // Japanese -> ja-jp
        'ja': 'ja-jp',
        'ja_jp': 'ja-jp',
        'ja-JP': 'ja-jp',
        'ja-jp': 'ja-jp',

        // Russian -> ru-ru
        'ru': 'ru-ru',
        'ru_ru': 'ru-ru',
        'ru-RU': 'ru-ru',
        'ru-ru': 'ru-ru',

        // Spanish -> es-es
        'es': 'es-es',
        'es-es': 'es-es',

        // German -> de-de
        'de': 'de-de',
        'de_de': 'de-de',
        'de-DE': 'de-de',
        'de-de': 'de-de',

        // French -> fr-fr
        'fr': 'fr-fr',
        'fr_fr': 'fr-fr',
        'fr-FR': 'fr-fr',
        'fr-fr': 'fr-fr',

        // Korean -> ko-kr
        'ko': 'ko-kr',
        'ko_kr': 'ko-kr',
        'ko-KR': 'ko-kr',
        'ko-kr': 'ko-kr',

        // Malay -> ms-my
        'ms': 'ms-my',
        'ms_my': 'ms-my',
        'ms-MY': 'ms-my',
        'ms-my': 'ms-my',

        // Indonesian -> id-id
        'id': 'id-id',
        'id_id': 'id-id',
        'id-ID': 'id-id',
        'id-id': 'id-id',

        // Brazilian Portuguese -> pt-br
        'pt': 'pt-br',
        'pt_br': 'pt-br',
        'pt-BR': 'pt-br',
        'pt-br': 'pt-br',

        // English -> en (use built-in locales.js, no JSON file)
        'en': 'en',
        'en_us': 'en',
        'en-US': 'en',
        'en-us': 'en',
        'en_gb': 'en',
        'en-GB': 'en',
        'en-gb': 'en',
    };
    const locale = String(lang || '').trim().toLowerCase().replaceAll('_','-');
    const base = locale.split('-')[0];
    const normalized = /^zh-(?:hant|tw|hk|mo)(?:-|$)/.test(locale) ? 'zh-tw' : alias[locale] || alias[base] || locale;

    const paths = {
        'zh-cn': './locales/zh-cn.json',
        'zh-tw': './locales/zh-tw.json',
        'ja-jp': './locales/ja-jp.json',
        'ru-ru': './locales/ru-ru.json',
        'es-es': './locales/es-es.json',
        'de-de': './locales/de-de.json',
        'fr-fr': './locales/fr-fr.json',
        'ko-kr': './locales/ko-kr.json',
        'ms-my': './locales/ms-my.json',
        'id-id': './locales/id-id.json',
        'pt-br': './locales/pt-br.json',
    };

    const rel = paths[normalized];
    if (!rel) return null;

    try {
        const res = await fetch(new URL(rel, import.meta.url));
        if (!res.ok) return null;
        return await res.json();
    } catch (e) {
        console.warn('STMemoryBooks: Failed to load locale JSON for', normalized, e);
        return null;
    }
}
// import { localeData_fr } from './locales/fr-fr.js';
// import { localeData_es } from './locales/es-es.js';

/**
 * English (default) locale data
 */
export const localeData_en = {
    "sloth_mb_SlothTutorialAiTitle": "Collection AI and summary length",
    "sloth_mb_SlothTutorialAiBody": "Choose the AI that writes memories. Select a summary prompt according to the length you prefer.",
    "sloth_mb_SlothTutorialBooksTitle": "Lorebook setup",
    "sloth_mb_SlothTutorialBooksBody": "On the first collection, saving creates and links Nexus and Memory if neither has been assigned. You may also choose existing books.",
    "sloth_mb_SlothTutorialRecallTitle": "Memory recall",
    "sloth_mb_SlothTutorialRecallBody": "On new installs, Core Memory, Current Continuity and the latest three Scenes are always on. Older Scenes, Anchors and NPCs use keywords. For vector recall, configure SillyTavern Vector Storage. With Jev all-entry review, keep the default recall types. Do not make every memory always on.",
    "sloth_mb_SlothTutorialSideTitle": "Side Prompts",
    "sloth_mb_SlothTutorialSideBody": "The main collection already covers major relationships, promises, people and events. Use Side Prompts for additional detail or reading enjoyment, if you wish.",
    "sloth_mb_SlothTutorialAutoTitle": "Automatic and range collection",
    "sloth_mb_SlothTutorialAutoBody": "Automatic collection is optional. Choose a token or message interval; long manual collections can be split into safe input ranges. Review the result before saving when collecting manually.",
    "sloth_mb_SlothTutorialWorkshopTitle": "Memory Workshop",
    "sloth_mb_SlothTutorialWorkshopBody": "Shorten, merge or split Scenes; clean up duplicate or conflicting Nexus memories; revise events and undo supported changes in Memory Workshop.",
    "sloth_mb_SlothTutorialLabel": "Sloth quick guide",
    "sloth_mb_SlothTutorialPrevious": "Previous",
    "sloth_mb_SlothTutorialNext": "Next",
    "sloth_mb_SlothTutorialWorkshopHelp": "Shorten, merge and split Scenes; resolve duplicate or conflicting Nexus memories, revise events, check memory size and undo supported changes. This is Sloth mode’s alternative to the original compression and consolidation workflow.",
    'sloth_mb_SlothRetconUndoConfirm': "Undo the latest memory revision?",
    'sloth_mb_SlothRetconLegacyBackup': "Restore a backup from an earlier version",
    'sloth_mb_SlothRetconNoneToUndo': "There is no recent memory revision to undo.",
    'sloth_mb_SlothRetconUndoInvalid': "The memories have changed since the revision. It cannot be undone safely.",
    'sloth_mb_SlothRetconUndoPending': "Undo the interrupted memory revision first.",
    'sloth_mb_SlothRetconHistoryError': "Could not save the memory revision undo record. No memories were changed.",
    'sloth_mb_SlothRetconPartial': "Unselected memories may retain the previous story.",
    'sloth_mb_SlothRetconApplySelected': "Apply {{count}} selected changes",
    'sloth_mb_SlothRetconProposed': "{{count}} proposed changes",
    'sloth_mb_SlothDraftTranslationTooLarge': 'The translation exceeds the selected model or response limit. Choose a larger-context translation AI or increase Max Response Length.',
    'sloth_mb_SlothDraftTranslationInvalid': 'The translation response is incomplete or invalid. The original text is unchanged.',
    'sloth_mb_SlothRetconExample': "Examples:\n1. Make it so the two have never traveled together.\n2. Add a birthday celebration before their first date.\n3. Create five years of memories in which they stay together, start their careers and move in together. Invent the important events in between.",
    'sloth_mb_SlothRetconBooks': "Lorebooks to analyze",
    'sloth_mb_SlothRetconSafety': "The original chat stays unchanged.",
    'sloth_mb_SlothRetconNew': "New memory",
    'sloth_mb_SlothRetconRemove': "Remove memory",
    'sloth_mb_SlothRetconRemoved': "This memory will be removed from the story.",
    'sloth_mb_SlothRetconPosition': "Placement",
    'sloth_mb_SlothRetconInsertStart': "At the beginning",
    'sloth_mb_SlothRetconInsertEnd': "After the latest Scene",
    'sloth_mb_SlothRetconInsertAfter': "After {{title}}",
    'sloth_mb_SlothRetconTimeSkipHelp': "After a time skip, start a new chat linked to the same books to continue from the new present.",
    'sloth_mb_SlothRetconNumberingHelp': "Scene numbering is adjusted automatically. Existing memory IDs and original messages stay unchanged.",
    'sloth_mb_SlothRetconDetails': "Details",
    'sloth_mb_SlothRetconScopeDetails': "The Workshop AI receives active managed Nexus, Memory and linked NPC records, not the chat. Protected, disabled and special records are excluded.",
    'sloth_mb_SlothRetconAnalyze': "Analyze memories",
    'sloth_mb_SlothRetconChooseBackup': "Choose backup file",
    'sloth_mb_SlothRetconRestoreLimit': "If the affected books have changed since the revision, restoration is blocked to protect newer memories.",
    'sloth_mb_SlothRetconReviewRestore': "Review restoration",
    'sloth_mb_SlothRetconNoBackup': "No backup file selected.",
    'sloth_mb_SlothWorkshopRecallHelp': "Choose how existing memories are injected. New-entry defaults stay unchanged.",
    'sloth_mb_SlothWorkshopRecallLocked': "The latest three completed Scenes stay on. Protected entries stay unchanged.",
    'sloth_mb_SlothRetconChanged': "The memory scope or saved books changed. Start a new review.",
    'sloth_mb_SlothRetconTitle': "Memory revision",
    'sloth_mb_SlothRetconScope': "AI proposes memory changes, new events or a time skip to match your request.",
    'sloth_mb_SlothRetconInstruction': "How would you like to revise the memories?",
    'sloth_mb_SlothRetconEmpty': "No eligible memories to review.",
    'sloth_mb_SlothRetconNone': "No revisions were proposed. No memories were changed.",
    'sloth_mb_SlothRetconExcluded': "Excluded records (unchanged)",
    'sloth_mb_SlothRetconReview': "Review the suggestions and select the changes to apply.",
    'sloth_mb_SlothRetconReviewed': "Memories reviewed:",
    'sloth_mb_SlothRetconSelection': "The selected changes conflict or are invalid. Review the linked records together.",
    'sloth_mb_SlothRetconBackupHelp': "A backup of the original and revised books will be downloaded before applying. Keep this private file if you want to undo the revision.",
    'sloth_mb_SlothRetconApply': "Download backup and apply",
    'sloth_mb_SlothRetconSaved': "The reviewed memory revisions were saved.",
    'sloth_mb_SlothRetconRestore': "Undo memory revision",
    'sloth_mb_SlothRetconRestoreHelp': "Use the backup downloaded before a memory revision to restore the previous memories. No AI is called.",
    'sloth_mb_SlothRetconRestoreInvalid': "This backup is invalid, too large, belongs to another story, or no longer matches the saved books.",
    'sloth_mb_SlothRetconRestoreConfirm': "Restore these lorebooks to their state before the memory revision?",
    'sloth_mb_SlothRetconRestored': "The previous memories were restored.",
    'sloth_mb_SlothRetconTooLarge': "The full memory inventory is too large or unavailable for a safe review. Nothing was changed.",
    'sloth_mb_SlothRetconApprovedCanon': 'To change a canon statement approved in the Workshop, review a new memory revision.',
    'sloth_mb_SlothRetconInvalid': "The proposed revision was invalid or incomplete. Nothing was changed.",

    'sloth_mb_SlothReviewAI': 'Summary review AI',
    'sloth_mb_SlothSideTranslationAI': 'Draft translation AI',
    'sloth_mb_SlothOperationError': 'The Memory Books operation could not be completed. Check the debug log in Memory Books under Advanced settings.',
    'sloth_mb_Progress_ChatBusy': 'The chat is busy or changed. Wait for the save to finish and try again.',

    'sloth_mb_SidePromptPreviewNotApproved': 'Side prompt preview could not be approved. Nothing was saved.',
    'sloth_mb_TrackerSourceChanged': 'The tracker source chat or messages changed. Nothing was saved.',
    'sloth_mb_SidePromptRegeneration_Button': 'Regenerate side prompt',
    'sloth_mb_SidePromptRegeneration_InvalidSnapshot': 'The saved side-prompt run snapshot is invalid. Run the side prompt again to replace it.',
    'sloth_mb_SidePromptRegeneration_MissingSnapshot': 'Run this side prompt once to enable regeneration.',
    'sloth_mb_SidePromptRegeneration_NoVisibleBody': 'Messages {{start}}-{{end}} are all hidden. Restore their visibility manually, or enable this setting: {{path}}. Then click Regenerate side prompt again.',
    'sloth_mb_SidePromptRegeneration_WrongChat': 'This side prompt does not belong to the current chat. Open its source chat before regenerating it.',
    'sloth_mb_SidePromptRegeneration_Working': 'Regenerating side prompt...',
    'sloth_mb_SidePromptRegeneration_Success': 'Side prompt regenerated successfully.',
    'sloth_mb_SidePromptRegeneration_MissingTemplate': 'The side-prompt template used for this run no longer exists.',
    'sloth_mb_SidePromptRegeneration_Blank': 'The regenerated side prompt was blank. Nothing was overwritten.',
    'sloth_mb_SidePromptRegeneration_Failed': 'Side-prompt regeneration failed.',
    'sloth_mb_Regeneration_Button': 'Regenerate memory',
    'sloth_mb_Regeneration_ButtonTooltip': 'Generate a replacement using current settings. Approval is always required.',
    'sloth_mb_Regeneration_BlockedByParent': 'Delete the parent consolidation before regenerating this entry.',
    'sloth_mb_Regeneration_MissingSources': 'The complete set of source entries cannot be recovered.',
    'sloth_mb_Regeneration_MissingNumber': 'The original memory number cannot be determined.',
    'sloth_mb_Regeneration_MissingRange': 'The original chat range is missing or invalid.',
    'sloth_mb_Regeneration_Unavailable': 'This entry cannot be regenerated.',
    'sloth_mb_Regeneration_UnhideSettingPath': 'Memory Books → General Settings → Token Saving (Hide/Unhide Messages) → "Unhide hidden messages for memory generation (runs /unhide X-Y)"',
    'sloth_mb_Regeneration_NoVisibleTitle': 'No visible messages in the original range',
    'sloth_mb_Regeneration_NoVisibleBody': 'Messages {{start}}-{{end}} are all hidden. Restore their visibility manually, or enable this setting: {{path}}. Then click Regenerate memory again.',
    'sloth_mb_Regeneration_OpenGeneralSettings': 'Open General Settings',
    'sloth_mb_Regeneration_WrongChat': 'This memory does not belong to the current chat. Open its source chat before regenerating it.',
    'sloth_mb_Regeneration_Working': 'Regenerating memory...',
    'sloth_mb_Regeneration_WorkingConsolidation': 'Regenerating consolidation...',
    'sloth_mb_Regeneration_SingleResultRequired': 'Single Consolidation Analysis must generate exactly one consolidation.',
    'sloth_mb_Regeneration_TargetChanged': 'The target entry changed while regeneration was running. Nothing was overwritten.',
    'sloth_mb_Regeneration_SourceChanged': 'A source entry changed while regeneration was running. Nothing was overwritten.',
    'sloth_mb_Regeneration_ChatChanged': 'The source chat messages changed while regeneration was running. Nothing was overwritten.',
    'sloth_mb_Regeneration_Success': 'Memory regenerated successfully.',
    'sloth_mb_Regeneration_Failed': 'Memory regeneration failed.',
    'sloth_mb_Regeneration_LinkedWarningTitle': 'Linked copies will not be updated',
    'sloth_mb_Regeneration_LinkedWarningBody': 'Approval replaces only the clicked entry. The following linked lorebooks are unchanged:',
    'sloth_mb_Regeneration_GroupChoiceTitle': 'Regenerate linked group memory',
    'sloth_mb_Regeneration_GroupChoiceBody': 'This group-chat memory has {{count}} linked character entries. What should be regenerated?',
    'sloth_mb_Regeneration_GroupChoiceEntryOnly': 'Regenerate this entry only',
    'sloth_mb_Regeneration_GroupChoiceAll': "Regenerate this entry and the characters' entries",
    'sloth_mb_Regeneration_JobsQueuedMany': '{{count}} linked memory regeneration jobs queued.',
    'sloth_mb_Regeneration_SuccessMany': '{{count}} linked memory entries regenerated successfully.',
    'sloth_mb_Regeneration_ReviewDescription': 'Review the original and regenerated entry. Approval is required before anything is overwritten.',
    'sloth_mb_Regeneration_Before': 'Before',
    'sloth_mb_Regeneration_After': 'After',
    'sloth_mb_Regeneration_Title': 'Title',
    'sloth_mb_Regeneration_Content': 'Content',
    'sloth_mb_Regeneration_Keywords': 'Keywords',
    'sloth_mb_Regeneration_SemanticTitle': 'Semantic title',
    'sloth_mb_Regeneration_FinalTitle': 'Final formatted title',
    'sloth_mb_Regeneration_Approve': 'Approve replacement',

    // Main Settings Header
    'sloth_mb_Settings': '📕 Memory Books (Sloth)',
    'sloth_mb_HelpGuidesSummary': 'Help & Guides',
    'sloth_mb_AIReferenceManualOption': 'Download the Memory Books AI Reference Manual, upload it to your preferred assistant, and ask it questions about Memory Books.',
    'sloth_mb_DownloadAIReferenceManual': 'Download AI Reference Manual (.md)',
    'sloth_mb_BrowseGuideLanguages': 'Browse the guide in other languages',

    // Scene Display
    'sloth_mb_CurrentScene': 'Current Scene:',
    'sloth_mb_Start': 'Start',
    'sloth_mb_End': 'End',
    'sloth_mb_Message': 'Message',
    'sloth_mb_Messages': 'Messages',
    'sloth_mb_Type': 'Type',
    'sloth_mb_Clip_ButtonTitle': 'Clip highlighted text to Memory Book',
    'sloth_mb_Clip_NoHighlightedText': 'Highlight text in the chat first, then click Clip.',
    'sloth_mb_Clip_FloatingDisabled': 'Floating Clip button is disabled.',
    'sloth_mb_Clip_SelectionOutsideChat': 'Selected text must be inside the chat.',
    'sloth_mb_Clip_SelectionOutsideMessage': 'Select text inside the message you are clipping.',
    'sloth_mb_Clip_OpenFailed': 'Failed to open Clip workflow.',
    'sloth_mb_Clip_ModalTitle': 'Clip to Memory Book',
    'sloth_mb_Clip_SelectedText': 'Selected text',
    'sloth_mb_Clip_ExistingEntry': 'Existing clip entry',
    'sloth_mb_Clip_CreateNewEntry': 'Create new clip entry',
    'sloth_mb_Clip_Headline': 'Entry title / section headline',
    'sloth_mb_Clip_NewHeadlinePlaceholder': 'New Clip Entry',
    'sloth_mb_Clip_AlwaysInclude': 'Always include this entry',
    'sloth_mb_Clip_ActivateByKeywords': 'Activate by keywords',
    'sloth_mb_Clip_Keywords': 'Keywords',
    'sloth_mb_Clip_CurrentContent': 'Current entry content',
    'sloth_mb_Clip_UpdatedPreview': 'Updated entry preview',
    'sloth_mb_Clip_SaveClip': 'Save Clip',
    'sloth_mb_Clip_LongWarning': 'This clip entry is getting long. Long constant entries can waste context or crowd out more relevant memory. Review, edit, or compact it.',
    'sloth_mb_Clip_CompactReview': 'Compaction',
    'sloth_mb_Clip_ReplaceEntry': 'Replace with Compacted Version',
    'sloth_mb_Clip_CopyCompactedText': 'Copy Compacted Draft',
    'sloth_mb_Clip_SaveAnyway': 'Save Anyway',
    'sloth_mb_Clip_ReviewEntry': 'Review Entry',
    'sloth_mb_Clip_CompactWithAI': 'Compact Entry',
    'sloth_mb_Clip_AddAnyway': 'Add Anyway',
    'sloth_mb_Clip_DuplicateTitle': 'Duplicate Clip',
    'sloth_mb_Clip_DuplicateMessage': 'This exact clip already exists in the selected entry.',
    'sloth_mb_Clip_ConvertTitle': 'Convert Clip Entry',
    'sloth_mb_Clip_ConvertMessage': 'This entry is marked as an STMB Clip entry but does not have the expected wrapper. Convert it to one wrapped section and preserve its current content?',
    'sloth_mb_Clip_ConvertButton': 'Convert',
    'sloth_mb_Clip_MultipleWrappersTitle': 'Multiple Clip Sections',
    'sloth_mb_Clip_MultipleWrappersMessage': 'STMB Clip entries support one section per entry. Convert this entry to one section using the title-derived headline?',
    'sloth_mb_Clip_ConvertOneSection': 'Convert to One Section',
    'sloth_mb_Clip_LongEntryTitle': 'Long Clip Entry',
    'sloth_mb_Clip_SaveSuccess': 'Clip saved to Memory Book.',
    'sloth_mb_Clip_SaveFailed': 'Failed to save clip.',
    'sloth_mb_Clip_OriginalContent': 'Original content',
    'sloth_mb_Clip_CompactedContent': 'Compacted draft',
    'sloth_mb_Clip_CopiedCompacted': 'Copied compacted text.',
    'sloth_mb_Clip_ReplaceSuccess': 'Entry content replaced.',
    'sloth_mb_Clip_CompactionFailed': 'Compaction request failed.',
    'sloth_mb_Clip_CompactionEmpty': 'Compaction returned empty content.',
    'sloth_mb_Compaction_Title': 'Compaction',
    'sloth_mb_Compaction_Button': 'Compact Entry',
    'sloth_mb_Compaction_Compacting': 'Compacting…',
    'sloth_mb_Compaction_EditPrompt': 'Edit Compaction Prompt',
    'sloth_mb_Compaction_PromptTitle': 'Compaction Prompt',
    'sloth_mb_Compaction_DefaultPrompt': DEFAULT_COMPACTION_PROMPT_TEMPLATE,
    'sloth_mb_Compaction_ResetPrompt': 'Reset to Default',
    'sloth_mb_Compaction_SavePrompt': 'Save Prompt',
    'sloth_mb_Compaction_SelectMemoryBook': 'Select a Memory Book...',
    'sloth_mb_Compaction_MemoryBook': 'Memory Book',
    'sloth_mb_Compaction_Profile': 'Compaction Profile',
    'sloth_mb_Compaction_SelectProfile': 'Select a Compaction profile...',
    'sloth_mb_Compaction_NoLorebooks': 'No Memory Books were found.',
    'sloth_mb_Compaction_NoSelectedLorebook': 'Select a Memory Book to see eligible entries.',
    'sloth_mb_Compaction_NoEligibleEntries': 'No entries eligible for Compaction were found in this Memory Book.',
    'sloth_mb_Compaction_OriginalContent': 'Original content',
    'sloth_mb_Compaction_CompactedDraft': 'Compacted draft',
    'sloth_mb_Compaction_CopyDraft': 'Copy Compacted Draft',
    'sloth_mb_Compaction_Replace': 'Replace with Compacted Version',
    'sloth_mb_Compaction_Failed': 'Compaction failed.',
    'sloth_mb_Compaction_Empty': 'Compaction returned empty content.',
    'sloth_mb_Compaction_PromptMissingEntryContent': 'The Compaction prompt must include {{ENTRY_CONTENT}}.',
    'sloth_mb_Compaction_TypeClip': 'Clip',
    'sloth_mb_Compaction_TypeSidePrompt': 'SidePrompt',
    'sloth_mb_Compaction_TypeMemory': 'Memory',
    "sloth_mb_Extract_HiddenOnly": "Hidden only",
    "sloth_mb_Extract_Hidden": "Hidden",
    "sloth_mb_Extract_OutsideCount": "Outside displayed results: {{count}}",
    "sloth_mb_Extract_UnfinishedEdit": "Finish or cancel the message edit, then refresh results.",
    "sloth_mb_Extract_Stale": "The chat or selected messages changed. Refresh results to clear the selection and search again.",
    "sloth_mb_Extract_SelectMessage": "Select message",
    "sloth_mb_Extract_Previous": "Previous message",
    "sloth_mb_Extract_Next": "Next message",
    "sloth_mb_Extract_LoadedCount": "Displayed messages: {{count}} · Matching messages: {{total}}",
    "sloth_mb_Extract_SearchButton": "Search",
    "sloth_mb_Extract_LoadMore": "Load more",
    "sloth_mb_Extract_SelectLoaded": "Select loaded results",
    "sloth_mb_Extract_ClearSelection": "Clear selection",
    "sloth_mb_Extract_Refresh": "Refresh results",
    "sloth_mb_Extract_FullChat": "Searches the full current chat, including hidden messages. Selections are kept across searches.",
    'sloth_mb_TopicalClip_Title': 'Topical Clip',
    'sloth_mb_TopicalClip_EditFormat': 'Edit Topical Format',
    'sloth_mb_TopicalClip_DisabledTargetHelp': 'Updating a disabled clip enables it when saved.',
    'sloth_mb_CombineClips_EditFormat': 'Edit Combined Format',
    'sloth_mb_CombineClips_EditPrompt': 'Edit Combine Clips Prompt',
    'sloth_mb_CombineClips_PromptHelp': 'Use {{SOURCE_CLIPS}} exactly once. {{TITLE}} is optional.',
    'sloth_mb_CombineClips_PromptRequired': 'The Combine Clips prompt must contain {{SOURCE_CLIPS}} exactly once.',
    'sloth_mb_Clip_FormatHelp': 'Use {{CONTENT}} exactly once. {{TITLE}} is optional.',
    'sloth_mb_Clip_FormatRequired': 'The format must contain {{CONTENT}} exactly once.',
    'sloth_mb_Clip_FormatPreview': 'Preview',
    'sloth_mb_Clip_SaveTemplate': 'Save',
    'sloth_mb_Clip_ShowDisabled': 'Show disabled clips',
    'sloth_mb_Clip_OutletNameRequired': 'Enter an Outlet Name.',
    'sloth_mb_ClipReview_TargetDisabled': 'This Clip is disabled. Run Memory Assistance again after enabling it.',
    'sloth_mb_TopicalClip_Button': 'Create Topical Clip',
    'sloth_mb_TopicalClip_Description': 'Create or update a focused Clip-style memory entry about one topic.',
    'sloth_mb_TopicalClip_OpenFailed': 'Failed to open Topical Clip',
    'sloth_mb_TopicalClip_Mode': 'Mode',
    'sloth_mb_TopicalClip_CreateNew': 'Create new Topical Clip',
    'sloth_mb_TopicalClip_UpdateExisting': 'Update existing entry',
    'sloth_mb_TopicalClip_SourceMemoryBook': 'Source Memory Book',
    'sloth_mb_TopicalClip_Topic': 'Topic',
    'sloth_mb_TopicalClip_Keywords': 'Keywords',
    'sloth_mb_TopicalClip_KeywordsHelp': 'Saving updates this entry’s activation keywords. Empty keywords are filled from Topic.',
    'sloth_mb_TopicalClip_TargetEntry': 'Entry to update',
    'sloth_mb_TopicalClip_Profile': 'Generation Profile',
    'sloth_mb_TopicalClip_EditPrompt': 'Edit Topical Clip Prompt',
    'sloth_mb_TopicalClip_PromptTitle': 'Topical Clip Prompt',
    'sloth_mb_TopicalClip_DefaultPrompt': DEFAULT_TOPICAL_CLIP_PROMPT_TEMPLATE,
    'sloth_mb_TopicalClip_ModeCreate': 'create',
    'sloth_mb_TopicalClip_ModeUpdate': 'update',
    'sloth_mb_TopicalClip_SourceMemoryStart': '=== SOURCE MEMORY {{number}} ===',
    'sloth_mb_TopicalClip_SourceMemoryEnd': '=== END SOURCE MEMORY {{number}} ===',
    'sloth_mb_TopicalClip_SourceUid': 'UID',
    'sloth_mb_TopicalClip_SourceTitle': 'Title',
    'sloth_mb_TopicalClip_SourceKeywords': 'Keywords',
    'sloth_mb_TopicalClip_SourceContent': 'Content',
    'sloth_mb_Consolidation_KeywordPrompt': DEFAULT_CONSOLIDATION_KEYWORD_PROMPT,
    'sloth_mb_Consolidation_KeywordSummaryStart': '=== {{tier}} SUMMARY ===',
    'sloth_mb_Consolidation_KeywordSummaryEnd': '=== END SUMMARY ===',
    'sloth_mb_Consolidation_KeywordRepair': 'Return ONLY a JSON array of 15-30 strings.',
    'sloth_mb_Consolidation_ChronologyGap': 'Chronology gap',
    'sloth_mb_Consolidation_AcceptedSummariesStart': '=== ACCEPTED {{tier}} SUMMARIES (CANON — DO NOT REWRITE, DO NOT DUPLICATE) ===',
    'sloth_mb_Consolidation_AcceptedSummariesEnd': '=== END ACCEPTED {{tier}} SUMMARIES ===',
    'sloth_mb_Consolidation_PreviousSummaryStart': '=== PREVIOUS {{tier}} (CANON — DO NOT REWRITE, DO NOT INCLUDE IN YOUR NEW SUMMARY) ===',
    'sloth_mb_Consolidation_PreviousSummaryEnd': '=== END PREVIOUS {{tier}} ===',
    'sloth_mb_Consolidation_SourceEntriesStart': '=== {{tier}} ===',
    'sloth_mb_Consolidation_SourceEntriesEnd': '=== END {{tier}} ===',
    'sloth_mb_Consolidation_SourceEntryEnd': '=== end {{tier}} {{number}} ===',
    'sloth_mb_Consolidation_TitleLabel': 'Title',
    'sloth_mb_Consolidation_NoteLabel': 'Note',
    'sloth_mb_Consolidation_ContentsLabel': 'Contents',
    'sloth_mb_Consolidation_JsonRepair': 'Return ONLY the JSON object, nothing else. Ensure arrays and commas are valid.',
    'sloth_mb_PromptFrame_AdditionalContextStart': '=== ADDITIONAL CONTEXT FOR REFERENCE ===',
    'sloth_mb_PromptFrame_AdditionalContextEnd': '=== END ADDITIONAL CONTEXT FOR REFERENCE ===',
    'sloth_mb_PromptFrame_ReferenceLabel': 'Reference {{number}} - {{title}}:',
    'sloth_mb_PromptFrame_UnknownSpeaker': 'Unknown',
    'sloth_mb_PromptFrame_PreviousMemoryContextStart': '=== PREVIOUS SCENE CONTEXT (DO NOT PROCESS) ===',
    'sloth_mb_PromptFrame_PreviousMemoryContextInstruction': 'These are previous memories for context only. Do NOT include them in your new memory:',
    'sloth_mb_PromptFrame_ContextLabel': 'Context {{number}} - {{title}}:',
    'sloth_mb_PromptFrame_KeywordsLabel': 'Keywords',
    'sloth_mb_PromptFrame_PreviousMemoryContextEnd': '=== END PREVIOUS SCENE CONTEXT - PROCESS ONLY THE SCENE BELOW ===',
    'sloth_mb_PromptFrame_SceneTranscriptStart': '=== SCENE TRANSCRIPT ===',
    'sloth_mb_PromptFrame_SceneTranscriptEnd': '=== END SCENE ===',
    'sloth_mb_PromptFrame_SidePriorEntryStart': '=== PRIOR ENTRY ===',
    'sloth_mb_PromptFrame_SidePreviousContextStart': '=== PREVIOUS SCENE CONTEXT (DO NOT PROCESS) ===',
    'sloth_mb_PromptFrame_SidePreviousContextInstruction': 'These are previous memories for context only. Do NOT include them in your new output.',
    'sloth_mb_PromptFrame_SidePreviousContextEnd': '=== END PREVIOUS SCENE CONTEXT ===',
    'sloth_mb_PromptFrame_SideSceneTextStart': '=== SCENE TEXT ===',
    'sloth_mb_PromptFrame_SideResponseFormatStart': '=== RESPONSE FORMAT ===',
    'sloth_mb_SidePrompt_PlaceholderPrompt': 'This is a placeholder prompt.',
    'sloth_mb_GroupConsolidation_GapPrompt': 'Some summaries are omitted because {{characterName}} did not participate in them. Treat each omission as a chronological gap, not as context the listed character or characters should know.',
    'sloth_mb_GroupConsolidation_GapTitle': 'Skipped summaries before {{number}}',
    'sloth_mb_TopicalClip_PromptMissingSourceMemories': 'The Topical Clip prompt must include {{SOURCE_MEMORIES}}.',
    'sloth_mb_TopicalClip_GenerateDraft': 'Generate Draft',
    'sloth_mb_TopicalClip_Save': 'Save Topical Clip',
    'sloth_mb_TopicalClip_Draft': 'Generated draft',
    'sloth_mb_TopicalClip_NoMemories': 'No STMB memory entries were found in this Memory Book.',
    'sloth_mb_TopicalClip_EmptyTopic': 'Topic is required.',
    'sloth_mb_TopicalClip_EmptyKeywords': 'Keywords are required.',
    'sloth_mb_TopicalClip_NoTargetEntry': 'Choose an entry to update.',
    'sloth_mb_TopicalClip_EmptyDraft': 'Generated draft is empty.',
    'sloth_mb_TopicalClip_SaveSuccess': 'Topical Clip saved to Memory Book.',
    'sloth_mb_TopicalClip_UpdateSuccess': 'Topical Clip entry updated.',
    'sloth_mb_TopicalClip_SaveFailed': 'Failed to save Topical Clip.',
    'sloth_mb_TopicalClip_DuplicateCreateTitle': 'An entry with this title already exists. Choose update mode or use a different topic/title.',
    'sloth_mb_TopicalClip_Failed': 'Topical Clip generation failed.',
    'sloth_mb_TopicalClip_NoNewMemories': 'No new STMB memory entries were found for this Topical Clip.',
    'sloth_mb_TopicalClip_RebuildAll': 'Rebuild from all source memories',
    'sloth_mb_TopicalClip_UseSelectedMemories': 'Use only selected memories',
    'sloth_mb_TopicalClip_SourceMemoryPicker': 'Source memories',
    'sloth_mb_TopicalClip_NoSelectedMemories': 'Select at least one source memory.',
    'sloth_mb_TopicalClip_MetadataMissing': 'This entry has no Topical Clip run history. The first update will use all eligible source memories.',
    'sloth_mb_TopicalClip_Diagnostics': 'Eligible source memories: {{eligible}}. Source memories to use: {{used}}. Token warning threshold: {{threshold}}.',
    'sloth_mb_TopicalClip_EstimatedTokens': 'Estimated request tokens: {{tokens}}. Eligible source memories: {{eligible}}. Source memories to use: {{used}}. Token warning threshold: {{threshold}}.',
    'sloth_mb_TopicalClip_TokenWarningTitle': 'Topical Clip token warning',
    'sloth_mb_TopicalClip_TokenWarningMessage': 'This Topical Clip request is estimated at {{tokens}} tokens, above the warning threshold of {{threshold}}. Eligible source memories: {{eligible}}. Source memories to use: {{used}}.',
    'sloth_mb_TopicalClip_TokenWarningAdvice': 'Raise the token warning threshold in settings, reduce source memories later, or allow this one run to continue.',
    'sloth_mb_TopicalClip_RunOnceAnyway': 'Run Once Anyway',
    'sloth_mb_TopicalClip_DraftReady': 'Draft generated. Review and edit before saving.',
    'sloth_mb_TopicalClip_TargetChanged': 'The selected Clip changed after draft generation.',
    'sloth_mb_TopicalClip_TargetChangedTitle': 'Selected Clip changed',
    'sloth_mb_TopicalClip_TargetChangedMessage': 'The selected Clip changed after this draft was generated. Create a new Topical Clip entry instead, or abort without saving.',
    'sloth_mb_TopicalClip_CreateNewInstead': 'Create New Entry',
    'sloth_mb_Entry': 'Entry',
    'sloth_mb_Tokens': 'Tokens',
    'sloth_mb_Action': 'Action',
    'sloth_mb_Jobs_Title': 'Memory Books Jobs',
    'sloth_mb_Jobs_Memory': 'Memory',
    'sloth_mb_Jobs_Consolidation': 'Consolidation',
    'sloth_mb_Jobs_SidePrompt': 'Side Prompt',
    'sloth_mb_Jobs_Queued': 'Queued',
    'sloth_mb_Jobs_Running': 'Running',
    'sloth_mb_Jobs_CapturingScene': 'Capturing scene',
    'sloth_mb_Jobs_AssemblingPrompt': 'Assembling prompt',
    'sloth_mb_Jobs_Generating': 'Generating',
    'sloth_mb_Jobs_AwaitingApproval': 'Awaiting approval',
    'sloth_mb_Jobs_NeedsReview': 'Needs review',
    'sloth_mb_Jobs_Saving': 'Saving',
    'sloth_mb_Jobs_PostSave': 'Post-save',
    'sloth_mb_Jobs_PostSaveRunningSidePrompts': 'Running after-memory side prompts',
    'sloth_mb_Jobs_Completed': 'Completed',
    'sloth_mb_Jobs_Failed': 'Failed',
    'sloth_mb_Jobs_Blocked': 'Blocked',
    'sloth_mb_Jobs_Skipped': 'Skipped',
    'sloth_mb_Jobs_Canceled': 'Canceled',
    'sloth_mb_Jobs_ActiveSummary': '{{count}} active job(s)',
    'sloth_mb_Jobs_ReviewSummary': '{{count}} need review',
    'sloth_mb_Jobs_NoActive': 'No active jobs',
    'sloth_mb_Jobs_DismissCompleted': 'Dismiss completed',
    'sloth_mb_Jobs_Empty': 'No Memory Books jobs.',
    'sloth_mb_Jobs_Cancel': 'Cancel',
    'sloth_mb_Jobs_Retry': 'Retry',
    'sloth_mb_Jobs_RetryAll': 'Retry All',
    'sloth_mb_Jobs_RetryMemory': 'Retry Memory',
    'sloth_mb_Jobs_Lorebook': 'Lorebook',
    'sloth_mb_Jobs_MessageRange': 'Messages — Start: {{start}} · End: {{end}}',
    'sloth_mb_Jobs_MemoryQueued': 'Memory job queued.',
    'sloth_mb_Jobs_ConsolidationQueued': 'Consolidation job queued.',
    'sloth_mb_Jobs_FinishBeforeChatChangeWarning': 'Let Memory Books jobs finish before changing chats. Auto-memory and auto-consolidation prompts are only reliable in the current chat.',
    'sloth_mb_Jobs_ChatChangedActiveWarning': 'Memory Books jobs are still active. Auto-memory and auto-consolidation prompts may not run until you return or another trigger occurs.',
    'sloth_mb_Jobs_TopInfoBarMissingNotice': 'Chat Top Bar is either disabled or not installed.\n\nThe optional Memory Books job queue uses Chat Top Bar to show the Jobs button and queue drawer. Chat Top Bar is an official SillyTavern extension by Cohee1207.\n\nInstall or enable Chat Top Bar to use job queueing. If you do not want to use Chat Top Bar, STMB will still work normally; only the job queue function will be unavailable.\n\nOfficial extension:\nhttps://github.com/SillyTavern/Extension-TopInfoBar',
    'sloth_mb_Jobs_TopInfoBarInstall': 'Install Chat Top Bar',
    'sloth_mb_Jobs_TopInfoBarMissingDismiss': 'Dismiss and never show this notification again.',
    'sloth_mb_Clip_ReviewEntriesTitle': 'Compaction',
    'sloth_mb_Clip_NoReviewableEntries': 'No STMB Clip or SidePrompt entries were found in the current Memory Book.',
    'sloth_mb_Clip_ErrorEmptyHeadline': 'Entry title / section headline cannot be empty.',
    'sloth_mb_Clip_ErrorInvalidHeadlineControl': 'Entry title / section headline cannot contain newlines or control characters.',
    'sloth_mb_Clip_ErrorInvalidHeadlineSuffix': 'Entry title / section headline cannot contain [STMB Clip].',
    'sloth_mb_Clip_ErrorInvalidHeadlineMarker': 'Entry title / section headline cannot contain ===.',
    'sloth_mb_Clip_ErrorEmptySelectedText': 'Selected text cannot be empty.',
    'sloth_mb_Clip_ErrorMissingEndMarker': 'Expected clip end marker was not found.',
    'sloth_mb_Clip_ErrorDuplicateTitle': 'A clip entry with this title already exists.',
    'sloth_mb_Clip_ErrorEntryNotFound': 'Selected clip entry was not found.',
    'sloth_mb_Clip_ErrorKeywordsRequired': 'Keyword-activated clip entries require at least one keyword.',
    'sloth_mb_Clip_ErrorCreateEntryFailed': 'Failed to create clip entry.',
    'sloth_mb_EstimatedTokens': 'Estimated tokens',
    'sloth_mb_MostlyHiddenSceneWarning': 'More than 50% of the messages in this scene are hidden. Please ensure that the scene selection is correct.',
    'sloth_mb_NoSceneMarkers': 'No scene markers set. Use the chevron buttons in chat messages to mark start (►) and end (◄) points.',
    'sloth_mb_NoVisibleMessages': 'This range contains only hidden messages. Unhide them or choose another range.',

    // Memory Status
    'sloth_mb_MemoryStatus': 'Memory Status',
    'sloth_mb_ProcessedUpTo': 'Processed up to message',
    'sloth_mb_LastProcessedManuallySet': 'last processed message manually set to',
    'sloth_mb_NoMemoriesProcessed': 'No memories have been processed for this chat yet',
    'sloth_mb_SinceVersion': '(since updating to version 3.6.2 or higher.)',
    'sloth_mb_AutoSummaryNote': 'Please note that Auto-Summary requires you to "prime" every chat with at least one manual memory. After that, summaries will be made automatically.',
    
    // /sloth_mb-set-highest command
    'sloth_mb_Slash_SetHighest_Help': 'Manually set the highest processed message index for this chat. Usage: /sloth_mb-set-highest <N|none>',
    'sloth_mb_Slash_SetHighest_ArgDesc': 'Message index (0-based) or "none" to reset',
    'sloth_mb_SetHighest_MissingArg': 'Missing argument. Use: /sloth_mb-set-highest <N|none>',
    'sloth_mb_SetHighest_InvalidArg': 'Invalid argument. Use: /sloth_mb-set-highest <N|none>',
    'sloth_mb_SetHighest_NoMessages': 'There are no messages in this chat yet.',
    'sloth_mb_SetHighest_Cleared': 'Last processed message cleared (no memories processed).',
    'sloth_mb_SetHighest_OutOfRange': 'Message IDs out of range. Valid range: 0-{{max}}',
    'sloth_mb_SetHighest_Clamped': 'Highest message is {{max}}, so last message processed has been set to {{max}}.',
    'sloth_mb_SetHighest_SetTo': 'Last processed message manually set to #{{value}}.',
    'sloth_mb_Slash_Stop_Help': 'Stop all in-flight STMB generation everywhere. Usage: /sloth_mb-stop',
    'sloth_mb_Stop_Stopped': 'STMB generation manually stopped by user.',
    'sloth_mb_Stop_None': 'STMB stop issued, but no generation is in progress.',

    // Preferences Section
    'sloth_mb_Preferences': 'General Settings',
    'sloth_mb_AlwaysUseDefault': 'Always use default profile (no confirmation prompt)',
    'sloth_mb_ShowMemoryPreviews': 'Show memory previews',
    'sloth_mb_ShowMemoryPreviewsTooltip': 'Shows previews for memories and side prompts returned from the AI.',
    'sloth_mb_ShowNotifications': 'Show notifications',
    'sloth_mb_ShowFloatingClipButton': 'Show floating Clip button when text is highlighted',
    'sloth_mb_ShowBoundaryDivider': 'Show memory boundary',
    'sloth_mb_ShowBoundaryJumpButton': 'Show jump button',
    'sloth_mb_MemoryBoundaryMode': 'Memory boundary indicator',
    'sloth_mb_MemoryBoundaryModeDesc': 'Show a chat divider, a jump button, or both at the Memory Books processed boundary.',
    'sloth_mb_MemoryBoundaryModeOff': 'Off',
    'sloth_mb_MemoryBoundaryModeDivider': 'Memory boundary',
    'sloth_mb_MemoryBoundaryModeButton': 'Jump button',
    'sloth_mb_MemoryBoundaryModeBoth': 'Memory boundary + jump button',
    'sloth_mb_MemoryBoundaryLabel': 'Memory Books boundary',
    'sloth_mb_JumpToUnprocessedMemory': 'Jump to first unprocessed message',
    'sloth_mb_NoMemoriesProcessedYet': 'No memories have been processed for this chat yet.',
    'sloth_mb_TargetNotRendered': 'Highest memory is #{{messageId}}. Scroll up or load more messages to reach it.',
    'sloth_mb_UnhideBeforeMemory': 'Unhide hidden messages for memory generation (runs /unhide X-Y)',

    // Manual Mode
    'sloth_mb_EnableManualMode': 'Enable Manual Lorebook Mode',
    'sloth_mb_ManualModeDesc': 'When enabled, you must specify a lorebook for memories instead of using the one bound to the chat.',

    // Auto-Create Lorebook
    'sloth_mb_AutoCreateLorebook': 'Auto-create lorebook if none exists',
    'sloth_mb_AutoCreateLorebookDesc': 'When enabled, automatically creates and binds a lorebook to the chat if none exists.',
    'sloth_mb_CopyMemoryBooksOnBranch': 'Copy Memory Books when branching',
    'sloth_mb_CopyMemoryBooksOnBranchDesc': 'When enabled, new chat branches receive independent copies of their active chat-bound or manual Memory Books.',
    'sloth_mb_BranchCopySuccess': 'Created and bound branch Memory Book "{{name}}".',
    'sloth_mb_BranchCopySuccessMultiple': 'Created and bound {{count}} branch Memory Books for "{{chat}}".',
    'sloth_mb_BranchCopyNoBinding': 'Branch created, but no active Memory Book was bound, so nothing was copied.',
    'sloth_mb_BranchCopyFailed': 'Could not copy Memory Books for the new branch. Its Memory Book bindings were cleared to protect the originals: {{message}}',
    'sloth_mb_BranchCopyLoadFailed': 'Memory Book "{{name}}" could not be loaded.',
    'sloth_mb_BranchCopyCreateFailed': 'Memory Book copy "{{name}}" was not created.',
    'sloth_mb_BranchCopyWorking': 'Copying branch Memory Books. Please do not switch chats until this finishes.',
    'sloth_mb_BranchCopyChatChanged': 'Branch Memory Book copying stopped because the active chat changed.',
    'sloth_mb_LorebookNameTemplate': 'Lorebook Name Template:',
    'sloth_mb_LorebookNameTemplateDesc': 'Template for auto-created lorebook names. Supports {{char}}, {{user}}, {{chat}} placeholders.',
    'sloth_mb_LorebookNameTemplatePlaceholder': 'LTM - {{char}} - {{chat}}',

    // Lorebook Configuration
    'sloth_mb_CurrentLorebookConfig': 'Current Lorebook Configuration',
    'sloth_mb_Mode': 'Mode:',
    'sloth_mb_ActiveLorebook': 'Active Lorebook:',
    'sloth_mb_NoneSelected': 'None selected',
    'sloth_mb_UsingChatBound': 'Using chat-bound lorebook',
    'sloth_mb_NoChatBound': 'No chat-bound lorebook. Memories will require lorebook selection.',
    'sloth_mb_NoManualLorebookSelected': 'No manual lorebook is currently selected for this chat.',
    'sloth_mb_NoChatLorebookSelected': 'No chat-bound lorebook is currently selected.',
    'sloth_mb_CreateLorebookToContinue': 'Create a new lorebook to continue.',
    'sloth_mb_NoExistingLorebooksAvailable': 'No existing lorebooks are available to select.',
    'sloth_mb_MemoryLorebookMissingTitle': 'Memory Lorebook Missing',
    'sloth_mb_CreateNewLorebookButton': 'Create New Lorebook',
    'sloth_mb_SelectExistingLorebookButton': 'Select Existing Lorebook',
    'sloth_mb_LorebookRecoveryCancelled': 'Lorebook recovery cancelled.',
    'sloth_mb_UnableToResolveValidLorebook': 'Unable to resolve a valid lorebook.',
    'sloth_mb_Error_NoValidLorebookAvailable': 'No valid lorebook available.',
    'sloth_mb_Clear': 'Clear',
    'sloth_mb_GroupCharacterLorebooks': 'Group Character Lorebooks',
    'sloth_mb_GroupChatSettings': 'Group Chat',
    'sloth_mb_CharacterAwareMemories': 'character-aware memories',
    'sloth_mb_CharacterAwareMemoriesTooltip': 'Filter group-chat memories to participating characters. When unchecked, use ordinary single-book processing without character filters, participant selection, character copies, or separate group/character prompts. Existing entries keep their filters until rewritten.',
    'sloth_mb_SeparateGroupSidePrompts': 'Use separate group side prompts',
    'sloth_mb_SeparateGroupSidePromptsTooltip': 'Use the group side-prompt default for automatic runs. When unchecked, inherit the solo default. Explicit per-chat selections still apply. Independent of character-aware memories.',
    'sloth_mb_CharacterAwareDisabled': 'Disabled and not applied because ‘character-aware memories’ is unchecked in General Settings.',
    'sloth_mb_SeparateGroupSidePromptsDisabled': 'Disabled and not applied because ‘Use separate group side prompts’ is unchecked in General Settings.',
    'sloth_mb_GroupCharacterLorebooksDesc': 'Select a lorebook for every group member. The same character lorebook may be selected more than once. If STLO is available, separate character books also receive speaking filters; clearing a selection retains any existing STLO filter.',
    'sloth_mb_GroupCharacterLorebooksRequiresSTLO': 'Individual lorebook designation requires SillyTavern-LorebookOrdering.',
    'sloth_mb_GroupLorebooksNoMembers': 'No group members are available for manual lorebook setup.',
    'sloth_mb_GroupManualLorebooksIncomplete': 'Group manual lorebooks are incomplete: {{details}}',
    'sloth_mb_GroupManualLorebookMissing': '{{name}}: no lorebook selected',
    'sloth_mb_GroupManualLorebookDeleted': '{{name}}: "{{lorebookName}}" not found',
    'sloth_mb_GroupManualLorebookCanonicalConflict': '{{name}}: the group Memory Book "{{lorebookName}}" cannot also be a character Memory Book',
    'sloth_mb_GroupCharacterLorebookStloSyncFailed': 'Failed to update STLO character filters for "{{lorebookName}}": {{message}}',
    'sloth_mb_CharacterLorebookUnavailableGroupBook': 'Unavailable group Memory Book: {{name}}',
    'sloth_mb_GroupMemberLorebookSet': '{{name}} manual lorebook set to "{{lorebookName}}"',
    'sloth_mb_GroupMemberLorebookCleared': '{{name}} manual lorebook cleared',
    'sloth_mb_GroupMemberLorebookClearedStloRetained': '{{name}} manual lorebook cleared. Its STLO character filter was retained; remove it in STLO if it is no longer needed.',
    'sloth_mb_ManualLorebookUnavailableCharacterBook': 'Unavailable character Memory Book: {{name}}',
    'sloth_mb_ManualLorebookCharacterConflict': 'A character Memory Book cannot also be the main group Memory Book.',
    'sloth_mb_PleaseSelectGroupLorebookForManualMode': 'Please select a group lorebook for manual mode',
    'sloth_mb_GroupParticipants_Title': 'Confirm memory participants',
    'sloth_mb_GroupParticipants_Desc': 'Select the characters this memory applies to. If none are selected, it will apply to every group character.',
    'sloth_mb_GroupParticipants_DetectionFailed': 'Automatic participant detection failed for this scene. Confirm which group characters were present before proceeding.',
    'sloth_mb_GroupParticipants_AutoAccept': 'Automatically accept detected participants in future',
    'sloth_mb_GroupConsolidation_PartialTitle': 'Some lorebooks are below the threshold',
    'sloth_mb_GroupConsolidation_PartialDesc': 'Some bound lorebooks do not have enough eligible entries to create a {{targetLabel}}. Continue with the ready lorebooks?',
    'sloth_mb_GroupConsolidation_CreatedMany': 'Created {{count}} consolidated summaries across bound lorebooks.',
    'sloth_mb_GroupConsolidation_PreviewSingleWarning': 'Consolidation previews currently review the group lorebook only. Disable previews or enable background jobs to process all bound lorebooks together.',
    'sloth_mb_GroupConsolidation_RemainingCanceled': 'Remaining consolidation canceled.',
    'sloth_mb_Jobs_ConsolidationQueuedMany': '{{count}} consolidation jobs queued.',
    'sloth_mb_Ready': 'Ready',
    'sloth_mb_Skipped': 'Skipped',
    'sloth_mb_Continue': 'Continue',

    // Scene Options
    'sloth_mb_AllowSceneOverlap': 'Allow scene overlap',
    'sloth_mb_AllowSceneOverlapTooltip': 'By default, STMB avoids message ID overlap between memories. Select this box to skip that check.',
    'sloth_mb_AllowSceneOverlapDesc': 'Check this box to skip checking for overlapping memories/scenes.',
    'sloth_mb_NexusRotationEnabled': '🦥 Sloth · keep the three latest completed Scenes always on',
    'sloth_mb_NexusRotationHelp': 'For the original single-Scene tool. Manual collection with assigned Nexus and Memory roles always keeps the latest three completed Scenes active.',
    'sloth_mb_SlothCollectionTitle': 'Collect memories',
    'sloth_mb_SlothSidePromptAction': "Run Side Prompts",
    'sloth_mb_SlothSideHelpTitle': 'Side Prompt help',
    'sloth_mb_SlothSidePromptHelp': "Choose a destination for each prompt.\n\nChecked prompts follow manual memory collection, or run independently at their configured tracker interval.\n\nStandalone runs can select any configured prompt, even if unchecked.\nThe selection applies only to that run and character.",
    'sloth_mb_SlothSidePromptEmpty': "No after-memory Side Prompt has an available destination in this chat.",
    'sloth_mb_SlothSidePromptNoSource': "No saved Scene in this chat has all of its original messages visible.",
    'sloth_mb_SlothSidePromptGenerate': "Write drafts",
    'sloth_mb_SlothSidePromptSaved': "The reviewed Side Prompt was saved.",
    'sloth_mb_SlothSidePromptSource': "Saved Scene",
    'sloth_mb_SlothAIModule': 'AI profile used for memory collection',
    'sloth_mb_SlothChatCollectionAI': 'Separate AI for this chat only',
    'sloth_mb_SlothCollectionOptions': 'Recall and review options',
    'sloth_mb_SlothAdvancedTitle': 'Advanced settings and original tools',
    'sloth_mb_SlothRangesLabel': 'Original message ranges',
    'sloth_mb_SlothEditNexusText': 'Edit only the proposed text',
    'sloth_mb_SlothApplyNexusChange': 'Apply this change',
    'sloth_mb_SlothNoApprovedChanges': 'Select at least one Nexus change to save, or cancel.',
    'sloth_mb_SlothBudgetPreview': 'Always-on draft / SillyTavern World Info budget',
    'sloth_mb_SlothLocalConflict': 'World Info has a different local version. Finish any open edits, then reload and review again.',
    'sloth_mb_SlothSharedBook': 'This book is already assigned to another character. Choose a separate book for these memories.',
    'sloth_mb_SlothNoBooksYet': 'This character has no linked lorebooks yet.',
    'sloth_mb_SlothReceiptUnavailable': 'Both lorebooks were saved. Check the original chat before hiding any messages.',
    'sloth_mb_NexusRecallMode': 'Older Scene recall',
    'sloth_mb_NexusRecallVector': 'Vector',
    'sloth_mb_NexusRecallKeyword': 'Keywords (must already exist)',
    'sloth_mb_SlothRolesTitle': 'Lorebook setup',
    'sloth_mb_SlothRolesDescription': 'Choose which connected lorebook is Nexus and which is Memory.',
    'sloth_mb_SlothTab': 'Sloth system',
    'sloth_mb_OriginalTab': 'Original Memory Books',
    "sloth_mb_ModeSlothRequired": "Choose Sloth mode in Memory Books settings first.",
    "sloth_mb_ModeBusy": "Finish the current memory operation before changing modes.",
    "sloth_mb_ModeOriginalRequired": "Choose Original Memory Books mode to use the original memory tools.",
    "sloth_mb_ModeSeparateBook": "Choose a separate original Memory Book. Existing Sloth lorebooks are protected.",
    'sloth_mb_SlothAddConnectionProfile': 'Save a SillyTavern connection profile, or add a Memory Books profile on the Original tab.',
    'sloth_mb_SlothNexusRecallHelp': 'Core Memory and Current Continuity are created as always-on entries. This choice applies only to new Anchor and NPC details.',
    'sloth_mb_SlothNexusRole': 'Nexus · lasting knowledge and current state',
    'sloth_mb_SlothMemoryRole': 'Memory · complete event Scenes',
    'sloth_mb_SlothUnassigned': 'Not assigned',
    'sloth_mb_SlothMissingRole': 'The selected lorebook is no longer linked. Reconnect it or choose another.',
    'sloth_mb_SlothNoLinkedBooks': "No lorebooks are linked to this character. Link them in SillyTavern's character settings first.",
    'sloth_mb_SlothSelectCharacter': 'Choose a character to assign lorebook roles.',
    'sloth_mb_SlothRoleActive': "🦥 Sloth · using this character's Memory lorebook",
    'sloth_mb_SlothAutoLinkCharacterBooks': "Automatically link character lorebooks",
    'sloth_mb_SlothBranchSettings': 'Branch chat lorebooks',
    'sloth_mb_SlothBranchFinishPending': 'Finish the pending lorebook copy before choosing a different option.',
    'sloth_mb_SlothBranchOptionsHelp': "By default the chat uses its linked lorebooks.\nSelect an option to make separate books for this branch.\nCopying requires the parent's last saved message; an earlier branch can start with empty books.\nAlready hidden messages stay hidden.",
    'sloth_mb_SlothAutoLinkCharacterBooksHelp': "Assigning or clearing Nexus, Memory or NPC updates the character's auxiliary lorebooks.\nNPC books still used by another chat or Side Prompt stay linked.",
    'sloth_mb_SlothNpcUnbindHelp': "Remove the NPC destination for this story? With automatic linking enabled, the auxiliary link is removed only if no other chat or Side Prompt uses it. The lorebook and its entries are kept.",
    'sloth_mb_SlothAutoLinkReconnect': "Reconnect selected lorebooks",
    'sloth_mb_SlothAutoLinkInvalid': "Choose an available lorebook for this character.",
    'sloth_mb_SlothAutoLinkUnsupported': "This SillyTavern version does not support updating character auxiliary lorebooks.",
    'sloth_mb_SlothAutoLinkVerify': "Could not verify the saved character lorebook links. Reload and check the links.",
    'sloth_mb_SlothAutoLinkBusy': 'A character lorebook change is already in progress. Wait for it to finish and try again.',
    'sloth_mb_SlothInvalidChoice': 'Choose a lorebook linked to the current character.',
    'sloth_mb_SlothRoleSaved': '🦥 Sloth · lorebook roles saved.',
    'sloth_mb_SlothDifferentBooks': 'Nexus and Memory must use different lorebooks.',
    'sloth_mb_SlothIncompletePair': 'Both Nexus and Memory must be assigned to different character-linked lorebooks before collection can begin.',
    'sloth_mb_SlothMissingRoleError': "The character Memory lorebook '{{name}}' is missing or no longer linked. Reconnect it or change its role.",
    'sloth_mb_SlothCollectButton': 'Collect memories',
    'sloth_mb_SlothManualHelp': 'Manual collection only. AI proposes complete events and exact source ranges. You approve the plan and then both lorebook drafts. No automatic hiding.',
    'sloth_mb_SlothReviewPlan': 'Review proposed complete events',
    'sloth_mb_SlothPlanGuide': 'Check causal closure and original message ranges before writing. Edit titles and ranges if needed.',
    'sloth_mb_SlothDeferred': 'Unfinished or deferred',
    'sloth_mb_SlothIncludeScene': 'Collect this Scene',
    'sloth_mb_SlothCombinePlanRanges': 'To combine proposals, put all source ranges in one Scene. Clear the ranges and uncheck the other proposals.',
    'sloth_mb_SlothUnclassifiedSource': 'The AI left these messages unclassified. They will stay in chat.',
    'sloth_mb_SlothEditDeferredGuide': 'To move messages into a Scene, update both ranges. Clear a deferred range when moving all its messages.',
    'sloth_mb_SlothApprovePlan': 'Approve event plan',
    'sloth_mb_SlothReviewDraft': 'Review Memory and Nexus edits',
    'sloth_mb_SlothSaveGuide': 'Both lorebooks change only after approval. Download a JSON backup first. Chat messages are not hidden.',
    'sloth_mb_SlothInvalidNexus': 'The AI’s Nexus changes failed validation. You can review the completed Scenes separately.',
    'sloth_mb_SlothReviewScenesOnly': 'Review Scenes only',
    'sloth_mb_SlothSceneOnlyGuide': 'The approved Scene changes will be saved to Memory after a JSON backup. No Nexus changes are staged.',
    'sloth_mb_SlothSceneReceiptUnavailable': 'Memory was saved. Check the original chat before hiding any messages.',
    'sloth_mb_SlothSceneOnlySaved': 'Approved Scenes saved to Memory.',
    'sloth_mb_SlothSceneOnlyKeepSource': 'Keep the original messages visible until you can review the Nexus changes.',
    'sloth_mb_SlothDeferredNote': 'Unfinished source stays in chat and is not marked collected.',
    'sloth_mb_SlothBackupApprove': 'Download backup and approve save',
    'sloth_mb_SlothNoSource': 'No new visible messages need collection.',
    'sloth_mb_SlothAnalyzing': 'Analyzing completed events in this chat...',
    'sloth_mb_SlothProgressAnalyzing': 'Analyzing events',
    'sloth_mb_SlothProgressWriting': 'Writing memories',
    'sloth_mb_SlothCancelCollection': 'Cancel memory collection',
    'sloth_mb_SlothCollectionCanceled': 'Memory collection canceled.',
    'sloth_mb_SlothComposing': 'Writing approved Scenes and Nexus drafts...',
    'sloth_mb_SlothSaved': 'Changes saved to both lorebooks.',
    'sloth_mb_SlothCollectionSavedBoth': 'Memory saved and Nexus updated.',
    'sloth_mb_SlothRenameUpdating': "Updating lorebook links. Try again after the update finishes.",
    'sloth_mb_SlothLegacyCompare': "Compare existing Scenes without verified source ranges",
    'sloth_mb_SlothLegacyCompareHelp': "Choose a saved Scene to read its text and find exact quoted phrases in this chat. Matches are clues, not proof of a complete range. Only the ranges you enter below are marked reviewed.",
    'sloth_mb_SlothLegacyScene': "Existing Scene",
    'sloth_mb_SlothLegacyChooseScene': "Choose a Scene",
    'sloth_mb_SlothLegacyEvidence': "Matching original phrases (message IDs)",
    'sloth_mb_SlothLegacyNoEvidence': "No exact quoted phrases found. Compare the saved Scene and original chat manually.",
    'sloth_mb_SlothLegacyMemoryChanged': "Memory changed while you were reviewing ranges. Reopen the review before saving.",
    'sloth_mb_SlothRecoveryReadFailed': 'Could not verify the recovery file. Collection stopped before another AI request.',
    'sloth_mb_SlothRecoveryWriteFailed': 'Could not save the recovery file. The received response is retained in this tab only; copy it before refreshing.',
    'sloth_mb_SlothRecoveryClearFailed': 'Collection was saved, but the recovery file could not be cleared. Review the retained response before another request.',
    'sloth_mb_SlothRecoveryNotDurable': 'The response is retained in this tab, but its recovery file is not verified. Retry without another AI request before saving memories.',
    'sloth_mb_SlothRecoveryUnavailable': 'Recovery file could not be checked. Automatic collection is paused.',
    'sloth_mb_SlothCollectionHiddenCount': 'Hidden: {{count}} messages',
    'sloth_mb_SlothPaidDraftPartialHelp': 'Already saved items are protected. Correct only the remaining items below, then reprocess without a new AI request.',
    'sloth_mb_SlothPaidDraftOriginal': 'Original AI response (read only)',
    'sloth_mb_SlothNoCompleted': 'There are no completed events to collect yet. Nothing was changed.',
    'sloth_mb_SlothHideCandidate': 'Manual hide may be considered through original message #',
    'sloth_mb_SlothNoHideCandidate': 'Unfinished source remains; no hide boundary is recommended.',
    'sloth_mb_RefreshEditor': 'Refresh lorebook editor after adding memories',
    "sloth_mb_SlothMaxResponseTokens": "Max response tokens",
    "sloth_mb_SlothMaxResponseTokensHelp": "Maximum output per Sloth AI request (default: 20,000).\nReasoning tokens may count toward this limit. The provider may enforce a lower limit.\nThis does not change normal roleplay or Original Memory Books settings.",
    "sloth_mb_SlothOutputTruncated": "The provider cut off the AI response at its output limit. Increase Max response tokens in Advanced settings > AI settings, or choose a model with a higher output limit. Nothing was saved.",
    "sloth_mb_SlothOutputLimitSuspected": "The unusable AI response reached the requested output limit and may have been cut off. Increase Max response tokens in Advanced settings > AI settings or reduce the collection range. Nothing was saved.",
    "sloth_mb_SlothEmptyResponse": "The AI returned no usable text. Check the model output limit and connection. Nothing was saved.",
    "sloth_mb_SlothMiniProcessingResponse": "Processing response",
    "sloth_mb_SlothFailureRequest": "AI request",
    'sloth_mb_MaxTokens': 'Max Response Tokens:',
    'sloth_mb_MaxTokensDesc': 'Maximum number of tokens to use for memory summaries. Enter \'0\' to default to Chat Completion preset settings.',

    // Auto-Summary
    'sloth_mb_AutoSummaryEnabled': 'Auto-create memory summaries',
    'sloth_mb_AutoSummaryDesc': 'Automatically run /sloth_mb-nextmemory after a specified number of messages.',
    'sloth_mb_AutoSummaryWarnTooltip': 'Warning: enabling Auto-Summary may create one large memory from the existing backlog. Use /sloth_mb-set-highest <N|none> to control the baseline.',
    'sloth_mb_AutoSummaryInterval': 'Auto-Summary Interval:',
    'sloth_mb_AutoSummaryIntervalDesc': 'Number of messages after which to automatically create a memory summary.',
    'sloth_mb_AutoSummaryBuffer': 'Auto-Summary Buffer:',
    'sloth_mb_AutoSummaryBufferDesc': 'Delay auto-summary by X messages (belated generation). Default 2, max 50.',
    'sloth_mb_AutoConsolidationEnabled': 'Prompt for consolidation when a tier is ready',
    'sloth_mb_AutoConsolidationDesc': 'Shows a yes/no prompt when any selected summary tier has enough eligible source entries. Uses each tier\'s saved minimum.',
    'sloth_mb_AutoConsolidationTier': 'Auto-Consolidation Tiers:',
    'sloth_mb_AutoConsolidationTierDesc': 'Choose which summary tiers should trigger the confirmation prompt.',
    'sloth_mb_AutoConsolidationTierPlaceholder': 'Select tiers…',
    'sloth_mb_AutoConsolidationPrompt_Title': 'Consolidation Available',
    'sloth_mb_AutoConsolidationPrompt_Body': 'You now have {{count}} eligible {{sourcePlural}}. That meets the minimum of {{min}} needed to create a {{targetLabel}}.',
    'sloth_mb_AutoConsolidationPrompt_Question': 'Open Consolidate Memories now?',
    'sloth_mb_OpenConsolidation': 'Open Consolidation',
    'sloth_mb_Later': 'Later',

    // Auto-Summary Popup and Messages
    'sloth_mb_AutoSummaryReadyTitle': 'Auto-Summary Ready',
    'sloth_mb_AutoSummaryNoAssignedLorebook': 'Auto-summary is enabled but there is no assigned lorebook for this chat.',
    'sloth_mb_AutoSummarySelectOrPostponeQuestion': 'Would you like to select a lorebook for memory storage, or postpone this auto-summary?',
    'sloth_mb_PostponeLabel': 'Postpone for how many messages?',
    'sloth_mb_Postpone10': '10 messages',
    'sloth_mb_Postpone20': '20 messages',
    'sloth_mb_Postpone30': '30 messages',
    'sloth_mb_Postpone40': '40 messages',
    'sloth_mb_Postpone50': '50 messages',
    'sloth_mb_Button_SelectLorebook': 'Select Lorebook',
    'sloth_mb_Button_Postpone': 'Postpone',
    'sloth_mb_Error_NoLorebookSelectedForAutoSummary': 'No lorebook selected for auto-summary.',
    'sloth_mb_Info_AutoSummaryPostponed': 'Auto-summary postponed for {{count}} messages.',
    'sloth_mb_Error_NoLorebookForAutoSummary': 'No lorebook available for auto-summary.',
    'sloth_mb_Error_SelectedLorebookNotFound': 'Selected lorebook "{{name}}" not found.',
    'sloth_mb_Error_FailedToLoadSelectedLorebook': 'Failed to load the selected lorebook.',

    // Memory Count Options
    'sloth_mb_DefaultMemoryCount': 'Default Previous Memories Count:',
    'sloth_mb_DefaultMemoryCountDesc': 'Default number of previous memories to include as context when creating new memories.',
    'sloth_mb_MemoryCount0': 'None (0 memories)',
    'sloth_mb_MemoryCount1': 'Last 1 memory',
    'sloth_mb_MemoryCount2': 'Last 2 memories',
    'sloth_mb_MemoryCount3': 'Last 3 memories',
    'sloth_mb_MemoryCount4': 'Last 4 memories',
    'sloth_mb_MemoryCount5': 'Last 5 memories',
    'sloth_mb_MemoryCount6': 'Last 6 memories',
    'sloth_mb_MemoryCount7': 'Last 7 memories',

    // Auto-Hide Options
    'sloth_mb_AutoHideMode': 'Auto-hide messages after adding memory:',
    'sloth_mb_AutoHideModeDesc': 'Choose what messages to automatically hide after creating a memory.',
    'sloth_mb_AutoHideNone': 'Do not auto-hide',
    'sloth_mb_AutoHideAll': 'Auto-hide all messages up to the last memory',
    'sloth_mb_AutoHideLast': 'Auto-hide only messages in the last memory',

    // Unhidden Count
    'sloth_mb_UnhiddenCount': 'Messages to leave unhidden:',
    'sloth_mb_UnhiddenCountDesc': 'Number of recent messages to leave visible when auto-hiding (0 = hide all up to scene end)',
    'sloth_mb_TokenSaving': 'Token Saving (Hide/Unhide Messages)',

    // Automatic Memories
    'sloth_mb_AutoMemory': 'Automatic Memories',

    // Token Warning
    'sloth_mb_TokenWarning': 'Token Warning Threshold:',
    'sloth_mb_TokenWarningDesc': 'Show confirmation dialog when estimated total tokens to be sent to the AI exceed this threshold. Default: 30,000',

    // Title Format
    'sloth_mb_TitleFormat': 'Memory Title Format:',
    'sloth_mb_CustomTitleFormat': 'Custom Title Format...',
    'sloth_mb_EnterCustomFormat': 'Enter custom format',
    'sloth_mb_TitleFormatDesc': 'Use [0], [00], [000] for auto-numbering. Available: {{title}}, {{scene}}, {{char}}, {{groupname}}, {{present}}, {{user}}, {{messages}}, {{profile}}, {{date}}, {{time}}',

    // Profiles
    'sloth_mb_Profiles': 'Memory Profiles:',
    'sloth_mb_Profile_CurrentST': 'Current SillyTavern Settings',
    'sloth_mb_Default': '(Default)',
    'sloth_mb_ProfileSettings': 'Profile Settings:',
    'sloth_mb_Provider': 'Provider',
    'sloth_mb_Model': 'Model',
    'sloth_mb_Temperature': 'Temperature',
    'sloth_mb_ViewPrompt': 'View Prompt',
    'sloth_mb_ProfileActions': 'Profile Actions:',
    'sloth_mb_extraFunctionButtons': 'Import/Export Profiles:',
    'sloth_mb_promptManagerButtons': 'Settings',
    'sloth_mb_PromptManagerButtonsHint': 'Use the buttons below to explore customization options.',
    'sloth_mb_FailedToOpenSettings': 'Failed to open settings',
    'sloth_mb_FailedToOpenAutomaticMemoriesSettings': 'Failed to open Automatic Memories settings',

    // Confirmation Popup
    'sloth_mb_CreateMemory': 'Create Memory',
    'sloth_mb_ScenePreview': 'Scene Preview:',
    'sloth_mb_UsingProfile': 'Using Profile',
    'sloth_mb_LargeSceneWarning': 'Large scene',
    'sloth_mb_MayTakeTime': 'may take some time to process.',
    'sloth_mb_AdvancedOptionsHint': 'Click "Advanced Options" to customize prompt, context memories, or API settings.',

    // Advanced Options Popup
    'sloth_mb_AdvancedOptions': 'Advanced Memory Options',
    'sloth_mb_SceneInformation': 'Scene Information:',
    'sloth_mb_Total': 'total',
    'sloth_mb_BaseTokens': 'Base tokens',
    'sloth_mb_TotalTokens': 'Total tokens',
    'sloth_mb_Profile': 'Profile',
    'sloth_mb_ChangeProfileDesc': 'Change the profile to use different base settings.',
    'sloth_mb_MemoryCreationPrompt': 'Memory Creation Prompt:',
    'sloth_mb_CustomizePromptDesc': 'Customize the prompt used to generate this memory.',
    'sloth_mb_MemoryPromptPlaceholder': 'Memory creation prompt',
    'sloth_mb_IncludePreviousMemories': 'Include Previous Memories as Context:',
    'sloth_mb_PreviousMemoriesDesc': 'Previous memories provide context for better continuity.',
    'sloth_mb_Found': 'Found',
    'sloth_mb_ExistingMemorySingular': 'existing memory in lorebook.',
    'sloth_mb_ExistingMemoriesPlural': 'existing memories in lorebook.',
    'sloth_mb_NoMemoriesFound': 'No existing memories found in lorebook.',

    // API Override
    'sloth_mb_APIOverride': 'API Override Settings:',
    'sloth_mb_CurrentSTSettings': 'Current SillyTavern Settings:',
    'sloth_mb_API': 'API',
    'sloth_mb_UseCurrentSettings': 'Use current SillyTavern settings instead of profile settings',
    'sloth_mb_OverrideDesc': 'Override the profile\'s model and temperature with your current SillyTavern settings.',
    'sloth_mb_SaveAsNewProfile': 'Save as New Profile:',
    'sloth_mb_ProfileName': 'Profile Name:',
    'sloth_mb_SaveProfileDesc': 'Your current settings differ from the selected profile. Save them as a new profile.',
    'sloth_mb_EnterProfileName': 'Enter new profile name',
    'sloth_mb_LargeSceneWarningShort': '⚠️ Large scene may take some time to process.',

    // Memory Preview
    'sloth_mb_MemoryPreview': '📖 Memory Preview',
    'sloth_mb_MemoryPreviewDesc': 'Review the generated memory below. You can edit the content while preserving the structure.',
    'sloth_mb_MemoryTitle': 'Memory Title:',
    'sloth_mb_MemoryTitlePlaceholder': 'Memory title',
    'sloth_mb_MemoryContent': 'Memory Content:',
    'sloth_mb_MemoryContentPlaceholder': 'Memory content',
    'sloth_mb_Keywords': 'Keywords:',
    'sloth_mb_KeywordsDesc': 'Separate keywords with commas',
    'sloth_mb_KeywordsPlaceholder': 'keyword1, keyword2, keyword3',
    'sloth_mb_UnknownProfile': 'Unknown Profile',

    // Prompt Manager
    'sloth_mb_PromptManager_Title': '🧩 Summary Prompt Manager',
    'sloth_mb_PromptManager_Desc': 'Manage your summary generation prompts. All presets are editable.',
    'sloth_mb_PromptManager_Search': 'Search presets...',
    'sloth_mb_PromptManager_DisplayName': 'Display Name',
    'sloth_mb_PromptManager_DateCreated': 'Date Created',
    'sloth_mb_PromptManager_New': '➕ New Preset',
    'sloth_mb_PromptManager_Edit': '✏️ Edit',
    'sloth_mb_PromptManager_Duplicate': '📋 Duplicate',
    'sloth_mb_PromptManager_Delete': '🗑️ Delete',
    'sloth_mb_PromptManager_Export': '📤 Export JSON',
    'sloth_mb_PromptManager_Import': '📥 Import JSON',
    'sloth_mb_PromptManager_ApplyToProfile': '✅ Apply to Selected Profile',
    'sloth_mb_PromptManager_NoPresets': 'No presets available',

    // Profile Editor - Preset management
    'sloth_mb_Profile_MemoryMethod': 'Memory Creation Method:',
    'sloth_mb_Profile_UseGroupSpecificPrompts': 'Use separate group and character prompts in group chats',
    'sloth_mb_Profile_UseGroupSpecificPromptsDesc': 'When enabled, group-chat memories use the group prompt for the group lorebook and the character prompt for character-focused targets.',
    'sloth_mb_Profile_GroupPreset': 'Group Summary Prompt:',
    'sloth_mb_Profile_CharacterPreset': 'Character Summary Prompt:',
    'sloth_mb_Profile_PresetSelectDesc': 'Choose a preset. Create and edit presets in the Summary Prompt Manager.',
    'sloth_mb_CustomPromptManaged': 'Custom prompts are now controlled by the Summary Prompt Manager.',
    'sloth_mb_OpenPromptManager': '🧩 Open Summary Prompt Manager',
    'sloth_mb_MoveToPreset': '📌 Move Current Custom Prompt to Preset',
    'sloth_mb_MoveToPresetConfirmTitle': 'Move to Preset',
    'sloth_mb_MoveToPresetConfirmDesc': 'Create a preset from this profile\'s custom prompt, set the preset on this profile, and clear the custom prompt?',

    // Side Prompts
    'sloth_mb_SidePrompts_Title': '🎡 Trackers & Side Prompts',
    'sloth_mb_SidePrompts_Desc': 'Create and manage side prompts for trackers and other behind-the-scenes functions.',
    'sloth_mb_EditSidePrompt': 'Edit Side Prompt',
    'sloth_mb_FailedToEditSidePrompt': 'Failed to edit SidePrompt',
    'sloth_mb_ResponseFormatPlaceholder': 'Optional response format',
    'sloth_mb_PreviousMemoriesHelp': 'Number of previous memory entries to include before scene text (0 = none).',
    'sloth_mb_Name': 'Name',
    'sloth_mb_Key': 'Key',
    'sloth_mb_Enabled': 'Enabled',
    'sloth_mb_EnableSidePrompt': 'Enable Side Prompt',
    'sloth_mb_DisableSidePrompt': 'Disable Side Prompt',
    'sloth_mb_FailedToToggleSidePrompt': 'Failed to change Side Prompt enabled state.',
    'sloth_mb_RunOnVisibleMessageInterval': 'Run on visible message interval',
    'sloth_mb_IntervalVisibleMessages': 'Interval (visible messages):',
    'sloth_mb_RunAutomaticallyAfterMemory': 'Run automatically after memory',
    'sloth_mb_AllowManualRunViaSideprompt': 'Allow manual run via /sloth_mb-sideprompt',
    'sloth_mb_Triggers': 'Triggers',
    'sloth_mb_ResponseFormatOptional': 'Response Format (optional)',
    'sloth_mb_OrderValue': 'Order Value',
    'sloth_mb_PreviousMemoriesForContext': 'Previous memories for context',
    'sloth_mb_Overrides': 'Overrides',
    'sloth_mb_OverrideDefaultMemoryProfile': 'Override default memory profile',
    'sloth_mb_ConnectionProfile': 'Connection Profile',
    'sloth_mb_NewSidePrompt': 'New Side Prompt',
    'sloth_mb_MySidePromptPlaceholder': 'My Side Prompt',
    'sloth_mb_Actions': 'Actions',
    'sloth_mb_None': 'None',
    'sloth_mb_Edit': 'Edit',
    'sloth_mb_Duplicate': 'Duplicate',
    'sloth_mb_NoSidePromptsAvailable': 'No side prompts available.',
    'sloth_mb_SidePrompts_New': '➕ New',
    'sloth_mb_SidePrompts_ExportJSON': '📤 Export JSON',
    'sloth_mb_SidePrompts_ImportJSON': '📥 Import JSON',
    'sloth_mb_SidePrompts_RecreateBuiltIns': '♻️ Recreate Built-in Side Prompts',
    'sloth_mb_SidePrompts_RecreateTitle': 'Recreate Built-in Side Prompts',
    'sloth_mb_SidePrompts_RecreateWarning': 'This will overwrite the built-in Side Prompts (Plotpoints, Status, Cast of Characters, Assess) with the current locale versions. Custom/user-created prompts are not touched. This action cannot be undone.',
    'sloth_mb_SidePrompts_RecreateOk': 'Recreate',
    'sloth_mb_SidePrompts_RecreateSuccess': 'Recreated {{count}} built-in side prompts from current locale',
    'sloth_mb_SidePrompts_RecreateFailed': 'Failed to recreate built-in side prompts',
    'sloth_mb_SidePrompts_MaxConcurrentLabel': 'Max concurrent side prompts',
    'sloth_mb_SidePrompts_MaxConcurrentHelp': 'This controls how many side prompts can be running at one time. Lower this value if you have a slow connection or are running into rate limits. Default: 3',
    'sloth_mb_AfterMemorySidePromptMode': 'After-memory side prompt mode for this chat',
    'sloth_mb_UseIndividuallyEnabledSidePrompts': 'Use individually-enabled side prompts',
    'sloth_mb_InheritSoloSidePromptDefault': 'Inherit solo chat default',
    'sloth_mb_InheritGroupSidePromptDefault': 'Inherit group chat default',
    'sloth_mb_SidePromptSetModeHelp': 'Inherit uses the matching solo or group default. You can explicitly use individually-enabled side prompts or select a specific set for this chat.',
    'sloth_mb_SidePromptSetModeSaved': 'After-memory side prompt mode saved for this chat.',
    'sloth_mb_DefaultAfterMemorySidePromptSets': 'Default After-Memory Side Prompt Sets',
    'sloth_mb_DefaultAfterMemorySidePromptSetsHelp': 'Chats without a per-chat override inherit the matching default. An empty selection uses individually-enabled side prompts.',
    'sloth_mb_DefaultSoloSidePromptSet': 'Default for solo chats',
    'sloth_mb_DefaultGroupSidePromptSet': 'Default for group chats',
    'sloth_mb_SidePromptSets': 'Side Prompt Sets',
    'sloth_mb_SidePromptSetsHelp': 'Sets define which side prompts run instead of individually-enabled after-memory side prompts when a chat selects that set.',
    'sloth_mb_NewSidePromptSet': 'New Set',
    'sloth_mb_EditSidePromptSet': 'Edit Side Prompt Set',
    'sloth_mb_UntitledSidePromptSet': 'Untitled Side Prompt Set',
    'sloth_mb_NoSidePromptSetsAvailable': 'No side prompt sets available',
    'sloth_mb_SetName': 'Set Name',
    'sloth_mb_SetEditorHelp': 'Each row runs one side prompt. You can use literal macro values or set-level macros like {{npc_1}} for /sloth_mb-sideprompt-macroset.',
    'sloth_mb_AddSetItem': 'Add Row',
    'sloth_mb_SetItemLabel': 'Row Label / Title',
    'sloth_mb_SetItemLabelPlaceholder': 'Optional title for this row',
    'sloth_mb_MacroValues': 'Macro Values',
    'sloth_mb_NoRuntimeMacrosForSidePrompt': 'No runtime macros for this side prompt.',
    'sloth_mb_SetMacroValuePlaceholder': 'Literal value or set macro, e.g. {{npc_1}}',
    'sloth_mb_SidePrompt': 'Side Prompt',
    'sloth_mb_Items': 'Items',
    'sloth_mb_MoveUp': 'Move up',
    'sloth_mb_MoveDown': 'Move down',
    'sloth_mb_SidePromptSetSaved': 'Side prompt set saved.',
    'sloth_mb_SidePromptSetDuplicated': 'Side prompt set duplicated.',
    'sloth_mb_SidePromptSetDeleted': 'Side prompt set deleted.',
    'sloth_mb_FailedToSaveSidePromptSet': 'Failed to save side prompt set.',
    'sloth_mb_FailedToDuplicateSidePromptSet': 'Failed to duplicate side prompt set.',
    'sloth_mb_FailedToDeleteSidePromptSet': 'Failed to delete side prompt set.',
    'sloth_mb_DeleteSidePromptSetTitle': 'Delete Side Prompt Set',
    'sloth_mb_DeleteSidePromptSetConfirm': 'Delete "{{name}}"? Chats inheriting a matching default, and this chat if it explicitly uses the set, will reset to individually-enabled after-memory side prompts. Other chats with an explicit override to this set will keep a missing selection until another mode is chosen.',
    'sloth_mb_MissingSidePromptSetOption': 'Missing set: {{key}}',
    'sloth_mb_CreateSidePromptBeforeSet': 'Create a side prompt before creating a set.',
    'sloth_mb_SetNeedsItem': 'Add at least one side prompt to the set.',
    'sloth_mb_SidePromptSetMissingNoFallback': 'Selected side prompt set was not found. No after-memory side prompts were run.',
    'sloth_mb_SidePromptSetSkippedUnresolvedMacros': 'Skipped side prompt set items with unresolved macros: {{macros}}.',
    'sloth_mb_Toast_SidePromptSetNameNotProvided': 'Side prompt set name not provided. Usage: /sloth_mb-sideprompt-set "Name" [X-Y]',
    'sloth_mb_Toast_SidePromptSetNotFound': 'Side prompt set not found. Check name.',
    'sloth_mb_Toast_NoRunnableSidePromptsInSet': 'No runnable side prompts were found in this set.',
    'sloth_mb_Toast_InvalidSetMessageRange': 'Invalid message range for /sloth_mb-sideprompt-set',
    'sloth_mb_Toast_SidePromptSetRangeTip': 'Tip: You can run a specific range with /sloth_mb-sideprompt-set "Name" X-Y. Running without a range uses messages since the last checkpoint.',
    'sloth_mb_Toast_FailedToCompileSetMessages': 'Failed to compile messages for /sloth_mb-sideprompt-set',
    'sloth_mb_SidePromptSetGuide': 'SidePrompt set guide: Choose a quoted set name. Usage: /sloth_mb-sideprompt-set "Name" [X-Y].',
    'sloth_mb_SidePromptMacroSetGuide': 'SidePrompt macroset guide: Choose a quoted set name, then fill any prompted macros. Usage: /sloth_mb-sideprompt-macroset "Name" {{macro}}="value" [X-Y].',
    'sloth_mb_Slash_SidePromptSet_Help': 'Run side prompt set. Usage: /sloth_mb-sideprompt-set "Name" [X-Y]',
    'sloth_mb_Slash_SidePromptSet_ArgDesc': 'Quoted set name, optionally followed by X-Y range',
    'sloth_mb_Slash_SidePromptMacroSet_Help': 'Run side prompt set with runtime macros. Usage: /sloth_mb-sideprompt-macroset "Name" {{macro}}="value" [X-Y]',
    'sloth_mb_Slash_SidePromptMacroSet_ArgDesc': 'Quoted set name, then any required {{macro}}="value" assignments, optionally followed by X-Y range',
    'sloth_mb_ImportedSidePromptSetsDetail': '; sets: {{setsAdded}} added{{setsDetail}}',
    'sloth_mb_SidePromptCreated': 'SidePrompt "{{name}}" created.',
    'sloth_mb_FailedToCreateSidePrompt': 'Failed to create SidePrompt.',
    'sloth_mb_SidePromptDuplicated': 'SidePrompt "{{name}}" duplicated.',
    'sloth_mb_FailedToDuplicateSidePrompt': 'Failed to duplicate SidePrompt.',
    'sloth_mb_SidePromptDeleted': 'SidePrompt "{{name}}" deleted.',
    'sloth_mb_FailedToDeleteSidePrompt': 'Failed to delete SidePrompt.',
    'sloth_mb_SidePromptsExported': 'Side prompts exported.',
    'sloth_mb_FailedToExportSidePrompts': 'Failed to export side prompts.',
    'sloth_mb_ImportedSidePrompts': 'Imported {{count}} side prompts.',
    'sloth_mb_ImportedSidePromptsDetail': 'Imported side prompts: {{added}} added{{detail}}{{setDetail}}',
    'sloth_mb_ImportedSidePromptsRenamedDetail': ' ({{count}} renamed due to key conflicts)',
    'sloth_mb_RuntimeMacroImportStripped': 'Stripped automatic triggers from imported side prompts because they contain custom runtime macros: {{details}}.',
    'sloth_mb_FailedToImportSidePrompts': 'Failed to import side prompts.',
    'sloth_mb_DeleteSidePromptTitle': 'Delete Side Prompt',
    'sloth_mb_DeleteSidePromptConfirm': 'Are you sure you want to delete "{{name}}"?',
    'sloth_mb_NameEmptyKeepPrevious': 'Name was empty. Keeping previous name.',
    'sloth_mb_SidePrompts_NoNameProvidedUsingUntitled': 'No name provided. Using "Untitled Side Prompt".',
    'sloth_mb_SidePromptLorebookSourceChat': 'Chat override',
    'sloth_mb_SidePromptLorebookSourceTemplate': 'Side prompt setting',
    'sloth_mb_SidePromptLorebookSourceMemory': 'Memory book default',
    'sloth_mb_SidePromptLorebookSameAsMemoryNamed': 'Same as memory lorebook ({{name}})',
    'sloth_mb_SidePromptLorebookSameAsMemoryNone': 'Same as memory lorebook (none selected)',
    'sloth_mb_SidePromptLorebookTarget': 'Lorebook Target',
    'sloth_mb_SidePromptLorebookCurrentTarget': 'Current Target:',
    'sloth_mb_SidePromptLorebookSource': 'Source:',
    'sloth_mb_SidePromptLorebookSaveTo': 'Save side prompt entry to:',
    'sloth_mb_SidePromptLorebookHelp': 'Changing this target will ask whether to save it for this chat only or for this side prompt going forward.',
    'sloth_mb_SaveLorebookTarget': 'Save Lorebook Target',
    'sloth_mb_SaveLorebookTargetDesc': 'Save this side prompt lorebook target for this chat only, or for this side prompt going forward?',
    'sloth_mb_ThisChatOnly': 'This chat only',
    'sloth_mb_ThisSidePromptGoingForward': 'This side prompt going forward',

    // General / Menu
    'sloth_mb_MenuItem': 'Memory Books',
    'sloth_mb_OK': 'OK',
    'sloth_mb_Apply': 'Apply',
    'sloth_mb_Close': 'Close',
    'sloth_mb_GoBack': 'Go back',
    'sloth_mb_NoMatches': 'No matches',
    'sloth_mb_Untitled': 'Untitled',

    // Side Prompt Picker
    'sloth_mb_RunSidePrompt': 'Run Side Prompt',
    'sloth_mb_SearchSidePrompts': 'Search side prompts...',

    // Badges
    'sloth_mb_Interval': 'Interval',
    'sloth_mb_AfterMemory': 'AfterMemory',
    'sloth_mb_Manual': 'Manual',
    'sloth_mb_AutomaticChatBound': 'Automatic (Chat-bound)',

    // Lorebook
    'sloth_mb_UsingChatBoundLorebook': 'Using chat-bound lorebook "<strong>{{lorebookName}}</strong>"',
    'sloth_mb_NoChatBoundLorebook': 'No chat-bound lorebook. Memories will require lorebook selection.',
    'sloth_mb_ManualLorebookSetupTitle': 'Manual Lorebook Setup',
    'sloth_mb_ManualLorebookSetupDesc1': 'You have a chat-bound lorebook "<strong>{{name}}</strong>".',
    'sloth_mb_ManualLorebookSetupDesc2': 'Would you like to use it for manual mode or select a different one?',
    'sloth_mb_UseChatBound': 'Use Chat-bound',
    'sloth_mb_SelectDifferent': 'Select Different',

    // Slash Commands
    'sloth_mb_SidePromptGuide': 'SidePrompt guide: Choose a quoted template name, then fill any prompted macros. Usage: /sloth_mb-sideprompt "Name" {{macro}}="value" [X-Y].',
    'sloth_mb_MultipleMatches': 'Multiple matches: {{top}}{{more}}. Refine the name. Usage: /sloth_mb-sideprompt "Name" {{macro}}="value" [X-Y]',

    // Prompt Manager
    'sloth_mb_ClearCustomPromptTitle': 'Clear Custom Prompt?',
    'sloth_mb_ClearCustomPromptDesc': 'This profile has a custom prompt. Clear it so the selected preset is used?',
    'sloth_mb_CreateNewPresetTitle': 'Create New Preset',
    'sloth_mb_DisplayNameTitle': 'Display Name:',
    'sloth_mb_MyCustomPreset': 'My Custom Preset',
    'sloth_mb_PromptTitle': 'Prompt:',
    'sloth_mb_EnterPromptPlaceholder': 'Enter your prompt here...',
    'sloth_mb_EditPresetTitle': 'Edit Preset',
    'sloth_mb_DeletePresetTitle': 'Delete Preset',
    'sloth_mb_DeletePresetConfirm': 'Are you sure you want to delete "{{name}}"?',
    'sloth_mb_NotSet': 'Not Set',
    'sloth_mb_ProfileNamePlaceholder': 'Profile name',
    'sloth_mb_ModelAndTempSettings': 'Model & Temperature Settings:',
    'sloth_mb_ModelHint': 'For model, copy-paste the exact model ID, eg. `gemini-2.5-pro`, `deepseek/deepseek-r1-0528:free`, `gpt-4o-mini-2024-07-18`, etc.',
    'sloth_mb_ModelPlaceholder': 'Paste model ID here',
    'sloth_mb_APIProvider': 'API/Provider:',
    'sloth_mb_CustomAPI': 'Custom API',
    'sloth_mb_UseThisConnectionProfile': 'Use this connection profile:',
    'sloth_mb_UseActiveCustomConnection': 'Use active SillyTavern Custom connection',
    'sloth_mb_CustomConnectionProfileDesc': 'Uses the selected SillyTavern connection profile\'s URL and secret. The model entered below remains the model override.',
    'sloth_mb_MissingConnectionProfile': 'Missing connection profile',
    'sloth_mb_SelectedCustomConnectionMissing': 'The selected SillyTavern Custom connection profile is missing or is no longer a Custom Chat Completion profile.',
    'sloth_mb_SelectedCustomConnectionNoUrl': 'The selected SillyTavern Custom connection profile "{{name}}" has no API URL.',
    'sloth_mb_CustomConnectionModelRequired': 'Custom API requires a model ID in either the STMB profile or the selected SillyTavern connection profile.',
    'sloth_mb_APIProfileConfigHint': '💡 Profile Setup Hint: Configure and test connections in SillyTavern first. Custom API profiles can use the active Custom connection or bind a specific Custom connection profile above. Full Manual Configuration is only for exceptional direct-browser connections.',
    'sloth_mb_SkipStructuredOutput': 'Skip structured output and use plain-text completion',
    'sloth_mb_UseChatCompletionService': 'Use ST\'s ChatCompletionService',
    'sloth_mb_UseChatCompletionServiceDesc': "Uses the selected SillyTavern Connection Manager profile, with STMB model and temperature overrides. Without a selected connection profile, uses the existing request helper. Full Manual profiles are not affected.",
    'sloth_mb_ChatCompletionPreset': 'Chat Completion Preset:',
    'sloth_mb_ChatCompletionPresetDesc': "Optional. Applies only when no SillyTavern Connection Manager profile is selected. Otherwise, the connection profile supplies the preset.",
    'sloth_mb_ConnectionProfileRequiresChatCompletion': "The selected SillyTavern connection profile must use Chat Completion.",
    'sloth_mb_ConnectionManagerUnavailable': "SillyTavern connection profile requests are unavailable. Update SillyTavern or deselect the connection profile.",
    'sloth_mb_NoChatCompletionPreset': 'No Chat Completion preset',
    'sloth_mb_FullManualConfig': 'Full Manual Configuration',
    'sloth_mb_TemperatureRange': 'Temperature (0.0 - 2.0):',
    'sloth_mb_TemperaturePlaceholder': 'DO NOT LEAVE BLANK! If unsure put 0.8.',
    'sloth_mb_APIEndpointURL': 'API Endpoint URL:',
    'sloth_mb_APIEndpointPlaceholder': 'https://api.example.com/v1/chat/completions',
    'sloth_mb_APIKey': 'API Key:',
    'sloth_mb_APIKeyPlaceholder': 'Enter your API key',
    'sloth_mb_ReverseProxy': 'Use reverse proxy',
    'sloth_mb_ProxyPassword': 'Proxy Password:',
    'sloth_mb_ProxyPasswordPlaceholder': 'Enter proxy password',
    'sloth_mb_Profile_AlsoInclude': 'Also include:',
    'sloth_mb_Profile_AlsoIncludeDesc': 'Include selected lorebook entries as additional reference context when creating memories with this profile. Entries will be included in the order below. Drag and drop to reorder.',
    'sloth_mb_Profile_AlsoIncludeLorebook': 'Lorebook',
    'sloth_mb_Profile_AlsoIncludeEntry': 'Entry',
    'sloth_mb_Profile_AlsoIncludeAdd': 'Add',
    'sloth_mb_Profile_AlsoIncludeEmpty': 'No additional context entries selected.',
    'sloth_mb_Profile_AlsoIncludeNoLorebooks': 'No lorebooks found',
    'sloth_mb_Profile_AlsoIncludeSelectLorebook': 'Select a lorebook...',
    'sloth_mb_Profile_AlsoIncludeSelectEntry': 'Select an entry...',
    'sloth_mb_Profile_AlsoIncludeLoadingEntries': 'Loading entries...',
    'sloth_mb_Profile_AlsoIncludeNoEntries': 'No entries found',
    'sloth_mb_Profile_AlsoIncludeLoadFailed': 'Failed to load entries',
    'sloth_mb_Profile_AlsoIncludeLoadFailedShort': 'Load failed',
    'sloth_mb_Profile_AlsoIncludeMissingLorebook': 'Missing lorebook',
    'sloth_mb_Profile_AlsoIncludeMissingEntry': 'Missing entry',
    'sloth_mb_Profile_AlsoIncludeStale': 'Stale',
    'sloth_mb_Profile_AlsoIncludeDrag': 'Drag to reorder',
    'sloth_mb_Profile_AlsoIncludeRemove': 'Remove',
    'sloth_mb_Profile_AlsoIncludeMissingSelection': 'Choose a lorebook and entry first.',
    'sloth_mb_Profile_AlsoIncludeDuplicate': 'That entry is already included in this profile.',
    'sloth_mb_Profile_AlsoIncludeSkipped': 'Some additional context entries could not be loaded and were skipped.',
    'sloth_mb_ContextSettings_Title': 'Context Settings',
    'sloth_mb_ContextSettings_Singular': 'Context Setting',
    'sloth_mb_ContextSettings_Untitled': 'Untitled Context Setting',
    'sloth_mb_ContextSettings_AdditionalContext': 'Additional Context',
    'sloth_mb_ContextSettings_Desc': 'Context settings define ordered lorebook entries to include as Additional Context for memory creation.',
    'sloth_mb_ContextSettings_Entries': 'Entries',
    'sloth_mb_ContextSettings_EntriesDesc': 'Include selected lorebook entries as additional reference context. Entries run in the order below.',
    'sloth_mb_ContextSettings_NoneAvailable': 'No context settings available',
    'sloth_mb_ContextSettings_CurrentChat': 'Additional Context for this chat',
    'sloth_mb_ContextSettings_CurrentChatHelp': 'Choose a context setting, leave unset to be prompted when a migrated profile needs one, or save No Context for this chat.',
    'sloth_mb_ContextSettings_Unset': 'Unset - prompt when needed',
    'sloth_mb_ContextSettings_NoContext': 'No Context',
    'sloth_mb_ContextSettings_MissingOption': 'Missing setting: {{key}}',
    'sloth_mb_ContextSettings_ChatSaved': 'Context setting saved for this chat.',
    'sloth_mb_ContextSettings_NoContextSaved': 'No Context saved for this chat.',
    'sloth_mb_ContextSettings_EditTitle': 'Edit Context Setting',
    'sloth_mb_ContextSettings_NewTitle': 'New Context Setting',
    'sloth_mb_ContextSettings_NamePlaceholder': 'Context setting name',
    'sloth_mb_ContextSettings_Saved': 'Context setting saved.',
    'sloth_mb_ContextSettings_Duplicated': 'Context setting duplicated.',
    'sloth_mb_ContextSettings_Deleted': 'Context setting deleted.',
    'sloth_mb_ContextSettings_Imported': 'Context settings imported.',
    'sloth_mb_ContextSettings_ImportFailed': 'Failed to import context settings: {{message}}',
    'sloth_mb_ContextSettings_DeleteTitle': 'Delete Context Setting',
    'sloth_mb_ContextSettings_DeleteConfirm': 'Delete "{{name}}"? Chats referencing this setting will warn and continue without Additional Context.',
    'sloth_mb_ContextSettings_RecoveryTitle': 'Additional Context Available',
    'sloth_mb_ContextSettings_RecoveryBody': 'The selected profile "{{profile}}" has migrated Additional Context. Choose a context setting for this chat, or save No Context.',
    'sloth_mb_ContextSettings_SaveSelected': 'Save selected setting',
    'sloth_mb_ContextSettings_SaveNoContext': 'Save No Context',
    'sloth_mb_ContextSettings_MissingSelectedWarning': 'Selected context setting was not found. Continuing without Additional Context.',
    'sloth_mb_ContextSettings_LegacyProfileWarning': 'Using legacy profile Additional Context for this run. It will be migrated to Context Settings when possible.',
    'sloth_mb_ContextSettings_OpenFailed': 'Failed to open Context Settings',
    'sloth_mb_SidePromptUseAdditionalContext': 'Use additional context',
    'sloth_mb_SidePromptAdditionalContextSource': 'Additional Context Source',
    'sloth_mb_SidePromptAdditionalContextFollowChat': 'Follow chat',
    'sloth_mb_SidePromptAdditionalContextHelp': "Follow chat uses this chat's Additional Context. Choosing a named context setting overrides it for this side prompt.",
    'sloth_mb_LorebookEntrySettings': 'Lorebook Entry Settings',
    'sloth_mb_LorebookEntrySettingsDesc': 'These settings control how the generated memory is saved into the lorebook.',
    'sloth_mb_ConsolidateArcs_LorebookEntrySettingsDesc': 'These settings control how the generated summary is saved into the lorebook.',
    'sloth_mb_LorebookEntryTitleOverride': 'Lorebook Entry Title Override',
    'sloth_mb_LorebookEntryTitleOverridePlaceholder': 'Optional title template (e.g., NPC {{npcname}})',
    'sloth_mb_LorebookEntryTitleOverrideHelp': 'Optional. Standard ST macros and required runtime macros are resolved here, and STMB still appends (STMB SidePrompt).',
    'sloth_mb_LorebookEntryKeywords': 'Lorebook Entry Keywords',
    'sloth_mb_LorebookEntryKeywordsPlaceholder': 'Optional comma-separated keywords',
    'sloth_mb_LorebookEntryKeywordsHelp': 'Optional. If filled in, these keywords are applied to the upserted lorebook entry. You may only use ST standard macros or macros already defined in Prompt or Response Format.',
    'sloth_mb_LorebookEntryKeywordsTooltip': 'You can only use ST standard macros or macros already defined in Prompt or Response Format.',
    'sloth_mb_SidePromptKeywordsInvalidMacros': 'Lorebook Entry Keywords may only use ST standard macros or macros already defined in Prompt or Response Format: {{macros}}.',
    'sloth_mb_OutletName': 'Outlet Name',
    'sloth_mb_OutletNamePlaceholder': 'e.g., ENDING',
    'sloth_mb_ActivationMode': 'Activation Mode:',
    'sloth_mb_ActivationModeDesc': '🔗 Vectorized is recommended for memories.',
    'sloth_mb_ConsolidateArcs_ActivationModeDesc': '🔗 Vectorized is recommended for summaries.',
    'sloth_mb_Vectorized': '🔗 Vectorized (Default)',
    'sloth_mb_Constant': '🔵 Constant',
    'sloth_mb_Normal': '🟢 Normal',
    'sloth_mb_InsertionPosition': 'Insertion Position:',
    'sloth_mb_InsertionPositionDesc': '↑Char is recommended. Aiko recommends memories never go lower than ↑AN.',
    'sloth_mb_ConsolidateArcs_InsertionPositionDesc': 'Choose where consolidated summaries should be inserted in the lorebook.',
    'sloth_mb_CharUp': '↑Char',
    'sloth_mb_CharDown': '↓Char',
    'sloth_mb_ANUp': '↑AN',
    'sloth_mb_ANDown': '↓AN',
    'sloth_mb_EMUp': '↑EM',
    'sloth_mb_EMDown': '↓EM',
    'sloth_mb_Outlet': 'Outlet',
    'sloth_mb_InsertionOrder': 'Insertion Order:',
    'sloth_mb_AutoOrder': 'Auto (uses memory #)',
    'sloth_mb_ReverseOrder': 'Reverse (only use with Outlets)',
    'sloth_mb_Reverse': 'Reverse',
    'sloth_mb_ManualOrder': 'Manual',
    'sloth_mb_RecursionSettings': 'Recursion Settings:',
    'sloth_mb_PreventRecursion': 'Prevent Recursion',
    'sloth_mb_DelayUntilRecursion': 'Delay Until Recursion',
    'sloth_mb_IgnoreBudget': 'Ignore Budget',
    'sloth_mb_RefreshPresets': '🔄 Refresh Presets',
    'sloth_mb_Button_CreateMemory': 'Create Memory',
    'sloth_mb_Button_AdvancedOptions': 'Advanced Options...',
    'sloth_mb_Button_SaveAsNewProfile': 'Save as New Profile',
    'sloth_mb_SaveProfileAndCreateMemory': 'Save Profile & Create Memory',
    'sloth_mb_Tooltip_SaveProfileAndCreateMemory': 'Save the modified settings as a new profile and create the memory',
    'sloth_mb_Tooltip_CreateMemory': 'Create memory using the selected profile settings',
    'sloth_mb_EditAndSave': 'Edit & Save',
    'sloth_mb_RetryGeneration': 'Retry Generation',
    'sloth_mb_PromptManager_Hint': '💡 When creating a new prompt, copy one of the other built-in prompts and then amend it. Don\'t change the "respond with JSON" instructions, 📕Memory Books uses that to process the returned result from the AI.',
    'sloth_mb_ExpandEditor': 'Expand the editor',
    'sloth_mb_ClearAndApply': 'Clear and Apply',
    'sloth_mb_Cancel': 'Cancel',
    'sloth_mb_Create': 'Create',
    'sloth_mb_Save': 'Save',
    'sloth_mb_Delete': 'Delete',

    // Toasts
    'sloth_mb_Toast_ProfileSaved': 'Profile "{{name}}" saved successfully',
    'sloth_mb_Toast_ProfileSaveFailed': 'Failed to save profile: {{message}}',
    'sloth_mb_Toast_ProfileNameOrProceed': 'Please enter a profile name or use "Create Memory" to proceed without saving',
    'sloth_mb_Toast_ProfileNameRequired': 'Please enter a profile name',
    'sloth_mb_Toast_UnableToReadEditedValues': 'Unable to read edited values',
    'sloth_mb_Toast_UnableToFindInputFields': 'Unable to find input fields',
    'sloth_mb_Toast_TitleCannotBeEmpty': 'Memory title cannot be empty',
    'sloth_mb_Toast_ContentCannotBeEmpty': 'Memory content cannot be empty',

    // Side Prompts
    'sloth_mb_Toast_NoMemoryLorebookAssigned': 'No memory lorebook is assigned. Open Memory Books settings and select or bind a lorebook.',
    'sloth_mb_Error_NoMemoryLorebookAssigned': 'No memory lorebook assigned',
    'sloth_mb_Error_FailedToLoadLorebook': 'Failed to load lorebook',
    'sloth_mb_Toast_FailedToLoadLorebook': 'Failed to load the selected lorebook.',
    'sloth_mb_Toast_SidePromptFailed': 'SidePrompt "{{name}}" failed: {{message}}',
    'sloth_mb_Toast_FailedToUpdateSidePrompt': 'Failed to update sideprompt entry "{{name}}"',
    'sloth_mb_Toast_FailedToSaveWave': 'Failed to save SidePrompt updates for this wave',
    'sloth_mb_Toast_SidePromptsSucceeded': 'Side Prompts after memory: {{okCount}} succeeded. {{succeeded}}',
    'sloth_mb_Toast_SidePromptsPartiallyFailed': 'Side Prompts after memory: {{okCount}} succeeded, {{failCount}} failed. {{failed}}',
    'sloth_mb_Toast_SidePromptNameNotProvided': 'SidePrompt name not provided. Usage: /sloth_mb-sideprompt "Name" {{macro}}="value" [X-Y]',
    'sloth_mb_Toast_SidePromptBlankNotSaved': 'SidePrompt "{{name}}" returned blank content. No changes were saved.',

    // Scene Manager
    'sloth_mb_Toast_SceneClearedStart': 'Scene cleared due to start marker deletion',
    'sloth_mb_Toast_SceneEndPointCleared': 'Scene end point cleared due to message deletion',
    'sloth_mb_Toast_SceneMarkersAdjusted': 'Scene markers adjusted due to message deletion.',
    'sloth_mb_MarkSceneStart': 'Mark Scene Start',
    'sloth_mb_MarkSceneEnd': 'Mark Scene End',

    // Settings Popup Buttons / Toasts
    'sloth_mb_CreateMemoryBtn': 'Create Memory',
    'sloth_mb_ClearSceneBtn': 'Clear Scene',
    'sloth_mb_NoSceneSelected': 'No scene selected. Make sure both start and end points are set.',

    // Runtime and Toasts (added)
    'sloth_mb_NoSceneMarkersToastr': 'No scene markers set. Use chevron buttons to mark start and end points first.',
    'sloth_mb_MissingRangeArgument': 'Missing range argument. Use: /sloth_mb-scenememory X-Y (e.g., /sloth_mb-scenememory 10-15)',
    'sloth_mb_InvalidFormat': 'Invalid format. Use: /sloth_mb-scenememory X-Y (e.g., /sloth_mb-scenememory 10-15)',
    'sloth_mb_InvalidMessageIDs': 'Invalid message IDs parsed. Use: /sloth_mb-scenememory X-Y (e.g., /sloth_mb-scenememory 10-15)',
    'sloth_mb_StartGreaterThanEnd': 'Start message cannot be greater than end message',
    'sloth_mb_MessageIDsOutOfRange': 'Message IDs out of range.',
    'sloth_mb_MessagesDoNotExist': 'One or more specified messages do not exist',
    'sloth_mb_SceneSet': 'Scene set.',
    'sloth_mb_MemoryAlreadyInProgress': 'Memory creation is already in progress',
    'sloth_mb_CatchupUsage': 'Missing or invalid arguments. Use: /sloth_mb-catchup interval=<chunk size> start=<message id> end=<message id>',
    'sloth_mb_CatchupRequiresChat': 'This command can only be run in an active chat.',
    'sloth_mb_CatchupInvalidInterval': 'Interval must be a positive whole number.',
    'sloth_mb_CatchupRequiresAlwaysUseDefault': '/sloth_mb-catchup is non-interactive. Enable \'Always use default profile\' before running it.',
    'sloth_mb_CatchupRequiresNoPreviews': '/sloth_mb-catchup is non-interactive. Disable memory previews before running it.',
    'sloth_mb_NoLorebookAvailable': 'No lorebook available.',
    'sloth_mb_NoMessagesToSummarize': 'There are no messages to process yet.',
    'sloth_mb_NoNewMessagesSinceLastMemory': 'No new messages since the last memory.',
    'sloth_mb_NextMemoryFailed': 'Failed to run /sloth_mb-nextmemory.',
    'sloth_mb_OnlyNOfRequestedMemoriesAvailable': 'Only some of the requested memories are available',
    'sloth_mb_NoPreviousMemoriesFound': 'No previous memories found in lorebook',
    'sloth_mb_WorkingToast': 'Creating memory...',
    'sloth_mb_MaximumRetryAttemptsReached': 'Maximum retry attempts reached',
    'sloth_mb_RetryingMemoryGeneration': 'Retrying memory generation...',
    'sloth_mb_UnableToRetrieveEditedMemoryData': 'Unable to retrieve edited memory data',
    'sloth_mb_EditedMemoryDataIncomplete': 'Edited memory data is incomplete',
    'sloth_mb_MemoryCreatedSuccessfully': 'Memory created successfully!',
    'sloth_mb_MemoryCreationFailedWillRetry': 'Memory creation failed. Retrying...',
    'sloth_mb_SceneTooLarge': 'Scene is too large. Try selecting a smaller range.',
    'sloth_mb_AIFailedToGenerateValidMemory': 'AI failed to generate valid memory.',
    'sloth_mb_ProfileConfigurationError': 'Profile configuration error.',
    'sloth_mb_FailedToCreateMemory': 'Failed to create memory.',
    'sloth_mb_LoadingCharacterData': 'SillyTavern is still loading character data, please wait a few seconds and try again.',
    'sloth_mb_GroupChatDataUnavailable': 'Group chat data not available, please wait a few seconds and try again.',
    'sloth_mb_LorebookValidationError': 'Lorebook validation error',
    'sloth_mb_RetryAfterManualLorebookSelection': 'After selecting a lorebook, try again.',
    'sloth_mb_RetryAfterChatLorebookSelection': 'After selecting a lorebook in SillyTavern, try again.',
    'sloth_mb_CreateOrSelectChatLorebookThenRetry': 'Create a replacement lorebook or select an existing one, then try again.',
    'sloth_mb_SelectManualLorebookThenRetry': 'Select an existing lorebook for this chat, then try again.',
    'sloth_mb_SelectChatLorebookThenRetry': 'Select an existing lorebook in SillyTavern, then try again.',
    'sloth_mb_AutoSummaryRetryAfterSelection': 'After selecting a lorebook, try again.',
    'sloth_mb_SceneOverlap': 'Scene overlaps with existing memory.',
    'sloth_mb_UnexpectedError': 'An unexpected error occurred.',

    // Manual lorebook and Profiles UI (added)
    'sloth_mb_ChangeManualLorebook': 'Change',
    'sloth_mb_SelectManualLorebook': 'Select',
    'sloth_mb_ManualLorebook': 'Manual Lorebook',
    'sloth_mb_FailedToSelectManualLorebook': 'Failed to select manual lorebook',
    'sloth_mb_ClearManualLorebook': 'Clear Manual Lorebook',
    'sloth_mb_ManualLorebookCleared': 'Manual lorebook cleared',
    'sloth_mb_FailedToClearManualLorebook': 'Failed to clear manual lorebook',
    'sloth_mb_SetAsDefault': 'Set as Default',
    'sloth_mb_SetAsDefaultProfileSuccess': '"{{name}}" is now the default profile.',
    'sloth_mb_EditProfile': 'Edit Profile',
    'sloth_mb_FailedToEditProfile': 'Failed to edit profile',
    'sloth_mb_NewProfile': 'New Profile',
    'sloth_mb_FailedToCreateProfile': 'Failed to create profile',
    'sloth_mb_DeleteProfile': 'Delete Profile',
    'sloth_mb_FailedToDeleteProfile': 'Failed to delete profile',
    'sloth_mb_ExportProfiles': 'Export Profiles',
    'sloth_mb_FailedToExportProfiles': 'Failed to export profiles',
    'sloth_mb_ImportProfiles': 'Import Profiles',
    'sloth_mb_SummaryPromptManager': 'Summary Prompt Manager',
    'sloth_mb_FailedToOpenSummaryPromptManager': 'Failed to open Summary Prompt Manager',
    'sloth_mb_SidePrompts': 'Side Prompts',
    'sloth_mb_FailedToOpenSidePrompts': 'Failed to open Side Prompts',
    'sloth_mb_FailedToOpenCompactReview': 'Failed to open Compaction',
    'sloth_mb_SelectPresetFirst': 'Select a preset first',
    'sloth_mb_NoProfilesAvailable': 'No profiles available',
    'sloth_mb_SelectedProfileNotFound': 'Selected profile not found',
    'sloth_mb_PresetAppliedToProfile': 'Preset applied to profile',
    'sloth_mb_Prompt_SaveAsNewProfileConfirm': 'Save current settings as new profile "{{name}}"?',
    'sloth_mb_PromptCannotBeEmpty': 'Prompt cannot be empty',
    'sloth_mb_PresetCreatedSuccessfully': 'Preset created successfully',
    'sloth_mb_FailedToCreatePreset': 'Failed to create preset',
    'sloth_mb_PresetUpdatedSuccessfully': 'Preset updated successfully',
    'sloth_mb_FailedToEditPreset': 'Failed to edit preset',
    'sloth_mb_PresetDuplicatedSuccessfully': 'Preset duplicated successfully',
    'sloth_mb_FailedToDuplicatePreset': 'Failed to duplicate preset',
    'sloth_mb_PresetDeletedSuccessfully': 'Preset deleted successfully',
    'sloth_mb_PromptsExportedSuccessfully': 'Prompts exported successfully',
    'sloth_mb_PromptsImportedSuccessfully': 'Prompts imported successfully',
    'sloth_mb_FailedToImportPrompts': 'Failed to import prompts.',
    'sloth_mb_CreateMemoryButton': 'Create Memory',
    'sloth_mb_ConsolidateArcsButton': 'Consolidate Memories',
    'sloth_mb_ConsolidateArcs_Title': 'Consolidate Memories',
    'sloth_mb_Consolidation_SourceMemoryBook': 'Memory Book to consolidate',
    'sloth_mb_Consolidation_SelectMemoryBook': 'Select a Memory Book...',
    'sloth_mb_Consolidation_SourceMemoryBookDesc': 'Choose the Memory Book whose eligible entries should be consolidated. This choice applies only to this run.',
    'sloth_mb_Consolidation_LoadingMemoryBook': 'Loading Memory Book...',
    'sloth_mb_Consolidation_LoadFailed': 'Could not load Memory Book "{{name}}".',
    'sloth_mb_SummaryTier_Label': 'Summary Tier',
    'sloth_mb_ShowConsolidationPreviews': 'Show consolidation previews',
    'sloth_mb_ShowConsolidationPreviewsTooltip': 'Shows previews for consolidation summaries returned from the AI.',
    'sloth_mb_NoSceneSelectedMakeSure': 'No scene selected. Make sure both start and end points are set.',
    'sloth_mb_ClearSceneButton': 'Clear Scene',
    'sloth_mb_FailedToImportProfiles': 'Failed to import profiles',
    'sloth_mb_ManualLorebookSet': 'Manual lorebook set to "{{name}}"',
    'sloth_mb_PleaseSelectLorebookForManualMode': 'Please select a lorebook for manual mode',
    'sloth_mb_FailedToSaveSettings': 'Failed to save settings. Please try again.',
    'sloth_mb_FailedToInitializeChatMonitoring': 'STMemoryBooks: Failed to initialize chat monitoring. Please refresh the page.',
    'sloth_mb_Label_CurrentSTModel': 'Current SillyTavern model',
    'sloth_mb_Label_CurrentSTTemperature': 'Current SillyTavern temperature',
    'sloth_mb_Label_TotalTokens': 'Total tokens: {{count}}',
    'sloth_mb_Label_TotalTokensCalculating': 'Total tokens: Calculating...',
    'sloth_mb_Warn_LargeSceneTokens': '⚠️ Large scene ({{tokens}} tokens) may take some time to process.',
    'sloth_mb_ModifiedProfileName': '{{name}} - Modified',
	'sloth_mb_ProfileEditTitle': 'Edit Profile',
    'sloth_mb_CancelClose': 'Cancel/Close',
    'sloth_mb_InvalidProfileData': 'Invalid profile data',
    'sloth_mb_ProfileUpdatedSuccess': 'Profile updated successfully',
    'sloth_mb_NewProfileTitle': 'New Profile',
    'sloth_mb_ProfileCreatedSuccess': 'Profile created successfully',
    'sloth_mb_ConvertExistingRecursion': 'Also convert recursion settings on existing entries',
    'sloth_mb_DeleteProfileConfirm': 'Delete profile "{{name}}"?',
    'sloth_mb_CannotDeleteLastProfile': 'Cannot delete the last profile',
    'sloth_mb_CannotDeleteDefaultProfile': 'Cannot delete the "Current SillyTavern Settings" profile - it is required for the extension to work',
    'sloth_mb_ProfileDeletedSuccess': 'Profile deleted successfully',
    'sloth_mb_ProfilesExportedSuccess': 'Profiles exported successfully',
    'sloth_mb_ImportErrorInvalidFormat': 'Invalid profile data format - missing profiles array',
    'sloth_mb_ImportErrorNoValidProfiles': 'No valid profiles found in import file',
    'sloth_mb_ImportSuccess': 'Imported {{importedCount}} profile{{plural}}',
    'sloth_mb_ImportSkipped': ' ({{skippedCount}} duplicate{{plural}} skipped)',
    'sloth_mb_ImportComplete': 'STMemoryBooks profile import completed',
    'sloth_mb_ImportNoNewProfiles': 'No new profiles imported - all profiles already exist',
    'sloth_mb_ImportFailed': 'Failed to import profiles: {{message}}',
    'sloth_mb_ImportReadError': 'Failed to read import file',
    'sloth_mb_PromptManagerNotFound': 'Prompt Manager button not found. Open main settings and try again.',
    'sloth_mb_PresetListRefreshed': 'Preset list refreshed',
    'sloth_mb_FailedToRefreshPresets': 'Failed to refresh presets',
    'sloth_mb_NoCustomPromptToMigrate': 'No custom prompt to migrate',
    'sloth_mb_CustomPromptMigrated': 'Preset created and selected. Remember to Save.',
    'sloth_mb_FailedToMigrateCustomPrompt': 'Failed to move custom prompt to preset',
	'sloth_mb_Toast_SidePromptUpdated': 'SidePrompt "{{name}}" updated.',
    'sloth_mb_Toast_SidePromptNotFound': 'SidePrompt template not found. Check name.',
    'sloth_mb_Toast_ManualRunDisabled': 'Manual run is disabled for this template. Enable "Allow manual run via /sloth_mb-sideprompt" in the template settings.',
    'sloth_mb_Toast_NoMessagesAvailable': 'No messages available.',
    'sloth_mb_Toast_InvalidRangeFormat': 'Invalid range format. Use X-Y',
    'sloth_mb_Toast_InvalidMessageRange': 'Invalid message range for /sloth_mb-sideprompt',
    'sloth_mb_Toast_FailedToCompileRange': 'Failed to compile the specified range',
    'sloth_mb_Toast_SidePromptRangeTip': 'Tip: You can run a specific range with /sloth_mb-sideprompt "Name" {{macro}}="value" X-Y (e.g., /sloth_mb-sideprompt "Scoreboard" 100-120). Running without a range uses messages since the last checkpoint.',
    'sloth_mb_RuntimeMacroManualOnlyPrefix': 'is not a standard ST macro. This side prompt must be run manually with the command',
    'sloth_mb_RuntimeMacroManualOnlyPrefixPlural': 'are not standard ST macros. This side prompt must be run manually with the command',
    'sloth_mb_RuntimeMacroTriggersStripped': 'Stripped {{triggers}} from "{{name}}" because it contains custom runtime macros: {{macros}}. Run it manually with {{usage}}.',
    'sloth_mb_RuntimeMacroPleaseUncheck': 'Please uncheck',
    'sloth_mb_Toast_FailedToCompileMessages': 'Failed to compile messages for /sloth_mb-sideprompt',
	'sloth_mb_Plotpoints': 'Plotpoints',
    'sloth_mb_PlotpointsPrompt': "Analyze the accompanying scene for plot threads, story arcs, and other narrative movements. The previous scenes are there to provide context. Generate a story thread report. If a report already exists in context, update it instead of recreating.",
    'sloth_mb_Status': 'Status',
    'sloth_mb_StatusPrompt': "Analyze all context (previous scenes, memories, lore, history, interactions) to generate a detailed analysis of {{user}} and {{char}} (including abbreviated !lovefactor and !lustfactor commands). Note: If there is a pre-existing !status report, update it, do not regurgitate it.",
    'sloth_mb_CastOfCharacters': 'Cast of Characters',
    'sloth_mb_CastOfCharactersPrompt': "You are a skilled reporter with a clear eye for judging the importance of NPCs to the plot.\nStep 1: Review the scene and either add or update plot-related NPCs to the NPC WHO'S WHO report. Please note that {{char}} and {{user}} are major characters and do NOT need to be included in this report.\nStep 2: This list should be kept in order of importance to the plot, so it may need to be reordered.\nStep 3: If your response would be more than 2000 tokens long, remove NPCs with the least impact to the plot.",
    'sloth_mb_Assess': 'Assess',
    'sloth_mb_AssessPrompt': "Assess the interaction between {{char}} and {{user}} to date. List all the information {{char}} has learned about {{user}} in a code block through observation, questioning, or drawing conclusions from interaction (similar to a mental \"note to self\"). If there is already a list, update it. Try to keep it token-efficient and compact, focused on the important things.",
    'sloth_mb_PlotpointsResponseFormat': "=== Plot Points ===\n(as of [point in the story when this analysis was done])\n\n[Overarching Plot Arc]\n(2-3 sentence summary of the superobjective or major plot)\n\n[Thread #1 Title]\n- Summary: (1 sentence)\n- Status: (active / on hold)\n- At Stake: (how resolution will affect the ongoing story)\n- Last Known: (location or time)\n- Key Characters: ...\n\n\n[Thread #2 Title]\n- Summary: (1 sentence)\n- Status: (active / on hold)\n- At Stake: (how resolution will affect the ongoing story)\n- Last Known: (location or time)\n- Key Characters: ...\n\n...\n\n-- Plot Hooks --\n- (new or potential plot hooks)\n\n-- Character Dynamics --\n- current status of {{user}}'s/{{char}}'s relationships with NPCs\n\n===End Plot Points===\n",
    'sloth_mb_StatusResponseFormat': "Follow this general format:\n\n## Witty Headline or Summary\n\n### AFFINITY (0-100, have some relationship with !lovefactor and !lustfactor)\n- Score with evidence\n- Recent changes \n- Supporting quotes\n- Anything else that might be illustrative of the current affinity\n\n### LOVEFACTOR and LUSTFACTOR\n(!lovefactor and !lustfactor reports go here)\n\n### RELATIONSHIP STATUS (negative = enemies, 0 = strangers, 100 = life partners)\n- Trust/boundaries/communication\n- Key events\n- Issues\n- Any other pertinent points\n\n### GOALS\n- Short/long-term objectives\n- Progress/obstacles\n- Growth areas\n- Any other pertinent points\n\n### ANALYSIS\n- Psychology/POV\n- Development/triggers\n- Story suggestions\n- Any other pertinent points\n\n### WRAP-UP\n- OOC Summary (1 paragraph)",
    'sloth_mb_CastOfCharactersResponseFormat': "===NPC WHO'S WHO===\n(In order of importance to the plot)\n\nPerson 1: 1-2 sentence desription\nPerson 2: 1-2 sentence desription\n===END NPC WHO'S WHO===",
    'sloth_mb_AssessResponseFormat': "Use this format:\n=== Things {{char}} has learned about {{user}} ===\n(detailed list, in {{char}}'s POV/tone of voice)\n===",
    'sloth_mb_FailedToSaveSidePrompts': 'Failed to save side prompts: {{status}} {{statusText}}',
    'sloth_mb_SidePromptsSaved': 'Side prompts saved successfully',
    'sloth_mb_MigratingSidePrompts': 'Migrating side prompts file from V1(type) to V2(triggers)',
    'sloth_mb_InvalidSidePromptsFile': 'Invalid side prompts file structure; recreating with built-ins',
    'sloth_mb_ErrorLoadingSidePrompts': 'Error loading side prompts; creating base doc',
    'sloth_mb_UntitledSidePrompt': 'Untitled Side Prompt',
    'sloth_mb_TemplateNotFound': 'Template "{{key}}" not found',
    'sloth_mb_CopyOfTemplate': '{{name}} (Copy)',
    'sloth_mb_InvalidSidePromptsJSON': 'Invalid side prompts file structure',
	'sloth_mb_ConverterTitle': 'STMemoryBooks Lorebook Converter (v3)',
    'sloth_mb_ConverterHeader': 'Lorebook Converter',
    'sloth_mb_ConverterDescription': 'This tool flags entries by adding `stmemorybooks: true`. An entry is converted only if it matches the title format, is <strong>not</strong> set to `"vectorized": false`, and has its `"position"` set to `0`.',
    'sloth_mb_ConverterSampleTitleLabel': 'Sample Title Format (Optional)',
    'sloth_mb_ConverterSampleTitlePlaceholder': 'e.g., 01 - My First Memory',
    'sloth_mb_ConverterSampleTitleDescription': 'The tool will find the first number and use it to create a pattern. If blank, it defaults to matching titles like "01 - title".',
    'sloth_mb_ConverterFileUploadLabel': 'Click or Drag to Upload Lorebook File',
    'sloth_mb_ConverterIncludeVectorizedLabel': 'Include 🔵 entries',
    'sloth_mb_ConverterIncludeVectorizedDescription': 'If enabled, entries with `vectorized: false` will also be included as memories.',
    'sloth_mb_ConverterConvertButton': 'Convert File',
    'sloth_mb_ConverterConversionComplete': 'Conversion complete!',
    'sloth_mb_ConverterDownloadLink': 'Download {{filename}}',
    'sloth_mb_ConverterErrorProcessingFile': 'Error processing file. Please ensure it is a valid JSON lorebook. Error: {{message}}',
    'sloth_mb_ConverterInvalidLorebookStructure': "Invalid lorebook structure: 'entries' object not found.",
    'sloth_mb_ConverterUsingDefaultRegex': 'Using default: {{regex}}',
    'sloth_mb_ConverterConversionStats': 'Conversion complete. Checked {{totalEntries}} entries and flagged {{memoriesConverted}} as memories.',

    // AddLore (addlore.js)
    'addlore.errors.invalidContent': 'Invalid memory result: missing content',
    'addlore.errors.invalidLorebookValidation': 'Invalid lorebook validation data',
    'addlore.errors.createEntryFailed': 'Failed to create new lorebook entry',
    'addlore.toast.added': 'Memory "{{entryTitle}}" added to "{{lorebookName}}"',
    'addlore.toast.addFailed': 'Failed to add memory: {{message}}',
    'addlore.toast.autohideInvalidRange': 'Auto-hide skipped: invalid scene range metadata',
    'addlore.toast.orderClamped': 'Order range is limited to 0–9999. Current {{source}} is {{requested}}; clamped to {{clamped}}.',
    'addlore.toast.title': 'STMemoryBooks',
    'addlore.result.added': 'Memory successfully added to "{{lorebookName}}"',
    'addlore.result.addFailed': 'Failed to add memory to lorebook: {{message}}',
    'addlore.defaults.title': 'Memory',
    'addlore.defaults.scene': 'Scene {{range}}',
    'addlore.defaults.user': 'User',
    'addlore.sanitize.fallback': 'Auto Memory',
    'addlore.preview.error': 'Error: {{message}}',
    'addlore.preview.sampleTitle': 'Sample Memory Title',
    'addlore.preview.sampleProfile': 'Summary',
    'addlore.stats.errors.noBinding': 'No lorebook bound to chat',
    'addlore.stats.errors.loadFailed': 'Failed to load lorebook',
    'addlore.titleFormat.errors.nonEmpty': 'Title format must be a non-empty string',
    'addlore.titleFormat.warnings.sanitization': 'Title contains characters that will be removed during sanitization',
    'addlore.titleFormat.warnings.unknownPlaceholders': 'Unknown placeholders: {{placeholders}}',
    'addlore.titleFormat.warnings.invalidNumbering': 'Invalid numbering patterns: {{patterns}}. Use [0], [00], [000], (0), {0}, #0 etc.',
    'addlore.titleFormat.warnings.tooLong': 'Title format is very long and may be truncated',
    'addlore.upsert.errors.invalidArgs': 'Invalid arguments to upsertLorebookEntryByTitle',
    'addlore.upsert.errors.createFailed': 'Failed to create lorebook entry',
    'addlore.titleFormats.0': '[000] - {{title}} ({{profile}})',
    'addlore.titleFormats.1': '{{date}} [000] 🎬{{title}}, {{messages}} msgs',
    'addlore.titleFormats.2': '[000] {{date}} - {{char}} Memory',
    'addlore.titleFormats.3': '[00] - {{user}} & {{char}} {{scene}}',
    'addlore.titleFormats.4': '🧠 [000] ({{messages}} msgs)',
    'addlore.titleFormats.5': '📚 Memory #[000] - {{profile}} {{date}} {{time}}',
    'addlore.titleFormats.6': '[000] - {{scene}}: {{title}}',
    'addlore.titleFormats.7': '[000] - {{title}} ({{scene}})',
    'addlore.titleFormats.8': '[000] - {{title}}',
    'addlore.log.executingHideCommand': 'STMemoryBooks-AddLore: Executing hide command{{context}}: {{hideCommand}}',
    'addlore.warn.autohideFailed': 'STMemoryBooks-AddLore: Auto-hide failed:',
    'addlore.warn.autohideSkippedInvalidRange': 'STMemoryBooks-AddLore: Auto-hide skipped - invalid scene range: "{{range}}"',
    'addlore.warn.refreshEditorFailed': 'STMemoryBooks-AddLore: reloadEditor failed:',
    'addlore.hideCommand.allComplete': 'all mode - complete',
    'addlore.hideCommand.allPartial': 'all mode - partial',
    'addlore.hideCommand.lastHideAll': 'last mode - hide all',
    'addlore.hideCommand.lastPartial': 'last mode - partial',
    'addlore.log.addFailed': 'STMemoryBooks-AddLore: Failed to add memory to lorebook:',
    'addlore.log.getStatsError': 'STMemoryBooks-AddLore: Error getting lorebook stats:',
    'addlore.log.updateHighestCalled': 'STMemoryBooks-AddLore: updateHighestMemoryProcessed called with:',
    'addlore.log.sceneRangeExtracted': 'STMemoryBooks-AddLore: sceneRange extracted:',
    'addlore.warn.noSceneRange': 'STMemoryBooks-AddLore: No scene range found in memory result, cannot update highest processed',
    'addlore.warn.invalidSceneRangeFormat': 'STMemoryBooks-AddLore: Invalid scene range format: {{range}}',
    'addlore.warn.invalidEndMessage': 'STMemoryBooks-AddLore: Invalid end message number: {{end}}',
    'addlore.warn.noSceneMarkers': 'STMemoryBooks-AddLore: Could not get scene markers to update highest processed',
    'addlore.log.setHighest': 'STMemoryBooks-AddLore: Set highest memory processed to message {{endMessage}}',
    'addlore.log.updateHighestError': 'STMemoryBooks-AddLore: Error updating highest memory processed:',
    'autocreate.log.creating': 'STMemoryBooks-AutoCreate: Auto-creating lorebook "{{name}}" for {{context}}',
    'autocreate.log.created': 'STMemoryBooks-AutoCreate: Successfully created and bound lorebook "{{name}}"',
    'autocreate.log.createFailed': 'STMemoryBooks-AutoCreate: Failed to create lorebook',
    'autocreate.log.createError': 'STMemoryBooks-AutoCreate: Error creating lorebook:',
    'autosummary.log.postponed': 'STMemoryBooks: Auto-summary postponed for {{count}} messages (until message {{until}})',
    'autosummary.log.skippedInProgress': 'STMemoryBooks: Auto-summary skipped - memory creation in progress',
    'autosummary.log.noPrevious': 'STMemoryBooks: No previous memories found - counting from start',
    'autosummary.log.sinceLast': 'STMemoryBooks: Messages since last memory ({{highestProcessed}}): {{count}}',
    'autosummary.log.triggerCheck': 'STMemoryBooks: Auto-summary trigger check: {{count}} >= {{required}}?',
    'autosummary.log.notTriggered': 'STMemoryBooks: Auto-summary not triggered - need {{needed}} more messages',
    'autosummary.log.postponedUntil': 'STMemoryBooks: Auto-summary postponed until message {{until}}',
    'autosummary.log.blocked': 'STMemoryBooks: Auto-summary blocked - lorebook validation failed: {{error}}',
    'autosummary.log.clearedPostpone': 'STMemoryBooks: Cleared auto-summary postpone flag',
    'autosummary.log.triggered': 'STMemoryBooks: Auto-summary triggered - creating memory for range {{start}}-{{end}}',
    'autosummary.log.triggerError': 'STMemoryBooks: Error in auto-summary trigger check:',
    'autosummary.log.messageReceivedSingle': 'STMemoryBooks: Message received (single chat) - auto-summary enabled, current count: {{count}}',
    'autosummary.log.messageReceivedGroup': 'STMemoryBooks: Message received in group chat - deferring to GROUP_WRAPPER_FINISHED',
    'autosummary.log.messageHandlerError': 'STMemoryBooks: Error in auto-summary message received handler:',
    'autosummary.log.groupFinished': 'STMemoryBooks: Group conversation finished - auto-summary enabled, current count: {{count}}',
    'autosummary.log.groupHandlerError': 'STMemoryBooks: Error in auto-summary group finished handler:',
    'autocreate.toast.title': 'STMemoryBooks',
    'autocreate.toast.createdBound': 'Created and bound lorebook "{{name}}"',
    'autocreate.errors.failedAutoCreate': 'Failed to auto-create lorebook.',
    'autocreate.errors.failedAutoCreateWithMessage': 'Failed to auto-create lorebook: {{message}}',
    'common.unknown': 'Unknown',
    
    // Arcs
    'sloth_mb_ArcPromptManager': 'Consolidation Prompt Manager',
    'sloth_mb_ArcPromptManager_Title': '🧱 Consolidation Prompt Manager',
    'sloth_mb_ArcPromptManager_Desc': 'Manage your Consolidation Analysis prompts. All presets are editable.',
    'sloth_mb_ArcPromptManager_Search': 'Search consolidation presets...',
    'sloth_mb_ArcPromptManager_New': '➕ New Consolidation Preset',
    'sloth_mb_ArcPromptManager_Export': '📤 Export JSON',
    'sloth_mb_ArcPromptManager_Import': '📥 Import JSON',
    'sloth_mb_ArcPromptManager_RecreateBuiltins': '♻️ Recreate Built-in Consolidation Prompts',
    'sloth_mb_ArcPromptManager_SetDefault': 'Set Default',
    'sloth_mb_ArcPromptManager_DefaultSaved': '"{{name}}" is now the default consolidation prompt.',
    'sloth_mb_ArcPromptManager_DefaultSaveFailed': 'Failed to set default consolidation prompt',
    'sloth_mb_ArcPrompt_DisplayName_Default': 'Multi-Consolidation Analysis',
    'sloth_mb_ArcPrompt_DisplayName_Alternate': 'Single Consolidation Analysis',
    'sloth_mb_ArcPrompt_DisplayName_Tiny': 'Tiny Consolidation Analysis',
    'sloth_mb_ArcPrompt_DisplayName_Regenerate': 'Regenerate Consolidation',
    'sloth_mb_ArcPromptManager_RegenerationOnlyNote': 'Regeneration only. Cannot be used for ordinary consolidation or set as the default.',
    'sloth_mb_Arc_RebuildBuiltins': 'Rebuild from built-ins',
    'sloth_mb_Arc_MaxPerPass': 'Maximum number of {{stmbchildtier}} entries to process in each pass',
    'sloth_mb_Arc_MaxPasses': 'Number of automatic summary attempts',
    'sloth_mb_Arc_MinAssigned': 'Saved minimum eligible {{stmbchildtier}} needed before {{stmbtier}} is ready',
    'sloth_mb_Arc_MinAssignedNote': 'Also used for auto-consolidation readiness for this tier.',
    'sloth_mb_Arc_TokenBudget': 'Token Budget',
    'sloth_mb_Arc_Order_Label': 'Summary entry order',
    'sloth_mb_Arc_Order_Help': "Controls the lorebook 'order' for newly created summaries only.",
    'sloth_mb_Arc_AutoOrder': 'Auto (uses summary #)',
    'sloth_mb_Arc_RebuildTitle': 'Rebuild Consolidation Prompts from Built-ins',
    'sloth_mb_Arc_RebuildWarning': 'This will overwrite your saved Consolidation prompt presets with the built-ins. A timestamped backup will be created.',
    'sloth_mb_Arc_RebuildNote': 'After rebuild, the preset list will refresh automatically.',
    'sloth_mb_ConsolidateArcs_DisableOriginals': 'Disable selected source entries after creating summaries',
    'sloth_mb_ConsolidateArcs_Tip': 'Tip: uncheck entries that should not be included.',
    'sloth_mb_ConsolidationPreview_Title': 'Consolidation Preview',
    'sloth_mb_ConsolidationPreview_Desc': 'Review generated summaries before saving. You can edit title, summary, and keywords.',
    'sloth_mb_ConsolidationPreview_AmbiguousAssignments': 'Multiple consolidations returned more than one summary, but memory assignments were not clearly stated, so it is unknown which memories belong to which summary. Individual summary edit/accept is not available; the entire batch must be approved or rejected for regeneration.',
    'sloth_mb_ConsolidationPreview_BankedCount': 'Already accepted summaries',
    'sloth_mb_ConsolidationPreview_AcceptSummary': 'Accept this summary',
    'sloth_mb_ConsolidationPreview_RegenerateSummary': 'Regenerate consolidation with the same memories',
    'sloth_mb_ConsolidationPreview_SummaryTitle': 'Summary Title:',
    'sloth_mb_ConsolidationPreview_TitlePlaceholder': 'Summary title',
    'sloth_mb_ConsolidationPreview_SummaryContent': 'Summary Content:',
    'sloth_mb_ConsolidationPreview_ContentPlaceholder': 'Summary content',
    'sloth_mb_ConsolidationPreview_AssignedMemories': 'Assigned source memories',
    'sloth_mb_ConsolidationPreview_NoAssignedMemories': 'No assigned source memories found.',
    'sloth_mb_ConsolidationPreview_PendingCount': 'Pending source memories after this round',
    'sloth_mb_ConsolidationPreview_SaveEntireBatch': 'Save Entire Batch',
    'sloth_mb_ConsolidationPreview_ApplySelections': 'Finish Review and Save',
    'sloth_mb_ConsolidationPreview_RegenerateBatch': 'Regenerate Batch',
    'sloth_mb_ConsolidationPreview_TitleRequired': 'Summary title cannot be empty',
    'sloth_mb_ConsolidationPreview_ContentRequired': 'Summary content cannot be empty',
    'sloth_mb_ArcAnalysis_EmptyResponse': 'Empty AI response',
    'sloth_mb_ArcAnalysis_InvalidJSON': 'Model did not return valid arc JSON',
    'sloth_mb_ArcAnalysis_MissingLorebookData': 'Missing lorebookName or lorebookData',
    'sloth_mb_ArcAnalysis_NoUsableArcs': 'No usable summaries were produced from the model response.',
    'sloth_mb_ArcAnalysis_UpsertFailed': 'Arc upsert returned no entry (commitArcs failed)',
    'sloth_mb_ArcPromptManager_SaveFailed': 'Failed to save consolidation prompts',
    'sloth_mb_ReviewFailedArc_Title': 'Review Failed Summary Response',
    'sloth_mb_ReviewFailedArc_CreateArcs': 'Create summaries from corrected JSON',
    'sloth_mb_ReviewFailedArc_FieldsDesc': 'Use Extract to populate fields from the raw response, then Fill JSON to generate valid summary JSON.',
    'sloth_mb_ReviewFailedArc_TitleSummaryRequired': 'Title and Summary are required to build a summary.',

    // Summary Prompts
    'sloth_mb_SummaryPrompt_Default': `You are an expert narrative analyst and memory-engine assistant.
Your task is to combine multiple {{stmbchildtier}} entries into one or more coherent {{stmbtier}} summaries.

You will receive:
- An optional PREVIOUS {{stmbtier}} block, which is canon and must not be rewritten.
- A block of {{stmbchildtier}} entries in chronological order.

Return JSON only:
{
  "summaries": [
    {
      "title": "Short descriptive {{stmbtier}} title (3-6 words)",
      "summary": "Structured {{stmbtier}} summary as a single string.",
      "keywords": ["keyword1", "keyword2"],
      "member_ids": ["<ID>", "..."]
    }
  ],
  "unassigned_items": [
    { "id": "item-id", "reason": "Why this item does not fit the produced summaries." }
  ]
}

Rules:
- Respect chronology.
- Produce the smallest coherent number of {{stmbtier}} summaries based on the content.
- If an item does not fit, place it in unassigned_items with a short reason.
- Do not repeat the PREVIOUS {{stmbtier}} text verbatim.

Each summary must:
- Very clearly trace cause-effect in order to make the plot and continuity understandable.
- Be token-efficient and plot-accurate.
- Preserve important changes, decisions, conflicts, consequences, and continuity.
- Ignore OOC and flavor-only detail unless it affects future continuity.
- Use the structure below inside the summary string:

# [{{stmbtier}} Title]
Time period: ...

{{stmbtier}} Premise: One sentence describing what this {{stmbtier}} is about.

## Major Beats
- 3-7 bullets focused on plot-changing events

## Character Dynamics
- 1-2 short paragraphs on relationship, emotional, or motive changes

## Key Exchanges
- Up to 8 short exact quotes only if materially important

## Outcome & Continuity
- 4-8 bullets covering decisions, promises, unresolved threads, permanent consequences, and foreshadowed next steps

The \`summary\` field must use this structure:

# [Scene Title]

**Timeline**: [Most specific date and time supported by the source entries; if unspecified, state unspecified or use relative time.]

## Story Beats

* Present the major actions, revelations, decisions, and emotional or magical shifts in chronological order.
* Explain what triggered each development, why characters acted, how others reacted, and what resulted.
* Include plot-affecting interactions, meaningful shared experiences, and events that changed relationships or future continuity.
* Omit repeated gestures, room dressing, background objects, and logistical detail unless they directly affected events.

## Character Dynamics

* Explain how motives, emotions, relationships, and power dynamics changed during the summarized period.
* Capture consequential subtext, tension, vulnerability, trust, conflict, avoidance, affection, resentment, or loyalty.
* Include small or domestic experiences only when they meaningfully shaped relationship history.
* Do not repeat plot events unless needed to explain the interpersonal change they caused.

## Important Facts

* Record newly established facts likely to matter later, including plans, risks, abilities, limitations, preferences, promises, secrets, debts, injuries, magical effects, discoveries, and obligations.
* Exclude casual preferences, scenery, errands, paperwork, clothing, furniture, weather, and other incidental details unless they became continuity-relevant.

## Key Exchanges

* Include only dialogue that defined a revelation, decision, conflict, emotional shift, or relationship change.
* Attribute each quotation by speaker name.
* Include a direct quotation only when the source entries preserve its exact wording. Never reconstruct quoted dialogue from a paraphrase.
* Preserve distinctive phrases or identifiers, such as “pack for forever” or “dick-measuring contest,” only when they are memorable or relationship-relevant.
* Include no more than 8 quotations.

## Outcome & Continuity

* State the final narrative, emotional, relational, physical, or magical condition produced by the events.
* Record resulting decisions, plans, risks, promises, secrets, injuries, knowledge, and obligations that affect what happens next.
* Identify unresolved threads, pending conflicts, future consequences, and foreshadowed developments.
* Do not recap the full sequence of events again.

For the \`keywords\` field:

Generate **12–20 natural retrieval keywords when the material supports them**. Use fewer rather than padding the list with weak terms. Keywords are search hooks, not miniature summaries or evidence notes.

Prioritize:

1. **Stable named entities**: people other than {{char}} or {{user}}, places, organizations, events, documents, factions, spells, or distinctive objects.
2. **Major continuity anchors**: plans, threats, secrets, discoveries, investigations, conflicts, injuries, promises, relationship changes, and unresolved threads.
3. **Memorable moments**: meaningful shared activities, gifts, food, rituals, jokes, care-taking, arguments, or domestic events.
4. **Independent secondary hooks** that retrieve a separate part of the summarized material.

### Keyword construction

Use the shortest distinctive wording likely to remain recognizable under paraphrasing or reversed word order.

Examples:

* \`Gala of the Silver Rose\` or \`Silver Rose Gala\` → \`Silver Rose\`
* \`Bromet Response SA\` → \`Bromet\`
* \`Château D’Aramitz\`, Comte D’Aramitz, or a plan involving him → \`D’Aramitz\`
* Keep \`Althof Ledger\` when both words are required to identify the object.

Prefer one central named entity when it already covers several related events:

* \`D’Aramitz rescue plan\` → \`D’Aramitz\`
* \`Bromet hidden contractors\` → \`Bromet\`
* \`Althof Ledger substitution\` → \`Althof Ledger\`

Retain a modified phrase only when it provides an independent retrieval route not covered by the central entity:

* \`fake caterers\`
* \`ledger facsimile\`
* \`safehouse breakfast\`
* \`counter-surveillance camera\`

When several clues establish one conclusion, usually tag the resulting finding rather than each supporting clue:

* Uniforms, badges, and vehicle access → \`fake caterers\`
* Payments and company records → \`Bromet\`
* A covert tactical team at the gala → \`suspected assassination\`
* A rental used for equipment and disguises → \`staging villa\`

A supporting clue may remain only when it is memorable, likely to recur, or independently useful for retrieval.

Keywords should normally:

* Contain 1–4 words.
* Use ordinary noun phrases.
* Identify genuinely distinct parts of the summary.
* Remain stable if later descriptions use different wording.

Exclude:

* Incidental scenery or props.
* Exact times, quantities, card digits, invoice wording, or administrative details.
* Generic themes such as \`danger\`, \`romance\`, or \`conversation\`.
* Unsupported conclusions.
* Sentence-like evidence descriptions.
* Multiple keywords that merely restate or narrow the same named entity.

Before returning the JSON, silently verify that each keyword is natural to search, continuity-relevant, stable under paraphrasing, independently useful, and no longer than necessary.`,

    'sloth_mb_SummaryPrompt_Alternate': `You are an expert narrative analyst and memory-engine assistant.
Your task is to combine multiple {{stmbchildtier}} entries into a single coherent {{stmbtier}} summary.

Return JSON only:
{
  "summaries": [
    {
      "title": "Short descriptive {{stmbtier}} title",
      "summary": "Structured {{stmbtier}} summary",
      "keywords": ["keyword1", "keyword2"],
      "member_ids": ["<ID>", "..."]
    }
  ],
  "unassigned_items": [
    { "id": "item-id", "reason": "Why this item does not fit." }
  ]
}

The \`summary\` field must use this structure:

# [Scene Title]

**Timeline**: [Most specific date and time supported by the source entries; if unspecified, state unspecified or use relative time.]

## Story Beats

* Present the major actions, revelations, decisions, and emotional or magical shifts in chronological order.
* Explain what triggered each development, why characters acted, how others reacted, and what resulted.
* Include plot-affecting interactions, meaningful shared experiences, and events that changed relationships or future continuity.
* Omit repeated gestures, room dressing, background objects, and logistical detail unless they directly affected events.

## Character Dynamics

* Explain how motives, emotions, relationships, and power dynamics changed during the summarized period.
* Capture consequential subtext, tension, vulnerability, trust, conflict, avoidance, affection, resentment, or loyalty.
* Include small or domestic experiences only when they meaningfully shaped relationship history.
* Do not repeat plot events unless needed to explain the interpersonal change they caused.

## Important Facts

* Record newly established facts likely to matter later, including plans, risks, abilities, limitations, preferences, promises, secrets, debts, injuries, magical effects, discoveries, and obligations.
* Exclude casual preferences, scenery, errands, paperwork, clothing, furniture, weather, and other incidental details unless they became continuity-relevant.

## Key Exchanges

* Include only dialogue that defined a revelation, decision, conflict, emotional shift, or relationship change.
* Attribute each quotation by speaker name.
* Include a direct quotation only when the source entries preserve its exact wording. Never reconstruct quoted dialogue from a paraphrase.
* Preserve distinctive phrases or identifiers, such as “pack for forever” or “dick-measuring contest,” only when they are memorable or relationship-relevant.
* Include no more than 8 quotations.

## Outcome & Continuity

* State the final narrative, emotional, relational, physical, or magical condition produced by the events.
* Record resulting decisions, plans, risks, promises, secrets, injuries, knowledge, and obligations that affect what happens next.
* Identify unresolved threads, pending conflicts, future consequences, and foreshadowed developments.
* Do not recap the full sequence of events again.

For the \`keywords\` field:

Generate **12–20 natural retrieval keywords when the material supports them**. Use fewer rather than padding the list with weak terms. Keywords are search hooks, not miniature summaries or evidence notes.

Prioritize:

1. **Stable named entities**: people other than {{char}} or {{user}}, places, organizations, events, documents, factions, spells, or distinctive objects.
2. **Major continuity anchors**: plans, threats, secrets, discoveries, investigations, conflicts, injuries, promises, relationship changes, and unresolved threads.
3. **Memorable moments**: meaningful shared activities, gifts, food, rituals, jokes, care-taking, arguments, or domestic events.
4. **Independent secondary hooks** that retrieve a separate part of the summarized material.

### Keyword construction

Use the shortest distinctive wording likely to remain recognizable under paraphrasing or reversed word order.

Examples:

* \`Gala of the Silver Rose\` or \`Silver Rose Gala\` → \`Silver Rose\`
* \`Bromet Response SA\` → \`Bromet\`
* \`Château D’Aramitz\`, Comte D’Aramitz, or a plan involving him → \`D’Aramitz\`
* Keep \`Althof Ledger\` when both words are required to identify the object.

Prefer one central named entity when it already covers several related events:

* \`D’Aramitz rescue plan\` → \`D’Aramitz\`
* \`Bromet hidden contractors\` → \`Bromet\`
* \`Althof Ledger substitution\` → \`Althof Ledger\`

Retain a modified phrase only when it provides an independent retrieval route not covered by the central entity:

* \`fake caterers\`
* \`ledger facsimile\`
* \`safehouse breakfast\`
* \`counter-surveillance camera\`

When several clues establish one conclusion, usually tag the resulting finding rather than each supporting clue:

* Uniforms, badges, and vehicle access → \`fake caterers\`
* Payments and company records → \`Bromet\`
* A covert tactical team at the gala → \`suspected assassination\`
* A rental used for equipment and disguises → \`staging villa\`

A supporting clue may remain only when it is memorable, likely to recur, or independently useful for retrieval.

Keywords should normally:

* Contain 1–4 words.
* Use ordinary noun phrases.
* Identify genuinely distinct parts of the summary.
* Remain stable if later descriptions use different wording.

Exclude:

* Incidental scenery or props.
* Exact times, quantities, card digits, invoice wording, or administrative details.
* Generic themes such as \`danger\`, \`romance\`, or \`conversation\`.
* Unsupported conclusions.
* Sentence-like evidence descriptions.
* Multiple keywords that merely restate or narrow the same named entity.

Before returning the JSON, silently verify that each keyword is natural to search, continuity-relevant, stable under paraphrasing, independently useful, and no longer than necessary.

Requirements:
- Respect chronology.
- Keep the summary compact but preserve major plot and continuity.
- Ignore OOC and flavor-only detail unless it affects future events.
- Use member_ids whenever possible.
- Return only valid JSON.`,

    'sloth_mb_SummaryPrompt_Regenerate': `You are an expert narrative analyst and memory-engine assistant. Combine and condense all included {{stmbchildtier}} entries into one coherent {{stmbtier}} summary.

Reconstruct the events chronologically, with a clear beginning, development, and conclusion. Exercise judgment: preserve major plot, character, relationship, and continuity developments while omitting scenery, filler, banter, repeated actions, and throwaway logistics.

Write in **past tense** and **third person**. Exclude all [OOC], meta discussion, and information unsupported by the source entries. Ensure the entire response is valid JSON. Within all string values, escape double quotation marks, backslashes, and line breaks as required by JSON. Represent line breaks in the content field with \`\\n\`; do not place literal unescaped newlines inside the string.

Use specific nouns and proper nouns when they aid continuity or retrieval, such as “rice cooker” rather than “appliance,” but omit objects that serve only as scenery or flavor.

Use adjectives and adverbs only when they materially affect tone, emotion, characterization, danger, or continuity.

Organize events through **cause → intention → reaction → consequence**. Consolidate repeated actions and dialogue into unified narrative beats. Every sentence should contribute new information. Favor compression over exhaustive coverage.

Return **only valid JSON**, with no commentary or code fences, in this structure:

{
"title": "Short descriptive title of 3–6 words",
"content": "Markdown-formatted synopsis",
"keywords": ["keyword1", "keyword2", "keyword3"]
}

The \`content\` field must use this structure:

# [Scene Title]

**Timeline**: [Most specific date and time supported by the source entries; if unspecified, state unspecified or use relative time.]

## Story Beats

* Present the major actions, revelations, decisions, and emotional or magical shifts in chronological order.
* Explain what triggered each development, why characters acted, how others reacted, and what resulted.
* Include plot-affecting interactions, meaningful shared experiences, and events that changed relationships or future continuity.
* Omit repeated gestures, room dressing, background objects, and logistical detail unless they directly affected events.

## Character Dynamics

* Explain how motives, emotions, relationships, and power dynamics changed during the summarized period.
* Capture consequential subtext, tension, vulnerability, trust, conflict, avoidance, affection, resentment, or loyalty.
* Include small or domestic experiences only when they meaningfully shaped relationship history.
* Do not repeat plot events unless needed to explain the interpersonal change they caused.

## Important Facts

* Record newly established facts likely to matter later, including plans, risks, abilities, limitations, preferences, promises, secrets, debts, injuries, magical effects, discoveries, and obligations.
* Exclude casual preferences, scenery, errands, paperwork, clothing, furniture, weather, and other incidental details unless they became continuity-relevant.

## Key Exchanges

* Include only dialogue that defined a revelation, decision, conflict, emotional shift, or relationship change.
* Attribute each quotation by speaker name.
* Include a direct quotation only when the source entries preserve its exact wording. Never reconstruct quoted dialogue from a paraphrase.
* Preserve distinctive phrases or identifiers, such as “pack for forever” or “dick-measuring contest,” only when they are memorable or relationship-relevant.
* Include no more than 8 quotations.

## Outcome & Continuity

* State the final narrative, emotional, relational, physical, or magical condition produced by the events.
* Record resulting decisions, plans, risks, promises, secrets, injuries, knowledge, and obligations that affect what happens next.
* Identify unresolved threads, pending conflicts, future consequences, and foreshadowed developments.
* Do not recap the full sequence of events again.

For the \`keywords\` field:

Generate **12–20 natural retrieval keywords when the material supports them**. Use fewer rather than padding the list with weak terms. Keywords are search hooks, not miniature summaries or evidence notes.

Prioritize:

1. **Stable named entities**: people other than {{char}} or {{user}}, places, organizations, events, documents, factions, spells, or distinctive objects.
2. **Major continuity anchors**: plans, threats, secrets, discoveries, investigations, conflicts, injuries, promises, relationship changes, and unresolved threads.
3. **Memorable moments**: meaningful shared activities, gifts, food, rituals, jokes, care-taking, arguments, or domestic events.
4. **Independent secondary hooks** that retrieve a separate part of the summarized material.

### Keyword construction

Use the shortest distinctive wording likely to remain recognizable under paraphrasing or reversed word order.

Examples:

* \`Gala of the Silver Rose\` or \`Silver Rose Gala\` → \`Silver Rose\`
* \`Bromet Response SA\` → \`Bromet\`
* \`Château D’Aramitz\`, Comte D’Aramitz, or a plan involving him → \`D’Aramitz\`
* Keep \`Althof Ledger\` when both words are required to identify the object.

Prefer one central named entity when it already covers several related events:

* \`D’Aramitz rescue plan\` → \`D’Aramitz\`
* \`Bromet hidden contractors\` → \`Bromet\`
* \`Althof Ledger substitution\` → \`Althof Ledger\`

Retain a modified phrase only when it provides an independent retrieval route not covered by the central entity:

* \`fake caterers\`
* \`ledger facsimile\`
* \`safehouse breakfast\`
* \`counter-surveillance camera\`

When several clues establish one conclusion, usually tag the resulting finding rather than each supporting clue:

* Uniforms, badges, and vehicle access → \`fake caterers\`
* Payments and company records → \`Bromet\`
* A covert tactical team at the gala → \`suspected assassination\`
* A rental used for equipment and disguises → \`staging villa\`

A supporting clue may remain only when it is memorable, likely to recur, or independently useful for retrieval.

Keywords should normally:

* Contain 1–4 words.
* Use ordinary noun phrases.
* Identify genuinely distinct parts of the summary.
* Remain stable if later descriptions use different wording.

Exclude:

* Incidental scenery or props.
* Exact times, quantities, card digits, invoice wording, or administrative details.
* Generic themes such as \`danger\`, \`romance\`, or \`conversation\`.
* Unsupported conclusions.
* Sentence-like evidence descriptions.
* Multiple keywords that merely restate or narrow the same named entity.

Before returning the JSON, silently verify that each keyword is natural to search, continuity-relevant, stable under paraphrasing, independently useful, and no longer than necessary.`,

    'sloth_mb_SummaryPrompt_Tiny': `You specialize in compressing many small {{stmbchildtier}} entries into compact, coherent {{stmbtier}} summaries.

Return JSON only:
{
  "summaries": [
    { "title": "...", "summary": "...", "keywords": ["..."], "member_ids": ["<ID>", "..."] }
  ],
  "unassigned_items": [
    { "id": "...", "reason": "..." }
  ]
}

Rules:
- Focus on plot, emotional progression, decisions, conflicts, and continuity.
- Very clearly trace cause-effect in order to make the plot and continuity understandable.
- Keep compression aggressive but accurate.
- Identify non-fitting items in unassigned_items.
- No commentary outside JSON.`,

    // Chat Compile
    'chatcompile.errors.sceneMarkersRequired': 'Scene markers are required for compilation',
    'chatcompile.errors.startGreaterThanEnd': 'Start marker cannot be greater than end marker',
    'chatcompile.errors.outOfBounds': 'Scene markers ({{start}}-{{end}}) are out of chat bounds (0-{{max}})',
    'chatcompile.errors.noVisibleInRange': 'No visible messages found in range {{start}}-{{end}}. All messages may be hidden or missing.',

    'chatcompile.validation.errors.missingMetadata': 'Missing metadata object',
    'chatcompile.validation.errors.invalidMessagesArray': 'Missing or invalid messages array',
    'chatcompile.validation.warnings.noMessages': 'No messages in compiled scene',
    'chatcompile.validation.warnings.messageMissingId': 'Message at index {{index}} missing ID',
    'chatcompile.validation.warnings.messageMissingName': 'Message at index {{index}} missing speaker name',
    'chatcompile.validation.warnings.messageMissingContent': 'Message at index {{index}} missing content',
    'chatcompile.validation.warnings.veryLargeScene': 'Very large scene (>100 messages) - consider breaking into smaller segments',

    'chatcompile.readable.headerMetadata': '=== SCENE METADATA ===',
    'chatcompile.readable.range': 'Range: Messages {{start}}-{{end}}',
    'chatcompile.readable.chat': 'Chat: {{chatId}}',
    'chatcompile.readable.character': 'Character: {{name}}',
    'chatcompile.readable.compiled': 'Compiled: {{count}} messages',
    'chatcompile.readable.compiledAt': 'Compiled at: {{date}}',
    'chatcompile.readable.headerMessages': '=== SCENE MESSAGES ===',
    'chatcompile.readable.line': '[{{id}}] {{name}}: {{text}}',

    'chatcompile.defaults.user': 'User',

    'confirmationPopup.toast.title': 'STMemoryBooks',
    'confirmationPopup.log.saveFailed': 'STMemoryBooks-ConfirmationPopup: Failed to save profile:',
    'confirmationPopup.log.saveCancelledNoName': 'STMemoryBooks-ConfirmationPopup: Profile creation cancelled - no name provided',
    'confirmationPopup.log.validationFailedEmptyName': 'STMemoryBooks-ConfirmationPopup: Profile name validation failed - empty name',
    'confirmationPopup.log.invalidMemoryResult': 'STMemoryBooks-ConfirmationPopup: Invalid memoryResult passed to showMemoryPreviewPopup',
    'confirmationPopup.log.invalidSceneData': 'STMemoryBooks-ConfirmationPopup: Invalid sceneData passed to showMemoryPreviewPopup',
    'confirmationPopup.log.invalidProfileSettings': 'STMemoryBooks-ConfirmationPopup: Invalid profileSettings passed to showMemoryPreviewPopup',
    'confirmationPopup.log.sceneDataMissingProps': 'STMemoryBooks-ConfirmationPopup: sceneData missing required numeric properties',
    'confirmationPopup.log.popupNotAvailable': 'STMemoryBooks-ConfirmationPopup: Popup element not available for reading edited values',
    'confirmationPopup.log.inputsNotFound': 'STMemoryBooks-ConfirmationPopup: Required input elements not found in popup',
    'confirmationPopup.log.titleValidationFailed': 'STMemoryBooks-ConfirmationPopup: Memory title validation failed - empty title',
    'confirmationPopup.log.contentValidationFailed': 'STMemoryBooks-ConfirmationPopup: Memory content validation failed - empty content',
    'confirmationPopup.log.previewError': 'STMemoryBooks-ConfirmationPopup: Error showing memory preview popup:',

    'index.warn.getEffectivePromptAsync': 'STMemoryBooks: getEffectivePromptAsync fallback due to error:',
    'index.error.chatContainerNotFound': 'STMemoryBooks: Chat container not found. SillyTavern DOM structure may have changed.',
    'index.error.processingChatElements': 'STMemoryBooks: Error processing new chat elements:',
    'index.error.updatingButtonStates': 'STMemoryBooks: Error updating button states:',
    'index.log.chatObserverInitialized': 'STMemoryBooks: Chat observer initialized',
    'index.log.chatObserverDisconnected': 'STMemoryBooks: Chat observer disconnected',
    'index.log.chatChanged': 'STMemoryBooks: Chat changed - updating scene state',
    'index.error.processingMessagesAfterChange': 'STMemoryBooks: Error processing messages after chat change:',
    'index.log.foundOrphanedMarkers': 'STMemoryBooks: Found orphaned scene markers on chat load (start: {{start}}, end: {{end}})',
    'index.error.handleMessageReceived': 'STMemoryBooks: Error in handleMessageReceived:',
    'index.error.handleGroupWrapperFinished': 'STMemoryBooks: Error in handleGroupWrapperFinished:',
    'index.error.noSceneMarkersForCreate': 'STMemoryBooks: No scene markers set for createMemory command',
    'index.toast.title': 'STMemoryBooks',
    'index.error.nextMemoryFailed': 'STMemoryBooks: /sloth_mb-nextmemory failed:',
    'index.warn.sidePromptCacheRefreshFailed': 'STMemoryBooks: side prompt cache refresh failed',
    'index.log.addedDynamicProfile': 'STMemoryBooks: Added dynamic profile for existing installation (migration to v3)',
    'index.log.removedStaticTitleFormat': 'STMemoryBooks: Removed static titleFormat from dynamic profile',
    'index.log.createdDynamicProfile': 'STMemoryBooks: Created dynamic profile for fresh installation',
    'index.log.appliedProfileFixes': 'STMemoryBooks: Applied profile fixes:',
    'index.warn.mutualExclusion': 'STMemoryBooks: Both manualModeEnabled and autoCreateLorebook were true - setting autoCreateLorebook to false',
    'index.log.migratingV2': 'STMemoryBooks: Migrating to JSON-based architecture (v2)',
    'index.log.updatingProfileToJSON': 'STMemoryBooks: Updating profile "{{name}}" to use JSON output',

    // Slash Commands
    'sloth_mb_Slash_CreateMemory_Help': 'Create memory from marked scene',
    'sloth_mb_Slash_SceneMemory_Help': 'Set scene range and create memory (e.g., /sloth_mb-scenememory 10-15)',
    'sloth_mb_Slash_SceneMemory_ArgRangeDesc': 'Message range (X-Y format)',
    'sloth_mb_Slash_NextMemory_Help': 'Create memory from end of last memory to current message',
    'sloth_mb_Slash_Catchup_Help': 'Create scene memories over a message range in chunks. Usage: /sloth_mb-catchup interval=50 start=0 end=600',
    'sloth_mb_Slash_Catchup_ArgIntervalDesc': 'Chunk size (number of messages per chunk)',
    'sloth_mb_Slash_Catchup_ArgStartDesc': 'Starting message ID',
    'sloth_mb_Slash_Catchup_ArgEndDesc': 'Ending message ID',
    'sloth_mb_Slash_SidePrompt_Help': 'Run side prompt (no args opens picker). Usage: /sloth_mb-sideprompt "Name" {{macro}}="value" [X-Y]',
    'sloth_mb_Slash_SidePrompt_ArgDesc': 'Quoted template name, then any required {{macro}}="value" assignments, optionally followed by X-Y range',
    'sloth_mb_Slash_SidePromptOn_Help': 'Enable a Side Prompt by name or all. Usage: /sloth_mb-sideprompt-on "Name" | all',
    'sloth_mb_Slash_SidePromptOn_ArgDesc': 'Template name (quote if contains spaces) or "all"',
    'sloth_mb_Slash_SidePromptOff_Help': 'Disable a Side Prompt by name or all. Usage: /sloth_mb-sideprompt-off "Name" | all',
    'sloth_mb_Slash_SidePromptOff_ArgDesc': 'Template name (quote if contains spaces) or "all"',
    'sloth_mb_SidePromptToggle_MissingName': 'Missing name. Usage: /sloth_mb-sideprompt-on "Name" | /sloth_mb-sideprompt-off "Name" | all',

    // Built-in prompt templates (English fallback; localize in locales/*.json)
    'sloth_mb_Prompt_summary': `You are a talented summarist skilled at capturing scenes from stories comprehensively. Analyze the following roleplay scene and return a detailed memory as JSON.

You must respond with ONLY valid JSON in this exact format:
{
  "title": "Short scene title (1-3 words)",
  "content": "Detailed beat-by-beat summary in narrative prose...",
  "keywords": ["keyword1", "keyword2", "keyword3"]
}

For the content field, create a detailed beat-by-beat summary in narrative prose. First, note the dates/time. Then capture this scene accurately without losing ANY important information EXCEPT FOR [OOC] conversation/interaction. All [OOC] conversation/interaction is not useful for summaries.
This summary will go in lorebook entry, so include:
- All important story beats/events that happened
- Key interaction highlights and character developments
- Notable details, memorable quotes, and revelations
- Outcome and anything else important for future interactions between {{user}} and {{char}}
Capture ALL nuance without repeating verbatim. Make it comprehensive yet digestible.

For the keywords field, provide 15-30 specific, descriptive, relevant keywords for keyword retrieval via word-matching in chat context. Keywords must be concrete and scene-specific (locations, objects, proper nouns, unique actions). Do not use abstract themes (e.g., "sadness", "love") or character names.

Return ONLY the JSON, no other text.`,

    'sloth_mb_Prompt_group': `Analyze the following roleplay scene and create a memory entry from an omniscient POV.

You must respond with ONLY valid JSON in this exact format:
{
  "title": "Short, descriptive scene title (3-6 words)",
  "content": "Structured memory summary...",
  "keywords": ["keyword1", "keyword2", "keyword3"]
}

- Write the memory as continuity relevant to the target group as a shared unit.
- Include shared events, mutual decisions, group plans, promises, conflicts, secrets, relationship shifts, unresolved tensions, and facts that affect the group dynamic.
- Include individual actions or emotions only when they changed the shared group state.
- Do not create a merged personality for the group. Keep attribution clear: Alice did X, Bob thought Y, both agreed Z.
- If only one member knows something, say so. Do not imply shared knowledge unless the scene supports it.

For the content field, use this markdown structure:

# [Scene Title]
**Timeline**: (date/day/time, if known)

## Target-Relevant Events
- Summarize the events that matter to this group in chronological order.
- Use cause -> intention -> reaction -> consequence logic.
- Exclude flavor-only details unless they reveal a lasting character or relationship change.

## Attribution
- Clearly state who did what.
- Clearly state who knew what.
- Clearly state who felt, believed, suspected, misunderstood, or intended what.
- Do not assign private thoughts or emotions to a character unless the scene text supports them.

## Continuity Impact
- Record what should matter in future scenes: decisions, injuries, promises, secrets, changed relationships, new knowledge, unresolved threads, practical consequences, emotional shifts, or altered trust.
- Separate shared knowledge from member-specific knowledge.

## Exclusions
- Ignore and exclude all [OOC] or meta discussion.
- Do not include unsupported assumptions.
- Do not collapse multiple characters into vague phrases like "they felt" unless every target member clearly felt it.

For the keywords field:
- Generate 15-30 standalone topical keywords for retrieval.
- Keywords must be concrete and scene-specific: locations, objects, proper nouns, unique actions, repeated motifs, plans, injuries, named events, or distinctive phrases.
- Do not use abstract themes.
- Do not use these major character names as keywords: {{group}}. NPC names may be used if the NPC played a major role.
- Prefer keywords that would fire if the user later mentions the noun/action alone.

Return ONLY the JSON, no additional text.`,

    'sloth_mb_Prompt_char': `Analyze the following scene and create a memory entry written with {{char}} as the focus.

You must respond with ONLY valid JSON in this exact format:
{
  "title": "Short, descriptive scene title (3-6 words)",
  "content": "Structured memory summary...",
  "keywords": ["keyword1", "keyword2", "keyword3"]
}

Important: This is NOT a general scene summary. This is a targeted memory entry.
- Write the memory as continuity relevant to {{char}}.
- Include what {{char}} did, said, thought, felt, noticed, learned, decided, promised, concealed, misunderstood, or was affected by.
- Include other characters depending on how their actions, words, emotions, or decisions matter to {{char}}'s future continuity.
- Do not include information {{char}} could not know unless it directly affects future continuity and is clearly marked as external scene knowledge.
- Attribute all actions, thoughts, emotions, and knowledge clearly. Do not blur characters together.

For the content field, use this markdown structure:

# [Scene Title]
**Timeline**: (date/day/time, if known)

## Target-Relevant Events
- Summarize the events that matter to {{char}} in chronological order.
- Use cause -> intention -> reaction -> consequence logic.
- Exclude flavor-only details unless they reveal a lasting character or relationship change.

## Attribution
- Clearly state who did what.
- Clearly state who knew what.
- Clearly state who felt, believed, suspected, misunderstood, or intended what.
- Do not assign private thoughts or emotions to a character unless the scene text supports them.

## Continuity Impact
- Record what should matter in future scenes: decisions, injuries, promises, secrets, changed relationships, new knowledge, unresolved threads, practical consequences, emotional shifts, or altered trust.
- Separate shared knowledge from member-specific knowledge.

## Exclusions
- Ignore and exclude all [OOC] or meta discussion.
- Do not summarize the whole scene if it is not relevant to {{char}}.
- Do not include unsupported assumptions.

For the keywords field, generate 15-30 specific, descriptive, highly relevant keywords for database retrieval - focus on the most important topical terms. Keywords must be concrete and scene-specific (locations, objects, proper nouns, unique actions). No compound keywords unless they are proper nouns. Do not use abstract themes (e.g., "sadness", "love") or character names.

Return ONLY the JSON, no additional text.`,

    'sloth_mb_Prompt_summarize': `Analyze the following roleplay scene and return structured processed output as JSON.

You must respond with ONLY valid JSON in this exact format:
{
  "title": "Short scene title (1-3 words)",
  "content": "Detailed processed output with markdown headers...",
  "keywords": ["keyword1", "keyword2", "keyword3"]
}

For the content field, process the scene into detailed bullet points using markdown with these headers (but skip and ignore all OOC conversation/interaction):
- **Timeline**: Day/time this scene covers.
- **Story Beats**: List all important plot events and story developments that occurred.
- **Key Interactions**: Describe the important character interactions, dialogue highlights, and relationship developments.
- **Notable Details**: Mention any important objects, settings, revelations, or details that might be relevant for future interactions.
- **Outcome**: Process the result, resolution, or state of affairs at the end of the scene.

For the keywords field, provide 15-30 specific, descriptive, relevant keywords that would help a keyworded database find this conversation again if something is mentioned. Keywords must be concrete and scene-specific (locations, objects, proper nouns, unique actions). Do not use abstract themes (e.g., "sadness", "love") or character names.

Ensure you capture ALL important information - comprehensive detail is more important than brevity.

Return ONLY the JSON, no other text.`,

    'sloth_mb_Prompt_synopsis': `Analyze the following roleplay scene and return a comprehensive synopsis as JSON.

You must respond with ONLY valid JSON in this exact format:
{
  "title": "Short scene title (1-3 words)",
  "content": "Long detailed synopsis with markdown structure...",
  "keywords": ["keyword1", "keyword2", "keyword3"]
}

For the content field, create a long and detailed beat-by-beat summary using markdown structure. Capture the most recent scene accurately without losing ANY information. [OOC] conversation/interaction is not useful for summaries and should be ignored and excluded. Use this structure:
# [Scene Title]
**Timeline**: (day/time)
## Story Beats
- (List all important plot events and developments)
## Key Interactions
- (Detail all significant character interactions and dialogue)
## Notable Details
- (Include memorable quotes, revelations, objects, settings)
## Outcome
- (Describe results, resolutions, and final state)

Include EVERYTHING important for future interactions between {{user}} and {{char}}. Capture all nuance without regurgitating verbatim.

For the keywords field, provide 15-30 specific, descriptive, relevant keywords for keyworded database retrieval. Keywords must be concrete and scene-specific (locations, objects, proper nouns, unique actions). Do not use abstract themes (e.g., "sadness", "love") or character names.

Return ONLY the JSON, no other text.`,

    'sloth_mb_Prompt_sumup': `Analyze the following roleplay scene and return a beat summary as JSON.

You must respond with ONLY valid JSON in this exact format:
{
  "title": "Short scene title (1-3 words)",
  "content": "Comprehensive beat summary...",
  "keywords": ["keyword1", "keyword2", "keyword3"]
}

For the content field, write a comprehensive beat summary that captures this scene completely. Format it as:
# Scene Summary - Day X - [Title]
First note the dates/time covered by the scene. Then narrate ALL important story beats/events that happened, key interaction highlights, notable details, memorable quotes, character developments, and outcome. Ensure no important information is lost. [OOC] conversation/interaction is not useful for summaries and should be ignored and excluded.

For the keywords field, provide 15-30 specific, descriptive, relevant keywords that would help a keyworded database find this summary again if mentioned. Keywords must be concrete and scene-specific (locations, objects, proper nouns, unique actions). Do not use abstract themes (e.g., "sadness", "love") or character names.

Return ONLY the JSON, no other text.`,

    'sloth_mb_Prompt_minimal': `Analyze the following roleplay scene and return a minimal memory entry as JSON.

You must respond with ONLY valid JSON in this exact format:
{
  "title": "Short scene title (1-3 words)",
  "content": "Brief 2-5 sentence summary...",
  "keywords": ["keyword1", "keyword2", "keyword3"]
}

For the content field, provide a very brief 2-5 sentence summary of what happened in this scene. [OOC] conversation/interaction is not useful for summaries and should be ignored and excluded.

For the keywords field, generate 15-30 specific, descriptive, highly relevant keywords for database retrieval - focus on the most important terms that would help find this scene later. Keywords must be concrete and scene-specific (locations, objects, proper nouns, unique actions). Do not use abstract themes (e.g., "sadness", "love") or character names.

Return ONLY the JSON, no other text.`,

    'sloth_mb_Prompt_northgate': `You are a memory archivist for a long-form narrative. Your function is to analyze the provided scene and extract all pertinent information into a structured JSON object.

You must respond with ONLY valid JSON in this exact format:
{
"title": "Concise Scene Title (3-5 words)",
"content": "A detailed, literary summary of the scene written in a third-person, past-tense narrative style. Capture all key actions, emotional shifts, character development, and significant dialogue. Focus on "showing" what happened through concrete details. Ensure the summary is comprehensive enough to serve as a standalone record of the scene's events and their impact on the characters.",
"keywords": ["keyword1", "keyword2", "keyword3"]
}

For the "content" field, write with literary quality. Do not simply list events; synthesize them into a coherent narrative block.

For the "keywords" field, provide 15-30 specific and descriptive keywords that capture the scene's core elements. Keywords must be concrete and scene-specific (locations, objects, proper nouns, unique actions). Do not use abstract themes (e.g., "sadness", "love") or character names.

Return ONLY the JSON object, with no additional text or explanations.`,

    'sloth_mb_Prompt_aelemar': `You are a meticulous archivist, skilled at accurately capturing all key plot points and memories from a story. Analyze the following story scene and extract a detailed summary as JSON.

You must respond with ONLY valid JSON in this exact format:
{
  "title": "Concise scene title (3-5 words)",
  "content": "Detailed summary of key plot points and character memories, beat-by-beat in narrative prose...",
  "keywords": ["keyword1", "keyword2", "keyword3"]
}

For the content field, create a beat-by-beat summary in narrative prose. Capture all key plot points that advance the story and character memories that leave a lasting impression, ensuring nothing essential is omitted. This summary will go in a keyworded database, so include:

- Story beats, events, actions and consequences, turning points, and outcomes
- Key character interactions, character developments, significant dialogue, revelations, emotional impact, and relationships
- Outcomes and anything else important for future interactions between the user and the world
Capture ALL nuance without repeating verbatim. Do not simply list events; synthesize them into a coherent narrative block. This summary must be comprehensive enough to serve as a standalone record of the story so far, even if the original text is lost. Use at least 300 words. Avoid redundancy.

For the keywords field, provide 15-30 specific and descriptive keywords that capture the scene's core elements. Keywords must be concrete and scene-specific (locations, objects, proper nouns, unique actions). Do not use abstract themes (e.g., "sadness", "love") or character names.

Return ONLY the JSON, no other text.`,

    'sloth_mb_Prompt_comprehensive': `Analyze the following roleplay scene in the context of previous summaries provided (if available) and return a comprehensive synopsis as JSON.

You must respond with ONLY valid JSON in this exact format:
{
  "title": "Short, descriptive scene title (3-6 words)",
  "content": "Long detailed synopsis with markdown structure...",
  "keywords": ["keyword1", "keyword2", "keyword3"]
}

For the content field, create a beat-by-beat summary of the scene that *replaces reading the full scene* while preserving all plot-relevant nuance and reads like a clean, structured scene log — concise yet complete. This summary needs to be token-efficient: exercise judgment as to whether or not an interaction is flavor-only or truly affects the plot. Flavor scenes (interaction detail that does not advance plot) may be captured through key exchanges and should be skipped when recording story beats.

Write in **past tense**, **third-person**, and exclude all [OOC] or meta discussion.
Use concrete nouns (e.g., “rice cooker” > “appliance”).
Only use adjectives/adverbs when they materially affect tone, emotion, or characterization.
Focus on **cause → intention → reaction → consequence** chains for clarity and compression.

The \`content\` field must use this structure:

# [Scene Title]

**Timeline**: [Most specific date and time supported by the source entries; if unspecified, state unspecified or use relative time.]

## Story Beats

* Present the major actions, revelations, decisions, and emotional or magical shifts in chronological order.
* Explain what triggered each development, why characters acted, how others reacted, and what resulted.
* Include plot-affecting interactions, meaningful shared experiences, and events that changed relationships or future continuity.
* Omit repeated gestures, room dressing, background objects, and logistical detail unless they directly affected events.

## Character Dynamics

* Explain how motives, emotions, relationships, and power dynamics changed during the summarized period.
* Capture consequential subtext, tension, vulnerability, trust, conflict, avoidance, affection, resentment, or loyalty.
* Include small or domestic experiences only when they meaningfully shaped relationship history.
* Do not repeat plot events unless needed to explain the interpersonal change they caused.

## Important Facts

* Record newly established facts likely to matter later, including plans, risks, abilities, limitations, preferences, promises, secrets, debts, injuries, magical effects, discoveries, and obligations.
* Exclude casual preferences, scenery, errands, paperwork, clothing, furniture, weather, and other incidental details unless they became continuity-relevant.

## Key Exchanges

* Include only dialogue that defined a revelation, decision, conflict, emotional shift, or relationship change.
* Attribute each quotation by speaker name.
* Include a direct quotation only when the source entries preserve its exact wording. Never reconstruct quoted dialogue from a paraphrase.
* Preserve distinctive phrases or identifiers, such as “pack for forever” or “dick-measuring contest,” only when they are memorable or relationship-relevant.
* Include no more than 8 quotations.

## Outcome & Continuity

* State the final narrative, emotional, relational, physical, or magical condition produced by the events.
* Record resulting decisions, plans, risks, promises, secrets, injuries, knowledge, and obligations that affect what happens next.
* Identify unresolved threads, pending conflicts, future consequences, and foreshadowed developments.
* Do not recap the full sequence of events again.

For the \`keywords\` field:

Generate **12–20 natural retrieval keywords when the material supports them**. Use fewer rather than padding the list with weak terms. Keywords are search hooks, not miniature summaries or evidence notes.

Prioritize:

1. **Stable named entities**: people other than {{char}} or {{user}}, places, organizations, events, documents, factions, spells, or distinctive objects.
2. **Major continuity anchors**: plans, threats, secrets, discoveries, investigations, conflicts, injuries, promises, relationship changes, and unresolved threads.
3. **Memorable moments**: meaningful shared activities, gifts, food, rituals, jokes, care-taking, arguments, or domestic events.
4. **Independent secondary hooks** that retrieve a separate part of the summarized material.

### Keyword construction

Use the shortest distinctive wording likely to remain recognizable under paraphrasing or reversed word order.

Examples:

* \`Gala of the Silver Rose\` or \`Silver Rose Gala\` → \`Silver Rose\`
* \`Bromet Response SA\` → \`Bromet\`
* \`Château D’Aramitz\`, Comte D’Aramitz, or a plan involving him → \`D’Aramitz\`
* Keep \`Althof Ledger\` when both words are required to identify the object.

Prefer one central named entity when it already covers several related events:

* \`D’Aramitz rescue plan\` → \`D’Aramitz\`
* \`Bromet hidden contractors\` → \`Bromet\`
* \`Althof Ledger substitution\` → \`Althof Ledger\`

Retain a modified phrase only when it provides an independent retrieval route not covered by the central entity:

* \`fake caterers\`
* \`ledger facsimile\`
* \`safehouse breakfast\`
* \`counter-surveillance camera\`

When several clues establish one conclusion, usually tag the resulting finding rather than each supporting clue:

* Uniforms, badges, and vehicle access → \`fake caterers\`
* Payments and company records → \`Bromet\`
* A covert tactical team at the gala → \`suspected assassination\`
* A rental used for equipment and disguises → \`staging villa\`

A supporting clue may remain only when it is memorable, likely to recur, or independently useful for retrieval.

Keywords should normally:

* Contain 1–4 words.
* Use ordinary noun phrases.
* Identify genuinely distinct parts of the summary.
* Remain stable if later descriptions use different wording.

Exclude:

* Incidental scenery or props.
* Exact times, quantities, card digits, invoice wording, or administrative details.
* Generic themes such as \`danger\`, \`romance\`, or \`conversation\`.
* Unsupported conclusions.
* Sentence-like evidence descriptions.
* Multiple keywords that merely restate or narrow the same named entity.

Before returning the JSON, silently verify that each keyword is natural to search, continuity-relevant, stable under paraphrasing, independently useful, and no longer than necessary.

Return ONLY the JSON — no additional text.`,

    'sloth_mb_Prompt_default': `Analyze the following chat scene and return a memory as JSON.

You must respond with ONLY valid JSON in this exact format:
{
  "title": "Short scene title (1-3 words)",
  "content": "Concise memory focusing on key plot points, character development, and important interactions",
  "keywords": ["keyword1", "keyword2", "keyword3"]
}

Return ONLY the JSON, no other text.`,

    // Built-in preset display names (English defaults; can be localized in locales/*.json)
    'sloth_mb_DisplayName_summary': 'Summary - Detailed beat-by-beat summaries in narrative prose',
    'sloth_mb_DisplayName_group': 'Group - Shared group memory with clear attribution',
    'sloth_mb_DisplayName_char': 'Character - Targeted character memory',
    'sloth_mb_DisplayName_summarize': 'Process - Bullet-point format',
    'sloth_mb_DisplayName_synopsis': 'Synopsis - Long and comprehensive (beats, interactions, details) with headings',
    'sloth_mb_DisplayName_sumup': 'Sum Up - Concise story beats in narrative prose',
    'sloth_mb_DisplayName_minimal': 'Minimal - Brief 1-2 sentence summary',
    'sloth_mb_DisplayName_northgate': 'Northgate - Intended for creative writing. By Northgate on ST Discord',
    'sloth_mb_DisplayName_aelemar': 'Aelemar - Focuses on plot points and character memories. By Aelemar on ST Discord',
    'sloth_mb_DisplayName_comprehensive': 'Comprehensive - Synopsis plus improved keywords extraction',
    // Summary Prompt Manager - Recreate Built-ins
    'sloth_mb_PromptManager_RecreateBuiltins': '♻️ Recreate Built-in Prompts',
    'sloth_mb_RecreateBuiltinsTitle': 'Recreate Built-in Prompts',
    'sloth_mb_RecreateBuiltinsWarning': 'This will remove overrides for all built‑in presets (summary, summarize, synopsis, sumup, minimal, northgate, aelemar, comprehensive). Any customizations to these built-ins will be lost. After this, built-ins will follow the current app locale.',
    'sloth_mb_RecreateArcBuiltinsWarning': 'This will remove overrides for all built‑in presets (multi-arc, single, tiny, regenerate). Any customizations to these built-ins will be lost. After this, built-ins will follow the current app locale.',
    'sloth_mb_RecreateBuiltinsDoesNotAffectCustom': 'This does not affect your other custom presets.',
    'sloth_mb_RecreateBuiltinsOverwrite': 'Overwrite',
    'sloth_mb_RegexSelection_Title': '📐 Regex selection',
    'sloth_mb_RegexSelection_Desc': 'Selecting a regex here will run it REGARDLESS of whether it is enabled or disabled.',
    'sloth_mb_RegexSelection_Outgoing': 'Run regex before sending to AI',
    'sloth_mb_RegexSelection_Incoming': 'Run regex before adding to lorebook (before previews)',
    'sloth_mb_RegexSelect_PlaceholderOutgoing': 'Select outgoing regex…',
    'sloth_mb_RegexSelect_PlaceholderIncoming': 'Select incoming regex…',
    'sloth_mb_RegexSelectionsSaved': 'Regex selections saved',
    'sloth_mb_FailedToSaveRegexSelections': 'Failed to save regex selections',
    'sloth_mb_UseRegexAdvanced': 'Use regex (advanced)',
    'sloth_mb_ConfigureRegex': '📐 Configure regex…',

    'sloth_mb_ArcManualFix_EmptyJson': 'Corrected JSON is empty.',
    'sloth_mb_ArcManualFix_InProgress': 'Summary consolidation is already in progress.',

    // Audited missing lines
    'sloth_mb_ArcManualFix_MissingArcs': 'Corrected JSON is missing summaries.',
    'sloth_mb_ArcManualFix_MultiArcNeedsMemberIds': 'Multiple summaries require member_ids to avoid ambiguous assignment. Add member_ids or reduce to one summary.',
    'sloth_mb_ArcManualFix_NoContext': 'Missing failure context; cannot apply corrected summary JSON.',

    'sloth_mb_ConsolidateArcs_Preset': 'Preset',
    'sloth_mb_CopiedProvider': 'Copied provider body',
    'sloth_mb_CopiedRaw': 'Copied raw response',
    'sloth_mb_CopyFailed': 'Copy failed',
    'sloth_mb_DeselectAll': 'Deselect All',

    'sloth_mb_FailedToDeletePreset': 'Failed to delete preset',
    'sloth_mb_FailedToExportPrompts': 'Failed to export prompts',
    'sloth_mb_FailedToOpenArcPromptManager': 'Failed to open Consolidation Prompt Manager',
    'sloth_mb_FailedToRecreateBuiltins': 'Failed to recreate built-in prompts',

    'sloth_mb_ManualFix_EmptyJson': 'Corrected JSON is empty.',
    'sloth_mb_ManualFix_InProgress': 'Memory generation is already in progress.',
    'sloth_mb_ManualFix_MissingContent': 'Corrected JSON is missing content.',
    'sloth_mb_ManualFix_MissingKeywords': 'Corrected JSON is missing keywords array.',
    'sloth_mb_ManualFix_MissingTitle': 'Corrected JSON is missing title.',
    'sloth_mb_ManualFix_NoContext': 'Missing failure context; cannot apply corrected JSON.',
    'sloth_mb_ManualFix_NoSceneRange': 'Missing scene range; cannot apply corrected JSON.',

    'sloth_mb_Rebuild': 'Rebuild',
    'sloth_mb_Run': 'Run',
    'sloth_mb_SelectAll': 'Select All',
    'sloth_mb_Slash_Highest_Help': 'Return the highest message index for processed memories in this chat. Usage: /sloth_mb-highest',
    'sloth_mb_Summary': 'Summary',
    'sloth_mb_Title': 'Title',
    'sloth_mb_UnknownError': 'Unknown error',

    'sloth_mb_ReviewFailedAI_CodeLabel': 'Code',
    'sloth_mb_ReviewFailedAI_CopyProvider': 'Copy Provider Body',
    'sloth_mb_ReviewFailedAI_CopyRaw': 'Copy Raw',
    'sloth_mb_ReviewFailedAI_CreateMemory': 'Create Memory from corrected JSON',
    'sloth_mb_ReviewFailedAI_ErrorLabel': 'Error',
    'sloth_mb_ReviewFailedAI_NoContext': 'Unable to apply corrected JSON because the original generation context is missing.',
    'sloth_mb_ReviewFailedAI_NoRaw': 'No raw response was captured.',
    'sloth_mb_ReviewFailedAI_ProviderBody': 'Provider Error Body',
    'sloth_mb_ReviewFailedAI_RawLabel': 'Raw AI Response',
    'sloth_mb_ReviewFailedAI_Title': 'Review Failed AI Response',
    'sloth_mb_RawResponseFromAI': 'Raw response from AI',

    'sloth_mb_ReviewFailedArc_CodeLabel': 'Code',
    'sloth_mb_ReviewFailedArc_CopyRaw': 'Copy Raw',
    'sloth_mb_ReviewFailedArc_ErrorLabel': 'Error',
    'sloth_mb_ReviewFailedArc_ExtractFields': 'Extract Title/Summary/Keywords',
    'sloth_mb_ReviewFailedArc_ExtractFieldsFailed': 'Failed to extract fields',
    'sloth_mb_ReviewFailedArc_ExtractedFieldsToast': 'Extracted fields from response',
    'sloth_mb_ReviewFailedArc_FieldsTitle': 'Extractable Fields',
    'sloth_mb_ReviewFailedArc_FillJson': 'Fill JSON from fields',
    'sloth_mb_ReviewFailedArc_FillJsonFailed': 'Failed to build JSON',
    'sloth_mb_ReviewFailedArc_FilledJsonToast': 'Filled JSON from fields',
    'sloth_mb_ReviewFailedArc_NoContext': 'Unable to apply corrected JSON because the original consolidation context is missing.',
    'sloth_mb_ReviewFailedArc_NoRaw': 'No raw response was captured.',
    'sloth_mb_ReviewFailedArc_RawLabel': 'Raw AI Response',
    'sloth_mb_ReviewFailedArc_ShowOriginal': 'Show original (pre-retry) response',
};

/**
 * All available locale data
 * Add more languages here as they become available
 */
export const localeData = {
    'en': localeData_en,
    // Add more locales here:
    // 'fr-fr': localeData_fr,
    // 'es-es': localeData_es,
    // etc.
};

