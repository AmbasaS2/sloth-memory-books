<!--
Copyright (C) 2024–2026 Aiko Hanasaki
SPDX-License-Identifier: AGPL-3.0-only
-->

# Memory Books (Sloth) · 메모리북

Based on [Memory Books by Aiko Hanasaki](https://github.com/aikohanasaki/SillyTavern-MemoryBooks). Collect RP memories, maintain story context and manage memory lorebooks. Includes Sloth and Original modes.

**[English guide](https://ambasas2.github.io/en/memory-books.html) | [한국어 사용 설명서](https://ambasas2.github.io/ko/memory-books.html)**

[Four-extension guide](https://ambasas2.github.io/en/sloth-guide.html) | [기억 확장 4종 연동](https://ambasas2.github.io/ko/sloth-guide.html)

Select the question mark in Memory Books to start the guide at the open settings section or Memory Workshop.

메모리북에서 물음표를 누르면 열어 둔 설정이나 기억 정비소부터 안내합니다.

## Updating to 9.5.0-ambasa.112 / 업데이트 안내

If a linked note fails, retry the failed notes before saving or save the reviewed results without them. Check the NPC book connection if it belongs to another story.
사이드 기록이 실패하면 저장 전에 실패 항목만 재시도하거나 정상 결과만 저장할 수 있습니다. 다른 이야기의 NPC 기록장이 표시되면 기록장 연결을 확인하세요.

Back up your SillyTavern user data before updating. Use the extension update button and reload.
After saving new collection records, keep this version or later. If a downgrade is necessary, back up your latest data separately and restore the matching pre-update data together with the older extension.

업데이트 전에 SillyTavern 사용자 데이터를 백업하고 확장 탭에서 업데이트한 뒤 새로고침하세요.
새 수집 기록을 저장했다면 이 버전 이상을 유지하세요. 이전 버전으로 돌아가야 한다면 최신 데이터를 별도로 보관한 뒤, 이전 확장과 업데이트 전의 데이터를 함께 복원하세요.

## Installation / 설치

Back up your chats, lorebooks and settings. In SillyTavern, open Install extension, paste the URL, install and reload.

    https://github.com/AmbasaS2/sloth-memory-books

> [!IMPORTANT]
> Memory Books (Sloth) uses a separate internal identifier and can be installed alongside the original. Enable automatic memory collection in only one extension per chat. If replacing an older installation of this extension, back up your data, remove only that installation, and reinstall using the URL above.
> 메모리북 (Sloth)은 별도의 내부 식별자를 사용하므로 원작 확장과 함께 설치할 수 있습니다. 같은 채팅에서는 한 확장의 자동 기억 수집만 사용해 주세요. 이 확장의 이전 설치본을 교체할 때는 데이터를 백업하고 해당 설치본만 삭제한 뒤 위 주소로 재설치하세요.

Open Memory Books from the Extensions menu. Choose your collection mode and connection profile. Other Sloth extensions are optional.

확장 메뉴에서 메모리북을 열어 수집 모드와 연결 프로필을 설정합니다. 다른 게으름뱅이 확장은 필수가 아닙니다.

In Memory Workshop, merge/split reviews offer **Remove original entries (keep undo)**. **Remove replaced originals** cleans up previously replaced Scenes; it does not delete manually disabled or protected entries. Collected source ranges are retained separately, and removal requires a saved undo record.

기억 정비소의 병합·분할 검토에서 **원본 엔트리 삭제 (되돌리기 유지)**를 선택할 수 있습니다. **정비소 원본 정리**는 이미 쌓인 교체 원본을 정리하며, 직접 비활성화한 엔트리와 보호된 엔트리는 삭제하지 않습니다. 수집 범위는 별도로 보존하고 복구 기록을 저장한 경우에만 삭제합니다.

## Prompt manager / 프롬프트 관리

Open **Prompt manager** from settings or the edit icon in Memory Workshop. Summary, Side, Compress, Merge and Split share one editor. Duplicate a preset to edit it. Use **⛶** for Instructions, Response format and Full prompt. Only custom Side formats are editable. Full prompt uses sample data without an AI call. Apply changes, then save in the editor. **This run** leaves defaults unchanged.
If another editor changed or deleted the same prompt, copy your draft before reopening the manager.

설정의 **프롬프트 관리**나 기억 정비소의 편집 아이콘으로 들어가면 요약·사이드·압축·병합·분할 탭이 모두 보입니다. 기본 프롬프트는 복제해서 수정하세요. **⛶**로 작성 지침·응답 형식·전체 프롬프트를 크게 볼 수 있습니다. 응답 형식은 사용자 사이드 프롬프트에서만 수정할 수 있습니다. 전체 프롬프트는 AI 호출 없이 예시 데이터로 보여줍니다. 확대 창에서 적용한 뒤 원래 편집기에서 저장하세요. **이번 작업** 선택은 기본값을 바꾸지 않습니다.
다른 창에서 같은 프롬프트를 수정하거나 삭제했다면 초안을 복사한 뒤 관리창을 다시 여세요.

## Collection preview / 수집 결과 미리보기

Under **Advanced settings → Memory**, AI is the default. A single AI request shows “Translating…”. Split requests count completed texts. “Correcting translation” covers only missing items. **Use Google Translate for previews** sends source text to Google when you translate a collection preview. Failed Google previews may retry in smaller batches. Untranslated items keep their original text. Only originals are saved. Google translations are never shared with Lorebook Manager. If linked, it translates separately according to its settings.

**고급 설정 → 기억 관리**에서 **미리보기 Google 번역 사용**을 켜면 수집 결과에서 번역을 누를 때 원문이 Google로 전송됩니다. AI 단일 요청은 ‘번역 중…’으로 표시합니다. 분할 요청과 Google 번역은 완료한 원문 수를 표시합니다.
‘번역 보정 중’에는 누락된 항목만 다시 시도합니다. 끝내 번역되지 않은 항목은 원문으로 남습니다. Google 번역은 로북매에 전달하지 않습니다. 자동 번역 연동을 켜면 저장 후 로북매가 설정에 따라 따로 번역합니다.

기본 AI는 첫 요청에서 ‘번역 중…’을 표시합니다. 정상 번역된 항목부터 보여줍니다. 누락되거나 형식이 잘못된 항목만 교정하고, 필요한 경우 제한된 횟수로 개별 번역합니다. 끝까지 실패한 항목은 원문을 유지합니다. 보정이 필요할 때만 ‘번역 보정 중 (n/m)’이 표시됩니다. 두 방식 모두 원문을 저장합니다. 이미 수집된 중간 범위가 중복으로 미완결 판정되면 이를 제외하되, 미수집 메시지와 실제로 진행 중인 마지막 사건의 원문은 보호합니다. 저장과 숨김 범위, 미수집과 미완결 범위가 같으면 합쳐서 표시합니다.

Collection responses with locally repairable JSON syntax are read without another AI request. A normally terminated malformed collection response can trigger one format re-request per collection; interrupted responses and invalid source ranges remain protected.

수집 응답의 복구 가능한 JSON 문법 오류는 추가 AI 호출 없이 교정합니다. 정상 종료된 응답의 형식 오류가 자동 교정되지 않으면 수집당 한 번만 형식 재요청하며, 잘린 응답이나 잘못된 원문 범위는 저장하지 않습니다.

For bug reports, copy logs from Advanced settings → Debug. 오류 제보 시 고급 설정 → 디버그에서 로그를 복사해 주세요.

## Original documentation / 원본 기능 안내

- [Original quickstart](Start_Here.md)
- [Original AI reference manual](userguides/1%20Memory_Books_AI_Reference_Manual.md)
- [How Memory Works in SillyTavern](https://www.hanasaki.ai/ref/stmemory.html)

## Copyright and license

SillyTavern Memory Books is Copyright © 2024–2026 Aiko Hanasaki.
Fork modifications and documentation: AmbasaS2.
[Original repository](https://github.com/aikohanasaki/SillyTavern-MemoryBooks) · [GNU Affero General Public License v3.0](LICENSE).
Preserve applicable copyright and license notices, identify modifications and comply with AGPL source-availability requirements.

<!-- Maintain detailed guide on the website; do not replace the website source snapshot with this abbreviated README. -->
