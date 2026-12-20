import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',

  // Ανώτατο όριο ενός test. Η σελίδα ολοκληρώνει σε ~22s, οπότε 90s είναι άνετο.
  timeout: 90_000,
  expect: { timeout: 10_000 },

  // Ένα μόνο test που χρησιμοποιεί την κάμερα, άρα όχι παράλληλη εκτέλεση.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: !!process.env.CI,

  reporter: [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: 'https://webcasts.com',

    // Ορατός browser, ώστε να φαίνεται η εκτέλεση στο video.
    headless: false,

    // Το κλειδί για τα permissions: αυτόματο Allow σε κάμερα και μικρόφωνο.
    permissions: ['camera', 'microphone'],

    video: 'on',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',

    launchOptions: {
      // Δεν βάζουμε --use-fake-device-for-media-stream: χρησιμοποιούμε τις
      // πραγματικές συσκευές. Το παρακάτω απλώς αποδέχεται αυτόματα το prompt.
      args: ['--use-fake-ui-for-media-stream'],
    },
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
