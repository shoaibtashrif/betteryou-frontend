'use client';

import React, { useMemo, useRef, useState } from 'react';

export interface ParsedTable {
  headers: string[];
  rows: string[][];
}

type PromptBlock =
  | { kind: 'text'; raw: string; startLine: number; endLine: number }
  | { kind: 'table'; table: ParsedTable; raw: string; startLine: number; endLine: number };

const SEPARATOR_CELL_RE = /^:?-{2,}:?$/;

function splitMarkdownRow(line: string): string[] {
  let trimmed = line.trim();
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
  if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);
  return trimmed.split('|').map((cell) => cell.trim().replace(/\\\|/g, '|'));
}

function isSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|') || !trimmed.includes('-')) return false;
  const cells = splitMarkdownRow(trimmed);
  return cells.length >= 2 && cells.every((cell) => SEPARATOR_CELL_RE.test(cell));
}

function escapeCell(value: string): string {
  return value.replace(/\r?\n+/g, ' ').replace(/\|/g, '\\|').trim();
}

export function serializeMarkdownTable(table: ParsedTable): string {
  const colCount = Math.max(
    1,
    table.headers.length,
    ...table.rows.map((r) => r.length),
  );
  const headers = Array.from({ length: colCount }, (_, i) => escapeCell(table.headers[i] || `Column ${i + 1}`));
  const sep = Array.from({ length: colCount }, () => '---');
  const lines = [
    `| ${headers.join(' | ')} |`,
    `| ${sep.join(' | ')} |`,
    ...table.rows.map((row) => {
      const cells = Array.from({ length: colCount }, (_, i) => escapeCell(row[i] || ''));
      return `| ${cells.join(' | ')} |`;
    }),
  ];
  return lines.join('\n');
}

export function parsePromptBlocks(text: string): PromptBlock[] {
  const lines = text.split('\n');
  const blocks: PromptBlock[] = [];
  let textStart = 0;
  let i = 0;

  const flushText = (endIdx: number) => {
    if (endIdx > textStart) {
      const raw = lines.slice(textStart, endIdx).join('\n');
      blocks.push({ kind: 'text', raw, startLine: textStart, endLine: endIdx });
    }
  };

  while (i < lines.length) {
    if (
      i + 1 < lines.length &&
      lines[i].includes('|') &&
      isSeparatorLine(lines[i + 1])
    ) {
      const headerCells = splitMarkdownRow(lines[i]);
      if (headerCells.length >= 2) {
        flushText(i);
        const startLine = i;
        i += 2;
        const rows: string[][] = [];
        while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
          const rowCells = splitMarkdownRow(lines[i]);
          const normalized = Array.from(
            { length: headerCells.length },
            (_, idx) => rowCells[idx] ?? '',
          );
          rows.push(normalized);
          i += 1;
        }
        const raw = lines.slice(startLine, i).join('\n');
        blocks.push({
          kind: 'table',
          table: { headers: headerCells, rows },
          raw,
          startLine,
          endLine: i,
        });
        textStart = i;
        continue;
      }
    }
    i += 1;
  }

  flushText(lines.length);
  return blocks;
}

/**
 * Converts pasted HTML <table> (from Word, Google Docs, Excel, Notion) or
 * tab-separated spreadsheet text into a clean Markdown table.
 */
export function convertClipboardToMarkdownTable(
  html: string,
  plainText: string,
): string | null {
  if (html && /<table[\s>]/i.test(html) && typeof DOMParser !== 'undefined') {
    try {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const tableEl = doc.querySelector('table');
      if (tableEl) {
        const trs = Array.from(tableEl.querySelectorAll('tr'));
        const matrix = trs
          .map((tr) =>
            Array.from(tr.querySelectorAll('th, td')).map((cell) =>
              (cell.textContent || '').replace(/\s+/g, ' ').trim(),
            ),
          )
          .filter((row) => row.some((c) => c.length > 0));
        if (matrix.length >= 2 && matrix[0].length >= 2) {
          return serializeMarkdownTable({
            headers: matrix[0],
            rows: matrix.slice(1),
          });
        }
      }
    } catch {
      // fall through to TSV check
    }
  }

  if (plainText && plainText.includes('\t')) {
    const rawLines = plainText
      .replace(/\r\n/g, '\n')
      .split('\n')
      .filter((line) => line.trim().length > 0);
    if (rawLines.length >= 2 && rawLines.every((line) => line.includes('\t'))) {
      const matrix = rawLines.map((line) => line.split('\t').map((c) => c.trim()));
      if (matrix[0].length >= 2) {
        return serializeMarkdownTable({
          headers: matrix[0],
          rows: matrix.slice(1),
        });
      }
    }
  }

  return null;
}

const DEFAULT_ROUTING_TABLE: ParsedTable = {
  headers: [
    'Situation / Trigger',
    'Coaching Mode',
    'Primary Frameworks',
    'Techniques',
    'Response Sequence',
  ],
  rows: [
    [
      'Emotional distress, sadness, crying',
      'Empathetic, emotionally attuned support',
      'Emotional Intelligence, Person-Centred Coaching, CBT',
      'Emotional validation, reflective listening, gentle exploration',
      'Acknowledge emotion -> identify underlying feeling -> validate -> offer appropriate support',
    ],
  ],
};

function renderFormattedTextBlock(text: string) {
  const blocks = text
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);
  return blocks.map((block, idx) => {
    const lines = block.split('\n');
    const firstLine = lines[0]?.trim() || '';
    const isHeading =
      /^#{1,4}\s+/.test(firstLine) ||
      (/^[A-Z0-9][A-Z0-9\s,&/—–\-:().]{3,}$/.test(firstLine) && firstLine.length <= 90);
    if (isHeading) {
      const cleanHeading = firstLine.replace(/^#{1,4}\s+/, '');
      const rest = lines.slice(1).join('\n').trim();
      return (
        <div key={idx} style={{ marginTop: idx === 0 ? 0 : 14 }}>
          <div
            style={{
              fontWeight: 700,
              fontSize: '0.9rem',
              letterSpacing: '0.02em',
              color: 'var(--accent, #0284c7)',
              marginBottom: rest ? 4 : 0,
            }}
          >
            {cleanHeading}
          </div>
          {rest && <div style={{ whiteSpace: 'pre-wrap', color: 'var(--text-primary, inherit)' }}>{rest}</div>}
        </div>
      );
    }
    return (
      <p key={idx} style={{ margin: idx === 0 ? 0 : '8px 0 0', whiteSpace: 'pre-wrap', color: 'var(--text-primary, inherit)' }}>
        {block}
      </p>
    );
  });
}

/**
 * Clean human-readable view of any prompt (used in Prompt Versions history and Preview),
 * rendering Markdown tables as proper visual grid tables.
 */
export function ReadablePromptView({ text, maxHeight = 420 }: { text: string; maxHeight?: number }) {
  const blocks = useMemo(() => parsePromptBlocks(text), [text]);
  return (
    <div
      style={{
        marginTop: 12,
        padding: 14,
        borderRadius: 8,
        background: 'rgba(0,0,0,0.22)',
        border: '1px solid rgba(255,255,255,0.08)',
        maxHeight,
        overflowY: 'auto',
        lineHeight: 1.55,
        fontSize: '0.92rem',
      }}
    >
      {blocks.map((block, idx) => {
        if (block.kind === 'text') {
          return <div key={idx}>{renderFormattedTextBlock(block.raw)}</div>;
        }
        return (
          <div key={idx} style={{ overflowX: 'auto', margin: '14px 0' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '0.85rem',
                background: 'rgba(15, 23, 42, 0.55)',
              }}
            >
              <thead>
                <tr>
                  {block.table.headers.map((header, hIdx) => (
                    <th
                      key={hIdx}
                      style={{
                        textAlign: 'left',
                        padding: '8px 10px',
                        border: '1px solid rgba(148, 163, 184, 0.28)',
                        background: 'rgba(56, 189, 248, 0.14)',
                        color: '#bae6fd',
                        fontWeight: 700,
                      }}
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.table.rows.map((row, rIdx) => (
                  <tr key={rIdx}>
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        style={{
                          padding: '8px 10px',
                          border: '1px solid rgba(148, 163, 184, 0.22)',
                          verticalAlign: 'top',
                          whiteSpace: 'pre-wrap',
                        }}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}

interface MasterPromptEditorProps {
  value: string;
  minLength: number;
  maxLength: number;
  onChange: (nextValue: string) => void;
}

export default function MasterPromptEditor({
  value,
  minLength,
  maxLength,
  onChange,
}: MasterPromptEditorProps) {
  const [mode, setMode] = useState<'edit' | 'tables'>('edit');
  const [pasteNotice, setPasteNotice] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const blocks = useMemo(() => parsePromptBlocks(value), [value]);
  const tableBlocks = useMemo(
    () => blocks.filter((b): b is Extract<PromptBlock, { kind: 'table' }> => b.kind === 'table'),
    [blocks],
  );

  const updateTableAt = (blockIndex: number, updatedTable: ParsedTable) => {
    const lines = value.split('\n');
    const target = blocks[blockIndex];
    if (!target || target.kind !== 'table') return;
    const serialized = serializeMarkdownTable(updatedTable).split('\n');
    const nextLines = [
      ...lines.slice(0, target.startLine),
      ...serialized,
      ...lines.slice(target.endLine),
    ];
    onChange(nextLines.join('\n'));
  };

  const insertRoutingTable = () => {
    const md = `\n\nBEHAVIOUR ROUTING MATRIX\n${serializeMarkdownTable(DEFAULT_ROUTING_TABLE)}\n`;
    const el = textareaRef.current;
    if (mode === 'edit' && el) {
      const start = el.selectionStart ?? value.length;
      const end = el.selectionEnd ?? value.length;
      const next = value.slice(0, start) + md + value.slice(end);
      onChange(next);
    } else {
      onChange(value.trimEnd() + md);
    }
    setMode('tables');
    setPasteNotice('Behaviour Routing Matrix grid inserted. Edit cells directly below and click Save.');
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const html = event.clipboardData?.getData('text/html') || '';
    const plain = event.clipboardData?.getData('text/plain') || '';
    const mdTable = convertClipboardToMarkdownTable(html, plain);
    if (!mdTable) return;

    event.preventDefault();
    const el = event.currentTarget;
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const prefix = start > 0 && !value.slice(0, start).endsWith('\n\n') ? '\n\n' : '';
    const suffix = end < value.length && !value.slice(end).startsWith('\n\n') ? '\n\n' : '';
    const next = value.slice(0, start) + prefix + mdTable + suffix + value.slice(end);
    onChange(next);
    setPasteNotice('Table detected and converted cleanly! Switch to "Visual Grid & Tables" to edit it as a grid.');
  };

  const handleGridPaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
    const html = event.clipboardData?.getData('text/html') || '';
    const plain = event.clipboardData?.getData('text/plain') || '';
    const mdTable = convertClipboardToMarkdownTable(html, plain);
    if (!mdTable) return;
    event.preventDefault();
    onChange(`${value.trimEnd()}\n\n${mdTable}\n`);
    setPasteNotice('Pasted table added as an editable grid below!');
  };

  return (
    <div className="master-prompt-field">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
          marginBottom: 8,
        }}
      >
        <span style={{ fontWeight: 600 }}>
          Master Prompt (All Coaching, Chat, Voice, Reflection &amp; Routing Tables)
        </span>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="admin-refresh"
            aria-pressed={mode === 'edit'}
            style={{
              fontWeight: mode === 'edit' ? 700 : 400,
              borderColor: mode === 'edit' ? '#38bdf8' : undefined,
            }}
            onClick={() => setMode('edit')}
          >
            Text Editor
          </button>
          <button
            type="button"
            className="admin-refresh"
            aria-pressed={mode === 'tables'}
            style={{
              fontWeight: mode === 'tables' ? 700 : 400,
              borderColor: mode === 'tables' ? '#38bdf8' : undefined,
            }}
            onClick={() => setMode('tables')}
          >
            Visual Grid &amp; Tables ({tableBlocks.length})
          </button>
          <button
            type="button"
            className="admin-refresh"
            onClick={insertRoutingTable}
          >
            + Insert Routing Table
          </button>
        </div>
      </div>

      {pasteNotice && (
        <div
          className="settings-notice"
          style={{ marginBottom: 8, padding: '8px 12px', fontSize: '0.86rem' }}
        >
          {pasteNotice}
        </div>
      )}

      {mode === 'edit' ? (
        <textarea
          ref={textareaRef}
          value={value}
          minLength={minLength}
          maxLength={maxLength}
          onChange={(event) => {
            setPasteNotice('');
            onChange(event.target.value);
          }}
          onPaste={handlePaste}
          rows={32}
        />
      ) : (
        <div
          onPaste={handleGridPaste}
          style={{
            padding: 14,
            borderRadius: 8,
            background: 'var(--bg-elevated, var(--surface, rgba(127,127,127,0.08)))',
            color: 'var(--text-primary, inherit)',
            border: '1px solid var(--border, rgba(148, 163, 184, 0.3))',
            maxHeight: 680,
            overflowY: 'auto',
          }}
        >
          <p style={{ margin: '0 0 12px', fontSize: '0.86rem', color: 'var(--text-secondary, inherit)', opacity: 0.9 }}>
            Edit any section or table cell directly below, add/remove rows or columns, or paste a table from Word / Google Docs. Changes sync automatically to the Master Prompt Markdown.
          </p>
          {blocks.map((block, bIdx) => {
            if (block.kind === 'text') {
              return (
                <div
                  key={bIdx}
                  style={{
                    marginBottom: 12,
                    padding: '10px 12px',
                    borderRadius: 6,
                    background: 'var(--surface, transparent)',
                    border: '1px solid var(--border, rgba(148, 163, 184, 0.22))',
                    color: 'var(--text-primary, inherit)',
                  }}
                >
                  {renderFormattedTextBlock(block.raw)}
                </div>
              );
            }
            const { headers, rows } = block.table;
            return (
              <div
                key={bIdx}
                style={{
                  margin: '16px 0',
                  padding: 12,
                  borderRadius: 8,
                  background: 'var(--surface, rgba(15, 23, 42, 0.12))',
                  border: '1px solid rgba(14, 165, 233, 0.35)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                    marginBottom: 8,
                  }}
                >
                  <strong style={{ fontSize: '0.88rem', color: '#7dd3fc' }}>
                    Editable Grid Table ({rows.length} rows × {headers.length} columns)
                  </strong>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="admin-refresh"
                      onClick={() =>
                        updateTableAt(bIdx, {
                          headers,
                          rows: [...rows, Array.from({ length: headers.length }, () => '')],
                        })
                      }
                    >
                      + Add Row
                    </button>
                    <button
                      type="button"
                      className="admin-refresh"
                      onClick={() =>
                        updateTableAt(bIdx, {
                          headers: [...headers, `Column ${headers.length + 1}`],
                          rows: rows.map((r) => [...r, '']),
                        })
                      }
                    >
                      + Add Column
                    </button>
                  </div>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                    <thead>
                      <tr>
                        {headers.map((header, hIdx) => (
                          <th
                            key={hIdx}
                            style={{
                              padding: 4,
                              border: '1px solid rgba(148, 163, 184, 0.28)',
                              background: 'rgba(56, 189, 248, 0.14)',
                              minWidth: 140,
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                              <input
                                type="text"
                                value={header}
                                aria-label={`Header column ${hIdx + 1}`}
                                onChange={(e) => {
                                  const nextHeaders = [...headers];
                                  nextHeaders[hIdx] = e.target.value;
                                  updateTableAt(bIdx, { headers: nextHeaders, rows });
                                }}
                                style={{
                                  width: '100%',
                                  background: 'transparent',
                                  border: 'none',
                                  color: 'var(--text-primary, inherit)',
                                  fontWeight: 700,
                                  fontSize: '0.84rem',
                                  padding: '4px 6px',
                                }}
                              />
                              {headers.length > 2 && (
                                <button
                                  type="button"
                                  title="Remove column"
                                  onClick={() =>
                                    updateTableAt(bIdx, {
                                      headers: headers.filter((_, idx) => idx !== hIdx),
                                      rows: rows.map((r) => r.filter((_, idx) => idx !== hIdx)),
                                    })
                                  }
                                  style={{
                                    background: 'transparent',
                                    border: 'none',
                                    color: '#f87171',
                                    cursor: 'pointer',
                                    fontSize: '0.85rem',
                                    padding: '0 4px',
                                  }}
                                >
                                  ×
                                </button>
                              )}
                            </div>
                          </th>
                        ))}
                        <th style={{ width: 32, border: '1px solid rgba(148, 163, 184, 0.28)' }} />
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              style={{
                                padding: 4,
                                border: '1px solid rgba(148, 163, 184, 0.22)',
                                verticalAlign: 'top',
                              }}
                            >
                              <textarea
                                value={cell}
                                rows={3}
                                aria-label={`Row ${rIdx + 1}, ${headers[cIdx] || `Column ${cIdx + 1}`}`}
                                onChange={(e) => {
                                  const nextRows = rows.map((r, ri) =>
                                    ri === rIdx
                                      ? r.map((c, ci) => (ci === cIdx ? e.target.value : c))
                                      : r,
                                  );
                                  updateTableAt(bIdx, { headers, rows: nextRows });
                                }}
                                style={{
                                  width: '100%',
                                  minHeight: 54,
                                  background: 'var(--bg-elevated, transparent)',
                                  border: '1px solid var(--border, rgba(148, 163, 184, 0.25))',
                                  borderRadius: 4,
                                  color: 'var(--text-primary, inherit)',
                                  fontSize: '0.83rem',
                                  padding: '5px 6px',
                                  resize: 'vertical',
                                }}
                              />
                            </td>
                          ))}
                          <td
                            style={{
                              textAlign: 'center',
                              verticalAlign: 'middle',
                              border: '1px solid rgba(148, 163, 184, 0.22)',
                            }}
                          >
                            <button
                              type="button"
                              title="Delete row"
                              onClick={() =>
                                updateTableAt(bIdx, {
                                  headers,
                                  rows: rows.filter((_, idx) => idx !== rIdx),
                                })
                              }
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: '#f87171',
                                cursor: 'pointer',
                                fontSize: '1rem',
                              }}
                            >
                              ×
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <small>
        Tip: You can copy-paste tables directly from Word or Google Docs into the Text Editor, or switch to &ldquo;Visual Grid &amp; Tables&rdquo; to edit cells in a visual grid.
      </small>
      <small>
        {new Intl.NumberFormat('en-US').format(value.length)} /{' '}
        {new Intl.NumberFormat('en-US').format(maxLength)} characters
      </small>
    </div>
  );
}
