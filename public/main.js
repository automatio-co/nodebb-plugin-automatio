'use strict';

// Adds the research button to the composer, for people who may use it.
$(document).ready(function () {
	if (!config.automatio) {
		return;
	}
	require(['composer/formatting', 'composer/controls'], function (formatting, controls) {
		formatting.addButton('fa fa-magnifying-glass', function (textarea) {
			const postContainer = this;
			require(['bootbox', 'automatio-desk'], function (bootbox) {
				const panel = document.createElement('div');
				panel.setAttribute('data-url', config.relative_path + '/api/v3/plugins/automatio/desk');
				panel.setAttribute('data-headers', JSON.stringify({ 'x-csrf-token': config.csrf_token }));
				panel.setAttribute('data-insert', '1');
				const modal = bootbox.dialog({ title: 'Research with Automatio', message: panel, size: 'large', onEscape: true });
				modal.on('shown.bs.modal', function () {
					window.AutomatioDesk.start(panel);
				});
				panel.addEventListener('automatio:insert', function (event) {
					let text = event.detail.markdown;
					const title = postContainer.find('input.title');
					const heading = text.match(/^\s*#{1,2}\s+(.+)\n/);
					// A new topic without a title takes the draft's own heading.
					if (heading && title.length && !title.prop('readonly') && !title.val()) {
						title.val(heading[1].replace(/\*\*/g, '').trim()).trigger('input');
						text = text.slice(heading[0].length).trim();
					}
					controls.insertIntoTextarea(textarea, text);
					$(textarea).trigger('input');
					modal.modal('hide');
				});
			});
		}, 'Research with Automatio', 'automatio');
	});
});
