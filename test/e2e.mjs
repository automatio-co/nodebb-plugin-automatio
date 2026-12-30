// Works the plugin in a running NodeBB with a real browser. See .github/workflows/tests.yml.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { checkDesk } from "../automatio-php/testing/desk-check.mjs";

const base = "http://127.0.0.1:4567";
const browser = await chromium.launch();

async function signIn(username, password) {
  const page = await (await browser.newContext({ viewport: { width: 1360, height: 900 } })).newPage();
  await page.goto(`${base}/login`);
  await page.fill("#username", username);
  await page.fill("#password", password);
  await page.click("#login");
  await page.waitForURL((url) => !url.pathname.includes("login"));
  return page;
}

const admin = await signIn("admin", process.env.ADMIN_PASSWORD);
try {
  await admin.goto(`${base}/admin/plugins/automatio`);
  await admin.fill("#automatio-key", "wrong-key");
  await admin.click("#automatio-settings button");
  await admin.getByText("This API key is not valid. Make a new key.").waitFor();
  await admin.fill("#automatio-key", "test-key");
  await admin.click("#automatio-settings button");
  await admin.getByText("Saved. The key works.").waitFor();
  await admin.waitForTimeout(1500);
  await admin.goto(`${base}/admin/plugins/automatio`);
  assert.ok(!(await admin.content()).includes("test-key"), "The key is sent back to the browser");
  await admin.screenshot({ path: "shots/settings.png" });

  await admin.goto(`${base}/category/2`);
  await admin.locator('[component="category/post"]:visible').first().click();
  await admin.locator('[data-format="automatio"]').click();
  await admin.locator(".automatio-desk__text").waitFor();
  await admin.waitForTimeout(600);
  await checkDesk(admin, { draft: false, shot: "shots/panel.png" });

  await admin.locator(".automatio-desk__kind").nth(1).click();
  await admin.locator(".automatio-desk__text").fill("Heat pumps again");
  await admin.getByRole("button", { name: "Start" }).click();
  await admin.getByRole("button", { name: "Insert" }).click({ timeout: 40_000 });
  assert.equal(await admin.locator('[component="composer"] input.title').inputValue(), "Heat pumps in short");
  assert.match(await admin.locator('[component="composer"] textarea.write').inputValue(), /^A heat pump moves heat/);
  await admin.waitForTimeout(1500);
  await admin.screenshot({ path: "shots/composer.png" });

  // A member outside the chosen groups has no button, and the address refuses them.
  const member = await signIn("member", "member-password-1");
  await member.goto(`${base}/category/2`);
  const refused = await member.evaluate(async () => {
    const response = await fetch("/api/v3/plugins/automatio/desk", {
      method: "POST",
      headers: { "x-csrf-token": window.config.csrf_token, "content-type": "application/json" },
      body: JSON.stringify({ do: "read", text: "https://example.com" }),
    });
    const settings = await fetch("/api/v3/plugins/automatio/settings", {
      method: "PUT",
      headers: { "x-csrf-token": window.config.csrf_token, "content-type": "application/json" },
      body: JSON.stringify({ groups: "registered-users" }),
    });
    const config = await (await fetch("/api/config")).json();
    return [response.status, settings.status, config.automatio];
  });
  assert.deepEqual(refused, [403, 403, false]);

  // Without a CSRF token nothing happens, for an administrator too.
  const forged = await admin.evaluate(async () => (await fetch("/api/v3/plugins/automatio/desk", { method: "POST" })).status);
  assert.equal(forged, 403);
  console.log("The plugin works in NodeBB.");
} catch (error) {
  await admin.screenshot({ path: "shots/error.png" });
  throw error;
} finally {
  await browser.close();
}
