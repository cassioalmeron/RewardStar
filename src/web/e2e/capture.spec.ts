import { test } from '@playwright/test';
import { mockApi } from './fixtures/api';
import { PAGES, VIEWPORTS, openPage, viewportName } from './fixtures/layout';

const set = process.env.SCREENSHOT_SET ?? 'current';

// The iPhone-sized viewport runs on WebKit, every other one on Chromium.
const captures = [
  { viewport: VIEWPORTS.phoneSmall, tag: '' },
  { viewport: VIEWPORTS.phone, tag: '' },
  { viewport: VIEWPORTS.iphone, tag: ' @webkit' },
  { viewport: VIEWPORTS.tablet, tag: '' },
  { viewport: VIEWPORTS.desktopNarrow, tag: '' },
  { viewport: VIEWPORTS.desktop, tag: '' },
];

for (const { viewport, tag } of captures) {
  test.describe(`@capture ${viewportName(viewport)}${tag}`, () => {
    test.use({ viewport, hasTouch: viewport.width <= VIEWPORTS.tablet.width });

    for (const spec of PAGES) {
      test(spec.name, async ({ page }) => {
        await mockApi(page, spec);
        await openPage(page, spec);
        await page.screenshot({
          path: `e2e/screenshots/${set}/${viewportName(viewport)}-${spec.name}.png`,
          fullPage: true,
          animations: 'disabled',
          caret: 'hide',
        });
      });
    }
  });
}
