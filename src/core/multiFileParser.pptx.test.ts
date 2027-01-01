/** @vitest-environment happy-dom */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import * as runtimeInvokeModule from './runtimeInvoke';
import { strToU8, zipSync } from 'fflate';

vi.mock('./runtimeInvoke', () => ({
  runtimeInvoke: vi.fn(),
}));

import { parseLocalAttachment } from './multiFileParser';

describe('Kordoc attachment parsing bridge', () => {
  beforeEach(() => {
    vi.mocked(runtimeInvokeModule.runtimeInvoke).mockReset();
  });

  it('parses PPTX attachments through the Kordoc extract_markdown bridge', async () => {
    vi.mocked(runtimeInvokeModule.runtimeInvoke).mockImplementation(async (cmd: string) => {
      if (cmd === 'extract_markdown') return '# 슬라이드 1\n\n발표 제목\n\n## 슬라이드 2';
      throw new Error(`unexpected cmd: ${cmd}`);
    });

    const parsed = await parseLocalAttachment('deck.pptx', zipSync({ 'ppt/presentation.xml': strToU8('<p/>') }));

    expect(parsed.kind).toBe('pptx');
    expect(parsed.markdownSummary).toContain('발표 제목');
    expect(runtimeInvokeModule.runtimeInvoke).toHaveBeenCalledWith('extract_markdown', {
      filePath: 'deck.pptx',
    });
  });

  it('parses HWP/HWPX attachments via Kordoc extract_markdown + inspect_document', async () => {
    const inspectPayload = {
      engine: 'kordoc',
      tableCount: 1,
      tables: [{ tableIndex: 0, rowCount: 2, colCount: 2, cells: [] }],
    };
    vi.mocked(runtimeInvokeModule.runtimeInvoke).mockImplementation(async (cmd: string) => {
      if (cmd === 'extract_markdown') return '# Kordoc 문서\n\n| A | B |\n| --- | --- |';
      if (cmd === 'inspect_document') return inspectPayload;
      throw new Error(`unexpected cmd: ${cmd}`);
    });

    const parsed = await parseLocalAttachment('report.hwpx', new Uint8Array([0x50, 0x4b, 0x03, 0x04]));

    expect(parsed.kind).toBe('hwp');
    expect(parsed.markdownSummary).toContain('Kordoc 문서');
    expect(parsed.structuredData).toEqual(inspectPayload);
  });

  it('reports a wrapped PPTX failure when the Kordoc bridge is unavailable', async () => {
    vi.mocked(runtimeInvokeModule.runtimeInvoke).mockRejectedValue(new Error('bridge offline'));

    const parsed = await parseLocalAttachment('deck.pptx', zipSync({ 'ppt/presentation.xml': strToU8('<p/>') }));

    expect(parsed.kind).toBe('pptx');
    expect(parsed.markdownSummary).toMatch(/^\[PPTX 파싱 실패:/);
  });

  it('keeps unknown-format files as attachments and tries Kordoc before falling back', async () => {
    vi.mocked(runtimeInvokeModule.runtimeInvoke).mockImplementation(async (cmd: string) => {
      if (cmd === 'extract_markdown') return '# ODT에서 추출된 본문';
      throw new Error(`unexpected cmd: ${cmd}`);
    });

    const parsed = await parseLocalAttachment('notes.odt', strToU8('not-a-zip'));
    expect(parsed.kind).toBe('unknown');
    expect(parsed.markdownSummary).toContain('ODT에서 추출된 본문');
  });

  it('keeps an unknown-format attachment with a path hint when Kordoc cannot parse it', async () => {
    vi.mocked(runtimeInvokeModule.runtimeInvoke).mockRejectedValue(new Error('unsupported'));

    const parsed = await parseLocalAttachment('/tmp/drop/archive.xyz', new Uint8Array([1, 2, 3]));
    expect(parsed.kind).toBe('unknown');
    expect(parsed.fileName).toBe('archive.xyz');
    expect(parsed.markdownSummary).toContain('/tmp/drop/archive.xyz');
  });
});
