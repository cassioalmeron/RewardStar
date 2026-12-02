import { test, expect, type Page } from '@playwright/test';
import { mockApi } from './fixtures/api';
import { VIEWPORTS, expectFontSizes, openPage, pageByName, textInputs } from './fixtures/layout';

const MIN_MARGIN = 16;

async function expectPanelMargins(page: Page, selector: string) {
  const viewport = page.viewportSize()!;
  const box = (await page.locator(selector).boundingBox())!;
  expect(box.x, 'left margin').toBeGreaterThanOrEqual(MIN_MARGIN - 0.5);
  expect(viewport.width - (box.x + box.width), 'right margin').toBeGreaterThanOrEqual(MIN_MARGIN - 0.5);
}

async function openEditUserModal(page: Page) {
  const users = pageByName('users');
  await mockApi(page, users);
  await openPage(page, users);
  await page.getByRole('button', { name: 'Edit' }).first().click();
  await expect(page.locator('.modal-content')).toBeVisible();
}

test.describe('@forms dialogs at 320x568', () => {
  test.use({ viewport: VIEWPORTS.phoneSmall, hasTouch: true });

  test('the Reset Game confirmation keeps 16px from the screen edges', async ({ page }) => {
    const game = pageByName('game');
    await mockApi(page, game);
    await openPage(page, game);
    await page.getByRole('button', { name: 'Reset Game' }).click();
    await expect(page.locator('.confirm-panel')).toBeVisible();
    await expectPanelMargins(page, '.confirm-panel');
  });

  test('the Delete confirmation keeps 16px from the screen edges', async ({ page }) => {
    const activity = pageByName('activity');
    await mockApi(page, activity);
    await openPage(page, activity);
    await page.locator('.delete-activity-btn').first().click();
    await expect(page.locator('.confirm-panel')).toBeVisible();
    await expectPanelMargins(page, '.confirm-panel');
  });

  test('the Edit User modal has no horizontal overflow', async ({ page }) => {
    await openEditUserModal(page);
    const modal = await page.locator('.modal-content').evaluate(element => ({
      scroll: element.scrollWidth,
      client: element.clientWidth,
    }));
    expect(modal.scroll, 'modal scrollWidth').toBeLessThanOrEqual(modal.client);
    const box = (await page.locator('.modal-content').boundingBox())!;
    expect(box.x, 'modal left').toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, 'modal right').toBeLessThanOrEqual(VIEWPORTS.phoneSmall.width);
  });
});

const inputPages = ['login', 'register', 'profile', 'activity'];

test.describe('@forms @webkit input font size at 375x667', () => {
  test.use({ viewport: VIEWPORTS.iphone, hasTouch: true });

  for (const name of inputPages) {
    test(`${name} text inputs are 16px`, async ({ page }) => {
      const spec = pageByName(name);
      await mockApi(page, spec);
      await openPage(page, spec);
      await expectFontSizes(textInputs(page.locator('.main-content, .login-page, .register-page')), 16);
    });
  }

  test('Edit User text inputs are 16px', async ({ page }) => {
    await openEditUserModal(page);
    await expectFontSizes(textInputs(page.locator('.modal-content')), 16);
  });
});

// Sizes the inputs have before the responsive work; they must not change above the phone breakpoint.
const DESKTOP_INPUT_FONT_SIZE: Record<string, number> = {
  login: 14,
  register: 14,
  profile: 14,
  activity: 14,
};

test.describe('@forms input font size at 1280x800', () => {
  test.use({ viewport: VIEWPORTS.desktop });

  for (const name of inputPages) {
    test(`${name} text inputs keep their size`, async ({ page }) => {
      const spec = pageByName(name);
      await mockApi(page, spec);
      await openPage(page, spec);
      await expectFontSizes(
        textInputs(page.locator('.main-content, .login-page, .register-page')),
        DESKTOP_INPUT_FONT_SIZE[name],
      );
    });
  }

  test('Edit User text inputs keep their size', async ({ page }) => {
    await openEditUserModal(page);
    await expectFontSizes(textInputs(page.locator('.modal-content')), 14);
  });
});
