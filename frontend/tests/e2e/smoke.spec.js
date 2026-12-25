import { test, expect } from '@playwright/test';

function attachErrorListeners(page) {
  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });
  return { consoleErrors, pageErrors };
}

async function enterSandboxMode(page) {
  await page.goto('/');
  await page.getByRole('button', { name: /Launch Sandbox Demo/i }).first().click();
  await page.waitForURL('**/console');
}

async function assertNoHorizontalOverflow(page) {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);
}

test.describe('OpsPilot Stage 1 Browser & Control-Plane Smoke Suite', () => {
  test('Landing page: 5-layer workbench & deep links render with zero runtime errors', async ({ page }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await expect(
      page.getByRole('heading', { name: /Self-hostable control plane/i })
    ).toBeVisible();

    const layers = [
      { label: 'Git Push', endpoint: 'POST /api/v1/github/webhooks' },
      { label: 'CI Pipeline', endpoint: 'POST /api/v1/pipelines/{id}/trigger' },
      { label: 'Container / Pod', endpoint: 'GET /api/v1/kubernetes/pods?namespace=production' },
      { label: 'PromQL / Loki', endpoint: 'POST /api/v1/monitoring/query_range' },
      { label: 'Incident / Audit', endpoint: 'POST /api/v1/incidents & GET /api/v1/security/audit-logs' },
    ];

    for (const layer of layers) {
      await page.getByRole('button', { name: new RegExp(layer.label, 'i') }).first().click();
      await expect(page.getByText(layer.endpoint)).toBeVisible();
    }

    await page.getByRole('button', { name: /Degraded \/ Offline State/i }).click();
    await expect(page.getByText(/honest degraded boundary/i)).toBeVisible();

    // Landing itself must produce zero console errors and zero page errors
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);

    // Stub offline health check cleanly on auth pages when running frontend-only preview
    await page.route('**/api/v1/health', (route) => route.abort());

    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /Sign in to OpsPilot/i })).toBeVisible();
    await expect(page.getByText(/Backend API Unreachable/i)).toBeVisible();

    await page.goto('/register');
    await expect(page.getByRole('heading', { name: /Create OpsPilot Account/i })).toBeVisible();
    await expect(page.getByText(/Backend API Offline \/ Unlinked/i)).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('Sandbox Dashboard & ProjectDetail hydrate cleanly with tabular-nums and deep links', async ({ page }) => {
    const { consoleErrors, pageErrors } = attachErrorListeners(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await enterSandboxMode(page);

    await expect(page.getByText('Services / Projects')).toBeVisible();
    await expect(page.getByText('Subsystem Monitors')).toBeVisible();
    await expect(page.getByText('Metadata Store (Sandbox)')).toBeVisible();

    const tabularTileCount = await page.locator('.tabular-nums').count();
    expect(tabularTileCount).toBeGreaterThan(0);

    await page.goto('/console/projects/job-ai');
    await expect(page.getByRole('heading', { name: 'Job_AI' })).toBeVisible();
    await expect(page.getByText('/job-ai').first()).toBeVisible();
    await expect(page.getByRole('tab', { name: /Env & Webhooks/i })).toBeVisible();

    await page.getByRole('tab', { name: /Env & Webhooks/i }).click();
    await expect(page.getByText(/Signed GitHub Webhook Delivery/i)).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  for (const vp of [
    { name: 'desktop-1440', width: 1440, height: 900 },
    { name: 'mobile-320', width: 320, height: 720 },
  ]) {
    test(`Dialogs & responsive checks (${vp.name}): Terraform & Security <dialog> focus, Escape, and zero overflow`, async ({ page }) => {
      const { consoleErrors, pageErrors } = attachErrorListeners(page);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await enterSandboxMode(page);
      await assertNoHorizontalOverflow(page);

      // Terraform New Workspace ModalDialog + Escape dismissal
      await page.goto('/console/infrastructure/terraform');
      await expect(page.getByRole('heading', { name: /Infrastructure as Code/i })).toBeVisible();
      await assertNoHorizontalOverflow(page);

      await page.getByRole('button', { name: /New Workspace/i }).click();
      const dialog = page.locator('dialog.opspilot-dialog[open]');
      await expect(dialog).toBeVisible();
      const focusInsideTerraformDialog = await dialog.evaluate((el) =>
        el.contains(document.activeElement)
      );
      expect(focusInsideTerraformDialog).toBe(true);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();

      // Security Vault New Secret ModalDialog + Reveal ConfirmDialog + Escape dismissal
      await page.goto('/console/security');
      await expect(page.getByRole('heading', { name: /Security & Governance/i })).toBeVisible();
      await assertNoHorizontalOverflow(page);

      await page.getByRole('button', { name: /New Secret/i }).click();
      await expect(dialog).toBeVisible();
      const focusInsideSecurityDialog = await dialog.evaluate((el) =>
        el.contains(document.activeElement)
      );
      expect(focusInsideSecurityDialog).toBe(true);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();

      const revealButtons = page.getByRole('button', { name: /^Reveal$/i });
      if ((await revealButtons.count()) > 0) {
        await revealButtons.first().click();
        await expect(dialog).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
      }

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    });
  }
});
