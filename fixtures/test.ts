import { test as base, createBdd } from 'playwright-bdd';
import { buildUser, type User } from '../data/user';
import { CartPage } from '../pages/CartPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { LoginPage } from '../pages/LoginPage';
import { PaymentPage } from '../pages/PaymentPage';
import { ProductPage } from '../pages/ProductPage';
import { SignupPage } from '../pages/SignupPage';
import { blockAds } from './blockAds';

/** What the product page showed, to compare against the cart. */
interface SelectedProduct {
  id: number;
  name: string;
  price: number;
}

interface Fixtures {
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  paymentPage: PaymentPage;
  productPage: ProductPage;
  selectedProduct: SelectedProduct;
  loginPage: LoginPage;
  registeredUser: User;
}

export const test = base.extend<Fixtures>({
  context: async ({ context }, use) => {
    await blockAds(context);
    await use(context);
  },
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  productPage: async ({ page }, use) => {
    await use(new ProductPage(page));
  },
  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },
  paymentPage: async ({ page }, use) => {
    await use(new PaymentPage(page));
  },
  selectedProduct: async ({}, use) => {
    await use({ id: 1, name: '', price: 0 });
  },
  // A throwaway account per test, removed afterwards. It is created in a separate
  // browser context, so the page under test starts logged out.
  registeredUser: [
    async ({ browser }, use) => {
      const context = await browser.newContext();
      await blockAds(context);
      const signupPage = new SignupPage(await context.newPage());
      const user = buildUser();
      await signupPage.register(user);
      await use(user);
      try {
        await signupPage.deleteAccount();
      } catch (error) {
        throw new Error(
          `[CLEANUP FAILED] account ${user.email} may still exist: ${String(error)}`,
          {
            cause: error,
          },
        );
      } finally {
        await context.close();
      }
    },
    // Own time budget: registration must not eat into the test timeout.
    { timeout: 60_000 },
  ],
});

export const { Given, When, Then } = createBdd(test);
