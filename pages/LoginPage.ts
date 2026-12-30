import type { Locator, Page } from '@playwright/test';
import { navigate } from './siteResponse';

export class LoginPage {
  readonly errorMessage: Locator;
  readonly loggedInAs: Locator;

  constructor(private readonly page: Page) {
    this.errorMessage = page.getByText('Your email or password is incorrect!');
    this.loggedInAs = page.getByText('Logged in as');
  }

  async goto(): Promise<void> {
    await navigate(this.page, () => this.page.goto('/login'));
  }

  async login(email: string, password: string): Promise<void> {
    await this.page.getByTestId('login-email').fill(email);
    await this.page.getByTestId('login-password').fill(password);
    await navigate(this.page, () => this.page.getByTestId('login-button').click());
  }
}
