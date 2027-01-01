import { NAMED_IMPORT_LINT, createLintConfig } from "@automovie/config";

export default [
  NAMED_IMPORT_LINT,
  createLintConfig(__dirname, { documented: true }),
];
