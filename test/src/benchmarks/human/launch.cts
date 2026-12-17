// node --experimental-strip-types test/src/benchmarks/human/launch.cts --subject <posed capture> --trace
const { build }: typeof import("esbuild") = require("esbuild");
const { join }: typeof import("node:path") = require("node:path");
const { compileFunction }: typeof import("node:vm") = require("node:vm");

/** Run a fresh preparation in the caller without publishing a bundle or archive. */
async function main(): Promise<void> {
  const result = await build({
    stdin: {
      contents: `import { run } from "./run"; run();`,
      resolveDir: join(
        __dirname,
        "../../../../packages/human/src/internal/test/preparation-trace",
      ),
    },
    bundle: true,
    platform: "node",
    format: "cjs",
    target: "es2022",
    write: false,
  });
  compileFunction(result.outputFiles[0]!.text, ["require"])(require);
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
