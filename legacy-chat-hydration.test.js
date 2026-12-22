import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { importChatMetadata } from './settingsMigration.js';

test('opening a legacy chat hydrates a detached working copy without saving or fetching', () => {
    const legacy = { scenes: [{ count: 2 }], config: { enabled: true } };
    const meta = { STMemoryBooks: legacy };
    assert.equal(importChatMetadata(meta, true), true);
    assert.deepEqual(meta.sloth_mb, legacy);
    assert.notEqual(meta.sloth_mb.scenes, legacy.scenes);
    meta.sloth_mb.scenes[0].count++;
    assert.equal(legacy.scenes[0].count, 2);
    assert.equal(importChatMetadata(meta, true), false);
    assert.equal(meta.sloth_mb.scenes[0].count, 3);
    // A normal host save/load cycle reads back the independent namespace.
    const reloaded = JSON.parse(JSON.stringify(meta));
    assert.equal(importChatMetadata(reloaded, true), false);
    assert.deepEqual(reloaded, meta);
});

test('blank, invalid, new and already migrated chats require no hydration', () => {
    for (const meta of [{}, { STMemoryBooks: [] }, { STMemoryBooks: 'invalid' }, { STMemoryBooks: { count: 1 }, sloth_mb: {} }]) {
        const before = structuredClone(meta);
        assert.equal(importChatMetadata(meta, true), false);
        assert.deepEqual(meta, before);
    }
    const meta = { STMemoryBooks: { count: 1 } };
    assert.equal(importChatMetadata(meta, false), false);
    assert.equal(Object.hasOwn(meta,'sloth_mb'), false);
});

test('initialization and chat-change handlers do not await or request migration I/O', () => {
    const source = readFileSync(new URL('./index.js', import.meta.url), 'utf8');
    const migration = readFileSync(new URL('./settingsMigration.js', import.meta.url), 'utf8').split('export function importChatMetadata')[1];
    assert.equal(source.match(/importChatMetadata\(chat_metadata, Boolean\(chat.length && getCurrentChatId\(\)\)\);/g)?.length, 2);
    assert.doesNotMatch(source, /await importChatMetadata/);
    assert.doesNotMatch(migration, /\b(?:await|fetch|saveMetadata|save)\s*\(/);
});
