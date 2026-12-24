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

In collection review, valid translations appear as each request completes. Missing or invalid fields are corrected separately, with a bounded single-field fallback; any remaining failures retain their originals. The request count updates while translating; saving always uses the original text. Fully collected interior ranges are not retained as unfinished merely because the AI also deferred them; uncovered and genuinely unfinished boundary evidence stays protected. Identical save/hide and unfinished/uncollected ranges are shown together.

수집 내용 확인에서 정상 번역된 항목부터 표시합니다. 누락되거나 형식이 잘못된 항목만 교정하고, 필요한 경우 제한된 횟수로 개별 번역합니다. 끝까지 실패한 항목은 원문을 유지합니다. 번역 중에는 요청 회차가 갱신되며 저장에는 원문이 사용됩니다. 이미 수집된 중간 범위가 중복으로 미완결 판정되면 이를 제외하되, 미수집 메시지와 실제로 진행 중인 마지막 사건의 원문은 보호합니다. 저장과 숨김 범위, 미수집과 미완결 범위가 같으면 합쳐서 표시합니다.

Collection responses with locally repairable JSON syntax are read without another AI request. A normally terminated malformed collection response can trigger one format re-request per collection; interrupted responses and invalid source ranges remain protected.

수집 응답의 복구 가능한 JSON 문법 오류는 추가 AI 호출 없이 교정합니다. 정상 종료된 응답의 형식 오류가 자동 교정되지 않으면 수집당 한 번만 형식 재요청하며, 잘린 응답이나 잘못된 원문 범위는 저장하지 않습니다.

Report bugs with the Debug logs button in advanced settings. 오류 제보 시 고급 설정의 디버그 로그를 복사해 주세요.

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
