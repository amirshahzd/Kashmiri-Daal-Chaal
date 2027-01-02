
import { test as base, createBdd } from 'playwright-bdd';
import { randomInt, randomUUID } from 'node:crypto';
import { AccountPage } from '../registration/AccountPage';
export type RegistrationData = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  responseStatus?: number;
  accessTokenReturned?: boolean;
  storage?: string;
  registeredEmail?: string;
  roles?: string[];
};

type BddFixtures = {
  accountPage: AccountPage;
  registrationData: RegistrationData;
};

export const test = base.extend<BddFixtures>({
  accountPage: async ({ page }, use) => {
    await use(new AccountPage(page));
  },

  registrationData: async ({}, use) => {
    const uniqueId = randomUUID();
    const phoneSuffix = String(randomInt(0, 1000)).padStart(3, '0');

    await use({
      firstName: 'BDD',
      lastName: 'TestCustomer',
      email: `bdd-${uniqueId}@example.com`,
      phone: `07700900${phoneSuffix}`,
      password: 'BddTestPassword123!',
    });
  },
});

export const { Given, When, Then } = createBdd(test);
