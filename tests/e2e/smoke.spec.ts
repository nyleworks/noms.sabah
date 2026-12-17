import { expect, test, type Page } from '@playwright/test';
import { buildEventMessage, buildPickupMessage } from '../../src/lib/whatsapp';

// Capture the WhatsApp URL instead of opening a new tab.
async function stubWindowOpen(page: Page) {
  await page.addInitScript(() => {
    (window as unknown as { __opened: string[] }).__opened = [];
    window.open = (url?: string | URL) => {
      (window as unknown as { __opened: string[] }).__opened.push(String(url));
      return null;
    };
  });
}
const openedText = async (page: Page) => {
  const urls = await page.evaluate(() => (window as unknown as { __opened: string[] }).__opened);
  expect(urls).toHaveLength(1);
  const url = new URL(urls[0]);
  expect(url.origin).toBe('https://wa.me');
  return url.searchParams.get('text')!;
};

test.beforeEach(async ({ page }) => {
  page.on('console', (msg) => {
    if (msg.type() === 'error') throw new Error(`Console error: ${msg.text()}`);
  });
});

test('build a 4-piece box with a specialty flavour and send it via WhatsApp', async ({ page }) => {
  await stubWindowOpen(page);
  await page.goto('/build-a-box');
  await page.getByRole('button', { name: /^Add Pistachio Dubai Kunafa/ }).click();
  await page.getByRole('button', { name: 'Add Red Velvet Cream Cheese' }).click();
  await page.getByRole('button', { name: 'Add Classic OG / Brown Butter Choc Chip' }).click();
  const add = page.getByRole('button', { name: 'Add box to bag' });
  await expect(add).toBeDisabled();
  await page.getByRole('button', { name: 'Add Matcha' }).click();
  await expect(page.locator('[data-total]')).toHaveText('RM32.00');
  await expect(page.getByText('Box complete!')).toBeVisible();
  await add.click();

  const drawer = page.locator('#cart-drawer');
  await expect(drawer).toBeVisible();
  await expect(drawer.locator('[data-cart-subtotal]')).toHaveText('RM32.00');
  await drawer.getByLabel('Outlet').selectOption('karamunsing');
  const date = await drawer.getByLabel('Pickup date').locator('option').nth(1).getAttribute('value');
  await drawer.getByLabel('Pickup date').selectOption(date!);
  await drawer.getByLabel('Pickup time').selectOption('900');
  await drawer.getByLabel('Name').fill('Aina');
  await drawer.getByLabel(/Notes/).fill('Please write "Happy Birthday" on the box');
  await drawer.getByRole('button', { name: /Send order via WhatsApp/ }).click();

  expect(await openedText(page)).toBe(buildPickupMessage({
    name: 'Aina', outlet: 'Karamunsing', date: date!, time: 900, notes: 'Please write "Happy Birthday" on the box',
    items: [{ kind: 'box', size: 4, flavours: ['pistachio-dubai-kunafa', 'red-velvet-cream-cheese', 'classic-og', 'matcha'], qty: 1 }],
  }));
  await expect(drawer.getByText("Order sent! We'll confirm on WhatsApp")).toBeVisible();
});

test('cart validation blocks an incomplete pickup form', async ({ page }) => {
  await stubWindowOpen(page);
  await page.goto('/menu/matcha');
  await page.locator('.product__buy').getByRole('button', { name: 'Add to bag' }).click();
  const drawer = page.locator('#cart-drawer');
  await drawer.getByRole('button', { name: /Send order via WhatsApp/ }).click();
  await expect(drawer.getByText('Pick the outlet you’ll collect from.')).toBeVisible();
  await expect(drawer.getByLabel('Outlet')).toBeFocused();
  expect(await page.evaluate(() => (window as unknown as { __opened: string[] }).__opened)).toHaveLength(0);
});

test('event enquiry builds the expected WhatsApp message', async ({ page }) => {
  await stubWindowOpen(page);
  await page.goto('/event-orders?type=Corporate');
  await expect(page.getByLabel('Corporate')).toBeChecked();
  await page.getByLabel('Wedding').check();
  const min = await page.getByLabel(/Event date/).getAttribute('min');
  await page.getByLabel(/Event date/).fill(min!);
  await page.getByLabel('Quantity / guests').fill('~100 cookies');
  await page.getByLabel('Matcha', { exact: true }).check();
  await page.getByLabel('Surprise me').check();
  await page.getByLabel('Gift box').check();
  await page.getByLabel(/Pickup outlet/).selectOption('City Mall');
  await page.getByLabel(/Budget/).fill('500');
  await page.locator('#ev-notes').fill('Sage green ribbons');
  await page.getByLabel(/Your name/).fill('Mei');
  await page.getByRole('button', { name: /Send enquiry via WhatsApp/ }).click();
  expect(await openedText(page)).toBe(buildEventMessage({
    eventType: 'Wedding', eventDate: min!, quantity: '~100 cookies', flavours: ['Matcha', 'Surprise me'],
    packaging: 'Gift box', outlet: 'City Mall', budget: '500', notes: 'Sage green ribbons', name: 'Mei',
  }));
});

test('event form shows inline errors when required fields are empty', async ({ page }) => {
  await page.goto('/event-orders');
  await page.getByRole('button', { name: /Send enquiry via WhatsApp/ }).click();
  await expect(page.getByText('Pick the kind of event.')).toBeVisible();
  await expect(page.getByText('Choose your event date.')).toBeVisible();
  await expect(page.getByText('Tell us your name so we know who to reply to.')).toBeVisible();
});

test('menu and cart drawers open and close with the keyboard only', async ({ page }) => {
  await page.goto('/');
  for (const [name, id] of [['Open menu', 'menu-drawer'], [/Open bag/, 'cart-drawer']] as const) {
    const trigger = page.getByRole('button', { name });
    await trigger.focus();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Enter');
    const drawer = page.locator(`#${id}`);
    await expect(drawer).toBeVisible();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('html')).toHaveClass(/is-locked/);
    // Focus is inside the drawer and stays there when tabbing.
    for (let i = 0; i < 25; i++) await page.keyboard.press('Tab');
    expect(await page.evaluate((i) => document.getElementById(i)!.contains(document.activeElement), id)).toBe(true);
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(page.locator('html')).not.toHaveClass(/is-locked/);
  }
});

test('key pages load without CSP or console errors, with one h1 each', async ({ page }) => {
  for (const path of ['/', '/menu', '/build-a-box', '/find-us', '/pop-ups', '/seasonal', '/event-orders', '/faq', '/about', '/contact', '/terms', '/privacy', '/menu/biscoffee', '/menu/mini-bottle-sea-salt-choco-crunch']) {
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('menu, prices, outlets, hours, events and FAQ are all present', async ({ page }) => {
    await page.goto('/menu');
    await expect(page.getByRole('heading', { name: 'Pistachio Dubai Kunafa' })).toBeVisible();
    expect(await page.locator('.product-cell').count()).toBeGreaterThanOrEqual(17); // 10 soft + 3 bottles + 4 sets
    await expect(page.getByText('RM30.00').first()).toBeVisible();
    await page.goto('/find-us');
    await expect(page.locator('.hours-table')).toHaveCount(4);
    await page.goto('/pop-ups');
    await expect(page.getByRole('heading', { name: 'Upcoming' })).toBeVisible();
    await page.goto('/faq');
    await expect(page.locator('.faq details')).toHaveCount(8);
  });
});
