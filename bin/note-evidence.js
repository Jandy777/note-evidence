#!/usr/bin/env node
import { createReadStream } from 'node:fs';
import { parseArgs } from 'node:util';
import { classify, MAX_SOURCE_BYTES } from '../src/index.js';

const usage = 'Usage: note-evidence --date YYYY-MM-DD [FILE|-]\nReads one UTF-8 note from FILE or stdin and prints JSON.\n';
async function readBounded(stream) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of stream) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    bytes += buffer.length;
    if (bytes > MAX_SOURCE_BYTES) {
      throw new RangeError('Source exceeds the 1 MiB UTF-8 limit.');
    }
    chunks.push(buffer);
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks));
}
try {
  const { values, positionals } = parseArgs({
    options: { date: { type: 'string' }, help: { type: 'boolean', short: 'h' } },
    allowPositionals: true,
  });
  if (values.help) {
    process.stdout.write(usage);
  } else if (!values.date || positionals.length > 1) {
    process.stderr.write(usage);
    process.exitCode = 2;
  } else {
    const path = positionals[0];
    const text = await readBounded(!path || path === '-' ? process.stdin : createReadStream(path));
    process.stdout.write(JSON.stringify(classify(text, values.date), null, 2) + '\n');
  }
} catch (error) {
  const safeError = error.code === 'ENOENT' ? 'Input file not found.' :
    error.code === 'EACCES' ? 'Cannot read the input.' :
    error.code === 'ERR_ENCODING_INVALID_ENCODED_DATA' ? 'Input is not valid UTF-8.' :
    error instanceof RangeError || error instanceof TypeError ? error.message :
    'Could not process input.';
  process.stderr.write('note-evidence: ' + safeError + '\n');
  process.exitCode = 2;
}
