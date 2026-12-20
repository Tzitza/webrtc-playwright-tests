import { test, expect } from '@playwright/test';
import { RESULT_CATEGORIES, WebRtcTestPage } from '../pages/WebRtcTestPage';

test.describe('Webcasts.com WebRTC Test', () => {
  test('WebRTC diagnostics complete successfully', async ({ page }, testInfo) => {
    const webrtc = new WebRtcTestPage(page);

    await test.step('Step 1 - Open the application', async () => {
      const response = await webrtc.open();

      // Η σελίδα φορτώνει επιτυχώς (HTTP 2xx).
      expect(response, 'navigation should return a response').not.toBeNull();
      expect(response!.ok(), `HTTP status was ${response!.status()}`).toBeTruthy();

      // Ο τίτλος περιέχει "WebRTC Test".
      await expect(page).toHaveTitle(/WebRTC Test/);
    });

    await test.step('Step 2 - Media permissions are granted', async () => {
      // Πρώτα θετική απόδειξη (συσκευές στα dropdowns), μετά το αρνητικό assertion.
      await expect(webrtc.audioSourceOptions).not.toHaveCount(0);
      await expect(webrtc.videoSourceOptions).not.toHaveCount(0);
      await expect(webrtc.mediaAccessFailedMessage).not.toBeVisible();
    });

    await test.step('Step 3 - Select region Europe', async () => {
      await webrtc.selectEurope();
      await expect(webrtc.europeRadio).toBeChecked();
    });

    await test.step('Step 4 - Start the WebRTC test', async () => {
      // Προϋπόθεση: πριν ξεκινήσει το test, τα κουμπιά ολοκλήρωσης δεν φαίνονται.
      // Αλλιώς η αναμονή του βήματος 5 θα περνούσε αμέσως χωρίς να περιμένει.
      await expect(webrtc.retryTestButton).not.toBeVisible();
      await expect(webrtc.downloadResultsButton).not.toBeVisible();

      await expect(webrtc.startTestButton).toBeVisible();
      await expect(webrtc.startTestButton).toBeEnabled();
      await webrtc.startTest();

      // Μετά το κλικ, το κουμπί μένει ορατό, γίνεται disabled και δείχνει
      // "Test is Running". Αυτό αποδεικνύει ότι το test ξεκίνησε.
      await expect(webrtc.startTestButton).toBeDisabled();
      await expect(webrtc.startTestButton).toHaveText('Test is Running');
    });

    await test.step('Step 5 - Wait for completion', async () => {
      await webrtc.waitForCompletion();
      await expect(webrtc.retryTestButton).toBeVisible();
      await expect(webrtc.downloadResultsButton).toBeVisible();
    });

    await test.step('Validation - all categories report success', async () => {
      for (const category of RESULT_CATEGORIES) {
        const suite = webrtc.resultSuite(category);

        // Πρέπει να βρεθεί ακριβώς μία γραμμή ανά κατηγορία, αλλιώς το
        // locator είναι λάθος και ένα "πέρασε" δεν θα είχε νόημα.
        await expect(suite, `${category}: expected exactly one result row`).toHaveCount(1);

        // Διαβάζουμε τις γραμμές διαγνωστικού για logging και για πιο
        // ενημερωτικό μήνυμα αποτυχίας.
        const lines = await webrtc.getDiagnosticLines(category);
        const problems = lines.filter((l) => l.level === 'WARN' || l.level === 'ERROR');
        const state = await suite.getAttribute('state');

        console.log(`[${category}] state=${state}, diagnostic lines=${lines.length}`);
        for (const p of problems) {
          console.log(`[${category}] ${p.level}: ${p.message}`);
        }

        // Συνημμένο τεκμήριο στην HTML αναφορά, ακόμα και όταν το test περνά.
        await testInfo.attach(`${category} diagnostics`, {
          body: lines.map((l) => `[${l.level}] ${l.message}`).join('\n') || '(no lines)',
          contentType: 'text/plain',
        });

        // Soft assertion: ελέγχονται και οι 4 κατηγορίες ακόμα κι αν
        // κάποια αποτύχει. Το μήνυμα περιλαμβάνει την αιτία (WARN/ERROR).
        const reason = problems.length
          ? ` Reasons: ${problems.map((p) => `${p.level}: ${p.message}`).join(' | ')}`
          : '';
        await expect
          .soft(suite, `${category}: expected state="success".${reason}`)
          .toHaveAttribute('state', 'success');
      }
    });
  });
});
