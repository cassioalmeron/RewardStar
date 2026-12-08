import { test, expect, type Page, type Request } from '@playwright/test';
import { mockApi } from './fixtures/api';
import { VIEWPORTS, expectInsideViewport, expectMinSize, openPage, pageByName, viewportName } from './fixtures/layout';

const game = pageByName('game');
const OPEN_CELLS = 14; // 3 activities x 5 days, minus Wednesday of one activity
const MONDAY = new Date(2026, 11, 7, 12);
const TUESDAY = new Date(2026, 11, 8, 12);
const WEDNESDAY = new Date(2026, 11, 9, 12);
const FRIDAY = new Date(2026, 11, 11, 12);

const phoneCases = [
  { viewport: VIEWPORTS.phone, tag: '' },
  { viewport: VIEWPORTS.iphone, tag: ' @webkit' },
];

for (const { viewport, tag } of phoneCases) {
  test.describe(`@game board at ${viewportName(viewport)}${tag}`, () => {
    test.use({ viewport, hasTouch: true });

    test.beforeEach(async ({ page }) => {
      await page.clock.setFixedTime(MONDAY);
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
      await expect(page.getByRole('button', { name: 'Mark Read 20 pages done on Monday' })).toHaveCount(0);
      await expect(firstCell.getByRole('button', { name: 'Unmark Read 20 pages on Monday' }).locator('svg')).toBeVisible();
    });

    test('the Unmark button of a done star is at least 40x40', async ({ page }) => {
      const firstCell = page.locator('.game-row').first().locator('td').nth(1);
      await firstCell.locator('button').tap();
      await expectMinSize(page.getByRole('button', { name: 'Unmark Read 20 pages on Monday' }), 40, 40);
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

  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(MONDAY);
  });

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

test.describe('@game past days at 1280x800', () => {
  test.use({ viewport: VIEWPORTS.desktop });

  const isToggle = (request: Request) => request.method() === 'POST' && request.url().endsWith('/Game/toggle');
  const mondayButton = (page: Page) => page.getByRole('button', { name: 'Mark Read 20 pages done on Monday' });

  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(WEDNESDAY);
    await mockApi(page, game);
    await openPage(page, game);
  });

  test('tapping a day that has passed asks first and sends no toggle', async ({ page }) => {
    const toggles: Request[] = [];
    page.on('request', request => isToggle(request) && toggles.push(request));

    await mondayButton(page).click();

    await expect(page.getByText('Monday has already passed. Mark "Read 20 pages" done on Monday?')).toBeVisible();
    expect(toggles).toHaveLength(0);
  });

  test('Cancel keeps the Monday button and sends no toggle', async ({ page }) => {
    const toggles: Request[] = [];
    page.on('request', request => isToggle(request) && toggles.push(request));

    await mondayButton(page).click();
    await page.getByRole('button', { name: 'Cancel' }).click();

    await expect(page.getByText(/has already passed/)).toHaveCount(0);
    await expect(mondayButton(page)).toBeVisible();
    expect(toggles).toHaveLength(0);
  });

  test('Mark done sends the toggle for Monday', async ({ page }) => {
    await mondayButton(page).click();
    await page.getByRole('button', { name: 'Cancel' }).click();

    const toggle = page.waitForRequest(isToggle);
    await mondayButton(page).click();
    await page.getByRole('button', { name: 'Mark done' }).click();

    expect((await toggle).postDataJSON()).toEqual({ activityId: 1, day: 'monday' });
    await expect(mondayButton(page)).toHaveCount(0);
  });

  test('tapping Wednesday sends the toggle with no dialog', async ({ page }) => {
    const toggle = page.waitForRequest(isToggle);
    await page.getByRole('button', { name: 'Mark Read 20 pages done on Wednesday' }).click();

    expect((await toggle).postDataJSON()).toEqual({ activityId: 1, day: 'wednesday' });
    await expect(page.getByText(/has already passed/)).toHaveCount(0);
  });
});

test.describe('@game upcoming days at 1280x800', () => {
  test.use({ viewport: VIEWPORTS.desktop });

  const isToggle = (request: Request) => request.method() === 'POST' && request.url().endsWith('/Game/toggle');
  const markButton = (page: Page, day: string) => page.getByRole('button', { name: `Mark Read 20 pages done on ${day}` });

  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(TUESDAY);
  });

  test('the Thursday and Friday stars are disabled and a click sends no toggle', async ({ page }) => {
    await mockApi(page, game);
    await openPage(page, game);
    const toggles: Request[] = [];
    page.on('request', request => isToggle(request) && toggles.push(request));

    await expect(markButton(page, 'Thursday')).toBeDisabled();
    await expect(markButton(page, 'Friday')).toBeDisabled();
    await markButton(page, 'Thursday').click({ force: true });

    await expect(page.getByText(/has already passed/)).toHaveCount(0);
    expect(toggles).toHaveLength(0);
  });

  test('tapping Tuesday sends the toggle with no dialog', async ({ page }) => {
    await mockApi(page, game);
    await openPage(page, game);
    const toggle = page.waitForRequest(isToggle);

    await markButton(page, 'Tuesday').click();

    expect((await toggle).postDataJSON()).toEqual({ activityId: 1, day: 'tuesday' });
    await expect(page.getByText(/has already passed/)).toHaveCount(0);
  });

  test('a done star on Thursday has no Unmark button', async ({ page }) => {
    await mockApi(page, { ...game, completions: { 1: { thursday: true } } });
    await openPage(page, game);

    await expect(markButton(page, 'Friday')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Unmark Read 20 pages on Thursday' })).toHaveCount(0);
  });
});

test.describe('@game unmarking at 1280x800', () => {
  test.use({ viewport: VIEWPORTS.desktop });

  const isToggle = (request: Request) => request.method() === 'POST' && request.url().endsWith('/Game/toggle');
  const doneStar = (page: Page) => page.getByRole('button', { name: 'Unmark Read 20 pages on Monday' });
  const UNMARK_DIALOG = 'Unmark "Read 20 pages" on Monday? 1 point comes off Total Points and the balance.';

  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(MONDAY);
  });

  test.describe('with more than 6 points open', () => {
    test.beforeEach(async ({ page }) => {
      await mockApi(page, { ...game, completions: { 1: { monday: true } } });
      await openPage(page, game);
    });

    test('tapping a done star asks first and sends no toggle', async ({ page }) => {
      const toggles: Request[] = [];
      page.on('request', request => isToggle(request) && toggles.push(request));

      await doneStar(page).click();

      await expect(page.getByText(UNMARK_DIALOG)).toBeVisible();
      expect(toggles).toHaveLength(0);
    });

    test('Cancel keeps the star done and sends no toggle', async ({ page }) => {
      const toggles: Request[] = [];
      page.on('request', request => isToggle(request) && toggles.push(request));

      await doneStar(page).click();
      await page.getByRole('button', { name: 'Cancel' }).click();

      await expect(page.getByText(UNMARK_DIALOG)).toHaveCount(0);
      await expect(doneStar(page)).toBeVisible();
      expect(toggles).toHaveLength(0);
    });

    test('Unmark sends the toggle and brings back the Mark button', async ({ page }) => {
      const toggle = page.waitForRequest(isToggle);

      await doneStar(page).click();
      await page.getByRole('button', { name: 'Unmark', exact: true }).click();

      expect((await toggle).postDataJSON()).toEqual({ activityId: 1, day: 'monday' });
      await expect(page.getByRole('button', { name: 'Mark Read 20 pages done on Monday' })).toBeVisible();
      await expect(doneStar(page)).toHaveCount(0);
    });
  });

  test('tapping a done star shows the won toast and sends no toggle when 6 points or less are open', async ({ page }) => {
    await page.clock.setFixedTime(FRIDAY);
    const allDays = { monday: true, tuesday: true, wednesday: true, thursday: true, friday: true };
    // Only Read Monday is open: 1 point.
    await mockApi(page, {
      ...game,
      completions: {
        1: { ...allDays, monday: false },
        2: { ...allDays, wednesday: false },
        3: allDays,
      },
    });
    await openPage(page, game);
    const toggles: Request[] = [];
    page.on('request', request => isToggle(request) && toggles.push(request));

    await page.getByRole('button', { name: 'Unmark Read 20 pages on Tuesday' }).click();

    await expect(page.getByText('You already won this game, so stars can no longer be unmarked.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cancel' })).toHaveCount(0);
    expect(toggles).toHaveLength(0);
  });
});
