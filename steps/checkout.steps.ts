import { expect } from '@playwright/test';
import { testCard } from '../data/payment';
import { address } from '../data/user';
import { Then, When } from '../fixtures/test';

When('the user proceeds to checkout', async ({ cartPage }) => {
  await cartPage.proceedToCheckout();
});

Then(
  'the order shows the product, its total and the delivery address',
  async ({ cartPage, checkoutPage, selectedProduct }) => {
    const price = `Rs. ${selectedProduct.price}`;
    await expect(cartPage.line(selectedProduct.id).name).toHaveText(selectedProduct.name);
    await expect(checkoutPage.orderTotal).toHaveText(price);
    await expect(checkoutPage.deliveryAddress).toContainText(address.street);
    await expect(checkoutPage.deliveryAddress).toContainText(address.zipcode);
  },
);

When('the user places the order and pays', async ({ checkoutPage, paymentPage }) => {
  await checkoutPage.placeOrder();
  await paymentPage.pay(testCard);
});

Then('the order is confirmed', async ({ paymentPage }) => {
  await expect(paymentPage.orderPlaced).toHaveText('Order Placed!');
});

When('the guest tries to check out', async ({ cartPage }) => {
  await cartPage.tryToCheckoutAsGuest();
});

Then('the guest is asked to register or log in', async ({ cartPage, page }) => {
  await expect(cartPage.loginPrompt).toBeVisible();
  await expect(page).toHaveURL(/\/view_cart$/);
});
