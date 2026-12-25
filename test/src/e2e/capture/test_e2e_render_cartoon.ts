import assert from "node:assert/strict";
import * as path from "node:path";

import { bundleForBrowser } from "../../internal/bundleForBrowser";
import { repositoryRoot } from "../../internal/evidence/repositoryRoot";
import { runOnSoftwareGpu } from "../../internal/render/runOnSoftwareGpu";

/** Compile every form of a cartoon and compare its tones with the light, on the software GPU. */
export async function test_e2e_render_cartoon(): Promise<void> {
  const script: string = await bundleForBrowser(
    path.join(
      repositoryRoot(),
      "packages/render/src/internal/test/coverage/checkCartoonCoverage.ts",
    ),
    "Cartoon",
  );
  await runOnSoftwareGpu([script], async (page, errors): Promise<void> => {
    const differences: string[] = await page.evaluate<string[]>(
      "Cartoon.checkCartoonCoverage()",
    );
    assert.deepEqual([...errors, ...differences], []);
  });
}
