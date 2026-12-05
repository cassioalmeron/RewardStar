import { test, expect } from '@playwright/test';
import { mockApi } from './fixtures/api';
import { VIEWPORTS, expectInsideViewport, expectMinSize, openPage, pageByName, viewportName } from './fixtures/layout';

const game = pageByName('game');
const OPEN_CELLS = 14; // 3 activities x 5 days, minus Wednesday of one activity

const phoneCases = [
  { viewport: VIEWPORTS.phone, tag: '' },
  { viewport: VIEWPORTS.iphone, tag: ' @webkit' },
];

for (const { viewport, tag } of phoneCases) {
  test.describe(`@game board at ${viewportName(viewport)}${tag}`, () => {
    test.use({ viewport, hasTouch: true });

    test.beforeEach(async ({ page }) => {
      await mockApi(page, game);
      await openPage(page, game);
    });

    test('the board fits without scrolling', async ({ page }) => {
      const widths = await page.locator('.game-table-scroll').evaluate(element => ({
        scroll: element.scrollWidth,
        client: element.clientWidth,
      }));
      expect(widths.scroll, '.game-table-scroll scrollWidth').toBeLessThanOrEqual(widths.client);
    });

    test('the Friday header is inside the viewport', async ({ page }) => {
      await expectInsideViewport(page, page.getByRole('columnheader', { name: /^fri/i }));
    });

    test('every open-cell button is at least 40x40', async ({ page }) => {
      const buttons = page.locator('.game-row td button');
      await expect(buttons).toHaveCount(OPEN_CELLS);
      for (let index = 0; index < OPEN_CELLS; index++) {
        await expectMinSize(buttons.nth(index), 40, 40);
      }
    });

    test('tapping a cell sends the toggle and shows a star', async ({ page }) => {
      const firstCell = page.locator('.game-row').first().locator('td').nth(1);
      const toggle = page.waitForRequest(
        request => request.method() === 'POST' && request.url().endsWith('/Game/toggle'),
      );
      await firstCell.locator('button').tap();
      expect((await toggle).postDataJSON()).toEqual({ activityId: 1, day: 'monday' });
      await expect(firstCell.locator('button')).toHaveCount(0);
      await expect(firstCell.locator('svg')).toBeVisible();
    });

    test('the Reset Balance button sits next to the balance and is at least 40x40', async ({ page }) => {
      const button = page.locator('.rewards-section .balance-display').getByRole('button', { name: 'Reset Balance' });
      await expectMinSize(button, 40, 40);
    });

    test('the three reward buttons share the same top', async ({ page }) => {
      const buttons = page.locator('.reward-button');
      await expect(buttons).toHaveCount(3);
      const tops = [];
      for (let index = 0; index < 3; index++) {
        tops.push((await buttons.nth(index).boundingBox())!.y);
      }
      expect(Math.max(...tops) - Math.min(...tops), 'reward button tops').toBeLessThanOrEqual(1);
    });
  });
}

test.describe('@game board at 1280x800', () => {
  test.use({ viewport: VIEWPORTS.desktop });

  test.beforeEach(async ({ page }) => {
    await mockApi(page, game);
    await openPage(page, game);
  });

  test('the headers read Monday to Friday', async ({ page }) => {
    for (const day of ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']) {
      await expect(page.getByRole('columnheader', { name: new RegExp(`^${day}$`, 'i') })).toBeVisible();
    }
  });

  test('cell buttons are labelled "Mark ... done on ..."', async ({ page }) => {
    const labelled = page.getByRole('button', { name: /^Mark .+ done on (Monday|Tuesday|Wednesday|Thursday|Friday)$/ });
    await expect(labelled).toHaveCount(OPEN_CELLS);
    await expect(page.getByRole('button', { name: 'Mark Read 20 pages done on Monday' })).toBeVisible();
  });
});

test.describe('@game celebrations at 1280x800', () => {
  test.use({ viewport: VIEWPORTS.desktop });

  const done = (...days: string[]) => Object.fromEntries(days.map(day => [day, true]));
  const ALL_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];

  // Open stars worth 1 (Read Monday), 3 (Practice Monday) and 3 (Practice Tuesday): 7 points, one mark from a win.
  const nearWin = {
    1: done('tuesday', 'wednesday', 'thursday', 'friday'),
    2: done('monday', 'tuesday', 'thursday', 'friday'),
    3: done('wednesday', 'thursday', 'friday'),
  };
  // Only Read Monday is open.
  const nearPerfect = {
    1: done('tuesday', 'wednesday', 'thursday', 'friday'),
    2: done('monday', 'tuesday', 'thursday', 'friday'),
    3: done(...ALL_DAYS),
  };

  test('the star that crosses 6 points shows the win toast and the gold star', async ({ page }) => {
    await mockApi(page, { ...game, completions: nearWin });
    await openPage(page, game);

    await page.getByRole('button', { name: 'Mark Practice piano done on Monday' }).click();

    await expect(page.getByText('You won the game!')).toBeVisible();
    await expect(page.locator('.celebration-win')).toBeVisible();
  });

  test('the last open star shows the perfect toast and the fireworks', async ({ page }) => {
    await mockApi(page, { ...game, completions: nearPerfect });
    await openPage(page, game);

    await page.getByRole('button', { name: 'Mark Read 20 pages done on Monday' }).click();

    await expect(page.getByText('Perfect score! You completed every task!')).toBeVisible();
    await expect(page.locator('.celebration-fireworks')).toBeVisible();
  });

  test('the overlay does not block marking another star', async ({ page }) => {
    await mockApi(page, { ...game, completions: nearWin });
    await openPage(page, game);

    await page.getByRole('button', { name: 'Mark Practice piano done on Monday' }).click();
    await expect(page.locator('.celebration')).toBeVisible();

    const toggle = page.waitForRequest(
      request => request.method() === 'POST' && request.url().endsWith('/Game/toggle'),
    );
    await page.getByRole('button', { name: 'Mark Read 20 pages done on Monday' }).click();
    expect((await toggle).postDataJSON()).toEqual({ activityId: 1, day: 'monday' });
  });
});
