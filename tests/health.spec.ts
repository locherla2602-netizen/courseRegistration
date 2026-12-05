
import { test, expect } from '@playwright/test';

test('Course Registration API should be running', async ({ request }) => {

  const response = await request.get('/health');

  expect(response.status()).toBe(200);
  expect(response.headers()['x-powered-by']).toBeUndefined();

  const result = await response.json();

  expect(result.status).toBe('OK');

  expect(result.message).toBe(
    'Course Registration API is running'
  );
});
