/**
 * Document skill registry + format-agnostic attachment notice.
 *
 * Every document skill bundled with HWPcolab-agent lives in its own folder
 * under `resources/skills/<name>/SKILL.md` and is read on demand: the external
 * agent CLI receives only a short notice (written to `$HWP_SKILLS_NOTICE_PATH`)
 * that tells it which skills exist, where their SKILL.md files are, and how to
 * call them. The full SKILL.md text is never pushed into the prompt.
 *
 * The notice is emitted whenever ANY file is attached (the open document or any
 * dropped attachment), regardless of the file's format or extension — even an
 * unknown extension still gets the same skills list.
 */

export type DocumentSkillName =
  | "hwp-document-editor"
  | "reference-extractor"
  | "docx"
  | "pptx"
  | "xlsx";

export interface DocumentSkillSummary {
  name: DocumentSkillName;
  /** Short Korean summary used in the attachment notice. */
  summary: string;
  /** Full description parsed from SKILL.md frontmatter (falls back to the summary). */
  description: string;
  /** Workspace-relative path of the skill instructions. */
  path: string;
  /** CLI entry point when the skill ships one. */
  cli?: string;
  /** Upstream license note. */
  license: string;
  /** Source of the skill folder. */
  origin: "builtin" | "anthropic";
}

export interface AttachedFileDescriptor {
  fileName: string;
  /** Parser classification ("hwp", "docx", "pptx", "excel", "pdf", "image", "text", "unknown", ...). */
  kind?: string;
  /** Local path of the attachment (if known). */
  filePath?: string;
}

export const SKILLS_NOTICE_FILE_NAME = "active_skills_notice.md";
export const ATTACHMENTS_CONTEXT_FILE_NAME = "active_attachments_context.md";
export const SKILLS_NOTICE_HEADER = "### [문서 스킬 안내]";

export const DOCUMENT_SKILL_NAMES: DocumentSkillName[] = [
  "hwp-document-editor",
  "reference-extractor",
  "docx",
  "pptx",
  "xlsx",
];

const SKILL_METADATA: Record<
  DocumentSkillName,
  { summary: string; cli?: string; license: string; origin: "builtin" | "anthropic" }
> = {
  "hwp-document-editor": {
    summary:
      "HWP/HWPX 구조 검사·레이아웃 진단·공문서 규격 교정·중첩 표·편집·생성을 수행하는 `hwp-cli` CLI 지침",
    cli: "hwp-cli",
    license: "GPL-3.0-or-later",
    origin: "builtin",
  },
  "reference-extractor": {
    summary: "참고자료(XLSX·DOCX·HWP/HWPX·PDF 등)에서 문단과 표를 마크다운/JSON으로 추출하는 `ref-extract` CLI 지침",
    cli: "ref-extract",
    license: "GPL-3.0-or-later",
    origin: "builtin",
  },
  docx: {
    summary: "Word 문서(.docx/.dotx) 생성·편집·분석 지침과 참고 스크립트",
    license: "Apache-2.0 (resources/skills/docx/LICENSE.txt)",
    origin: "anthropic",
  },
  pptx: {
    summary: "PowerPoint(.pptx/.potx) 생성·편집·분석 지침과 참고 스크립트",
    license: "Apache-2.0 (resources/skills/pptx/LICENSE.txt)",
    origin: "anthropic",
  },
  xlsx: {
    summary: "스프레드시트(.xlsx/.xlsm/.csv) 생성·편집·분석 지침과 참고 스크립트",
    license: "Apache-2.0 (resources/skills/xlsx/LICENSE.txt)",
    origin: "anthropic",
  },
};

const SKILL_MODULES = import.meta.glob("../../resources/skills/*/SKILL.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

function unquoteYamlScalar(raw: string): string {
  const value = raw.trim();
  if (value.startsWith('"') && value.endsWith('"')) {
    try {
      return JSON.parse(value);
    } catch {
      return value.slice(1, -1);
    }
  }
  if (value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1).replace(/''/g, "'");
  }
  return value;
}

export function parseSkillFrontmatter(markdown: string): {
  name?: string;
  description?: string;
  license?: string;
  body: string;
} {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) {
    return { body: markdown };
  }
  const frontmatter = match[1];
  const body = markdown.slice(match[0].length);
  let name: string | undefined;
  let description: string | undefined;
  let license: string | undefined;
  let currentKey: string | null = null;
  const descriptionLines: string[] = [];

  for (const line of frontmatter.split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (kv) {
      currentKey = kv[1];
      const value = unquoteYamlScalar(kv[2]);
      if (currentKey === "name") name = value;
      else if (currentKey === "description") {
        description = value;
        descriptionLines.push(value);
      } else if (currentKey === "license") license = value;
      continue;
    }
    // Multi-line folded/literal YAML scalars (continuation lines are indented).
    if (currentKey === "description" && /^\s+\S/.test(line)) {
      descriptionLines.push(line.trim());
    } else if (/^\S/.test(line)) {
      currentKey = null;
    }
  }

  if (descriptionLines.length > 0) {
    description = descriptionLines.join(" ").replace(/\s+/g, " ").trim();
  }

  return { name, description, license, body };
}

function findSkillModule(name: DocumentSkillName): string | null {
  const suffix = `resources/skills/${name}/SKILL.md`;
  for (const [key, raw] of Object.entries(SKILL_MODULES)) {
    if (key.replace(/\\/g, "/").endsWith(suffix)) {
      return String(raw);
    }
  }
  return null;
}

export function listDocumentSkills(): DocumentSkillSummary[] {
  return DOCUMENT_SKILL_NAMES.map((name) => {
    const meta = SKILL_METADATA[name];
    const raw = findSkillModule(name);
    const parsed = raw ? parseSkillFrontmatter(raw) : null;
    return {
      name,
      summary: meta.summary,
      description: parsed?.description || meta.summary,
      path: `resources/skills/${name}/SKILL.md`,
      ...(meta.cli ? { cli: meta.cli } : {}),
      license: meta.license,
      origin: meta.origin,
    };
  });
}

/**
 * Concise, format-agnostic notice. It tells the AI which document skills exist
 * and where their instructions are, without dumping any SKILL.md body.
 * Never branches on the attached file's extension.
 */
export function buildAttachmentSkillNotice(attachedFiles: AttachedFileDescriptor[] = []): string {
  const lines: string[] = [
    SKILLS_NOTICE_HEADER,
    "첨부 파일의 형식·확장자와 관계없이, 문서 작업이 필요하면 아래 스킬의 SKILL.md를 필요할 때만 열어 지침을 따를 수 있습니다. 전체 SKILL.md 내용은 미리 넣지 않았습니다.",
  ];
  for (const skill of listDocumentSkills()) {
    const cli = skill.cli ? ` — CLI \`${skill.cli}\`` : "";
    lines.push(`- \`${skill.name}\`: ${skill.summary}${cli} · \`${skill.path}\``);
  }
  if (attachedFiles.length > 0) {
    const listed = attachedFiles
      .map((f) => `${f.fileName}${f.kind ? ` (${f.kind})` : ""}`)
      .join(", ");
    lines.push(`이번에 첨부된 파일(${attachedFiles.length}건): ${listed}`);
  } else {
    lines.push("이번에 첨부된 파일: 현재 편집 중인 문서($HWP_STAGING_PATH)");
  }
  lines.push(
    "문서 읽기/파싱은 기본 Kordoc 엔진(resources/kordoc/scripts/kordoc_extract.cjs)이 처리하며, docx/pptx/xlsx 스킬의 외부 도구(Python, LibreOffice, pandoc 등)는 사용자 PC에 설치된 경우에만 사용할 수 있습니다."
  );
  return lines.join("\n");
}

/**
 * Context file handed to the external agent CLI through
 * `$HWP_SKILLS_NOTICE_PATH`. Ends with a trailing newline for easy `cat`.
 */
export function buildSkillsNoticeFile(attachedFiles: AttachedFileDescriptor[] = []): string {
  return `${buildAttachmentSkillNotice(attachedFiles)}\n`;
}

export interface AttachmentContextEntry {
  fileName: string;
  filePath?: string;
  kind?: string;
  markdownSummary?: string;
}

export const ATTACHMENT_CONTEXT_MAX_CHARS_PER_FILE = 24_000;

/**
 * Markdown given to the external agent CLI through
 * `$HWP_ATTACHMENTS_CONTEXT_PATH`: one section per attached file with the
 * text/tables already parsed by the app (Kordoc / SheetJS / DOMParser / PDF.js).
 */
export function buildAttachmentsContext(entries: AttachmentContextEntry[]): string {
  const sections: string[] = [SKILLS_NOTICE_HEADER, buildAttachmentSkillNotice(entries.map((e) => ({
    fileName: e.fileName,
    kind: e.kind,
    filePath: e.filePath,
  }))), ""];

  if (entries.length === 0) {
    sections.push("# 첨부된 참고자료가 없습니다.\n");
    return sections.join("\n");
  }

  entries.forEach((entry, index) => {
    sections.push(`## 첨부 ${index + 1}: ${entry.fileName}`);
    sections.push(`- 종류: ${entry.kind || "unknown"}`);
    if (entry.filePath) sections.push(`- 경로: ${entry.filePath}`);
    const body = String(entry.markdownSummary ?? "").trim();
    if (body) {
      const clipped =
        body.length > ATTACHMENT_CONTEXT_MAX_CHARS_PER_FILE
          ? `${body.slice(0, ATTACHMENT_CONTEXT_MAX_CHARS_PER_FILE)}\n…[이하 ${body.length - ATTACHMENT_CONTEXT_MAX_CHARS_PER_FILE}자 생략]`
          : body;
      sections.push("", clipped);
    }
    sections.push("");
  });

  return sections.join("\n");
}
