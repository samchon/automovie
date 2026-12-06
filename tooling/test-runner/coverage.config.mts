import { build } from "esbuild";
import path from "node:path";

import { registerTestModule } from "./src/registerTestModule.mts";

const directory = import.meta.dirname;
const { outputFiles } = await build({
  absWorkingDir: directory,
  entryPoints: ["src/coverage/reportUnitCoverage.ts"],
  bundle: true,
  packages: "external",
  platform: "node",
  format: "cjs",
  write: false,
});
const report = registerTestModule(
  path.join(directory, ".coverage-report.cjs"),
  outputFiles[0]!.text,
  "commonjs",
);
try {
  await import(report.url);
} finally {
  report.deregister();
}
