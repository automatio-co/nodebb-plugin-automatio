'use strict';

// Calls to the Automatio API (https://automatio.ai/api-docs). No call waits for a task to end.

const BASE_URL = 'https://automatio.ai/api/v1';

class AutomatioError extends Error {
	constructor(message, status = 0) {
		super(message);
		this.name = 'AutomatioError';
		this.status = status;
	}

	/** False when it is unknown whether Automatio got the request. */
	get refused() {
		return this.status >= 400 && this.status < 500;
	}
}

function sentence(status, answer) {
	if (answer && typeof answer.error === 'string' && answer.error) {
		const action = answer.remedy && typeof answer.remedy.action === 'string' ? ` ${answer.remedy.action}` : '';
		return `${answer.error.replace(/[. ]+$/, '')}.${action}`;
	}
	switch (status) {
		case 401: return 'Automatio does not accept this API key.';
		case 402: return 'The Automatio account or the key has no credits left.';
		case 403: return 'This API key may not do that.';
		case 429: return 'Too many requests. Wait a minute and try again.';
		default: return `Automatio could not answer (code ${status}). Try again in a moment.`;
	}
}

class Client {
	constructor(key, { fetch = globalThis.fetch, baseUrl = process.env.AUTOMATIO_BASE_URL || BASE_URL } = {}) {
		this.key = String(key || '').trim();
		this.fetch = fetch;
		this.baseUrl = baseUrl;
	}

	async request(method, path, body, seconds) {
		if (!this.key) {
			throw new AutomatioError('No Automatio API key is saved. An administrator adds it under Plugins, Automatio.', 401);
		}
		let response;
		let text;
		try {
			response = await this.fetch(this.baseUrl + path, {
				method,
				headers: {
					authorization: `Bearer ${this.key}`,
					accept: 'application/json',
					'user-agent': 'nodebb-plugin-automatio',
					...(body && { 'content-type': 'application/json' }),
				},
				body: body && JSON.stringify(body),
				redirect: 'manual', // The key goes to automatio.ai only.
				signal: AbortSignal.timeout(seconds * 1000),
			});
			text = await response.text();
		} catch {
			throw new AutomatioError('Automatio could not be reached. Try again in a moment.');
		}
		let answer = null;
		try {
			answer = JSON.parse(text);
		} catch { /* An error page of a server in between. */ }
		if (response.status >= 200 && response.status < 300 && answer && answer.success !== false) {
			return answer;
		}
		throw new AutomatioError(sentence(response.status, answer), response.status);
	}

	checkKey() {
		return this.request('GET', '/me', null, 20);
	}

	/** The same idempotencyKey always means the same task, so a repeat never starts a second one. */
	startTask(goal, idempotencyKey) {
		return this.request('POST', '/agent', { goal, idempotencyKey }, 30);
	}

	getTask(id) {
		return this.request('GET', `/agent/${encodeURIComponent(id)}`, null, 20);
	}

	async readPage(url) {
		return (await this.request('POST', '/tools/web_read_url', { url }, 90)).data || {};
	}
}

module.exports = { Client, AutomatioError };
