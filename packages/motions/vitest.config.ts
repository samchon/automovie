import { defineConfig, mergeConfig } from "vitest/config";

import base from "../../config/vitest.config";

/** The suite `vitest.cases.config.ts` runs instead of the unit suite. */
export const FEATURE_CASES: string =
  "src/executable/cases/feature/checkMotionFeatureCase.test.ts";

// Preserve the console report and capture each test's timing in the same run.
const profile: string | undefined = process.env.MOTION_TEST_PROFILE;
export default mergeConfig(
  base,
  defineConfig({
    test: {
      exclude: [FEATURE_CASES],
      ...(profile === undefined
        ? {}
        : { reporters: ["default", "json"], outputFile: { json: profile } }),
    },
  }),
);
