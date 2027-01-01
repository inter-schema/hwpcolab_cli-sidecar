# Hwpcolab-agent

<div align="center">

![Hwpcolab-agent](https://img.shields.io/badge/Hwpcolab--agent-Agent_CLI_HWP_IDE-2563eb?style=for-the-badge)
<br/>

[![GPL-3.0 License](https://img.shields.io/badge/License-GPL_v3.0-blue.svg)](./LICENSE)
[![Tauri v2](https://img.shields.io/badge/Tauri-v2.0-orange.svg)](https://v2.tauri.app/)
[![React 19](https://img.shields.io/badge/React-19.0-61dafb.svg)](https://react.dev/)
[![Engine](https://img.shields.io/badge/Engine-Kordoc%204.26.40%20%2B%20rhwp%20viewer-purple.svg)](https://www.npmjs.com/package/kordoc)

**외부 Agent CLI와 문서 스킬 패키지로 한글(HWP/HWPX) 문서를 함께 작성·편집하는 데스크톱 IDE**

</div>

> **저장소 이름 안내:** 이 저장소는 GitHub에서 현재 `inter-schema/hwpcolab_cli-sidecar`(옛 URL `inter-schema/hwpcolab_2.0_develop`은 리다이렉트)로 제공되며, `Hwpcolab-agent`로의 이름 변경이 예정되어 있습니다.  
> 같은 계정의 [`inter-schema/Hwpcolab`](https://github.com/inter-schema/Hwpcolab)은 **내장 AI 에이전트(API/Ollama 공급자 직접 연결)** 에디션이고, 이 저장소는 **외부 Agent CLI(Claude Code·Gemini CLI·Codex 등) + `resources/skills/` 스킬 패키지** 에디션입니다. 두 제품은 서로 다른 앱입니다.

---

## 1. Hwpcolab-agent란?

Hwpcolab-agent는 한글 문서(HWP/HWPX)를 **사람이 rhwp WASM 뷰어/에디터에서 직접 보고 고치고**, 같은 문서를 **외부 에이전트 CLI가 스킬(`SKILL.md` + CLI)을 통해 읽고 고치는** 로컬 데스크톱 워크스페이스입니다.

- **에디터 코어:** [`rhwp-studio`](https://github.com/hahnlee/rhwp)(`third_party/rhwp/rhwp-studio`)를 직접 호스팅하고, `rhwp` WASM 뷰어(`public/vendor/rhwp/*`, `src/core/rhwpEngine.ts`)는 그대로 유지합니다.
- **문서 엔진:** 기본 엔진이 `claw-hwp`에서 **Kordoc(`kordoc@4.26.40`, MIT)** 으로 교체되었습니다. Kordoc은 `resources/kordoc/`에 벤더링되어 `npm install` 없이 Node.js 20+ 만으로 동작하는 제로 설정 사이드카입니다.
- **에이전트:** 내장 AI 채팅 사이드바가 아니라, **도킹형 Agent CLI 터미널 패널**(`AgentCliPanel`)에서 설치된 로컬 CLI(`claude`, `gemini`, `codex` 또는 사용자 정의 프리셋)를 실행합니다. CLI에는 현재 문서 경로·작성 메모리·선택 영역·첨부 컨텍스트·문서 스킬 안내가 환경 변수와 파일로 전달됩니다.
- **문서 스킬:** `resources/skills/` 아래 스킬별 폴더(`SKILL.md`)로 보관하며, **문서나 파일이 첨부되면 형식·확장자와 무관하게** 사용 가능한 스킬 목록과 경로가 AI에게 안내됩니다. 스킬 본문은 AI가 필요할 때만 읽습니다.
- **안전장치:** 스테이징 격리, 시각적 Diff 리뷰 오버레이(`RhwpDiffReviewOverlay`), Policy Guard(G2 수정 제외 셀·G4 기존 문서 보호), PII 마스킹·제외 영역, 외부 CLI에 마스킹 사본 전달, ZIP 폭탄 방어, 인자 배열 기반 스킬 실행(셸 미경유), 개발 API Origin/Host 경계가 포함됩니다.

![Hwpcolab-agent 웹 UI 프리뷰](docs/screenshots/web-ui-preview.png)

> 위 이미지는 **브라우저(Vite 개발 서버 `vite` + 헤드리스 Chromium)에서 렌더링한 웹 UI 프리뷰**입니다. 네이티브 Tauri 데스크톱 창이 아니며 Tauri IPC 대신 Vite 개발 브리지로 동작합니다. 앱 내부의 상단 표기(예: `HOP-Claw`)는 아직 이전 제품명을 사용합니다.

---

## 2. `Hwpcolab`(내장 에이전트)와 무엇이 다른가요?

| 항목 | [`inter-schema/Hwpcolab`](https://github.com/inter-schema/Hwpcolab) | **Hwpcolab-agent** (이 저장소) |
| --- | --- | --- |
| 에이전트 | 앱 내장 AI 오케스트레이터(API 키·Ollama 공급자 연결) | **외부 Agent CLI** (Claude Code·Gemini CLI·Codex·사용자 정의 프리셋) |
| AI 인터페이스 | AI 사이드바 + 도구 호출(`load_skill` 등) | **도킹형 CLI 터미널**(`AgentCliPanel`) + 환경 변수·컨텍스트 파일 |
| 스킬 전달 | 내장 에이전트 도구 `load_skill` | `$HWP_SKILLS_NOTICE_PATH`·`$HWP_ATTACHMENTS_CONTEXT_PATH`·`$HWP_SKILLS_DIR` |
| 문서 엔진 | Kordoc + 호환 계층 | **Kordoc + 호환 계층** (동일 방식, 이 저장소에서 먼저 적용) |
| 뷰어/에디터 | rhwp | **rhwp-studio 직접 호스팅 + `rhwp` WASM 뷰어 유지** |
| UI | 내장 에이전트 UI | rhwp-studio 캔버스 + Diff 리뷰 오버레이 + 로즈/에스프레소 배색 |

---

## 3. 빠른 시작

### 요구 사항

- **Node.js 20 이상** (Kordoc 사이드카·스킬 CLI 실행에 필요)
- Rust/Cargo 1.75 이상 (네이티브 Tauri 데스크톱 빌드 시)
- OS: Windows 10/11, macOS, Linux(WebKitGTK 계열 개발 패키지 필요)

### 설치 및 웹 UI 실행

```bash
git clone https://github.com/inter-schema/hwpcolab_cli-sidecar.git
cd hwpcolab_cli-sidecar
npm ci --no-audit --no-fund
npm run dev        # Vite 개발 서버 (127.0.0.1:3000)
```

Vite 개발 서버에서는 `/__hop_claw_api/*` 로컬 브리지가 `resources/kordoc/scripts`의 Kordoc 어댑터와 스킬 CLI를 대신 실행하므로, Tauri 없이도 웹 UI를 둘러볼 수 있습니다. (네이티브 파일 선택·창 드래그 앤 드롭 등 Tauri IPC 기능은 동작하지 않습니다.)

### Tauri 데스크톱 실행/빌드

```bash
npm run tauri dev      # 데스크톱 개발 모드
npm run tauri build    # 설치 파일 빌드 (Windows NSIS/MSI 등)
```

### 검사 명령

```bash
npm test                          # Vitest 단위·엔진 통합 테스트
npm run lint                      # tsc --noEmit 타입 검사
npm run build                     # 타입 검사 + Vite 프로덕션 빌드
npm audit --audit-level=high      # CI 보안 감사 게이트
```

---

## 4. 에이전트 CLI 패널

`AgentCliPanel`은 앱 오른쪽/아래쪽에 도킹되는 터미널로, 사용자가 직접 입력한 명령을 현재 `cwd`(저장소 루트)에서 실행합니다.

- **프리셋:** Claude Code(`claude`), Gemini CLI(`gemini`), Codex(`codex`), HWP Skill Shell(`bash`), 사용자 정의 CLI 프리셋 추가/삭제
- **세션 탭:** 여러 터미널 세션 탭, 탭별 출력 기록
- **컨텍스트 주입 버튼:** 선택 영역(`$HWP_SELECTION_JSON`), 작성 메모리(`$HWP_WRITING_MEMORY_PATH`), 참고자료 추출(`ref-extract`)
- **도구 드로어:** `hwp-cli inspect`, `layout-check`, `official-format --apply`, 선택 셀 중첩 표 삽입 원클릭 실행(인자 배열 전달, 셸 보간 없음)
- **외부 수정 감지:** 스테이징 파일이 외부 CLI에 의해 바뀌면 자동 감지해 Diff 리뷰 오버레이를 엽니다.

### CLI에 전달되는 환경 변수

| 환경 변수 | 내용 |
| --- | --- |
| `HWP_STAGING_PATH` | 현재 편집 중인 스테이징 문서 경로 (PII 보호 ON + HWPX이면 마스킹 사본 경로) |
| `HWP_WRITING_MEMORY_PATH` | 활성 작성 메모리 파일 경로 |
| `HWP_SELECTION_JSON` | 캔버스에서 선택한 표 셀/문단 좌표 JSON |
| `HWP_SKILLS_DIR` | 스킬 루트 디렉터리 (`resources/skills`) |
| `HWP_SKILLS_NOTICE_PATH` | **형식 무관 문서 스킬 안내 파일** (`active_skills_notice.md`) |
| `HWP_ATTACHMENTS_CONTEXT_PATH` | 첨부 파일별로 미리 파싱된 텍스트·표 컨텍스트 (`active_attachments_context.md`) |
| `PATH` | `resources/skills/bin`이 앞에 추가되어 `hwp-cli`, `ref-extract`를 바로 호출 가능 |

---

## 5. 문서 스킬 (`resources/skills/`)

스킬은 폴더별 `SKILL.md`로 저장되며, 전체 본문은 프롬프트에 상시 주입하지 않습니다.

| 스킬 | 위치 | CLI/스크립트 | 라이선스 | 출처 |
| --- | --- | --- | --- | --- |
| `hwp-document-editor` | `resources/skills/hwp-document-editor/SKILL.md` | `hwp-cli` (`inspect`, `layout-check`, `lint-ops`, `edit`, `nested-table`, `official-format`, `create`, `unpack`, `pack`, `validate`) | GPL-3.0-or-later | 내장 |
| `reference-extractor` | `resources/skills/reference-extractor/SKILL.md` | `ref-extract` (XLSX·DOCX·HWP/HWPX·PDF·텍스트 → 마크다운/JSON) | GPL-3.0-or-later | 내장 |
| `docx` | `resources/skills/docx/SKILL.md` | `scripts/*.py`, `scripts/office/*` | Apache-2.0 (`LICENSE.txt`) | [`anthropics/skills`](https://github.com/anthropics/skills) |
| `pptx` | `resources/skills/pptx/SKILL.md` | `scripts/*.py`, `scripts/apply_theme.js` | Apache-2.0 (`LICENSE.txt`) | `anthropics/skills` |
| `xlsx` | `resources/skills/xlsx/SKILL.md` | `scripts/recalc.py`, `scripts/office/*` | Apache-2.0 (`LICENSE.txt`) | `anthropics/skills` |

자세한 내용과 외부 의존성 표는 [`resources/skills/README.md`](resources/skills/README.md), Anthropic 스킬 출처·라이선스는 [`resources/skills/ATTRIBUTION.md`](resources/skills/ATTRIBUTION.md)를 참고하십시오.

### 형식 무관 첨부 인식

HWP/HWPX 문서를 열거나 **어떤 파일이든**(확장자·형식 무관) 드래그 앤 드롭으로 첨부하면:

1. 첨부 파일은 파서가 아는 형식이면 텍스트·표를 추출하고(`docx`는 브라우저 DOM 파서, `xlsx/xls/csv`는 SheetJS, `pdf`는 PDF.js, `hwp/hwpx/pptx` 및 기타 형식은 Kordoc), 모르는 형식이어도 첨부 목록에 남고 Kordoc 추출을 시도합니다.
2. `$HWP_SKILLS_NOTICE_PATH` 파일에 **5개 스킬 전체의 이름·요약·`SKILL.md` 경로**와 이번에 첨부된 파일 목록이 기록됩니다. 확장자에 따라 안내를 생략하거나 바꾸지 않습니다.
3. 첨부 파일이 있으면 `$HWP_ATTACHMENTS_CONTEXT_PATH` 파일에 파일별 파싱 결과가 기록됩니다.
4. 등록·안내 문구는 `src/services/documentSkills.ts`에서 관리하며, 앱 UI의 도구 드로어에도 같은 환경 변수가 표시됩니다.

### Anthropic 문서 스킬의 선택적 외부 의존성

`docx`·`pptx`·`xlsx` 스킬은 원래 Python/Node/LibreOffice 도구 체인을 전제로 한 지침입니다. Hwpcolab-agent는 이들이 모든 PC에 설치되어 있다고 가정하지 않습니다.

- **기본 읽기/파싱은 Kordoc으로 LibreOffice 없이 동작**합니다.
- `docx`: Python 3, `defusedxml`, Node `docx`, LibreOffice `soffice`, `pandoc`, `pdftoppm` (선택)
- `pptx`: Python 3, `defusedxml`, `python-pptx`, `Pillow`, Node `pptxgenjs`, LibreOffice `soffice`, `pdftoppm` (선택)
- `xlsx`: Python 3, `openpyxl`, `pandas`, `markitdown`, LibreOffice `soffice` (선택)

---

## 6. 엔진 아키텍처: Kordoc + 호환 계층 + rhwp 뷰어

```
┌──────────────────────────── Hwpcolab-agent (Tauri v2 / React 19) ─────────────────────────────┐
│  rhwp-studio 캔버스 (third_party/rhwp/rhwp-studio)   ← rhwp WASM 뷰어(public/vendor/rhwp)      │
│  RhwpDiffReviewOverlay (변경 전/후 시각 Diff)   Writing Memory   PII 마스킹·제외 영역            │
│  AgentCliPanel ──▶ 외부 Agent CLI / hwp-cli / ref-extract                                       │
└───────────────────────────────────────┬──────────────────────────────────────────────────────────┘
                                        │ runtimeInvoke  (Tauri IPC 또는 /__hop_claw_api/*)
                                        ▼
┌─────────────────────────── kordoc_bridge.rs / Vite dev bridge ────────────────────────────────┐
│  inspect_document · extract_markdown · execute_claw_ops · execute_skill_command                 │
│  execute_agent_cli_command · sync_writing_memory_file · sync_agent_context_file                 │
└───────────────────────────────────────┬──────────────────────────────────────────────────────────┘
                                        ▼  Node.js 20+ (제로 설정, npm install 불필요)
┌────────────────────────────── resources/kordoc/scripts ───────────────────────────────────────┐
│  kordoc_extract.cjs  ── Kordoc parse (HWP·HWPX·DOCX·PPTX·XLSX·PDF …) → 마크다운/검사/JSON     │
│  kordoc_edit.cjs     ── Policy Guard 사전 검증 → Kordoc 네이티브 패치(parse→IR→patchHwpx/Hwp)   │
│         └─ 미지원 세부 연산은 호환 계층으로 단일 연산 위임                                       │
│  hwpx_xml_ops.mjs (OWPML 세부 연산 + 엔진 레벨 Policy Guard)                                     │
│  hwp_xml_ops.mjs + cell-patch.js (HWP 5.x 레거시 연산, rhwp WASM 에디터)                          │
│  security-guard.mjs (ZIP 폭탄 한도·G2/G4 정책), lib/kordoc.cjs (IR 헬퍼)                        │
│  vendor/kordoc (kordoc@4.26.40 MIT) + vendor/deps (cfb·jszip·markdown-it·zod·fflate …)         │
└───────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Kordoc이 직접 처리하는 것

- 모든 지원 형식(HWP 5.x, HWPX, DOCX, PPTX, XLSX, PDF 등)의 마크다운 추출과 문서/표 검사(`inspect_document`, `extract_markdown`, 첨부 파싱)
- 빈 `.hwpx` 생성(`markdownToHwpx("")`)
- 공통 텍스트 편집: `set_cell_text`, `replace_text`, `set_paragraph_text`, `append_paragraph`, `append_heading`, 행 추가/삭제, HWPX `place_seal` — `parse → IR 편집 → blocksToMarkdown → patchHwpx / patchHwp`

### 호환 계층으로 위임하는 것

Kordoc 패치 API가 다루지 않는 셀 정렬·테두리·배경·병합·분할·너비·이미지·중첩 표 등 세밀한 연산은 `hwpx_xml_ops.mjs`(OWPML) 또는 `hwp_xml_ops.mjs` + `cell-patch.js`(HWP 5.x)로 한 연산씩 위임합니다. 혼합 배치는 임시 파일에 순차 적용 후 원자적으로 기록합니다.

### Policy Guard (엔진 레벨)

`kordoc_edit.cjs`는 문서를 건드리기 전에 배치 전체를 검증합니다 — G4(기존 문서에 `setup_document` 금지), G2(`policyContext.excludedRegions`의 수정 제외 셀), 중첩 표 크기(1×1~8×8), 음수 좌표. 위임 연산에도 같은 `policyContext`가 전달되고 `hwpx_xml_ops.mjs`가 자체 `validateHwpxOperations()`를 다시 실행합니다. 위반 시 `Policy Guard 위반`으로 배치를 거부하고 파일은 바이트 단위로 그대로 남습니다.

### rhwp 뷰어는 유지

- 뷰어 자산 `public/vendor/rhwp/rhwp.js`, `rhwp_bg.wasm`과 `src/core/rhwpEngine.ts`는 그대로 유지됩니다.
- 호환 모듈·스킬 CLI가 쓰는 `rhwp` 벤더 사본은 `resources/kordoc/scripts/vendor/rhwp/`로 이동했습니다(`tsconfig.json`의 `@wasm/*`, `vite.config.ts` 별칭 갱신).

---

## 7. 개인정보 보호와 보안 경계

| 경계 | 내용 |
| --- | --- |
| 스테이징 격리 | 원본 문서는 직접 수정하지 않고 스테이징 사본에서 편집·Diff 검토 후 "원본 저장"으로 반영 |
| 시각 Diff 리뷰 | `RhwpDiffReviewOverlay`에서 변경 전/후를 비교하고 수락/반려 |
| PII 마스킹 | 주민등록번호·전화번호·이메일 등 패턴을 가명 토큰으로 치환(선택, 기본 OFF) |
| 수정 제외 영역 | 특정 셀/단락을 AI 편집 제외로 지정 → Policy Guard G2로 엔진 레벨 차단 |
| 마스킹 사본 | PII 보호 ON + HWPX이면 외부 CLI에는 마스킹 사본(`*.masked.hwpx`)만 전달하고, 편집 복원 시 제외 셀 변경을 되돌림 |
| 인자 배열 스킬 실행 | `execute_skill_command`는 셸을 거치지 않고 스크립트+인자 배열로 실행(파일명 주입 차단) |
| ZIP 폭탄 방어 | 압축 해제 전 메타데이터 검사 + 해제 중 크기·엔트리 수·압축률(120배) 한도 |
| 컨텍스트 파일 이름 | `sync_agent_context_file`은 영숫자·`.`·`_`·`-`만 허용하고 경로 탈출을 거부 |
| 개발 API 경계 | `/__hop_claw_api/*`는 Host/Origin/Referer 검사, 정적 경로는 경로 탈출 차단 |

정규식 기반 PII 마스킹은 누락·오탐이 있을 수 있으므로 민감 문서는 자동 마스킹만 믿지 말고 검토하거나 로컬 CLI/모델을 사용하십시오. 외부 Agent CLI로 보내는 프롬프트·첨부 컨텍스트는 해당 CLI 공급자의 정책을 따릅니다.

---

## 8. 작성 메모리 (Writing Memory)

반복해서 쓰는 문서 양식·문체·용어 규칙을 메모리로 저장하고, CLI 터미널에 `$HWP_WRITING_MEMORY_PATH` 파일로 전달합니다. 메모리 생성 시 입력/결과에 PII 패턴 검사·비식별화가 포함됩니다.

---

## 9. 지원 범위와 제한

| 항목 | 범위·제한 |
| --- | --- |
| 문서 형식 | HWP 5.x, HWPX 열기·편집·저장 |
| 첨부 형식 | DOCX, XLSX/XLS/CSV, PPTX, PDF, HWP/HWPX, TXT/MD/JSON, 이미지, 그 외 형식(첨부 유지 + Kordoc 추출 시도) |
| 첨부 크기 | 파일당 최대 128 MiB |
| 중첩 표 | HWPX 전용 (HWP 바이너리 미지원) |
| PDF | 브라우저 파서는 최대 30페이지 텍스트 추출, Kordoc 추출은 별도 |
| 이미지 | 문서 삽입용 경로로 처리, OCR·시각 구조 변환 없음 |
| 네이티브 Tauri 빌드 | Windows/macOS/Linux 데스크톱 툴체인 필요. 웹 UI는 Vite로 실행 가능하지만 Tauri IPC·파일 선택은 미동작 |
| 스킬 보조 스크립트 | `docx`·`pptx`·`xlsx`의 Python/Node 스크립트는 외부 도구가 설치된 경우에만 사용 가능 |

---

## 10. 저장소 구조

| 경로 | 역할 |
| --- | --- |
| `src/components/terminal/AgentCliPanel.tsx` | 도킹형 Agent CLI 터미널 패널 |
| `src/components/viewer/RhwpDiffReviewOverlay.tsx` | 변경 전/후 시각 Diff 리뷰 오버레이 |
| `src/components/viewer/HopEditorHost.tsx` | rhwp-studio 캔버스 호스트 |
| `src/services/documentSkills.ts` | 문서 스킬 레지스트리·형식 무관 첨부 스킬 안내 |
| `src/services/policyGuard.ts`, `src/services/devApiSecurity.ts` | 편집 정책·개발 API 보안 |
| `src/core/multiFileParser.ts` | 첨부 파일 파서(Kordoc·SheetJS·PDF.js·DOM) |
| `src/core/rhwpEngine.ts` | rhwp WASM 뷰어 로더 |
| `src/core/opTranslator.ts` | 편집 연산 → Kordoc 어댑터 페이로드 변환 |
| `src/store/useDocStore.ts` | 문서 세션·스테이징·CLI 실행·컨텍스트 동기화 |
| `src-tauri/src/commands/kordoc_bridge.rs` | Tauri 명령 브리지(Kordoc extract/edit, 스킬 실행, 컨텍스트 파일) |
| `resources/kordoc/` | 벤더링된 Kordoc 런타임 + 어댑터 + 호환 계층 |
| `resources/skills/` | 문서 스킬(`hwp-document-editor`, `reference-extractor`, `docx`, `pptx`, `xlsx`) |
| `public/vendor/rhwp/` | rhwp WASM 뷰어 (유지) |
| `third_party/rhwp/rhwp-studio/` | rhwp-studio 에디터 소스 |
| `samples/` | 샘플 HWP/HWPX/XLSX 문서 |
| `tests/` | Playwright/E2E 검증 스크립트 |

---

## 11. 라이선스 및 오픈소스 기반

본 프로젝트는 **[GNU General Public License v3.0 or later](./LICENSE)**에 따라 배포됩니다.

주요 기반 프로젝트:

- [Kordoc](https://www.npmjs.com/package/kordoc) (`kordoc@4.26.40`, MIT) — 문서 파싱·편집·생성 엔진 (`resources/kordoc/vendor/kordoc/LICENSE`, `NOTICE`)
- [@rhwp/core](https://github.com/hahnlee/rhwp) (MIT) — WASM 기반 HWP/HWPX 뷰어·에디터
- [anthropics/skills](https://github.com/anthropics/skills) (Apache-2.0) — `docx`, `pptx`, `xlsx` 문서 스킬 (`resources/skills/ATTRIBUTION.md`, 각 스킬의 `LICENSE.txt`)
- [SheetJS CFB](https://github.com/SheetJS/sheetjs) (Apache-2.0) — OLE/CFB 복합 파일 처리
- [fflate](https://github.com/101arrowz/fflate) (MIT) — ZIP 처리
- [golbin/hop](https://github.com/golbin/hop) — 한글 문서 뷰어·편집 UI 기반

각 오픈소스 구성 요소의 저작권과 라이선스는 해당 프로젝트 및 배포 파일의 고지를 따릅니다. 벤더링된 의존성은 각 폴더의 `LICENSE`·`NOTICE` 파일에 그대로 유지되어 있습니다.
