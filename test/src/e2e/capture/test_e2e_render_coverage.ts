import assert from "node:assert/strict";
import * as path from "node:path";

import { bundleForBrowser } from "../../internal/bundleForBrowser";
import { repositoryRoot } from "../../internal/evidence/repositoryRoot";
import { runOnSoftwareGpu } from "../../internal/render/runOnSoftwareGpu";

/** Compare WebGL2 fragment coverage and transmission on the same software GPU. */
export async function test_e2e_render_coverage(): Promise<void> {
  const script: string = await bundleForBrowser(
    path.join(
      repositoryRoot(),
      "packages/render/src/internal/test/coverage/checkRenderCoverage.ts",
    ),
    "Coverage",
  );
  await runOnSoftwareGpu([script], async (page, errors): Promise<void> => {
    await page.exposeFunction("reportCoverage", (readings: string[]): void => {
      console.log("WebGL2 coverage", readings.join("\n"));
    });
    // Await the diagnostic handoff even on failure, within the evaluation.
    const differences: string[] = await page.evaluate<string[]>(`
      (async () => {
        const readings = [];
        let differences;
        try {
          differences = Coverage.checkRenderCoverage(line => readings.push(line));
        } catch (error) {
          try { await reportCoverage(readings); }
          catch (relay) { console.error("Could not report WebGL2 coverage", relay); }
          throw error;
        }
        await reportCoverage(readings);
        return differences;
      })()
    `);
    assert.deepEqual([...errors, ...differences], []);
  });
}
