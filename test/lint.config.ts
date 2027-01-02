import { createLintConfig } from "@automovie/config";

export default {
  ...createLintConfig(__dirname, { documented: true }),
  // The test program also checks imports outside its documented source tree.
  extends: "../config/src/lint/NAMED_IMPORT_LINT.ts",
};
