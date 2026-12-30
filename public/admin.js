'use strict';

define('admin/plugins/automatio', ['alerts'], function (alerts) {
	const Admin = {};

	Admin.init = function () {
		const form = document.getElementById('automatio-settings');
		form.addEventListener('submit', async function (event) {
			event.preventDefault();
			const button = form.querySelector('button');
			const remove = form.elements.removeKey;
			button.disabled = true;
			try {
				const response = await fetch(config.relative_path + '/api/v3/plugins/automatio/settings', {
					method: 'PUT',
					headers: { 'content-type': 'application/json', 'x-csrf-token': config.csrf_token },
					body: JSON.stringify({
						key: form.elements.automatioKey ? form.elements.automatioKey.value : '',
						groups: form.elements.groups.value,
						removeKey: Boolean(remove && remove.checked),
					}),
				});
				const answer = await response.json();
				if (answer.ok) {
					alerts.success(answer.message);
					ajaxify.refresh();
				} else {
					alerts.error(answer.message || 'The settings were not saved.');
				}
			} catch (error) {
				alerts.error('The settings were not saved. Try again.');
			} finally {
				button.disabled = false;
			}
		});
	};

	return Admin;
});
