import { test, expect } from '@playwright/test';
import { mockApi, type SeedActivity } from './fixtures/api';
import { VIEWPORTS, expectInsideViewport, expectNoHorizontalScroll, openPage, pageByName, viewportName } from './fixtures/layout';

const activity = pageByName('activity');
const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

for (const viewport of [VIEWPORTS.phone, VIEWPORTS.tablet]) {
  test.describe(`@activity cards at ${viewportName(viewport)}`, () => {
    test.use({ viewport, hasTouch: true });

    test.beforeEach(async ({ page }) => {
      await mockApi(page, activity);
      await openPage(page, activity);
    });

    test('the page does not scroll sideways', async ({ page }) => {
      await expectNoHorizontalScroll(page);
    });

    test('the table header is hidden', async ({ page }) => {
      await expect(page.locator('.activity-table thead')).toBeHidden();
    });

    test('every card shows the Mon to Fri labels', async ({ page }) => {
      const rows = page.locator('.activity-row');
      await expect(rows).toHaveCount(3);
      for (let index = 0; index < 3; index++) {
        for (const label of DAY_LABELS) {
          const cell = rows.nth(index).locator(`td[data-label="${label}"]`);
          await expect(cell).toHaveCount(1);
          const pseudo = await cell.evaluate(element => {
            const style = getComputedStyle(element, '::before');
            return { content: style.content, display: style.display };
          });
          expect(pseudo.content.replace(/"/g, ''), `${label} label on card ${index + 1}`).toBe(label);
          expect(pseudo.display).not.toBe('none');
        }
      }
    });

    test('the Level dropdown on the last card opens inside the viewport', async ({ page }) => {
      const trigger = page.locator('.activity-row').last().locator('.glass-select-trigger');
      await trigger.scrollIntoViewIfNeeded();
      await trigger.click();
      await expectInsideViewport(page, page.locator('.glass-select-dropdown'));
    });
  });
}

test.describe('@activity reordering at 800x1280', () => {
  test.use({ viewport: VIEWPORTS.tablet });

  test('dragging the third card to the top saves the new order', async ({ page }) => {
    await mockApi(page, activity);
    await openPage(page, activity);

    const rows = page.locator('.activity-row');
    const handle = rows.nth(2).locator('.drag-handle');
    const handleBox = (await handle.boundingBox())!;
    const firstBox = (await rows.first().boundingBox())!;

    await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y - 10, { steps: 5 });
    await page.mouse.move(handleBox.x + handleBox.width / 2, firstBox.y + 4, { steps: 20 });
    await page.mouse.up();

    await expect(rows.first().locator('.activity-input')).toHaveValue('Practice piano');

    const save = page.waitForRequest(request => request.method() === 'POST' && request.url().endsWith('/Activities'));
    await page.getByRole('button', { name: 'Save' }).click();
    const body = (await save).postDataJSON() as SeedActivity[];
    expect(body.map(item => item.description)).toEqual(['Practice piano', 'Read 20 pages', 'Make the bed']);
    expect(body.map(item => item.position)).toEqual([1, 2, 3]);
  });
});

for (const viewport of [VIEWPORTS.desktopNarrow, VIEWPORTS.desktop]) {
  test.describe(`@activity table at ${viewportName(viewport)}`, () => {
    test.use({ viewport });

    test('all 11 header cells are visible and the table fits its panel', async ({ page }) => {
      await mockApi(page, activity);
      await openPage(page, activity);

      const headers = page.locator('.activity-table thead th');
      await expect(headers).toHaveCount(11);
      for (let index = 0; index < 11; index++) {
        await expect(headers.nth(index)).toBeVisible();
      }

      const widths = await page.evaluate(() => {
        const table = document.querySelector('.activity-table')!.getBoundingClientRect();
        const panel = document.querySelector('.activity-content')!;
        const panelBox = panel.getBoundingClientRect();
        return { tableRight: table.right, panelRight: panelBox.right, scroll: panel.scrollWidth, client: panel.clientWidth };
      });
      expect(widths.tableRight, 'table right edge vs panel').toBeLessThanOrEqual(widths.panelRight + 0.5);
      expect(widths.scroll, 'panel scrollWidth').toBeLessThanOrEqual(widths.client);
    });
  });
}
