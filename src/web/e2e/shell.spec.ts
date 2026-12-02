import { test, expect, type Page } from '@playwright/test';
import { mockApi } from './fixtures/api';
import { VIEWPORTS, expectInsideViewport, expectNoHorizontalScroll, openPage, pageByName, viewportName } from './fixtures/layout';

const shellPages = ['home', 'game', 'activity', 'profile', 'users'];

const noOverflowCases = [
  { viewport: VIEWPORTS.iphone, tag: '' },
  { viewport: VIEWPORTS.iphone, tag: ' @webkit' },
  { viewport: VIEWPORTS.tablet, tag: '' },
  { viewport: VIEWPORTS.desktop, tag: '' },
];

for (const { viewport, tag } of noOverflowCases) {
  test.describe(`@shell no horizontal scroll at ${viewportName(viewport)}${tag}`, () => {
    test.use({ viewport, hasTouch: viewport.width <= VIEWPORTS.tablet.width });

    for (const name of shellPages) {
      test(name, async ({ page }) => {
        const spec = pageByName(name);
        await mockApi(page, spec);
        await openPage(page, spec);
        await expectNoHorizontalScroll(page);
      });
    }
  });
}

const barItems = (page: Page) => page.locator('.sidebar-link, .sidebar .logout-btn');

for (const tag of ['', ' @webkit']) {
  test.describe(`@shell bottom bar at 375x667${tag}`, () => {
    test.use({ viewport: VIEWPORTS.iphone, hasTouch: true });

    test('spans the bottom edge of the screen', async ({ page }) => {
      const home = pageByName('home');
      await mockApi(page, home);
      await openPage(page, home);
      const box = await page.locator('.sidebar').boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width, 'bar width').toBeGreaterThanOrEqual(VIEWPORTS.iphone.width - 1);
      expect(box!.y + box!.height, 'bar bottom').toBeGreaterThanOrEqual(VIEWPORTS.iphone.height - 1);
      expect(box!.height, 'bar height').toBeLessThan(120);
    });

    for (const { label, pageName, count } of [
      { label: 'user', pageName: 'home', count: 5 },
      { label: 'admin', pageName: 'users', count: 4 },
    ]) {
      test(`shows ${count} tabs in one row, all on screen, for ${label}`, async ({ page }) => {
        const spec = pageByName(pageName);
        await mockApi(page, spec);
        await openPage(page, spec);
        const items = barItems(page);
        await expect(items).toHaveCount(count);
        const tops: number[] = [];
        for (let index = 0; index < count; index++) {
          await expectInsideViewport(page, items.nth(index));
          tops.push((await items.nth(index).boundingBox())!.y);
        }
        expect(Math.max(...tops) - Math.min(...tops), 'tabs share one row').toBeLessThanOrEqual(2);
      });
    }

    for (const [pageName, label] of [['home', 'Home'], ['game', 'Game'], ['profile', 'Profile']]) {
      test(`marks ${label} active on its page`, async ({ page }) => {
        const spec = pageByName(pageName);
        await mockApi(page, spec);
        await openPage(page, spec);
        const active = page.locator('.sidebar-link.active');
        await expect(active).toHaveCount(1);
        await expect(active).toContainText(label);
      });
    }

    test('marks User Management active for an admin', async ({ page }) => {
      const spec = pageByName('users');
      await mockApi(page, spec);
      await openPage(page, spec);
      await expect(page.locator('.sidebar-link.active')).toHaveText(/User Management/);
    });

    for (const pageName of ['game', 'profile']) {
      test(`${pageName} content ends above the bar when scrolled to the bottom`, async ({ page }) => {
        const spec = pageByName(pageName);
        await mockApi(page, spec);
        await openPage(page, spec);
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        const bar = await page.locator('.sidebar').boundingBox();
        const last = await page.locator('.main-content > :last-child').boundingBox();
        expect(bar).not.toBeNull();
        expect(last).not.toBeNull();
        expect(last!.y + last!.height, 'content bottom').toBeLessThanOrEqual(bar!.y + 1);
      });
    }

    test('Friday header is reachable by scrolling the game board', async ({ page }) => {
      const spec = pageByName('game');
      await mockApi(page, spec);
      await openPage(page, spec);
      await page.locator('.game-table-scroll').evaluate(element => {
        element.scrollLeft = element.scrollWidth;
      });
      await expectInsideViewport(page, page.getByRole('columnheader', { name: /^fri/i }));
    });
  });
}

test.describe('@shell icon rail at 800x1280', () => {
  test.use({ viewport: VIEWPORTS.tablet, hasTouch: true });

  test('sidebar is 70px wide and nothing overflows it', async ({ page }) => {
    const spec = pageByName('home');
    await mockApi(page, spec);
    await openPage(page, spec);
    const sidebar = page.locator('.sidebar');
    const box = (await sidebar.boundingBox())!;
    expect(box.width, 'sidebar width').toBeCloseTo(70, 0);
    expect(await sidebar.evaluate(element => element.scrollWidth <= element.clientWidth), 'sidebar scrollWidth').toBe(true);

    const children = page.locator('.sidebar-link, .sidebar .logout-btn, .sidebar-user');
    for (let index = 0; index < (await children.count()); index++) {
      const child = children.nth(index);
      if (!(await child.isVisible())) continue;
      const childBox = (await child.boundingBox())!;
      expect(childBox.x, `child ${index} left`).toBeGreaterThanOrEqual(box.x - 0.5);
      expect(childBox.x + childBox.width, `child ${index} right`).toBeLessThanOrEqual(box.x + box.width + 0.5);
    }
  });
});
