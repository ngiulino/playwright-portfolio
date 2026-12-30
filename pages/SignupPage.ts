import { expect, type Page } from '@playwright/test';
import { address, type User } from '../data/user';
import { navigate } from './siteResponse';

export class SignupPage {
  constructor(private readonly page: Page) {}

  async register(user: User): Promise<void> {
    await navigate(this.page, () => this.page.goto('/login'));
    await this.page.getByTestId('signup-name').fill(user.name);
    await this.page.getByTestId('signup-email').fill(user.email);
    await navigate(this.page, () => this.page.getByTestId('signup-button').click());

    await this.page.getByTestId('password').fill(user.password);
    await this.page.getByTestId('first_name').fill(address.firstName);
    await this.page.getByTestId('last_name').fill(address.lastName);
    await this.page.getByTestId('address').fill(address.street);
    await this.page.getByTestId('state').fill(address.state);
    await this.page.getByTestId('city').fill(address.city);
    await this.page.getByTestId('zipcode').fill(address.zipcode);
    await this.page.getByTestId('mobile_number').fill(address.mobile);
    await navigate(this.page, () => this.page.getByTestId('create-account').click());
    await expect(this.page.getByTestId('account-created')).toBeVisible();
  }

  /** Works only in the session that is logged in as the account to delete. */
  async deleteAccount(): Promise<void> {
    await navigate(this.page, () => this.page.goto('/delete_account'));
    await expect(this.page.getByTestId('account-deleted')).toBeVisible();
  }
}
