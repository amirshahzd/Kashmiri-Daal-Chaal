import { expect } from '@playwright/test';
import { Given, When, Then } from '../support/fixtures';


Given(
  'the customer is on the registration page',
  async ({ accountPage }) => {
    await accountPage.openRegistration();

    await expect(accountPage.heading).toBeVisible();
  }
);

When(
  'the customer submits valid unique registration details',
  async ({ page, accountPage, registrationData }) => {
    await accountPage.firstNameInput.fill(registrationData.firstName);
    await accountPage.lastNameInput.fill(registrationData.lastName);
    await accountPage.phoneInput.fill(registrationData.phone);
    await accountPage.emailInput.fill(registrationData.email);
    await expect(accountPage.heading).toHaveText('Sign up');
    await accountPage.passwordInput.fill(registrationData.password);
    await accountPage.confirmPasswordInput.fill(registrationData.password);

    const responsePromise = page.waitForResponse(
      (response) =>
        response.url().endsWith('/api/v1/auth/register') &&
        response.request().method() === 'POST'
    );

    await accountPage.createAccountButton.click();

    const response = await responsePromise;
    registrationData.responseStatus = response.status();

    const responseBody = await response.json();

    registrationData.storage = responseBody.data?.storage;
    registrationData.registeredEmail = responseBody.data?.user?.email;
    registrationData.roles = responseBody.data?.user?.roles;
    registrationData.accessTokenReturned =
      Boolean(responseBody.data?.accessToken);
  }
);
Then(
  'the customer account should be created',
  async ({ registrationData }) => {
    expect(registrationData.responseStatus).toBe(201);
    expect(registrationData.storage).toBe('postgres');
    expect(registrationData.registeredEmail).toBe(registrationData.email);
    expect(registrationData.roles).toContain('customer');
    expect(registrationData.accessTokenReturned).toBe(true);
  }
);

Then(
  'the customer should be authenticated',
  async ({ page, registrationData }) => {
    const session = await page.evaluate(() => {
      const raw = localStorage.getItem('kdc-auth-session');

      if (!raw) return null;

      const data = JSON.parse(raw);

      return {
        email: data.user?.email,
        hasAccessToken: Boolean(data.accessToken),
        accessToken: data.accessToken,
        roles: data.user?.roles,
      };
    });

    expect(session).not.toBeNull();
    expect(session?.email).toBe(registrationData.email);
    expect(session?.hasAccessToken).toBe(true);
    expect(session?.roles).toContain('customer');

    const profileResponse = await page.request.get(
      'http://localhost:4001/api/v1/customers/me',
      {
        headers: {
          Authorization: `Bearer ${session!.accessToken}`,
        },
      }
    );

    expect(profileResponse.status()).toBe(200);

    const profileBody = await profileResponse.json();

    expect(profileBody.success).toBe(true);
    expect(profileBody.data.email).toBe(registrationData.email);
  }
);

Then(
  'the customer should be redirected to the homepage',
  async ({ page }) => {
    await expect(page).toHaveURL('http://127.0.0.1:3000/');

    await expect(
      page.getByRole('heading', {
        name: 'Kashmiri comfort, plated with warmth.',
      })
    ).toBeVisible();
  }
);
