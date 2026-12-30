import { randomUUID } from 'node:crypto';

export interface User {
  name: string;
  email: string;
  password: string;
}

// Synthetic data only: example.com is reserved and the password is random per run.
export function buildUser(): User {
  const id = randomUUID();
  return { name: `QA ${id.slice(0, 8)}`, email: `qa.${id}@example.com`, password: randomUUID() };
}

export const address = {
  firstName: 'Test',
  lastName: 'User',
  street: '1 Test Street',
  state: 'Test',
  city: 'Test',
  zipcode: '00000',
  mobile: '0000000000',
};
