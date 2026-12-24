import { AutoMovieCompiler } from "@automovie/compiler";

import { qualifyPhysicalSupport } from "../internal/support/qualifyPhysicalSupport";

/**
 * Run one selection of the physical support check:
 * `pnpm --filter @automovie/test exec ttsx --no-plugins src/benchmarks/qualifyPhysicalSupport.ts matrix`.
 * CI runs `quiet` as a scenario. `onset` and `matrix` are for local runs.
 */
async function main(): Promise<void> {
  const selections: readonly qualifyPhysicalSupport.Selection[] = [
    "quiet",
    "onset",
    "matrix",
  ];
  const selection: qualifyPhysicalSupport.Selection | undefined = selections.find(
    (name) => name === process.argv[2],
  );
  if (selection === undefined)
    throw new Error(`Choose one of ${selections.join(", ")}`);
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const failures: string[] = await qualifyPhysicalSupport(
      compiler,
      selection,
    );
    if (failures.length !== 0) throw new Error(failures.join("\n"));
  } finally {
    compiler.close();
  }
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
