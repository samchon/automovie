import assert from "node:assert/strict";
import type { Profiler } from "node:inspector/promises";
import path from "node:path";
import { test } from "vitest";

import { castProfileSlices } from "./castProfileSlices.ts";

test("cast samples retain phase and caller across independent trees with overlapping ids", () => {
  const root = path.resolve(__dirname, "../../../../..");
  function frame(id: number, name: string, file: string, ...children: number[]): Profiler.ProfileNode {
    return {
      id, children,
      callFrame: {
        functionName: name, scriptId: "1", url: path.join(root, file),
        lineNumber: 0, columnNumber: 0,
      },
    };
  }
  const first = {
    startTime: 100, endTime: 130,
    nodes: [
      frame(8, "compile", "packages/compiler/src/index.ts", 4),
      frame(4, "correctSpans", "packages/kinematics/src/internal/span-correcting/correctSpans.ts", 2),
      frame(2, "checkMovement", "packages/kinematics/src/internal/leg-solving/checkMovement.ts"),
    ],
    samples: [8, 2, 2], timeDeltas: [5, 10, 15],
  };
  const phases = [
    { atUs: 105, phase: "firstPrepare.compile" },
    { atUs: 130, phase: "edit.compile" },
  ];
  const slices = castProfileSlices([root]);
  const early = slices.add(first, phases);
  assert.deepEqual(early.map(({ phase, samples, corrections }) => [phase, samples, corrections.checks]), [
    ["firstPrepare.compile", 2, { samples: 1, us: 10 }],
    ["edit.compile", 1, { samples: 1, us: 15 }],
  ]);
  assert.equal(early[0]!.members["packages/compiler"], 0.005);
  const later = slices.add({
    startTime: 170, endTime: 190,
    nodes: [frame(8, "read", "test/src/benchmarks/motion/run.cts", 2), first.nodes[2]!],
    samples: [2, 8], timeDeltas: [12, 8],
  }, phases);
  assert.equal(later[0]!.phase, "edit.compile");
  assert.equal(later[0]!.corrections.checks.us, null);
  const total = slices.summary();
  assert.equal(total.activeMs, 0.05);
  assert.deepEqual(total.members, { "packages/compiler": 0.005, "packages/kinematics": 0.037, test: 0.008 });
  assert.deepEqual(total.corrections.checks, { samples: 2, us: 25 });
  assert.throws(() => slices.add({ ...first, timeDeltas: [] }, phases), /durations/u);
  assert.throws(() => castProfileSlices([root]).summary(), /No cast CPU samples/u);
});
