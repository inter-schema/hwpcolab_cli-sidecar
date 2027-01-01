# Hwpcolab-agent 문서 스킬 (`resources/skills/`)

Hwpcolab-agent는 문서 관련 지침을 **스킬 폴더별 `SKILL.md`** 로 보관하고,
에이전트가 필요할 때만 읽도록 합니다. 전체 `SKILL.md` 본문을 프롬프트에
매번 넣지 않고, 파일이 첨부될 때마다 짧은 **문서 스킬 안내**만 전달합니다.

## 스킬 목록

| 스킬 | 위치 | 실행 CLI | 라이선스 | 출처 |
| --- | --- | --- | --- | --- |
| `hwp-document-editor` | `hwp-document-editor/SKILL.md` | `hwp-cli` | GPL-3.0-or-later | Hwpcolab-agent 내장 |
| `reference-extractor` | `reference-extractor/SKILL.md` | `ref-extract` | GPL-3.0-or-later | Hwpcolab-agent 내장 |
| `docx` | `docx/SKILL.md` | 스킬별 Python/Node 스크립트 | Apache-2.0 (`docx/LICENSE.txt`) | [anthropics/skills](https://github.com/anthropics/skills) `skills/docx` |
| `pptx` | `pptx/SKILL.md` | 스킬별 Python/Node 스크립트 | Apache-2.0 (`pptx/LICENSE.txt`) | anthropics/skills `skills/pptx` |
| `xlsx` | `xlsx/SKILL.md` | 스킬별 Python/Node 스크립트 | Apache-2.0 (`xlsx/LICENSE.txt`) | anthropics/skills `skills/xlsx` |

## 형식 무관 첨부 안내

문서(HWP/HWPX)를 열거나 **어떤 파일이든** 첨부하면(확장자·형식 무관) 앱은
외부 에이전트 CLI(Claude Code, Gemini CLI, Codex 등)의 환경 변수로 다음을
제공합니다.

| 환경 변수 | 내용 |
| --- | --- |
| `HWP_SKILLS_NOTICE_PATH` | 첨부 파일 형식과 무관하게 위 5개 스킬의 존재·요약·`SKILL.md` 경로를 나열한 짧은 안내 파일 (`active_skills_notice.md`) |
| `HWP_ATTACHMENTS_CONTEXT_PATH` | 첨부 파일별로 앱이 미리 파싱한 텍스트·표 컨텍스트 파일 (`active_attachments_context.md`) |
| `HWP_SKILLS_DIR` | 스킬 루트 디렉터리 (`resources/skills`) |
| `HWP_STAGING_PATH` | 현재 편집 중인 스테이징 문서 경로 |
| `HWP_WRITING_MEMORY_PATH` | 활성 작성 메모리 파일 경로 |
| `HWP_SELECTION_JSON` | 캔버스 선택 영역 좌표 JSON |

안내 파일에는 스킬 본문이 들어가지 않습니다. 에이전트는 작업에 필요한
스킬의 `SKILL.md`만 `resources/skills/<스킬>/SKILL.md` 경로에서 직접 읽습니다.
등록·안내 문구는 `src/services/documentSkills.ts`에서 관리합니다.

## 런타임 의존성 (선택 — 번들에 포함되지 않음)

Anthropic의 `docx`·`pptx`·`xlsx` 스킬은 Python/Node/LibreOffice 도구 체인을
전제로 한 지침입니다. Hwpcolab-agent는 이 도구들이 모든 PC에 설치되어 있다고
가정하지 않습니다. HWP·HWPX·DOCX·PPTX·XLSX·PDF 첨부의 읽기/파싱은 번들된
**Kordoc** 엔진(`resources/kordoc/`)이 LibreOffice 없이 처리합니다.
각 스킬 폴더의 스크립트는 참고·선택용 유틸리티입니다.

| 스킬 | 스크립트 | 선택적 도구/패키지 |
| --- | --- | --- |
| `docx` | `accept_changes.py`, `comment.py`, `merge_runs.py`, `office/validate.py` | Python 3, `defusedxml`, Node `docx`, LibreOffice `soffice`(PDF/미리보기/변환), `pandoc`, `pdftoppm` |
| `pptx` | `add_slide.py`, `apply_theme.js`, `clean.py`, `slide_text.py`, `thumbnail.py`, `office/validate.py` | Python 3, `defusedxml`, `python-pptx`, `Pillow`, Node `pptxgenjs`, LibreOffice `soffice`, `pdftoppm` |
| `xlsx` | `recalc.py` | Python 3, `openpyxl`, `pandas`, `markitdown`, LibreOffice `soffice` |

도구가 없어도 Kordoc의 파싱·패치 기능으로 읽기와 본문 텍스트 편집은
가능하며, 스킬별 보조 스크립트만 해당 외부 의존성을 요구합니다.

라이선스·출처는 `ATTRIBUTION.md`를 참고하십시오(Apache-2.0).
