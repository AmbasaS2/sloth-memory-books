import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const readLocale = locale => JSON.parse(readFileSync(new URL(`./locales/${locale}.json`, import.meta.url), 'utf8'));
const reference = readLocale('ko-kr');
const locales = ["ja-jp","zh-cn","zh-tw","es-es","fr-fr","pt-br","de-de","ru-ru","ms-my","id-id"];
const addedKeys = [
  "sloth_mb_SlothChooseCollectionModel",
  "sloth_mb_Runtime_ChooseAnAIProfileBeforeStartingSlothCollection",
  "sloth_mb_SlothSideRenamePending",
  "sloth_mb_SlothPaidDraftNoSource",
  "sloth_mb_SlothPaidDraftDismiss",
  "sloth_mb_SlothAutoRecovery",
  "sloth_mb_SlothAutoFailed",
  "sloth_mb_SlothPaidDraftPartialHelp",
  "sloth_mb_SlothPaidDraftOriginal",
  "sloth_mb_SlothCollectionSavedBoth",
  "sloth_mb_SlothCollectionHiddenCount",
  "sloth_mb_SlothPaidDraftTitle",
  "sloth_mb_SlothPaidDraftHelp",
  "sloth_mb_SlothPaidDraftStale",
  "sloth_mb_SlothPaidDraftApply",
  "sloth_mb_SlothPaidDraftNew",
  "sloth_mb_SlothPaidDraftRetained",
  "sloth_mb_SlothExternalChatConflict",
  "sloth_mb_SlothRecoveryReadFailed",
  "sloth_mb_SlothRecoveryWriteFailed",
  "sloth_mb_SlothRecoveryClearFailed",
  "sloth_mb_SlothRecoveryNotDurable",
  "sloth_mb_SlothRecoveryUnavailable",
  "sloth_mb_SlothPaidDraftFailed",
  "sloth_mb_SlothAutoLinkCharacterBooks",
  "sloth_mb_SlothAutoLinkCharacterBooksHelp",
  "sloth_mb_SlothAutoLinkReconnect",
  "sloth_mb_SlothAutoLinkInvalid",
  "sloth_mb_SlothAutoLinkUnsupported",
  "sloth_mb_SlothAutoLinkVerify",
  "sloth_mb_SlothRenameUpdating",
  "sloth_mb_SlothLegacyCompare",
  "sloth_mb_SlothLegacyCompareHelp",
  "sloth_mb_SlothLegacyScene",
  "sloth_mb_SlothLegacyChooseScene",
  "sloth_mb_SlothLegacyEvidence",
  "sloth_mb_SlothLegacyNoEvidence",
  "sloth_mb_SlothLegacyMemoryChanged",
  "sloth_mb_SlothStatsTitle",
  "sloth_mb_SlothStatsHelp",
  "sloth_mb_SlothStatsSelect",
  "sloth_mb_SlothStatsClear",
  "sloth_mb_SlothStatsClearConfirm",
  "sloth_mb_SlothStatsClearFailed",
  "sloth_mb_SlothStatsNoHistory",
  "sloth_mb_SlothStatsCollection",
  "sloth_mb_SlothStatsReview",
  "sloth_mb_SlothStatsSide",
  "sloth_mb_SlothStatsManual",
  "sloth_mb_SlothStatsAutomatic",
  "sloth_mb_SlothStatsRecovery",
  "sloth_mb_SlothStatsSaved",
  "sloth_mb_SlothStatsRecovered",
  "sloth_mb_SlothStatsPartial",
  "sloth_mb_SlothStatsHeld",
  "sloth_mb_SlothStatsFailed",
  "sloth_mb_SlothStatsCancelled",
  "sloth_mb_SlothStatsBlocked",
  "sloth_mb_SlothStatsEmpty",
  "sloth_mb_SlothStatsUncertain",
  "sloth_mb_SlothStatsUnmeasured",
  "sloth_mb_SlothStatsBytes",
  "sloth_mb_SlothStatsEstimated",
  "sloth_mb_SlothStatsReported",
  "sloth_mb_SlothStatsVerified",
  "sloth_mb_SlothStatsNotVerified",
  "sloth_mb_SlothStatsRequests",
  "sloth_mb_SlothStatsResponses",
  "sloth_mb_SlothStatsRequestFailures",
  "sloth_mb_SlothStatsBlockedRequests",
  "sloth_mb_SlothStatsInput",
  "sloth_mb_SlothStatsOutput",
  "sloth_mb_SlothStatsCacheRead",
  "sloth_mb_SlothStatsCacheWrite",
  "sloth_mb_SlothStatsCost",
  "sloth_mb_SlothStatsRequestTime",
  "sloth_mb_SlothStatsModels",
  "sloth_mb_SlothStatsBlockedInput",
  "sloth_mb_SlothStatsTokens",
  "sloth_mb_SlothStatsInitial",
  "sloth_mb_SlothStatsChunk",
  "sloth_mb_SlothStatsStatus",
  "sloth_mb_SlothStatsMethod",
  "sloth_mb_SlothStatsSingle",
  "sloth_mb_SlothStatsRange",
  "sloth_mb_SlothStatsMessages",
  "sloth_mb_SlothStatsElapsed",
  "sloth_mb_SlothStatsEvidencePolicy",
  "sloth_mb_SlothStatsUsage",
  "sloth_mb_SlothStatsResults",
  "sloth_mb_SlothStatsSceneProposed",
  "sloth_mb_SlothStatsSceneSaved",
  "sloth_mb_SlothStatsNexusProposed",
  "sloth_mb_SlothStatsNexusSaved",
  "sloth_mb_SlothStatsNexusEdits",
  "sloth_mb_SlothStatsHeldCounts",
  "sloth_mb_SlothStatsPending",
  "sloth_mb_SlothStatsSideSaved",
  "sloth_mb_SlothStatsReceipt",
  "sloth_mb_SlothStatsRecoveryReceipt",
  "sloth_mb_SlothHealthReviewLanguage",
  "sloth_mb_SlothHealthReviewNeedChat",
  "sloth_mb_SlothHealthReviewNeedProfile",
  "sloth_mb_SlothHealthReviewChanged",
  "sloth_mb_SlothHealthReviewPending",
  "sloth_mb_SlothHealthReviewConsent",
  "sloth_mb_SlothHealthReviewExcluded",
  "sloth_mb_SlothHealthReviewAnalyze",
  "sloth_mb_SlothHealthReviewEmpty",
  "sloth_mb_SlothHealthReviewStale",
  "sloth_mb_SlothHealthReviewSaved",
  "sloth_mb_SlothHealthReviewDuplicate",
  "sloth_mb_SlothHealthReviewConflict",
  "sloth_mb_SlothHealthReviewValidity",
  "sloth_mb_SlothHealthReviewMove",
  "sloth_mb_SlothHealthReviewConstant",
  "sloth_mb_SlothHealthReviewVector",
  "sloth_mb_SlothHealthReviewKeyword",
  "sloth_mb_SlothHealthReviewBefore",
  "sloth_mb_SlothHealthReviewAfter",
  "sloth_mb_SlothHealthReviewNewEntry",
  "sloth_mb_SlothHealthReviewKeywords",
  "sloth_mb_SlothHealthReviewSummary",
  "sloth_mb_SlothHealthReviewHelp",
  "sloth_mb_SlothHealthReviewNoFindings",
  "sloth_mb_SlothHealthReviewApply",
  "sloth_mb_SlothHealthReviewClose",
  "sloth_mb_SlothHealthReviewUnavailable",
  "sloth_mb_SlothHealthReviewAdvice",
  "sloth_mb_SlothHealthReviewCancel",
  "sloth_mb_SlothHealthReviewCancelled",
  "sloth_mb_SlothHealthReviewPlanConflict",
  "sloth_mb_SlothHealthReviewCoreAck",
  "sloth_mb_SlothHealthReviewHelpLabel",
  "sloth_mb_SlothHealthReviewDedupeAction",
  "sloth_mb_SlothHealthReviewDedupeOne",
  "sloth_mb_SlothHealthReviewReason",
  "sloth_mb_SlothHealthReviewAdviceDetail",
  "sloth_mb_SlothHealthReviewAvailable",
  "sloth_mb_SlothHealthReviewReviewOnly",
  "sloth_mb_SlothHealthReviewApplyCount",
  "sloth_mb_SlothHealthReviewFullPreview",
  "sloth_mb_SlothHealthCore",
  "sloth_mb_SlothHealthLT",
  "sloth_mb_SlothHealthReviewCoreName",
  "sloth_mb_SlothHealthReviewLTName"
];
const placeholders = value => (value.match(/\{\{\s*\w+\s*\}\}/g) || []).sort();

test('all supported translations cover the Sloth recovery, statistics and health UI', () => {
    for (const locale of locales) {
        const translated = readLocale(locale);
        for (const key of addedKeys) {
            assert.ok(typeof translated[key] === 'string' && translated[key].trim(), locale + ': ' + key);
            assert.deepEqual(placeholders(translated[key]), placeholders(reference[key]), locale + ': ' + key);
        }
    }
});
test('Portuguese has the group-consolidation display strings', () => {
    const translated = readLocale('pt-br');
    for (const key of ['sloth_mb_ArcPrompt_DisplayName_GroupChat','sloth_mb_ArcPromptManager_GroupChatOnlyNote']) {
        assert.ok(typeof translated[key] === 'string' && translated[key].trim(), key);
    }
});

const miniKeys = [
  "sloth_mb_SlothMiniMenu",
  "sloth_mb_SlothMiniPartial",
  "sloth_mb_SlothMiniSide",
  "sloth_mb_SlothMiniSetBoundary",
  "sloth_mb_SlothMiniClearBoundary",
  "sloth_mb_SlothMiniBoundary",
  "sloth_mb_SlothMiniBoundaryStale",
  "sloth_mb_SlothMiniProgress",
  "sloth_mb_SlothMiniAutomatic",
  "sloth_mb_SlothMiniPreparing",
  "sloth_mb_SlothMiniWaiting",
  "sloth_mb_SlothMiniRetained",
  "sloth_mb_SlothMiniReviewing",
  "sloth_mb_SlothMiniSideReviewing",
  "sloth_mb_SlothMiniClearHelp",
  "sloth_mb_SlothMiniPartialHelp",
  "sloth_mb_SlothMiniSetHelp",
  "sloth_mb_SlothMiniRangeHelp",
  "sloth_mb_SlothMiniStartInput",
  "sloth_mb_SlothMiniMarked",
  "sloth_mb_SlothMiniClear",
  "sloth_mb_SlothMiniRecoverFirst",
  "sloth_mb_SlothMiniSource",
  "sloth_mb_SlothMiniChatRange"
];
test('mini menu keys and placeholders cover all supported translations', () => {
    for (const locale of locales) {
        const translated=readLocale(locale);
        for (const key of miniKeys) {
            assert.ok(typeof translated[key]==='string' && translated[key].trim(),locale+': '+key);
            assert.deepEqual(placeholders(translated[key]),placeholders(reference[key]),locale+': '+key);
        }
    }
});

test('undo controls and warnings are localized in every supported locale',()=>{for(const locale of locales){const translated=readLocale(locale);for(const key of ["sloth_mb_SlothUndoHelp","sloth_mb_SlothUndoLatest","sloth_mb_SlothUndoConfirm","sloth_mb_SlothUndoDone","sloth_mb_SlothUndoPending"]){assert.ok(typeof translated[key]==='string'&&translated[key].trim(),locale+': '+key);assert.deepEqual(placeholders(translated[key]),placeholders(reference[key]),locale+': '+key);}}});

test('provider and host errors carry translated details in each supported locale',()=>{
    for(const locale of locales){
        const translated=readLocale(locale);
        for(const name of ['ProviderRequestFailed','ProviderRequestStatus','LorebookReadFailed']){
            const key='sloth_mb_Sloth'+name;
            assert.ok(translated[key]?.trim(),locale+': '+key);
            assert.deepEqual(placeholders(translated[key]),placeholders(reference[key]),locale+': '+key);
        }
    }
});

test('the two optional branch choices, heading, pending recovery warning and help are localized',()=>{
    const suffixes=['Settings','Copy','Empty','FinishPending','OptionsHelp','CopyTipRequired','Independent'];
    for(const locale of locales){
        const translated=readLocale(locale);
        for(const suffix of suffixes){
            const key='sloth_mb_SlothBranch'+suffix;
            assert.ok(typeof translated[key]==='string'&&translated[key].trim(),locale+': '+key);
        }
    }
});

test('review AI and newly localized safety notices exist in every supported non-English locale',()=>{
    for(const locale of ['ko-kr','ja-jp','zh-cn','zh-tw','de-de','es-es','fr-fr','id-id','ms-my','pt-br','ru-ru']){
        const data=JSON.parse(readFileSync(new URL('./locales/'+locale+'.json',import.meta.url),'utf8'));
        for(const key of ["sloth_mb_SlothReviewAI","sloth_mb_SlothMaintenanceInherit","sloth_mb_SlothMaintenanceAI","sloth_mb_SlothSummaryReviewHelp","sloth_mb_SlothOperationError","sloth_mb_Progress_ChatBusy","sloth_mb_SlothReminderToast","sloth_mb_SlothTrackerRecoveryDone","sloth_mb_SlothTrackerRecoveryConflict","sloth_mb_SlothTrackerCheckpointConflict","sloth_mb_SidePromptPreviewNotApproved","sloth_mb_TrackerCheckpointInvalid","sloth_mb_TrackerSourceChanged","sloth_mb_TrackerTargetChanged","sloth_mb_SlothNpcOptionalTitle","sloth_mb_SlothNpcOptionalNone","sloth_mb_SlothNpcOptionalHelp","sloth_mb_SlothNpcRole","sloth_mb_SlothNpcMigrateAction","sloth_mb_SlothNpcWorkshopInvalidName","sloth_mb_SlothNpcAdoptionConflict","sloth_mb_SlothSharedLibraryConflict","sloth_mb_SlothSharedLibraryUnverified"]) assert.ok(typeof data[key]==='string'&&data[key].trim(),locale+': '+key);
    }
});

test('inline Side Prompt controls are localized with matching tracker placeholders',()=>{
    const suffixes=['Instructions','SlotSettings','Injection','SlotTracker','Custom','RunScope','NpcOrganize','Drafts',
        'OriginalOnly','DraftHelp','SaveDrafts','SceneSource','RunSource','ChatSource','GenerateDrafts'];
    for(const locale of ['ko-kr',...locales]){
        const translated=readLocale(locale);
        for(const suffix of suffixes){
            const key='sloth_mb_SlothSide'+suffix;
            assert.ok(translated[key]?.trim(),locale+': '+key);
            assert.deepEqual(placeholders(translated[key]),placeholders(reference[key]),locale+': '+key);
        }
    }
});

test('all Korean UI catalog keys are present in each supported non-English locale', () => {
    const uiKeys = Object.keys(reference).filter(key => key !== 'sloth_mb_SummaryPrompt_GroupChatConsolidation');
    for (const locale of locales) {
        const translated = readLocale(locale);
        for (const key of uiKeys) {
            assert.ok(typeof translated[key] === 'string' && translated[key].trim(), locale + ': ' + key);
        }
    }
});
