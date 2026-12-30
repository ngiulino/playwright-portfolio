import type { Locator, Page } from '@playwright/test';
import type { testCard } from '../data/payment';
import { navigate } from './siteResponse';

export class PaymentPage {
  readonly orderPlaced: Locator;

  constructor(private readonly page: Page) {
    this.orderPlaced = page.getByTestId('order-placed');
  }

  async pay(card: typeof testCard): Promise<void> {
    await this.page.getByTestId('name-on-card').fill(card.name);
    await this.page.getByTestId('card-number').fill(card.number);
    await this.page.getByTestId('cvc').fill(card.cvc);
    await this.page.getByTestId('expiry-month').fill(card.expiryMonth);
    await this.page.getByTestId('expiry-year').fill(card.expiryYear);
    await navigate(this.page, () => this.page.getByTestId('pay-button').click());
  }
}
