import { test, expect } from '@playwright/test';
import { mockApi } from './fixtures/api';
import { PAGES, VIEWPORTS, openPage } from './fixtures/layout';

test.describe('@desktop desktop screenshots', () => {
  test.use({ viewport: VIEWPORTS.desktop });

  for (const spec of PAGES) {
    test(`${spec.name} matches the baseline`, async ({ page }) => {
      await mockApi(page, spec);
      await openPage(page, spec);
      await expect(page).toHaveScreenshot(`${spec.name}.png`, {
        fullPage: true,
        animations: 'disabled',
        caret: 'hide',
        // Absorbs glyph anti-aliasing noise (seen up to 69 px); a 1px panel shift or a changed button differs by thousands.
        maxDiffPixels: 200,
      });
    });
  }
});
