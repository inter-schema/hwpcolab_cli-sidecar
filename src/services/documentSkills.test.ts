import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  ATTACHMENTS_CONTEXT_FILE_NAME,
  DOCUMENT_SKILL_NAMES,
  SKILLS_NOTICE_FILE_NAME,
  SKILLS_NOTICE_HEADER,
  buildAttachmentSkillNotice,
  buildAttachmentsContext,
  buildSkillsNoticeFile,
  listDocumentSkills,
  parseSkillFrontmatter,
} from "./documentSkills";

describe("documentSkills.ts - Document skill registry & format-agnostic attachment notice", () => {
  it("lists the five bundled skills, each with an on-disk SKILL.md and license file", () => {
    const list = listDocumentSkills();
    expect(list.map((s) => s.name)).toEqual([
      "hwp-document-editor",
      "reference-extractor",
      "docx",
      "pptx",
      "xlsx",
    ]);
    expect(DOCUMENT_SKILL_NAMES).toHaveLength(5);
    for (const skill of list) {
      const diskPath = path.resolve(process.cwd(), skill.path);
      expect(fs.existsSync(diskPath)).toBe(true);
      expect(skill.description.length).toBeGreaterThan(10);
      expect(skill.summary.length).toBeGreaterThan(10);
      if (skill.origin === "anthropic") {
        expect(fs.existsSync(path.resolve(process.cwd(), `resources/skills/${skill.name}/LICENSE.txt`))).toBe(true);
        expect(skill.license).toContain("Apache-2.0");
      } else {
        expect(skill.cli).toBeTruthy();
        expect(skill.license).toContain("GPL-3.0");
      }
    }
  });

  it("parses YAML frontmatter including quoted descriptions", () => {
    const md = [
      "---",
      "name: demo",
      'description: "Use when \\"deck\\" or .pptx is involved"',
      "license: Apache-2.0",
      "---",
      "",
      "# Body",
      "hello",
    ].join("\n");
    const parsed = parseSkillFrontmatter(md);
    expect(parsed.name).toBe("demo");
    expect(parsed.description).toBe('Use when "deck" or .pptx is involved');
    expect(parsed.license).toBe("Apache-2.0");
    expect(parsed.body.trim()).toBe("# Body\nhello");
  });

  it("builds a concise notice naming every skill, its SKILL.md path, and its CLI", () => {
    const notice = buildAttachmentSkillNotice();
    expect(notice).toContain(SKILLS_NOTICE_HEADER);
    for (const name of DOCUMENT_SKILL_NAMES) {
      expect(notice).toContain(`\`${name}\``);
      expect(notice).toContain(`resources/skills/${name}/SKILL.md`);
    }
    expect(notice).toContain("hwp-cli");
    expect(notice).toContain("ref-extract");
    expect(notice).toMatch(/형식·확장자와 관계없이/);
    // The full SKILL.md bodies must never be injected into the notice.
    expect(notice.length).toBeLessThan(2000);
    expect(notice).not.toContain("DOCX creation");
    expect(notice).not.toContain("PPTX creation");
  });

  it("emits the same five-skill notice for any attached file, including unknown extensions", () => {
    const unknownExt = buildAttachmentSkillNotice([{ fileName: "mystery.xyz", kind: "unknown" }]);
    const pptx = buildAttachmentSkillNotice([{ fileName: "deck.pptx", kind: "pptx" }]);
    const doc = buildAttachmentSkillNotice([{ fileName: "report.hwpx", kind: "hwpx" }]);

    for (const notice of [unknownExt, pptx, doc]) {
      expect(notice).toContain(SKILLS_NOTICE_HEADER);
      for (const name of DOCUMENT_SKILL_NAMES) {
        expect(notice).toContain(name);
      }
    }
    expect(unknownExt).toContain("mystery.xyz (unknown)");
    expect(unknownExt).toContain("첨부된 파일(1건)");
    expect(pptx).toContain("deck.pptx (pptx)");
    expect(doc).toContain("report.hwpx (hwpx)");
  });

  it("lists multiple attachments (document + dropped files) without depending on format", () => {
    const notice = buildAttachmentSkillNotice([
      { fileName: "report.hwp", kind: "hwp" },
      { fileName: "budget.xlsx", kind: "excel" },
      { fileName: "scan.odt", kind: "unknown" },
    ]);
    expect(notice).toContain("첨부된 파일(3건)");
    expect(notice).toContain("report.hwp (hwp), budget.xlsx (excel), scan.odt (unknown)");
  });

  it("writes the notice file with a trailing newline for cat", () => {
    const file = buildSkillsNoticeFile([{ fileName: "a.docx", kind: "docx" }]);
    expect(file.endsWith("\n")).toBe(true);
    expect(file).toContain(SKILLS_NOTICE_HEADER);
    expect(SKILLS_NOTICE_FILE_NAME).toBe("active_skills_notice.md");
  });

  it("builds an attachments context file with notice header, metadata, and parsed text", () => {
    const context = buildAttachmentsContext([
      {
        fileName: "deck.pptx",
        kind: "pptx",
        filePath: "/tmp/staging/deck.pptx",
        markdownSummary: "# 슬라이드 1\n\n발표 제목",
      },
      { fileName: "scan.odt", kind: "unknown", filePath: "/tmp/scan.odt", markdownSummary: "" },
    ]);
    expect(context).toContain(SKILLS_NOTICE_HEADER);
    expect(context).toContain("## 첨부 1: deck.pptx");
    expect(context).toContain("- 종류: pptx");
    expect(context).toContain("- 경로: /tmp/staging/deck.pptx");
    expect(context).toContain("발표 제목");
    expect(context).toContain("## 첨부 2: scan.odt");
    expect(context).toContain("- 종류: unknown");
    expect(ATTACHMENTS_CONTEXT_FILE_NAME).toBe("active_attachments_context.md");
  });

  it("reports no attachments cleanly", () => {
    const context = buildAttachmentsContext([]);
    expect(context).toContain("첨부된 참고자료가 없습니다");
  });
});
