'use strict';

const winston = require.main.require('winston');
const meta = require.main.require('./src/meta');
const user = require.main.require('./src/user');
const groups = require.main.require('./src/groups');
const posts = require.main.require('./src/posts');
const plugins = require.main.require('./src/plugins');
const routeHelpers = require.main.require('./src/routes/helpers');

const { Client, AutomatioError } = require('./lib/client');
const { Desk } = require('./lib/desk');

const NAME = 'automatio';
const DEFAULT_GROUPS = 'administrators, Global Moderators';

const plugin = module.exports;

async function settings() {
	const saved = await meta.settings.get(NAME);
	return {
		key: process.env.AUTOMATIO_API_KEY || saved.key || '',
		keyFromEnvironment: Boolean(process.env.AUTOMATIO_API_KEY),
		groups: typeof saved.groups === 'string' ? saved.groups : DEFAULT_GROUPS,
	};
}

async function mayUse(uid, { key, groups: names }) {
	if (!key || !(parseInt(uid, 10) > 0)) {
		return false;
	}
	const list = names.split(',').map(name => name.trim()).filter(Boolean);
	return (await groups.isMemberOfGroups(uid, list)).some(Boolean);
}

async function toHtml(markdown) {
	// A picture in an answer would be loaded from a server the reader never chose.
	const text = markdown.replace(/!\[[^\]]*\]\([^)\s]*\)/g, '');
	const html = posts.sanitize(await plugins.hooks.fire('filter:parse.raw', text));
	return html.replace(/<img\b[^>]*>/gi, '');
}

plugin.init = async ({ router }) => {
	routeHelpers.setupAdminPageRoute(router, '/admin/plugins/automatio', async (req, res) => {
		const { key, keyFromEnvironment, groups: names } = await settings();
		// The key itself is never sent back to a browser.
		res.render('admin/plugins/automatio', { title: 'Automatio', hideSave: true, hasKey: Boolean(key), keyFromEnvironment, groups: names });
	});
};

plugin.addRoutes = async ({ router, middleware }) => {
	routeHelpers.setupApiRoute(router, 'post', '/automatio/desk', [middleware.ensureLoggedIn], async (req, res) => {
		const current = await settings();
		if (!await mayUse(req.uid, current)) {
			return res.status(403).json({ ok: false, again: false, message: 'Your account may not use Automatio here.' });
		}
		const desk = new Desk({ client: new Client(current.key), secret: current.key, user: req.uid, toHtml });
		res.json(await desk.handle(req.body));
	});

	routeHelpers.setupApiRoute(router, 'put', '/automatio/settings', [middleware.ensureLoggedIn], async (req, res) => {
		if (!await user.isAdministrator(req.uid)) {
			return res.status(403).json({ ok: false, message: 'Only administrators may change this.' });
		}
		const change = { groups: String(req.body.groups ?? DEFAULT_GROUPS) };
		const key = String(req.body.key || '').trim();
		if (key) {
			try {
				await new Client(key).checkKey();
			} catch (error) {
				if (!(error instanceof AutomatioError)) {
					throw error;
				}
				return res.json({ ok: false, message: error.message });
			}
			change.key = key;
		} else if (req.body.removeKey === true) {
			change.key = '';
		}
		await meta.settings.set(NAME, change);
		winston.info(`[plugin/automatio] settings changed by uid ${req.uid}`);
		res.json({ ok: true, message: key ? 'Saved. The key works.' : 'Saved.' });
	});
};

plugin.addAdminNavigation = (header) => {
	header.plugins.push({ route: '/plugins/automatio', icon: 'fa-search', name: 'Automatio' });
	return header;
};

plugin.addConfig = async (config) => {
	config.automatio = await mayUse(config.uid, await settings());
	return config;
};
