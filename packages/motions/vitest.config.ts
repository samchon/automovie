import { defineConfig, mergeConfig } from "vitest/config";

import base from "../../config/vitest.config";

// Preserve the console report and capture each test's timing in the same run.
const profile: string | undefined = process.env.MOTION_TEST_PROFILE;
export default profile === undefined
  ? base
  : mergeConfig(base, defineConfig({
      test: {
        reporters: ["default", "json"],
        outputFile: { json: profile },
      },
    }));
