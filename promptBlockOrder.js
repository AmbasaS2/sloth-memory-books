// Copyright (C) 2024–2026 Aiko Hanasaki; fork modifications (C) 2026 AmbasaS2
// SPDX-License-Identifier: AGPL-3.0-only

export const SCENE_TITLE_RULE = "Scene title only (overrides any other title instructions, including examples and older titles): Name one central event with a concrete, searchable noun phrase. Aim for 2-5 English words, never more than 7. Keep other languages equally brief. Omit unnecessary articles and modifiers. No em dash, colon, subtitle, list of events, poetic metaphor, numbering or date. Dates belong only in Timeline. Apply this rule only to the Scene title field.";

export const DEFAULT_PROMPT_BLOCK_ORDERS = Object.freeze({
    summary: Object.freeze(['instructions','additionalContext','previousMemories','sceneTranscript']),
    sidePrompt: Object.freeze(['instructions','priorEntry','previousMemories','additionalContext','sceneText','responseFormat']),
    consolidation: Object.freeze(['instructions','acceptedSummaries','previousSummary','sourceEntries']),
});

export function resolvePromptBlockOrder(type, saved) {
    const defaults = DEFAULT_PROMPT_BLOCK_ORDERS[type];
    return [...new Set([...(Array.isArray(saved) ? saved.filter(key => defaults.includes(key)) : []), ...defaults])];
}

export function hasCustomPromptBlockOrder(type, saved) {
    if (!Array.isArray(saved)) return false;
    return resolvePromptBlockOrder(type, saved).some((key, i) => key !== DEFAULT_PROMPT_BLOCK_ORDERS[type][i]);
}

// Keep the exact legacy request by default, including interleaved Sloth guidance.
// Only a non-default override moves named atomic blocks.
export function renderPromptBlocks(type, saved, blocks, separator = '\n\n') {
    const defaults = DEFAULT_PROMPT_BLOCK_ORDERS[type];
    const order = resolvePromptBlockOrder(type, saved);
    if (order.every((key, i) => key === defaults[i])) return blocks.flatMap(([, ...parts]) => parts).join(separator);
    const ordered = [...order.flatMap(key => blocks.filter(block => block[0] === key)), ...blocks.filter(block => !defaults.includes(block[0]))];
    return ordered.filter(block => block.length > 1).map(([, ...parts]) => parts.join(separator)).join(separator || '\n\n');
}
