// node --experimental-strip-types test/src/benchmarks/human/launch.cts --subject <posed capture> --workers 2 --trace
const { buildSync }: typeof import("esbuild") = require("esbuild");
const { join }: typeof import("node:path") = require("node:path");
const { compileFunction }: typeof import("node:vm") = require("node:vm");

/**
 * Compose the Host pool and Human dispatch in memory, following the same
 * source entry pairing as the skin preparation child. Emit no archive or bundle.
 */
function bundle(contents: string): string {
  return buildSync({
    stdin: { contents, resolveDir: join(__dirname, "../../../../packages") },
    bundle: true,
    platform: "node",
    format: "cjs",
    target: "es2022",
    write: false,
  }).outputFiles[0]!.text;
}

const caller: string = bundle(`
  import { run } from "./human/src/internal/test/preparation-trace/run";
  import { createTraceWorkerPool } from "./host/src/internal/test/skin/createTraceWorkerPool";
  run(createTraceWorkerPool, bundleWorker).catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
`);
compileFunction(caller, ["require", "bundleWorker"])(require, (): string => bundle(`
  import { createDispatch } from "./human/src/internal/test/preparation-trace/createDispatch";
  import { runHumanSkinContactWorker } from "./host/src/internal/page/runHumanSkinContactWorker";
  runHumanSkinContactWorker(createDispatch);
`));
