import { test, expect, type Page } from '@playwright/test';
import { API_ORIGIN, mockApi } from './fixtures/api';
import { VIEWPORTS, expectInsideViewport, expectMinSize, expectNoHorizontalScroll, viewportName } from './fixtures/layout';

const HEADER_HEIGHT_LIMIT = 72;
const SIGN_IN_RIGHT_MARGIN_LIMIT = 32;

const signInLink = (page: Page) => page.getByRole('banner').getByRole('link', { name: 'Sign in' });

const allViewportCases = [
  { viewport: VIEWPORTS.phoneSmall, tag: '' },
  { viewport: VIEWPORTS.iphone, tag: ' @webkit' },
  { viewport: VIEWPORTS.tablet, tag: '' },
  { viewport: VIEWPORTS.desktop, tag: '' },
];

test.describe('@site signed-out routing at 1280x800', () => {
  test.use({ viewport: VIEWPORTS.desktop });

  test('the root route ends on the Site', async ({ page }) => {
    await mockApi(page, { signedIn: false });
    await page.goto('/#/');
    await expect(page).toHaveURL(/#\/site$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('.site')).toBeVisible();
  });

  test('a protected route ends on the Site', async ({ page }) => {
    await mockApi(page, { signedIn: false });
    await page.goto('/#/game');
    await expect(page).toHaveURL(/#\/site$/);
  });

  test('Sign in opens the login form', async ({ page }) => {
    await mockApi(page, { signedIn: false });
    await page.goto('/#/site');
    await signInLink(page).click();
    await expect(page).toHaveURL(/#\/login$/);
    await expect(page.locator('.login-container')).toBeVisible();
  });

  test('a signed-in user opening the login form ends on Home', async ({ page }) => {
    await mockApi(page);
    await page.goto('/#/login');
    await expect(page).toHaveURL(/#\/$/);
    await expect(page.locator('.home')).toBeVisible();
    await expect(page.locator('.login-container')).toHaveCount(0);
  });

  test('Logout from the sidebar ends on the Site', async ({ page }) => {
    await mockApi(page);
    await page.goto('/#/');
    await expect(page.locator('.home')).toBeVisible();
    await page.getByRole('button', { name: 'Logout' }).click();
    await expect(page).toHaveURL(/#\/site$/);
  });

  test('an expired session ends on the login form', async ({ page }) => {
    await mockApi(page);
    await page.route(`${API_ORIGIN}/**`, route => {
      const { pathname } = new URL(route.request().url());
      if (route.request().method() === 'GET' && pathname.replace(/^\/api/, '') === '/Users/me') {
        return route.fulfill({
          status: 401,
          contentType: 'application/json',
          headers: { 'access-control-allow-origin': '*' },
          body: JSON.stringify({ message: 'Token expired' }),
        });
      }
      return route.fallback();
    });
    await page.goto('/#/');
    await expect(page).toHaveURL(/#\/login$/);
    await expect(page.locator('.login-container')).toBeVisible();
  });
});

for (const tag of ['', ' @webkit']) {
  test.describe(`@site hero at 375x667${tag}`, () => {
    test.use({ viewport: VIEWPORTS.iphone, hasTouch: true });

    test('the Create your account button opens the registration form and is at least 48px tall', async ({ page }) => {
      await mockApi(page, { signedIn: false });
      await page.goto('/#/site');
      const cta = page.getByRole('main').getByRole('link', { name: 'Create your account' }).first();
      await expect(cta).toBeVisible();
      await expectMinSize(cta, 0, 48);
      await cta.click();
      await expect(page).toHaveURL(/#\/register$/);
      await expect(page.locator('.register-container')).toBeVisible();
    });
  });
}

test.describe('@site sticky header at 375x667', () => {
  test.use({ viewport: VIEWPORTS.iphone, hasTouch: true });

  test('Sign in stays inside the viewport after scrolling to the bottom', async ({ page }) => {
    await mockApi(page, { signedIn: false });
    await page.goto('/#/site');
    await expect(signInLink(page)).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expectInsideViewport(page, signInLink(page));
    const box = (await signInLink(page).boundingBox())!;
    expect(box.y, 'top of the link').toBeLessThanOrEqual(HEADER_HEIGHT_LIMIT);
  });
});

for (const { viewport, tag } of allViewportCases) {
  test.describe(`@site layout at ${viewportName(viewport)}${tag}`, () => {
    test.use({ viewport, hasTouch: viewport.width <= VIEWPORTS.tablet.width });

    test('Sign in sits in the top-right corner and is at least 40x40px', async ({ page }) => {
      await mockApi(page, { signedIn: false });
      await page.goto('/#/site');
      const link = signInLink(page);
      await expect(link).toBeVisible();
      const box = (await link.boundingBox())!;
      expect(box.y + box.height, 'bottom of the link').toBeLessThanOrEqual(HEADER_HEIGHT_LIMIT);
      expect(viewport.width - (box.x + box.width), 'distance from the right edge').toBeLessThanOrEqual(SIGN_IN_RIGHT_MARGIN_LIMIT);
      await expectMinSize(link, 40, 40);
    });

    test('nothing scrolls sideways', async ({ page }) => {
      await mockApi(page, { signedIn: false });
      await page.goto('/#/site');
      await expect(page.locator('.site')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await expectNoHorizontalScroll(page);
    });
  });
}

test.describe('@site demo board at 1280x800', () => {
  test.use({ viewport: VIEWPORTS.desktop });

  const board = (page: Page) => page.locator('.demo-board');
  const points = (page: Page) => board(page).locator('.demo-board-points');
  const mondayStar = (page: Page, activity: string) =>
    board(page).getByRole('button', { name: `Mark ${activity} done on Monday` });

  test('tapping Easy, Medium and Hard on Monday adds 1, 3 and 6 points and fills each star', async ({ page }) => {
    await mockApi(page, { signedIn: false });
    await page.goto('/#/site');
    await expect(points(page)).toHaveText('Points: 0');

    const expectedPoints = [['Bed', 1], ['Read', 3], ['Piano', 6]] as const;
    for (const [activity, total] of expectedPoints) {
      const cell = board(page).locator('tr', { hasText: activity }).locator('td').first();
      await mondayStar(page, activity).click();
      await expect(mondayStar(page, activity)).toHaveCount(0);
      await expect(cell.locator('svg')).toBeVisible();
      await expect(points(page)).toHaveText(`Points: ${total}`);
    }
  });

  test('completing every activity on Monday shows the gold star, and Reset clears the board', async ({ page }) => {
    await mockApi(page, { signedIn: false });
    await page.goto('/#/site');
    const goldStar = board(page).getByRole('img', { name: 'All activities done on Monday' });
    await expect(goldStar).toHaveCount(0);

    for (const activity of ['Bed', 'Read']) await mondayStar(page, activity).click();
    await expect(goldStar).toHaveCount(0);
    await mondayStar(page, 'Piano').click();
    await expect(goldStar).toBeVisible();

    await board(page).getByRole('button', { name: 'Reset' }).click();
    await expect(goldStar).toHaveCount(0);
    await expect(points(page)).toHaveText('Points: 0');
  });

  test('using the board sends no request to the API', async ({ page }) => {
    await mockApi(page, { signedIn: false });
    const apiRequests: string[] = [];
    page.on('request', request => {
      if (request.url().startsWith(API_ORIGIN)) apiRequests.push(request.url());
    });
    await page.goto('/#/site');
    await mondayStar(page, 'Bed').click();
    await mondayStar(page, 'Read').click();
    await board(page).getByRole('button', { name: 'Reset' }).click();
    await expect(points(page)).toHaveText('Points: 0');
    expect(apiRequests).toEqual([]);
  });
});

test.describe('@site demo board at 320x568', () => {
  test.use({ viewport: VIEWPORTS.phoneSmall, hasTouch: true });

  test('every open star is inside the viewport and at least 40x40px', async ({ page }) => {
    await mockApi(page, { signedIn: false });
    await page.goto('/#/site');
    const board = page.locator('.demo-board');
    await board.scrollIntoViewIfNeeded();
    const stars = board.getByRole('button', { name: /^Mark .* done on / });
    await expect(stars).toHaveCount(14);
    for (const star of await stars.all()) {
      await star.scrollIntoViewIfNeeded();
      await expectInsideViewport(page, star);
      await expectMinSize(star, 40, 40);
    }
  });
});

test.describe('@site content sections at 1280x800', () => {
  test.use({ viewport: VIEWPORTS.desktop });

  test('the rewards section shows each reward with its cost', async ({ page }) => {
    await mockApi(page, { signedIn: false });
    await page.goto('/#/site');
    const rewards = page.getByRole('region', { name: 'Points and rewards' }).getByRole('list', { name: 'Rewards' });
    await expect(rewards.getByRole('listitem')).toHaveText([/^M&Ms\s+2 points$/, /^Bibs\s+4 points$/, /^Caramel\s+6 points$/]);
  });

  test('the page has one h1 and one header, main and footer', async ({ page }) => {
    await mockApi(page, { signedIn: false });
    await page.goto('/#/site');
    await expect(page.locator('.site')).toBeVisible();
    await expect(page.locator('h1')).toHaveCount(1);
    for (const tagName of ['header', 'main', 'footer']) {
      await expect(page.locator(tagName), tagName).toHaveCount(1);
    }
    await expect(page.getByRole('contentinfo')).toHaveText('Reward Star');
  });

  test('the closing Create your account link opens the registration form', async ({ page }) => {
    await mockApi(page, { signedIn: false });
    await page.goto('/#/site');
    const cta = page.getByRole('main').getByRole('link', { name: 'Create your account' }).last();
    await cta.scrollIntoViewIfNeeded();
    await cta.click();
    await expect(page).toHaveURL(/#\/register$/);
    await expect(page.locator('.register-container')).toBeVisible();
  });
});

test.describe('@site See how it works at 375x667', () => {
  test.use({ viewport: VIEWPORTS.iphone, hasTouch: true });

  test('scrolls the section heading below the sticky header and keeps the route', async ({ page }) => {
    await mockApi(page, { signedIn: false });
    await page.goto('/#/site');
    await page.getByRole('button', { name: /See how it works/ }).click();
    const heading = page.getByRole('heading', { level: 2, name: 'How it works' });
    const headerBox = (await page.getByRole('banner').boundingBox())!;
    await expect.poll(async () => (await heading.boundingBox())!.y).toBeGreaterThanOrEqual(headerBox.y + headerBox.height);
    await expectInsideViewport(page, heading);
    expect(await page.evaluate(() => window.location.hash)).toBe('#/site');
  });
});

test.describe('@site reduced motion at 375x667', () => {
  test.use({ viewport: VIEWPORTS.iphone, hasTouch: true, reducedMotion: 'reduce' });

  test('tapping a demo star starts no animation', async ({ page }) => {
    await mockApi(page, { signedIn: false });
    await page.goto('/#/site');
    const star = page.locator('.demo-board').getByRole('button', { name: 'Mark Bed done on Monday' });
    await star.tap();
    await expect(page.locator('.demo-board-points')).toHaveText('Points: 1');
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  });
});
