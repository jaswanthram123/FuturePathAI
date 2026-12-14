import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const base = "http://127.0.0.1:5173";
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
  headless: true,
});
const context = await browser.newContext({
  viewport: { width: 1440, height: 960 },
});
const page = await context.newPage();
page.setDefaultTimeout(16000);
mkdirSync("../docs/screens", { recursive: true });
page.on("pageerror", (e) => console.error("PAGE ERROR", e.message));
page.on("response", (r) => {
  if (r.status() >= 400 && !r.url().includes("admin/metrics"))
    console.log(r.status(), r.url());
});
const click = async (name) =>
  page.getByRole("button", { name, exact: true }).first().click();
const see = async (s) => page.getByText(s, { exact: false }).first().waitFor();
async function shot(name) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: "../docs/screens/" + name + ".png",
    fullPage: true,
  });
  assert(
    await page.evaluate(() => document.body.scrollWidth <= innerWidth + 1),
    "horizontal overflow " + name,
  );
  const r = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  console.log(
    name,
    JSON.stringify(
      r.violations.map((v) => [
        v.id,
        v.nodes[0].target,
        v.nodes[0].failureSummary,
      ]),
    ),
  );
}
try {
  await page.goto(base);
  await see("12,000");
  await see("16,000");
  await shot("home");
  await page.setViewportSize({ width: 390, height: 844 });
  await shot("mobile");
  await click("Try the example");
  await see("alignment");
  await shot("example");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(base + "/app/new");
  await click("Hyderabad ₹4 LPA vs Bangalore ₹6 LPA");
  await click("Add alternative");
  await page
    .getByRole("button", { name: "Remove & reset metrics" })
    .last()
    .click();
  await click("Continue");
  await page.getByRole("slider").first().fill("60");
  await click("Continue");
  await click("Run simulation");
  await see("Highest alignment");
  await shot("results");
  await page.getByText("Private report · sharing controls").click()
  page.once("dialog",dialog=>dialog.accept())
  await click("Create redacted link")
  const url=await page.getByLabel("Copy this private link").inputValue()
  const guest=await browser.newPage()
  await guest.goto(url)
  await guest.getByText("Option 1 ·",{exact:false}).waitFor()
  assert(!((await guest.locator("body").innerText()).includes("Hyderabad")))
  await click("Revoke")
  await page.getByLabel("Copy this private link").waitFor({state:"detached"})
  await guest.reload()
  await guest.getByText("Link unavailable",{exact:false}).waitFor()
  await guest.close()
  await click("What if");
  await page.getByRole("slider").nth(1).fill("18000");
  await see("11,000");
  await click("Reset all");
  await see("16,000");
  await click("Save decision");
  await see("Decision saved");
  const promise = page.waitForEvent("download");
  await click("Download PDF");
  const file = await promise;
  assert.equal(await file.failure(), null);
  await click("Decision tree");
  await see("Expected value requires");
  await click("My decisions");
  await see("View results");
  await click("Goals and milestones");
  await page.getByLabel("Goal", { exact: true }).fill("Example reserve");
  await click("Create goal");
  await see("Example reserve");
  await click("Settings");
  await page.getByLabel("name", { exact: true }).fill("Demo");
  await click("Save profile");
  await see("Profile updated");
  await click("Financial planner");
  await click("Calculate");
  await see("8,885");
  await click("Explore cities");
  await see("39,000");
  await click("AI assistant");
  await click("Show risks");
  await see("Start with two alternatives");
  console.log("PASS");
} catch (e) {
  console.error(e);
  console.log((await page.locator("body").innerText()).slice(0, 1100));
  process.exitCode = 1;
} finally {
  await browser.close();
}

