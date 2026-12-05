

import { defineConfig } from '@playwright/test';
import process from 'node:process';


export default defineConfig({
  testDir: './tests',

  fullyParallel: false,

  reporter: [
    ['list'],
    ['html', { open: 'never' }]
  ],

  use: {
    baseURL: 'http://127.0.0.1:3000',
    trace: 'retain-on-failure'
  },

  webServer: {
    command: 'npm run dev',
    url: 'http://127.0.0.1:3000/health',
    reuseExistingServer: process.env.CI !== 'true',
    timeout: 30000
  }
});
