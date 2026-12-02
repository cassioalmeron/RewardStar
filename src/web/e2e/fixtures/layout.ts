import { expect, type Locator, type Page } from '@playwright/test';

export const VIEWPORTS = {
  phoneSmall: { width: 320, height: 568 },
  phone: { width: 360, height: 740 },
  iphone: { width: 375, height: 667 },
  tablet: { width: 800, height: 1280 },
  desktopNarrow: { width: 1025, height: 800 },
  desktop: { width: 1280, height: 800 },
} as const;

export const viewportName = ({ width, height }: { width: number; height: number }) => `${width}x${height}`;

export interface PageSpec {
  name: string;
  hash: string;
  admin?: boolean;
  signedIn?: boolean;
  /** Something that only exists once the page has loaded its data. */
  ready: (page: Page) => Locator;
}

export const PAGES: PageSpec[] = [
  { name: 'home', hash: '/', ready: page => page.locator('.home') },
  { name: 'game', hash: '/game', ready: page => page.locator('.game-table') },
  { name: 'activity', hash: '/activity', ready: page => page.locator('.activity-row').first() },
  { name: 'profile', hash: '/settings', ready: page => page.locator('.settings-form') },
  { name: 'users', hash: '/users', admin: true, ready: page => page.locator('.user-table') },
  { name: 'login', hash: '/login', signedIn: false, ready: page => page.locator('.login-container') },
  { name: 'register', hash: '/register', signedIn: false, ready: page => page.locator('.register-container') },
  { name: 'site', hash: '/site', signedIn: false, ready: page => page.locator('.site') },
];

export const pageByName = (name: string): PageSpec => {
  const found = PAGES.find(candidate => candidate.name === name);
  if (!found) throw new Error(`Unknown page ${name}`);
  return found;
};

export async function openPage(page: Page, spec: PageSpec) {
  await page.goto(`/#${spec.hash}`);
  await expect(spec.ready(page)).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/**
 * The document must not scroll sideways, and nothing may overflow `.main-content`
 * (which clips instead of scrolling, so the document alone would hide the problem).
 */
export async function expectNoHorizontalScroll(page: Page) {
  const widths = await page.evaluate(() => {
    const main = document.querySelector('.main-content');
    return {
      viewport: window.innerWidth,
      document: document.documentElement.scrollWidth,
      mainScroll: main?.scrollWidth ?? 0,
      mainClient: main?.clientWidth ?? 0,
    };
  });
  expect(widths.document, 'document scrollWidth').toBeLessThanOrEqual(widths.viewport);
  expect(widths.mainScroll, '.main-content scrollWidth').toBeLessThanOrEqual(widths.mainClient);
}

export async function expectInsideViewport(page: Page, locator: Locator) {
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  const viewport = page.viewportSize();
  if (!box || !viewport) throw new Error('Element has no box or the page has no viewport');
  expect(box.x, 'left edge').toBeGreaterThanOrEqual(-0.5);
  expect(box.y, 'top edge').toBeGreaterThanOrEqual(-0.5);
  expect(box.x + box.width, 'right edge').toBeLessThanOrEqual(viewport.width + 0.5);
  expect(box.y + box.height, 'bottom edge').toBeLessThanOrEqual(viewport.height + 0.5);
}

export async function expectMinSize(locator: Locator, minWidth: number, minHeight: number) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('Element has no box');
  expect(box.width, 'width').toBeGreaterThanOrEqual(minWidth - 0.5);
  expect(box.height, 'height').toBeGreaterThanOrEqual(minHeight - 0.5);
}

export const fontSizeOf = (locator: Locator) =>
  locator.evaluate(element => parseFloat(getComputedStyle(element).fontSize));

/** Text-like inputs (checkboxes excluded) inside `scope`. */
export const textInputs = (scope: Page | Locator) =>
  scope.locator('input:not([type=checkbox]):not([type=radio]):not([type=hidden]):not([type=submit])');

export async function expectFontSizes(inputs: Locator, expected: number) {
  const count = await inputs.count();
  expect(count, 'number of text inputs').toBeGreaterThan(0);
  for (let index = 0; index < count; index++) {
    expect(await fontSizeOf(inputs.nth(index)), `font-size of input ${index}`).toBe(expected);
  }
}
