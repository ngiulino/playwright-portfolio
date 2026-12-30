import { errors, expect, type Locator, type Page } from '@playwright/test';
import { assertSiteAvailable, navigate, request } from './siteResponse';

export class ProductPage {
  readonly name: Locator;
  readonly price: Locator;

  constructor(private readonly page: Page) {
    const info = page.locator('.product-information');
    this.name = info.getByRole('heading', { level: 2 });
    this.price = info.getByText(/^Rs\. \d+$/);
  }

  async goto(id: number): Promise<void> {
    await navigate(this.page, () => this.page.goto(`/product_details/${id}`));
  }

  /**
   * Submits any quantity, valid or not. A fixed site may block it in the browser and send
   * nothing, so a missing request is a legitimate outcome here. A 503 is still an error.
   */
  async submitQuantity(quantity: string): Promise<void> {
    await this.page.locator('#quantity').fill(quantity);
    const sent = this.page
      .waitForResponse((response) => response.url().includes('/add_to_cart/'), { timeout: 10_000 })
      .catch((error: unknown) => {
        if (error instanceof errors.TimeoutError) return null;
        throw error;
      });
    await this.page.getByRole('button', { name: 'Add to cart' }).click();
    const response = await sent;
    if (response) assertSiteAvailable(response);
  }

  /** Adds one unit and closes the confirmation dialog. */
  async addToCart(): Promise<void> {
    await request(this.page, '/add_to_cart/', () =>
      this.page.getByRole('button', { name: 'Add to cart' }).click(),
    );
    const dismiss = this.page.getByRole('button', { name: 'Continue Shopping' });
    await dismiss.click();
    await expect(dismiss).toBeHidden();
  }
}
