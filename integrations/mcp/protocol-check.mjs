import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';

const serverFile = fileURLToPath(new URL('./server.mjs', import.meta.url));
const fixture = {
  source: 'Project: River Sensor\nTODO: Compare sample readings by 2027-04-01.',
  target: 'A synthetic instrument recorded the sample readings.',
  sourceQuote: 'Compare sample readings',
  targetQuote: 'recorded the sample readings',
};

test('SDK stdio discovery, typed output, and input rejection', {timeout: 20000}, async () => {
  const client = new Client({ name: 'note-evidence-synthetic-client', version: '1.0.0' });
  const transport = new StdioClientTransport({command: process.execPath, args: [serverFile], stderr: 'pipe'});
  const stderr = [];
  try {
    transport.stderr?.on('data', chunk => stderr.push(String(chunk)));
    await client.connect(transport);
    assert.equal(client.getServerVersion()?.name, 'note-evidence');
    const {tools} = await client.listTools();
    assert.deepEqual(tools.map(x => x.name).sort(), ['classify_note','verify_note_quotes']);
    assert.ok(tools.every(x => x.annotations?.readOnlyHint && x.inputSchema && x.outputSchema));

    const classify = (args) => client.callTool({ name:'classify_note', arguments:args });
    const validate = (args) => client.callTool({ name:'verify_note_quotes', arguments:args });
    const c = await classify({text: fixture.source, referenceDate:'2027-03-01'});
    assert.equal(c.structuredContent.project, 'River Sensor');
    assert.equal(c.structuredContent.commitments[0].evidence, fixture.source.split('\n')[1]);
    assert.equal(c.structuredContent.commitments[0].due, '2027-04-01');
    assert.deepEqual((await validate(fixture)).structuredContent, {matches:true});
    assert.deepEqual((await validate({...fixture,targetQuote:'invented synthetic quotation'})).structuredContent, {matches:false});
    const rejected = async (run) => {
      try { assert.equal((await run()).isError, true); }
      catch (error) {
        if (error?.name === 'AssertionError') throw error;
        assert.ok(typeof error?.code === 'number' || /invalid|validat/i.test(String(error)));
      }
    };
    await rejected(() => classify({text:fixture.source,referenceDate:'2027-02-29'}));
    await rejected(() => classify({text:'é'.repeat(8193),referenceDate:'2027-03-01'}));
    await rejected(() => classify({path:'synthetic-note.txt',referenceDate:'2027-03-01'}));
    await rejected(() => validate({...fixture,sourceQuote:'short'}));
    assert.deepEqual((await validate(fixture)).structuredContent, {matches:true});
  } finally {
    await client.close();
  }
  assert.equal(stderr.join(''), '');
});

test('SDK negotiates pinned 2026-07-28 and calls the same tools', {timeout: 20000}, async () => {
  const client = new Client({name:'note-evidence-modern-client',version:'1.0.0'}, {
    versionNegotiation:{mode:{pin:'2026-07-28'}},
  });
  const transport = new StdioClientTransport({command:process.execPath,args:[serverFile],stderr:'pipe'});
  try {
    await client.connect(transport);
    const {tools} = await client.listTools();
    assert.equal(tools.length, 2);
    const c = await client.callTool({name:'verify_note_quotes',arguments:fixture});
    assert.deepEqual(c.structuredContent, {matches:true});
  } finally {
    await client.close();
  }
});
