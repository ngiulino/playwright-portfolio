import { expect, test } from '../../api/fixtures';
import { address, buildUser } from '../../data/user';

const notSupported = { responseCode: 405, message: 'This request method is not supported.' };

test('verify login without email is a bad request', async ({ api }) => {
  expect(await api('POST', '/api/verifyLogin', { password: 'irrelevant' })).toEqual({
    responseCode: 400,
    message: 'Bad request, email or password parameter is missing in POST request.',
  });
});

test('verify login rejects an unknown user', async ({ api }) => {
  const { email, password } = buildUser();
  expect(await api('POST', '/api/verifyLogin', { email, password })).toEqual({
    responseCode: 404,
    message: 'User not found!',
  });
});

test('rejects DELETE on verify login', async ({ api }) => {
  expect(await api('DELETE', '/api/verifyLogin')).toEqual(notSupported);
});

test('account lifecycle: create, verify, read, delete', async ({ api, account }) => {
  const { name, email, password } = account.user;
  const credentials = { email, password };
  const profile = {
    title: 'Mr',
    birth_month: '1',
    birth_year: '1990',
    company: 'Example',
    address1: address.street,
    address2: '',
    country: 'Canada',
    state: address.state,
    city: address.city,
    zipcode: address.zipcode,
  };

  expect(
    await api('POST', '/api/createAccount', {
      ...profile,
      name,
      email,
      password,
      birth_date: '1',
      firstname: address.firstName,
      lastname: address.lastName,
      mobile_number: address.mobile,
    }),
  ).toEqual({ responseCode: 201, message: 'User created!' });

  expect(await api('POST', '/api/verifyLogin', credentials)).toEqual({
    responseCode: 200,
    message: 'User exists!',
  });

  // toEqual is exact: an extra field such as the password would fail here.
  expect(await api('GET', `/api/getUserDetailByEmail?email=${encodeURIComponent(email)}`)).toEqual({
    responseCode: 200,
    user: {
      ...profile,
      id: expect.any(Number),
      name,
      email,
      birth_day: '1',
      first_name: address.firstName,
      last_name: address.lastName,
    },
  });

  expect(await api('DELETE', '/api/deleteAccount', credentials)).toEqual({
    responseCode: 200,
    message: 'Account deleted!',
  });
  account.markDeleted();

  expect(await api('POST', '/api/verifyLogin', credentials)).toEqual({
    responseCode: 404,
    message: 'User not found!',
  });
});
