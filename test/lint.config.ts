import { createLintConfig } from "@automovie/config";

export default {
  ...createLintConfig(__dirname, { documented: true }),
  // The test program also includes package suites and scripts outside test/src.
  extends: "./lint.imports.ts",
};
