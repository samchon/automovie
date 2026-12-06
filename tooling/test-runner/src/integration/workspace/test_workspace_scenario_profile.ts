import { TestValidator } from "@nestia/e2e";
import type { Profiler } from "node:inspector";

import { profileLines } from "../../profileLines";
import { profileScenario } from "../../profileScenario";

/**
 * `AUTOMOVIE_TEST_PROFILE=1` charges a scenario's sampled time to the
 * packages, fixtures and functions that spent it, and leaves the scenario's
 * outcome alone.
 *
 * Scenarios:
 *
 * 1. A hand-built profile, where a test calls a motions function that recurses
 *    into an engine function, a test fixture, an installed package, engine
 *    code ttsx runs from `node_modules/.cache`, the runner, waiting and the
 *    garbage collector, is summarized with each area's time, the cached code
 *    charged to its package, each function's self time summed over its calls,
 *    and a recursive function's inclusive time from its outermost call alone.
 *    The runner's own functions are charged to their area but never listed.
 * 2. A profiled scenario returns its value, and its thrown error reaches the
 *    caller unchanged.
 */
export async function test_workspace_scenario_profile(): Promise<void> {
  // 1. Node `i + 1` is row `i`: its function, its file under `/repo/`, its
  // children and its self time, sampled once for that long.
  const rows: [string, string, number[], number][] = [
    ["(root)", "", [2, 7, 8, 9, 10, 11], 0],
    ["runScenario", "tooling/test-runner/src/integration/workspace/test_x.ts", [3, 6], 0],
    ["prepare", "packages/motions/src/prepare.ts", [4], 300],
    ["solve", "packages/engine/src/solve.ts", [5], 400],
    ["solve", "packages/engine/src/solve.ts", [], 200],
    ["fixture", "tooling/test-runner/src/support/fixture.ts", [], 100],
    ["(garbage collector)", "", [], 50],
    ["multiply", "node_modules/.pnpm/three@1/node_modules/three/a.js", [], 70],
    ["wrapper", "tooling/test-runner/src/index.ts", [], 20],
    ["(idle)", "", [], 30],
    ["emitted", "node_modules/.cache/ttsc/r/packages/engine/src/e.js", [], 40],
  ];
  const profile: Profiler.Profile = {
    nodes: rows.map(
      (
        [functionName, file, children]: [string, string, number[], number],
        index: number,
      ): Profiler.ProfileNode => ({
        id: index + 1,
        callFrame: {
          functionName,
          scriptId: "0",
          url: file.length === 0 ? "" : `/repo/${file}`,
          lineNumber: 0,
          columnNumber: 0,
        },
        children,
      }),
    ),
    startTime: 0,
    endTime: 1140000,
    samples: rows.map(
      (_row: [string, string, number[], number], index: number): number =>
        index + 1,
    ),
    timeDeltas: rows.map(
      ([, , , ms]: [string, string, number[], number]): number => ms * 1000,
    ),
  };
  TestValidator.equals(
    "profile lines",
    profileLines("test_x", 1200, 1100, profile),
    [
      "  PROFILE test_x: wall 1.20 s, cpu 1.10 s, gc 0.05 s",
      "    by area: packages/engine 0.64 s, packages/motions 0.30 s, test fixtures 0.10 s, dependencies 0.07 s, gc 0.05 s, idle 0.03 s, runner 0.02 s",
      "    self  0.60 s solve packages/engine/src/solve.ts",
      "    self  0.30 s prepare packages/motions/src/prepare.ts",
      "    self  0.10 s fixture tooling/test-runner/src/support/fixture.ts",
      "    self  0.07 s multiply node_modules/three",
      "    self  0.04 s emitted packages/engine/src/e.js",
      "    stack 1.00 s runScenario tooling/test-runner/src/integration/workspace/test_x.ts",
      "    stack 0.90 s prepare packages/motions/src/prepare.ts",
      "    stack 0.60 s solve packages/engine/src/solve.ts",
      "    stack 0.10 s fixture tooling/test-runner/src/support/fixture.ts",
      "    stack 0.07 s multiply node_modules/three",
      "    stack 0.04 s emitted packages/engine/src/e.js",
    ],
  );

  // 2. The outcome passes through.
  TestValidator.equals(
    "returned value",
    await profileScenario("returns", (): number => 42),
    42,
  );
  const thrown: Error = new Error("refused");
  let caught: unknown = null;
  try {
    await profileScenario("throws", (): never => {
      throw thrown;
    });
  } catch (error: unknown) {
    caught = error;
  }
  TestValidator.predicate("thrown error", caught === thrown);
}
