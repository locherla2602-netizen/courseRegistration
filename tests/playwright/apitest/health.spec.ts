import { expect, test } from '../fixtures/courseRegistration.fixture';


test('Course Registration API should be running', async ({ courseRegistrationApi }) => {
  const response = await courseRegistrationApi.getHealth();

  expect(response.status()).toBe(200);
  expect(response.headers()['x-powered-by']).toBeUndefined();
  expect(await response.json()).toEqual({ status: 'ok' });
});