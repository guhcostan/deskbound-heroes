export default {
  testDir: './tests',
  testMatch: '**/*.e2e.js',
  timeout: 30_000,
  use: {
    baseURL: 'http://127.0.0.1:1420',
    trace: 'retain-on-failure',
  },
  expect: {
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.03,
    },
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://127.0.0.1:1420/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
}
