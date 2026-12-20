import { type Locator, type Page, type Response } from '@playwright/test';

/** Οι τέσσερις κατηγορίες αποτελεσμάτων που εμφανίζει η σελίδα. */
export const RESULT_CATEGORIES = [
  'Microphone',
  'Camera',
  'Network',
  'Connectivity',
] as const;

export type ResultCategory = (typeof RESULT_CATEGORIES)[number];

/** Μία γραμμή διαγνωστικού, π.χ. { level: 'WARN', message: 'Clipping detected...' }. */
export interface DiagnosticLine {
  level: string;
  message: string;
}

/**
 * Page Object για το Webcasts.com WebRTC Test.
 * Περιέχει locators και ενέργειες. Τα assertions μένουν στα tests.
 */
export class WebRtcTestPage {
  readonly page: Page;

  /** Μήνυμα που εμφανίζεται όταν αποτύχει η πρόσβαση σε κάμερα/μικρόφωνο. */
  readonly mediaAccessFailedMessage: Locator;

  /** Επιλογές συσκευών στα dropdowns "Audio source" και "Video source". */
  readonly audioSourceOptions: Locator;
  readonly videoSourceOptions: Locator;

  /** Radio button της περιοχής Europe. */
  readonly europeRadio: Locator;

  /** Κουμπιά ελέγχου του test. */
  readonly startTestButton: Locator;
  readonly downloadResultsButton: Locator;
  readonly retryTestButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.mediaAccessFailedMessage = page.getByText(
      "Failed to access your computer's camera and microphone"
    );
    this.audioSourceOptions = page.locator('#audioSource option');
    this.videoSourceOptions = page.locator('#videoSource option');

    this.europeRadio = page.locator('#europe');

    this.startTestButton = page.locator('#startButton');
    this.downloadResultsButton = page.locator('#downloadButton');
    this.retryTestButton = page.locator('#retrytestButton');
  }

  /**
   * Επιστρέφει το στοιχείο <testrtc-suite> μιας κατηγορίας αποτελεσμάτων.
   * Το αποτέλεσμα της κατηγορίας βρίσκεται στο attribute "state" του στοιχείου.
   * Το regex ^...$ αποφεύγει ταύτιση με τίτλους εσωτερικών τεστ.
   */
  resultSuite(category: ResultCategory): Locator {
    return this.page.locator('testrtc-suite').filter({
      has: this.page.locator('span.title', {
        hasText: new RegExp(`^\\s*${category}\\s*$`),
      }),
    });
  }

  /**
   * Διαβάζει τις γραμμές διαγνωστικού ([ OK ], [ INFO ], [ WARN ], [ ERROR ])
   * μιας κατηγορίας. Χρησιμοποιεί textContent, γιατί οι γραμμές βρίσκονται
   * μέσα σε collapsed στοιχεία και δεν είναι ορατές.
   */
  async getDiagnosticLines(category: ResultCategory): Promise<DiagnosticLine[]> {
    const rows = this.resultSuite(category).locator('.test-output');
    const texts = await rows.evaluateAll((elements) =>
      elements.map((el) =>
        Array.from(el.querySelectorAll('span')).map((s) => s.textContent ?? '')
      )
    );

    return texts
      .filter((spans) => spans.length >= 2)
      .map(([level, ...rest]) => ({
        level: level.replace(/[\[\]\s]/g, ''),
        message: rest.join(' ').trim(),
      }));
  }

  /** Ανοίγει τη σελίδα και επιστρέφει το HTTP response για έλεγχο. */
  async open(): Promise<Response | null> {
    return this.page.goto('/webrtc/');
  }

  /** Επιλέγει την περιοχή Europe. */
  async selectEurope(): Promise<void> {
    await this.europeRadio.check();
  }

  /** Πατάει το κουμπί Start Test. */
  async startTest(): Promise<void> {
    await this.startTestButton.click();
  }

  /**
   * Περιμένει να εμφανιστεί είτε το "Download Results" είτε το "Retry Test",
   * που σηματοδοτεί ότι τα διαγνωστικά ολοκληρώθηκαν. Δεν δείχνει επιτυχία.
   */
  async waitForCompletion(timeoutMs = 60_000): Promise<void> {
    const finished = this.downloadResultsButton.or(this.retryTestButton).first();
    await finished.waitFor({ state: 'visible', timeout: timeoutMs });
  }
}
