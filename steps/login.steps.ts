import { expect } from '@playwright/test';
import { Given, Then, When } from '../fixtures/test';

Given('a registered user', async ({ registeredUser }) => {
  // The fixture creates the account; asking for it here is enough.
  expect(registeredUser.email).toBeTruthy();
});

Given('the login page is open', async ({ loginPage }) => {
  await loginPage.goto();
});

When('the user logs in with the correct password', async ({ loginPage, registeredUser }) => {
  await loginPage.login(registeredUser.email, registeredUser.password);
});

When('the user logs in with a wrong password', async ({ loginPage, registeredUser }) => {
  await loginPage.login(registeredUser.email, `${registeredUser.password}-wrong`);
});

Then('the user is logged in', async ({ loginPage, registeredUser }) => {
  await expect(loginPage.loggedInAs).toHaveText(`Logged in as ${registeredUser.name}`);
});

Then('a login error is shown', async ({ loginPage }) => {
  await expect(loginPage.errorMessage).toBeVisible();
});

Then('the user is not logged in', async ({ loginPage, page }) => {
  await expect(page).toHaveURL(/\/login$/);
  await expect(loginPage.loggedInAs).toBeHidden();
});
