<div class="acp-page-container">
	<!-- IMPORT admin/partials/settings/header.tpl -->
	<div class="row m-0">
		<div class="col-12 col-md-8 px-0">
			<p>Automatio is an AI agent that searches the web, opens pages and writes the answer with its sources. The people you choose here get a search button in the composer.</p>
			<form id="automatio-settings" autocomplete="off">
				<div class="mb-3">
					<label class="form-label" for="automatio-key">API key</label>
					{{{ if keyFromEnvironment }}}
					<p class="form-text">The key comes from the environment variable AUTOMATIO_API_KEY.</p>
					{{{ else }}}
					<input class="form-control" type="text" id="automatio-key" name="automatioKey" autocomplete="off" spellcheck="false" style="-webkit-text-security: disc" placeholder="{{{ if hasKey }}}A key is saved. Type a new one to replace it.{{{ else }}}aut_...{{{ end }}}">
					<p class="form-text">Make a key with agent runs switched on at <a href="https://automatio.ai/integrations?tab=api-keys" target="_blank" rel="noopener">automatio.ai/integrations</a> and give it a credit limit. The key is checked before it is saved and is never shown again. Each use spends credits of the key's owner.</p>
					{{{ if hasKey }}}
					<div class="form-check">
						<input class="form-check-input" type="checkbox" id="automatio-remove" name="removeKey">
						<label class="form-check-label" for="automatio-remove">Remove the saved key</label>
					</div>
					{{{ end }}}
					{{{ end }}}
				</div>
				<div class="mb-3">
					<label class="form-label" for="automatio-groups">Groups that may use it</label>
					<input class="form-control" type="text" id="automatio-groups" name="groups" value="{groups}">
					<p class="form-text">Group names, separated by commas.</p>
				</div>
				<button class="btn btn-primary" type="submit">Save</button>
			</form>
		</div>
	</div>
</div>
