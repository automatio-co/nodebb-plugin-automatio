'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { Client } = require('../lib/client');
const { Desk } = require('../lib/desk');

const INTENT = '0123456789abcdef0123456789abcdef';

function setup(answers, user = 1) {
	const calls = [];
	const fetch = async (url, options) => {
		calls.push({ url, options, body: options.body && JSON.parse(options.body) });
		const answer = answers.shift();
		if (!answer) {
			throw new Error('offline');
		}
		return { status: answer[0], text: async () => (typeof answer[1] === 'string' ? answer[1] : JSON.stringify(answer[1])) };
	};
	const client = new Client('test-key', { fetch, baseUrl: 'https://automatio.ai/api/v1' });
	return { calls, desk: id => new Desk({ client, secret: 's', user: id ?? user, toHtml: async text => `<p>${text}</p>` }) };
}

test('asks, looks and shows the answer', async () => {
	const { calls, desk } = setup([
		[202, { jobId: 'job-1', status: 'running' }],
		[200, { jobId: 'job-1', status: 'running' }],
		[200, { jobId: 'job-1', status: 'completed', result: '# A', creditsSpent: 4 }],
	]);
	const asked = await desk().handle({ do: 'ask', kind: 'draft', text: 'Bees', intent: INTENT });
	assert.equal(asked.ok, true);
	assert.match(calls[0].body.goal, /Bees$/);
	assert.equal(calls[0].options.headers.authorization, 'Bearer test-key');
	assert.equal(calls[0].options.redirect, 'manual');
	assert.deepEqual(await desk().handle({ do: 'look', ref: asked.ref }), { ok: true, status: 'running' });
	const seen = await desk().handle({ do: 'look', ref: asked.ref });
	assert.equal(seen.markdown, '# A');
	assert.equal(seen.html, '<p># A</p>');
});

test('a remark before the draft stays out of it', async () => {
	const done = result => [200, { jobId: 'job-1', status: 'completed', result }];
	const { calls, desk } = setup([
		[202, { jobId: 'job-1', status: 'running' }],
		done('I have the facts. Here is the draft:\n\n=== TEXT ===\n\n# Bees\n\nA text.'),
		done('Title\n===\n\nA text without the line'),
		done('# Whole\n\n=== TEXT ===\n'),
	]);
	const { ref } = await desk().handle({ do: 'ask', kind: 'draft', text: 'Bees', intent: INTENT });
	assert.match(calls[0].body.goal, /=== TEXT ===/);
	const look = async () => (await desk().handle({ do: 'look', ref })).markdown;
	assert.equal(await look(), '# Bees\n\nA text.');
	assert.equal(await look(), 'Title\n===\n\nA text without the line');
	assert.equal(await look(), '# Whole');
});

test('a repeat is the same task, and another person cannot read it', async () => {
	const started = [202, { jobId: 'job-1', status: 'running' }];
	const { calls, desk } = setup([started, started, started]);
	const ask = { do: 'ask', kind: 'constructor', text: 'x', intent: INTENT };
	const { ref } = await desk(1).handle(ask);
	await desk(1).handle(ask);
	await desk(2).handle(ask);
	assert.equal(calls[0].body.idempotencyKey, calls[1].body.idempotencyKey);
	assert.notEqual(calls[0].body.idempotencyKey, calls[2].body.idempotencyKey);
	for (const value of [ref, 'job-1', 'job-1.', '', { a: 1 }]) {
		assert.equal((await desk(2).handle({ do: 'look', ref: value })).ok, false);
	}
	assert.equal(calls.length, 3);
});

test('refuses bad input without a call', async () => {
	const { calls, desk } = setup([]);
	for (const input of [undefined, {}, { do: 'ask', text: ' ', intent: INTENT }, { do: 'ask', text: 'x', intent: 'y' },
		{ do: 'ask', text: 'x'.repeat(12001), intent: INTENT }, { do: 'read', text: 'file:///etc/passwd' }]) {
		assert.equal((await desk().handle(input)).ok, false);
	}
	assert.equal(calls.length, 0);
});

test('says what was refused, and when the same call may be repeated', async () => {
	const { desk } = setup([[402, { error: 'No credits', remedy: { action: 'Add credits.' } }], [502, '<html>']]);
	const ask = { do: 'ask', text: 'x', intent: INTENT };
	assert.deepEqual(await desk().handle(ask), { ok: false, message: 'No credits. Add credits.', again: false });
	assert.equal((await desk().handle(ask)).again, true);
	assert.equal((await desk().handle(ask)).again, true); // offline
});
