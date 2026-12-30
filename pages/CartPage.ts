import type { Locator, Page } from '@playwright/test';
import { navigate, request } from './siteResponse';

export class CartPage {
  readonly emptyMessage: Locator;
  readonly table: Locator;
  readonly checkoutButton: Locator;
  readonly loginPrompt: Locator;

  constructor(private readonly page: Page) {
    this.emptyMessage = page.getByText('Cart is empty!');
    this.table = page.locator('#cart_info');
    this.checkoutButton = page.getByText('Proceed To Checkout');
    this.loginPrompt = page.getByText('Register / Login account to proceed on checkout.');
  }

  async goto(): Promise<void> {
    await navigate(this.page, () => this.page.goto('/view_cart'));
  }

  /** Every line currently in the cart, as numbers. */
  async lines(): Promise<{ quantity: number; total: number }[]> {
    const rows = await this.page.locator('#cart_info tr[id^="product-"]').all();
    const toNumber = (text: string) => Number(text.replace('Rs.', '').trim());
    return Promise.all(
      rows.map(async (row) => ({
        quantity: toNumber(await row.locator('.cart_quantity').innerText()),
        total: toNumber(await row.locator('.cart_total_price').innerText()),
      })),
    );
  }

  /** Logged-in users only: it loads the checkout page. */
  async proceedToCheckout(): Promise<void> {
    await navigate(this.page, () => this.checkoutButton.click());
  }

  /** Guests stay on the cart and get a dialog instead. */
  async tryToCheckoutAsGuest(): Promise<void> {
    await this.checkoutButton.click();
  }

  line(productId: number) {
    const row = this.page.locator(`#product-${productId}`);
    return {
      row,
      name: row.locator('.cart_description h4'),
      price: row.locator('.cart_price'),
      quantity: row.locator('.cart_quantity'),
      total: row.locator('.cart_total_price'),
    };
  }

  async remove(productId: number): Promise<void> {
    await request(this.page, '/delete_cart/', () =>
      this.line(productId).row.locator('.cart_quantity_delete').click(),
    );
  }
}
