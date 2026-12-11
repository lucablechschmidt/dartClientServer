import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { de } from "@/i18n/de";
import { board, choice, chooseRules, K, startMatch, winner } from "./board";
import { expect, settled, shot, test } from "./fixtures";

const t = de.training;
const g = de.game;

/** Like a11y.spec.ts: WCAG 2.1 A/AA, without the legacy key colours (architecture.md E17). */
async function noViolations(page: Page, where: string) {
  await page.emulateMedia({ contrast: "more", reducedMotion: "reduce" });
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .exclude(".bg-key-double")
    .exclude(".bg-key-triple")
    .exclude(".bg-key-undo")
    .exclude('[data-slot="hint"]')
    .analyze();
  expect(
    violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    where,
  ).toEqual([]);
}

test("M15: checkout training survives a reload, undoes and ends with a summary", async ({ admin }) => {
  await admin.goto("/");
  await admin.getByRole("link", { name: de.gameMenu.training }).click();
  await settled(admin);
  await noViolations(admin, "training menu");
  await shot(admin, "training-menu");
  await admin.getByRole("link", { name: new RegExp(`^${t.checkouts.title}`) }).click();
  await admin.waitForURL(/\/training\/checkouts/);

  const b = board(admin);
  const rest = admin.locator("[data-score]:visible");
  const target = await rest.innerText();
  // nine misses: the finish is missed and the next one is there
  for (let i = 0; i < 9; i++) await b.key("0").click();
  await expect(admin.getByText(t.checkouts.made.replace("{made}", "0").replace("{n}", "1"))).toBeVisible();
  await expect(rest).not.toHaveText(target);
  const next = await rest.innerText();
  await noViolations(admin, "checkout training");
  await shot(admin, "training-checkouts");

  // undo goes back into the missed finish; throwing again brings the same next one
  await b.key(g.undo).click();
  await expect(rest).toHaveText(target);
  await b.key("0").click();
  await expect(rest).toHaveText(next);

  await admin.reload();
  await expect(rest).toHaveText(next);

  await admin.getByRole("button", { name: t.checkouts.quit }).click();
  await admin.getByRole("button", { name: t.checkouts.quitConfirm, exact: true }).click();
  await expect(admin.getByRole("heading", { name: t.checkouts.summary })).toBeVisible();
  await shot(admin, "training-checkouts-summary");
  await admin.getByRole("button", { name: t.done }).click();
  await admin.waitForURL((u) => u.pathname === "/training");
});

test("M15: play against a random player, who is only named at the end", async ({ admin, register, stamp }) => {
  const A = `A${stamp}`;
  const player = await register(A);
  // the leg to play against: A wins 301 single out alone with 180 and 121
  await startMatch(player, "x01", [A], { startScore: 301, singleOut: true });
  await board(player).tap(...K.T180, ...K.OUT121);
  await expect(winner(player, A)).toBeVisible();

  const r = t.randomPlayer;
  await admin.goto("/training/random-player");
  await settled(admin);
  await chooseRules(admin, { startScore: 301, singleOut: true });
  await noViolations(admin, "random player setup");
  // no leg has an average this low
  await admin.getByRole("button", { name: choice(r.maxAverage, r.anyAverage) }).click();
  await admin.getByLabel(r.customAverage).fill("20");
  await admin.getByLabel(r.customAverage).press("Enter");
  await admin.getByRole("button", { name: r.start }).click();
  await expect(admin.getByText(r.errors["no-opponent"])).toBeVisible();
  await admin.getByRole("button", { name: choice(r.maxAverage, 20) }).click();
  await admin.getByRole("button", { name: r.anyAverage, exact: true }).click();
  await expect(admin.getByText(r.errors["no-opponent"])).toHaveCount(0);
  await shot(admin, "training-random-player-setup");
  await admin.getByRole("button", { name: r.start }).click();
  await admin.waitForURL(/\/training\/random-player\/play/);

  // Other tests leave won legs behind too, so who the opponent is stays open: miss until they have won.
  const b = board(admin);
  const lost = admin.getByRole("heading", { name: r.lost });
  await expect(admin.getByText(r.bot, { exact: true })).toBeVisible();
  await expect(admin.getByText(r.opponentWas)).toHaveCount(0);
  await b.key("0").click();
  await b.key(g.undo).click();
  for (let i = 0; i < 3; i++) await b.key("0").click();
  await noViolations(admin, "against the bot");
  await shot(admin, "training-random-player");
  await admin.reload();
  await expect(admin.getByText(r.bot, { exact: true })).toBeVisible();
  // leaving through the menu: the setup leads back into the running training
  await admin.goto("/training/random-player");
  await settled(admin);
  await noViolations(admin, "setup with a running training");
  await shot(admin, "training-random-player-resume");
  await admin.getByRole("link", { name: new RegExp(`^${r.resume}`) }).click();
  await admin.waitForURL(/\/training\/random-player\/play/);
  for (let visit = 0; visit < 60 && !(await lost.isVisible()); visit++) {
    await expect(b.key("0").or(lost).first()).toBeEnabled();
    if (await lost.isVisible()) break;
    for (let i = 0; i < 3; i++) await b.key("0").click();
  }
  await expect(lost).toBeVisible();
  await expect(admin.getByText(r.opponentWas)).toBeVisible();
  await noViolations(admin, "reveal");
  await shot(admin, "training-random-player-end");

  await admin.getByRole("button", { name: r.newOpponent }).click();
  await expect(admin.getByRole("button", { name: g.cancel })).toBeVisible();
  await admin.getByRole("button", { name: g.cancel }).click();
  await admin.getByRole("button", { name: r.abortConfirm, exact: true }).click();
  await expect(admin.getByRole("heading", { name: r.aborted })).toBeVisible();
  await admin.getByRole("button", { name: t.done }).click();
  await admin.waitForURL((u) => u.pathname === "/training");

  // nothing of it was stored: no running game, and the history has no game of the admin against a bot
  await admin.goto("/history");
  await settled(admin);
  await expect(admin.getByText(r.bot, { exact: true })).toHaveCount(0);
});
