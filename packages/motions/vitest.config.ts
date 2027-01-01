import { createVitestConfig } from "@automovie/config";
import { defineConfig, mergeConfig } from "vitest/config";

const base = createVitestConfig();

// Preserve the console report and capture each test's timing in the same run.
const profile: string | undefined = process.env.MOTION_TEST_PROFILE;
export default mergeConfig(
  base,
  defineConfig({
    test: {
      ...(profile === undefined
        ? {}
        : {
            // The merge appends to the base reporters, which only a run with a
            // ledger states.
            reporters: base.test?.reporters === undefined ? ["default", "json"] : ["json"],
            ...(process.env.UNIT_LEDGER ? { setupFiles: ["./src/internal/test/staging/recordStageWork.ts"] } : {}),
            outputFile: { json: profile },
          }),
    },
  }),
);
