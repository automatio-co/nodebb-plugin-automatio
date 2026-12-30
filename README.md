# Automatio for NodeBB

Research from the composer. The plugin adds a search button next to the formatting buttons. Behind it, the [Automatio](https://automatio.ai) agent can:

- **Research a question**: it searches the web, opens pages and answers with the sources.
- **Write a draft**: a post about your topic, with sources. "Insert" puts it into the composer, where you edit it before you post it.
- **Check a text**: which statements in a pasted text do public sources confirm or contradict?
- **Read a page**: the text of one public page, without leaving the forum.

![The panel in the composer](https://raw.githubusercontent.com/automatio-co/nodebb-plugin-automatio/main/docs/panel.png)

## Install

In the admin area under Extend, Plugins, search for `@automatio-ai/nodebb-plugin-automatio`, or:

```bash
npm install @automatio-ai/nodebb-plugin-automatio
./nodebb activate @automatio-ai/nodebb-plugin-automatio
./nodebb build && ./nodebb restart
```

Tested with NodeBB 4.17.

## Set up

1. Make an API key at [automatio.ai/integrations](https://automatio.ai/integrations?tab=api-keys). Switch on agent runs for it and give it a credit limit. New accounts start with 1,000 free credits, without a card.
2. Save it under Plugins, Automatio. It is checked first, stays on the server and is never shown again. You can also set the environment variable `AUTOMATIO_API_KEY`.
3. Choose the groups that may use it. The start value is administrators and global moderators.

## Good to know

- Each use spends credits of the key's owner. Prices are in the [API documentation](https://automatio.ai/api-docs).
- A task takes from ten seconds to several minutes. The browser asks for the result every few seconds; the forum itself never waits.
- What a person types in the panel is sent to automatio.ai. Nothing else from your forum is sent. See the [privacy policy](https://automatio.ai/privacy).
- An AI writes the answers. Check the sources before you post.
- A person can read only the tasks they started.

## Development

`npm test` runs the tests of the server half. The workflow installs the plugin in a real NodeBB and works it in a browser, against a stand-in for the Automatio API.

MIT licence. Questions: support@automatio.ai
