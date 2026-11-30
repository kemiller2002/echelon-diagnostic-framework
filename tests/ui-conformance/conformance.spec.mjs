// UI conformance suite for diagnostic.echelonfoundry.com (static-site/) against
// visual-engineering/UI-LAYOUT-INTERACTION@1.0.0. Controls resolve by role and
// accessible name; waits are web-first; actions compare observed pre/post
// state. No coordinates, no fixed sleeps. The F# suite in tests/browser keeps
// its own checks (axe, targets, long-content stress); this suite produces the
// contract's evidence.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import {
  CONTRACT_WIDTHS,
  expectActionOutcome,
  expectLabelIntact,
  expectNoOverflow,
  inventoryActions,
  measureAlignment,
  recordTabSequence,
  scaleDefaultText,
  settleFontsAndFrames,
  wasFocusedDuringSequence
} from "./forma-conformance/index.mjs";
import { CHROME, REPOSITORY_URL, ROUTES, SURFACES, UPSTREAM_DEFECTS, declaredActionsFor } from "./surfaces.mjs";

const repositoryRoot = fileURLToPath(new URL("../../", import.meta.url));
const escape = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const annotate = (type, description) => test.info().annotations.push({ type, description });
const pathPattern = destination => new RegExp(`^https?://[^/]+${escape(destination)}$`);
const SCOPES = Object.freeze({
  banner: page => page.getByRole("banner"),
  primary: page => page.getByRole("navigation", { name: "Primary" }),
  main: page => page.getByRole("main"),
  footer: page => page.getByRole("contentinfo")
});
const scoped = (page, scope) => (scope ? SCOPES[scope](page) : page);
const control = (page, action) => scoped(page, action.scope).getByRole(action.control.role, { name: action.control.name, exact: true });
const upstream = key => {
  annotate("uli-upstream", `${key}: ${UPSTREAM_DEFECTS[key]}`);
  test.fail(true, `Known upstream defect: ${UPSTREAM_DEFECTS[key]}`);
};
const isOptionalOn = (action, route) => action.optionalOn === route.path || (action.optionalOn === "/" && route.path === "/index.html");

// External destinations are observed without leaving the sandbox: the request
// is answered locally, and the URL the browser lands on is asserted.
const stubExternal = page => page.route(/^https:\/\/github\.com\//, route =>
  route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>external</title><h1>external</h1>" }));

const blobFile = destination => (destination.startsWith(`${REPOSITORY_URL}/blob/main/`) ? destination.slice(`${REPOSITORY_URL}/blob/main/`.length) : null);

// --- Every route at every contract width -------------------------------------

for (const width of CONTRACT_WIDTHS) {
  test.describe(`at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });
    for (const route of ROUTES) {
      test(`${route.path} renders without overflow, with intact navigation labels`, async ({ page }) => {
        annotate("uli-surface", route.id);
        annotate("uli-surface", "chrome");
        await page.goto(route.path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await expectNoOverflow(page);
        const nav = SCOPES.primary(page).getByRole("link");
        await expect(nav).toHaveCount(5);
        for (const index of [...Array(await nav.count()).keys()]) await expectLabelIntact(nav.nth(index));
      });

      test(`${route.path} renders only declared actions`, async ({ page }) => {
        annotate("uli-surface", route.id);
        await page.goto(route.path);
        await settleFontsAndFrames(page);
        const declared = declaredActionsFor(route);
        const rendered = await inventoryActions(page.locator("body"));
        const matches = item => declared.some(action => action.control.role === item.role && action.control.name === item.name);
        expect(rendered.filter(item => !matches(item)).map(item => `${item.role} "${item.name}" -> ${item.href}`), "ULI-A10: enabled actions without a declared contract").toEqual([]);
        expect(rendered.filter(item => !item.name), "ULI-A06: actions without an accessible name").toEqual([]);
      });
    }
  });

  test.describe(`at ${width}px with 200% text`, () => {
    test.use({ viewport: { width, height: 900 } });
    for (const route of ROUTES) {
      test(`${route.path} reflows without overflow`, async ({ page }) => {
        annotate("uli-surface", route.id);
        await page.goto(route.path);
        await scaleDefaultText(page, 2);
        await expectNoOverflow(page);
        const nav = SCOPES.primary(page).getByRole("link");
        for (const index of [...Array(await nav.count()).keys()]) await expectLabelIntact(nav.nth(index));
      });
    }
  });
}

// --- One document outline: a single h1 per page ------------------------------

for (const route of ROUTES) {
  test(`${route.path} has exactly one level-one heading`, async ({ page }) => {
    annotate("uli-surface", route.id);
    await page.goto(route.path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(route.heading);
  });
}

// --- ULI-L01/L10: declared peer action groups --------------------------------

for (const surface of SURFACES) {
  for (const group of surface.groups) {
    for (const width of group.widths) {
      test.describe(`${surface.id} group ${group.id} at ${width}px`, () => {
        test.use({ viewport: { width, height: 900 } });
        test(`peers align at the ${group.edge} edge`, async ({ page }) => {
          annotate("uli-group", `${surface.id}/${group.id}@${width}`);
          await page.goto(ROUTES.find(route => route.id === surface.id).path);
          const report = await measureAlignment(page, {
            ruleId: group.ruleId,
            id: group.id,
            edge: group.edge,
            toleranceCssPx: 1,
            scope: SCOPES.main(page),
            peers: group.peers
          });
          expect(report.status, JSON.stringify(report)).toBe("PASS");
          if (group.edge === "left") {
            // Stacked, not side by side: the second action starts below the first.
            const [first, second] = await Promise.all(group.peers.map(peer => SCOPES.main(page).getByRole(peer.role, { name: peer.name, exact: true }).boundingBox()));
            expect(second.y, "stacked in declared order").toBeGreaterThanOrEqual(first.y + first.height - 1);
          }
        });
      });
    }
  }
}

// --- Destinations of every declared action -----------------------------------

for (const route of ROUTES) {
  test.describe(`${route.path} link destinations`, () => {
    for (const action of declaredActionsFor(route)) {
      test(`${action.surfaceId}/${action.id} is valid`, async ({ page, request }) => {
        annotate("uli-destination", `${action.surfaceId}/${action.id}`);
        await page.goto(route.path);
        const located = control(page, action);
        if (isOptionalOn(action, route)) {
          await expect(located, `the footer omits the link to the page it is on (${route.path})`).toHaveCount(0);
          return;
        }
        await expect(located).toHaveCount(1);
        await expect(located).toHaveAttribute("href", action.destination);
        if (action.kind === "navigate") expect((await request.get(action.destination)).status(), action.destination).toBe(200);
        if (action.kind === "anchor") await expect(page.locator(action.destination)).toHaveCount(1);
        if (action.kind === "external" && blobFile(action.destination)) {
          expect(existsSync(`${repositoryRoot}${blobFile(action.destination)}`), `${blobFile(action.destination)} exists on this branch`).toBe(true);
        }
      });
    }
  });
}

// --- ULI-A02/A06: navigation outcomes ----------------------------------------

// Chrome actions start on a page other than their destination, so the
// navigation is a real transition and the footer link is rendered there.
const startFor = (surface, action) => {
  if (surface.id !== "chrome") return ROUTES.find(route => route.id === surface.id).path;
  return action.destination === "/evidence.html" ? "/" : "/evidence.html";
};

for (const width of [390, 1280]) {
  test.describe(`navigation outcomes at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });
    for (const surface of SURFACES) {
      for (const action of surface.actions) {
        test(`${surface.id}: ${action.id}`, async ({ page }) => {
          annotate("uli-action", `${surface.id}/${action.id}`);
          await stubExternal(page);
          const from = startFor(surface, action);
          await page.goto(from);
          const expected = action.kind === "anchor" ? `${from}${action.destination}` : action.destination;
          await expectActionOutcome(page, {
            ruleId: "ULI-A02",
            action: { ...action.control, scope: action.scope ? scoped(page, action.scope) : undefined },
            outcome: { kind: "url", expected: action.kind === "external" ? new RegExp(`^${escape(expected)}$`) : pathPattern(expected) }
          });
          if (action.kind === "anchor") await expect(page.locator(action.destination)).toBeInViewport();
          if (action.kind === "navigate") await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        });
      }
    }
  });
}

// --- ULI-A08: keyboard reachability ------------------------------------------

for (const route of ROUTES) {
  test(`every declared action on ${route.path} is reachable by keyboard`, async ({ page }) => {
    annotate("uli-surface", route.id);
    annotate("uli-surface", "chrome");
    await page.goto(route.path);
    const actions = declaredActionsFor(route).filter(action => !isOptionalOn(action, route));
    await recordTabSequence(page, actions.length + 5);
    for (const action of actions) expect(await wasFocusedDuringSequence(control(page, action)), `${action.surfaceId}/${action.id}`).toBe(true);
  });
}

test("the skip link is the first Tab stop", async ({ page }) => {
  annotate("uli-surface", "chrome");
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(control(page, CHROME[0])).toBeFocused();
});
