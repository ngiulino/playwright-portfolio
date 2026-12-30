import type { Locator, Page } from '@playwright/test';
import { navigate } from './siteResponse';

export class CheckoutPage {
  readonly deliveryAddress: Locator;
  readonly orderTotal: Locator;

  constructor(private readonly page: Page) {
    this.deliveryAddress = page.locator('#address_delivery');
    this.orderTotal = page.getByRole('row', { name: 'Total Amount' }).locator('.cart_total_price');
  }

  async placeOrder(): Promise<void> {
    await navigate(this.page, () => this.page.getByText('Place Order').click());
  }
}
