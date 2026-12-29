# Original command compatibility

Upstream 9.5.0 registers 13 commands. The existing public command names, arguments and string return contracts must remain usable. Only the canonical command names are registered. The five Sloth-only names were removed. The mini menu is a UI for the same runtime, not a separate implementation. Original mode and group chats keep their own original behavior.

| Original command | Sloth action |
| --- | --- |
| /sloth_mb-nextmemory | Collect uncollected messages using the existing Sloth collector |
| /sloth_mb-scenememory X-Y | Collect the explicit range without asking for the range again |
| /sloth_mb-creatememory | Collect the marked range through the same action |
| /sloth_mb-highest | String checkpoint from the same contiguous receipt resolver as the visible boundary; a valid manually chosen start is considered only for command queries |
| /sloth_mb-set-highest N | Set first eligible message to N+1, including a future next message; Sloth accepts -1 for message 0; never fabricate collected ranges |
| /sloth_mb-set-highest none | Reset the current chat’s collection history and manual start to message 0; preserve stored memories and visibility flags |
| /sloth_mb-catchup | Sequential explicit chunks; no additional range confirmations or automatic paid retries; require both configured books and no interactive Sloth Side Prompts; stop on incomplete, failed or uncertain save |
| /sloth_mb-stop | Cancel existing STMB generation and the shared Sloth manual action when it is not saving |
| /sloth_mb-memory-assist | Resolve the non-Scene report and Clips to the assigned Nexus book |
| /sloth_mb-sideprompt | Empty or range opens the existing Sloth picker; a configured Sloth preset name selects that preset; legacy named templates retain their original arguments and protected role routing | 
| /sloth_mb-sideprompt-set, /sloth_mb-sideprompt-macroset | Original template/set arguments and macros, with protected role routing |
| /sloth_mb-sideprompt-on, /sloth_mb-sideprompt-off | Existing Sloth preset names and `all` use the same configured-character links as the settings checkboxes; legacy named templates retain their original behavior |

The canonical /sloth_mb-sideprompt command now opens the Sloth picker with empty/range input and routes configured preset names to the existing reviewed output. The old command names have been removed, not the shared action lane. Direct command arguments do not open a redundant range/start input popup; menu actions without arguments still do.

The collector and boundary share receipt/legacy/reviewed coverage readers. The display reuses the host's cached Memory book, refreshed through existing lifecycle paths, and remains a display of actual evidence, not a manually advanced start. A manual future boundary is anchored to the preceding existing message. Catch-up follows the Sloth visible-source and completed-event policy; the collector may legitimately leave incomplete source pending, so a partial receipt is never treated as a successful chunk. Original-mode settings, actual memory contents, book identities, source metadata, and unrelated chat receipts are not migrated or overwritten. An explicit reset clears only collection eligibility for the current chat; its old memories remain stored.

No new MutationObserver, event subscription, idle timer, DOM polling, or polling. Empty Memory verification uses an authoritative read on existing chat-open and lorebook-save events when collection history is present. Existing menu listeners and progress subscription are reused.

Migration: /sloth-collect → /nextmemory; /sloth-collect-range X-Y → /sloth_mb-scenememory X-Y; /sloth-side-refresh X-Y → /sloth_mb-sideprompt X-Y; /sloth-set-start N → /sloth_mb-set-highest N-1 (use -1 for 0 in Sloth); /sloth-clear-start → /sloth_mb-set-highest none. Existing Quick Replies using the removed names need updating. Do not wire deletion or rollback to Original's single-book implementation.
