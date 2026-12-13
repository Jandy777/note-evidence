import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio, StdioServerTransport } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';
import { classify, refineWithContext } from '../../src/index.js';

const MAX_BYTES = 16_384;
const note = z.string().min(1).max(MAX_BYTES).refine(
  value => value.trim().length > 0 && Buffer.byteLength(value, 'utf8') <= MAX_BYTES,
  'Use nonblank note text no longer than 16 KiB in UTF-8.',
);
const quote = z.string().max(300).refine(
  value => value.trim().length >= 8, 'Use an exact quote of 8–300 characters.',
);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/u).refine(value => {
  const parsed = new Date(value);
  return Number.isFinite(+parsed) && parsed.toISOString().slice(0,10) === value;
}, 'Use a valid calendar date as YYYY-MM-DD.');
const commitments = z.array(z.strictObject({
  action: z.string(), due: z.string().nullable(), dueText: z.string().nullable(),
  evidence: z.string(), reference: z.string(),
}));
const metadata = z.strictObject({
  category: z.string(), tags: z.array(z.string()), project: z.string().nullable(),
  commitments, review: z.boolean(), suppressed: z.boolean(),
});
const hints = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const result = (value, explanation) => ({
  structuredContent: value,
  content: [{ type: 'text', text: explanation }],
});

const start = () => {
  const server = new McpServer({ name: 'note-evidence', version: '0.1.0-rc.1' });
  server.registerTool('classify_note', {
    description: 'Classify explicitly supplied note text. Returns tags, project and exact evidence for candidate commitments. No storage or note access.',
    inputSchema: z.strictObject({ text: note, referenceDate: day }),
    outputSchema: metadata,
    annotations: hints,
  }, ({ text, referenceDate }) => {
    const outcome = classify(text, referenceDate);
    return result(outcome, JSON.stringify(outcome));
  });
  server.registerTool('verify_note_quotes', {
    description: 'Check whether each supplied quote occurs verbatim in its corresponding supplied note. A match does not establish truth, relevance, or access permission.',
    inputSchema: z.strictObject({ source: note, target: note, sourceQuote: quote, targetQuote: quote }),
    outputSchema: z.strictObject({ matches: z.boolean() }),
    annotations: hints,
  }, async ({ source, target, sourceQuote, targetQuote }) => {
    const base = classify(source, '2000-01-01');
    const check = await refineWithContext(base, {
      category: base.category, tags: base.tags, project: base.project, review: base.review,
      links: [{ target: 'target', explanation: 'Confirm exact text in both provided notes.', sourceEvidence: sourceQuote, targetEvidence: targetQuote }],
    }, {id: 'source', source}, id => id === 'target' ? { source: target } : null);
    const matches = check !== null;
    return result({ matches }, matches ? 'Both quotes match verbatim.' : 'At least one quote does not match verbatim.');
  });
  return server;
};

serveStdio(start, {
  legacy: 'serve',
  transport: new StdioServerTransport(process.stdin, process.stdout, { maxBufferSize: 256 * 1024 }),
});
