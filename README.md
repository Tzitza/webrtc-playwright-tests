# Webcasts.com WebRTC Test - Playwright Automation

Automated end-to-end test (Playwright + TypeScript) for the WebRTC diagnostics
page at https://webcasts.com/webrtc/.

The test opens the page, grants camera and microphone permissions, selects the
Europe region, runs the diagnostics and verifies that **Microphone, Camera,
Network and Connectivity** all report success.

## Prerequisites

- Node.js 20 or newer (developed with Node 24)
- A working **camera and microphone** on the machine (the test uses the real
  devices, not simulated ones)
- Internet access
- The Chromium browser is installed by Playwright in the Installation step below

## Installation

```bash
npm install
npx playwright install chromium
```

(`npm run install:browsers` does the same as the second command.)

## Running the test

```bash
npm test
```

A Chromium window opens (headed mode) and the test runs by itself. It takes
about 30-60 seconds because the page runs real network diagnostics.

To view the HTML report afterwards:

```bash
npm run report
```

## What the test does

| Step | Action | Verification |
|------|--------|--------------|
| 1 | Open https://webcasts.com/webrtc/ | HTTP status is OK, title contains "WebRTC Test" |
| 2 | Camera and microphone permissions are granted automatically | Audio/video devices are listed, and the "Failed to access your computer's camera and microphone" message is not visible |
| 3 | Select region **Europe** | Europe radio button is checked |
| 4 | Click **Start Test** | Button becomes disabled and shows "Test is Running" |
| 5 | Wait for **Download Results** / **Retry Test** | Buttons become visible |
| Validation | Microphone, Camera, Network, Connectivity | Each result row has `state="success"` |

## Design decisions

- **Page Object Model**: locators and actions live in `pages/WebRtcTestPage.ts`;
  the test in `tests/` contains only the scenario and assertions.
- **No fixed delays**: all waiting uses Playwright auto-waiting and web-first
  assertions. The only explicit limit is a 60 s upper bound for the diagnostics
  to finish.
- **"Retry Test" is not treated as success**: it can appear when the test
  fails too. Completion (step 5) and success (validation) are checked separately.
- **Success is read from the DOM**: each result row is a `<testrtc-suite>`
  element whose `state` attribute is asserted, instead of relying on colours
  or icons.
- **Soft assertions** for the four categories, so one failing category does
  not hide the others in the report.
- **Diagnostic logs**: the `[OK]/[INFO]/[WARN]/[ERROR]` lines of each category
  are printed to the console and attached to the HTML report.
- **Permissions**: granted through the Playwright context
  (`permissions: ['camera', 'microphone']`) plus the Chromium flag
  `--use-fake-ui-for-media-stream`, which only auto-accepts the browser prompt.
  Real devices are used.

## Project structure

```
.
├── pages/
│   └── WebRtcTestPage.ts          # Page Object (locators and actions)
├── tests/
│   └── webrtc-diagnostics.spec.ts # Test scenario and assertions
├── playwright.config.ts           # Browser, permissions, video, reporters
├── package.json
├── package-lock.json
└── README.md
```

## Troubleshooting

- **Step 2 fails (no devices listed)**: make sure a camera and microphone are
  connected, enabled in Windows privacy settings, and not used by another app.
- **Validation fails**: the failure message shows the category and the
  `WARN`/`ERROR` lines reported by the page. The same lines are attached to
  the HTML report.
- **Video and traces**: after a run they are saved in `test-results/`.
