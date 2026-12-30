import { expect } from '@playwright/test';
import { Given, Then, When } from '../fixtures/test';

Given('a product page is open', async ({ productPage, selectedProduct }) => {
  await productPage.goto(selectedProduct.id);
  selectedProduct.name = await productPage.name.innerText();
  selectedProduct.price = Number((await productPage.price.innerText()).replace(/\D/g, ''));
  expect(selectedProduct.price).toBeGreaterThan(0);
});

When('the user adds the product to the cart', async ({ productPage }) => {
  await productPage.addToCart();
});

When('the user opens the cart', async ({ cartPage }) => {
  await cartPage.goto();
});

When('the user removes the product', async ({ cartPage, selectedProduct }) => {
  // Without this check, "the cart is empty" would pass even if nothing was ever added.
  await expect(cartPage.line(selectedProduct.id).row).toBeVisible();
  await cartPage.remove(selectedProduct.id);
});

Then(
  'the cart shows {int} unit(s) of the product',
  async ({ cartPage, selectedProduct }, units: number) => {
    const line = cartPage.line(selectedProduct.id);
    await expect(line.name).toHaveText(selectedProduct.name);
    await expect(line.price).toHaveText(`Rs. ${selectedProduct.price}`);
    await expect(line.quantity).toHaveText(String(units));
    await expect(line.total).toHaveText(`Rs. ${selectedProduct.price * units}`);
  },
);

Then('the cart is empty', async ({ cartPage, selectedProduct }) => {
  await expect(cartPage.line(selectedProduct.id).row).toHaveCount(0);
  await expect(cartPage.emptyMessage).toBeVisible();
});

When('the user submits quantity {string}', async ({ productPage }, quantity: string) => {
  await productPage.submitQuantity(quantity);
});

Then('the cart has no line below 1 unit and no negative total', async ({ cartPage, $testInfo }) => {
  // Everything that can go wrong for other reasons happens before the marker:
  // a 503 already failed in the previous steps, and the cart must have rendered.
  await expect(cartPage.table).toBeVisible();
  const lines = await cartPage.lines();
  expect(lines.every((line) => Number.isFinite(line.quantity + line.total))).toBe(true);

  // Covers the assertion below only. Remove it when the site fixes CART-1: the test
  // will then "pass unexpectedly" and fail the run.
  $testInfo.fail(true, 'CART-1: the site accepts quantities below 1');
  expect(
    lines.filter((line) => line.quantity < 1 || line.total < 0),
    '[DEFECT CART-1] the cart holds a line with quantity below 1 or a negative total',
  ).toEqual([]);
});
