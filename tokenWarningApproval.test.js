// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('./index.js', import.meta.url), 'utf8');
const start = source.indexOf('async function showAndGetMemorySettings(');
const end = source.indexOf('\nasync function validateNarratorLorebookBindingsForMemory(', start);
assert.ok(start >= 0 && end > start);

function harness({ alwaysUseDefault = true, confirmed = true } = {}) {
    const settings = {
        moduleSettings: { tokenWarningThreshold: 30000, alwaysUseDefault },
        profiles: [{ connection: { api: 'openai' } }],
    };
    let popupCalls = 0;
    const scope = {
        initializeSettings: () => settings,
        resolveProfileIndex: () => 0,
        getSceneMarkers: () => ({}),
        getChatProfileIndex: () => 0,
        getUIModelSettings: () => ({}),
        getCurrentApiInfo: () => ({}),
        getEffectivePromptAsync: async () => '',
        chat_metadata: {},
        clampInt: value => value,
        console: { log() {} },
        showConfirmationPopup: async () => {
            popupCalls++;
            return {
                confirmed,
                profileSettings: { ...settings.profiles[0] },
                advancedOptions: { memoryCount: 0, overrideSettings: false },
            };
        },
    };
    const select = vm.runInNewContext(source.slice(start, end) + '\nshowAndGetMemorySettings', scope);
    return { select: estimatedTokens => select({ estimatedTokens }, {}), settings, popupCalls: () => popupCalls };
}

test('explicit approval of an over-threshold warning survives serialized job retries', async () => {
    const h = harness();
    const result = await h.select(30001);
    assert.equal(h.popupCalls(), 1);
    assert.equal(result.tokenThreshold, Number.MAX_SAFE_INTEGER);
    assert.equal(JSON.parse(JSON.stringify(result)).tokenThreshold, Number.MAX_SAFE_INTEGER);
    assert.equal(h.settings.moduleSettings.tokenWarningThreshold, 30000);
    const next = await h.select(30000);
    assert.equal(next.tokenThreshold, 30000);
    assert.equal(h.popupCalls(), 1);
});

test('cancelling an over-threshold warning does not prepare generation', async () => {
    const h = harness({ confirmed: false });
    assert.equal(await h.select(30001), null);
    assert.equal(h.popupCalls(), 1);
    assert.equal(h.settings.moduleSettings.tokenWarningThreshold, 30000);
});

test('normal confirmation does not bypass a warning that was not shown', async () => {
    const h = harness({ alwaysUseDefault: false });
    assert.equal((await h.select(29999)).tokenThreshold, 30000);
    assert.equal(h.popupCalls(), 1);
});
