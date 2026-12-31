import assert from "node:assert/strict";
import type { Profiler } from "node:inspector/promises";
import path from "node:path";
import { test } from "vitest";

import { splitCpuSamples } from "./splitCpuSamples.ts";

test("CPU samples from Linux CI retain file URLs and pass attribution on Windows", () => {
  const slices = splitCpuSamples([]);
  const [row] = slices.add({
    startTime: 0, endTime: 400,
    nodes: [{
      id: 1,
      callFrame: {
        functionName: "prepareReserveReader", scriptId: "1",
        url: "file:///home/runner/work/motion%20test/packages/kinematics/src/internal/mass-movement/prepareReserveReader.ts",
        lineNumber: 8, columnNumber: 1,
      },
    }],
    samples: [1], timeDeltas: [400],
  }, [{ phase: "edit.compile", atUs: 0 }]);
  assert.equal(row!.functions[0]!.file,
    "/home/runner/work/motion test/packages/kinematics/src/internal/mass-movement/prepareReserveReader.ts");
  assert.deepEqual(row!.passes, { mass: 0.4 });
  assert.deepEqual(slices.summary().functions, row!.functions);
});

test("compile samples distinguish mass, support, records, correction and collection from unknown work", () => {
  const root = path.resolve(__dirname, "../../../../..");
  const files = [
    "compiler/src/internal/records/ownInput",
    "kinematics/src/internal/span-correcting/correctSpans",
    "kinematics/src/internal/mass-movement/prepareReserveReader",
    "physics/src/internal/support-region/readSupport",
    "geometry/src/internal/shared",
    "(garbage collector)",
    "(program)",
  ];
  const nodes = files.map((file, i) => ({
    id: i + 1, children: i < 4 ? [i + 2] : [],
    callFrame: {
      functionName: path.basename(file), scriptId: "1",
      url: file.startsWith("(") ? "" : path.join(root, "packages", file + ".ts"),
      lineNumber: 0, columnNumber: 0,
    },
  }));
  const [slice] = splitCpuSamples([root]).add({
    startTime: 0, endTime: 28000, nodes,
    samples: nodes.map(({ id }) => id), timeDeltas: nodes.map(({ id }) => id * 1000),
  }, [{ phase: "firstPrepare.compile", atUs: 0 }]);
  assert.deepEqual(slice!.passes, {
    records: 1, correction: 2, mass: 3, support: 9, "garbage collector": 6, other: 7,
  });
  assert.equal(Object.values(slice!.passes).reduce((a, b) => a + b), slice!.activeMs);
});

test("compile samples separate reading, planning, solves and nested validation across shared callees", () => {
  const root = path.resolve(__dirname, "../../../../..");
  const files = [
    "compiler/src/internal/staging-compilation/registerStaging",
    "kinematics/src/internal/staging-reading/readStaging",
    "kinematics/src/internal/least-work/traceMotionDemand",
    "kinematics/src/internal/pose-solve/solvePose",
    "geometry/src/internal/shared",
    "kinematics/src/internal/leg-solving/checkMovement",
    "geometry/src/internal/shared",
  ];
  const nodes = files.map((file, i) => ({
    id: i + 1, children: i + 1 < files.length ? [i + 2] : [],
    callFrame: {
      functionName: path.basename(file), scriptId: "1",
      url: path.join(root, "packages", file + ".ts"), lineNumber: 0, columnNumber: 0,
    },
  }));
  const slices = splitCpuSamples([root]);
  const result = slices.add({
    startTime: 0, endTime: 28000, nodes,
    samples: nodes.map(({ id }) => id), timeDeltas: nodes.map(({ id }) => id * 1000),
  }, [{ phase: "firstPrepare.compile", atUs: 0 }, { phase: "edit.compile", atUs: 21000 }]);
  assert.deepEqual(result.map((row) => row.passes), [
    { other: 1, reading: 2, planning: 3, solving: 9 },
    { validation: 13 },
  ]);
  assert.deepEqual(slices.summary().passes, {
    other: 1, reading: 2, planning: 3, solving: 9, validation: 13,
  });
});

test("CPU samples retain phase and caller across independent trees with overlapping ids", () => {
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
  const slices = splitCpuSamples([root]);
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
  assert.deepEqual(total.operations, { compiler: 0.005, kinematics: 0.037, harness: 0.008 });
  assert.deepEqual(total.members, { "packages/compiler": 0.005, "packages/kinematics": 0.037, test: 0.008 });
  assert.deepEqual(total.corrections.checks, { samples: 2, us: 25 });
  assert.throws(() => slices.add({ ...first, timeDeltas: [] }, phases), /durations/u);
  assert.throws(() => splitCpuSamples([root]).summary(), /No CPU samples/u);
});

test("CPU samples charge nested and recursive geometry once and separate collection from idle", () => {
  const root = path.resolve(__dirname, "../../../../..");
  const files = [
    "packages/human/src/internal/model/prepareHumanSkinSurface.ts",
    "packages/geometry/src/internal/loft-solid/contourLoftComposition.ts",
    "packages/geometry/src/internal/loft-solid/readLoftComposition.ts",
    "packages/geometry/src/internal/loft-solid/readLoftComposition.ts",
    "packages/geometry/src/internal/loft-solid/cutLoftReading.ts",
  ];
  const nodes = [...files, "(garbage collector)", "(idle)"].map((file, i) => ({
    id: i + 1, children: i < files.length - 1 ? [i + 2] : [],
    callFrame: {
      functionName: file.startsWith("(") ? file : path.basename(file, ".ts") + "2",
      url: file.startsWith("(") ? "" : path.join(root, file),
      scriptId: "1", lineNumber: 0, columnNumber: 0,
    },
  }));
  const [slice] = splitCpuSamples([root]).add({
    startTime: 0, endTime: 28000, nodes,
    samples: nodes.map(({ id }) => id), timeDeltas: nodes.map(({ id }) => id * 1000),
  }, []);
  assert.equal(slice!.phase, "startup");
  assert.deepEqual(slice!.operations, {
    "surface preparation": 1, contourLoftComposition: 2, readLoftComposition: 7,
    cutLoftReading: 5, "garbage collector": 6,
  });
  assert.equal(Object.values(slice!.operations).reduce((a, b) => a + b), slice!.activeMs);
  assert.equal(slice!.idleMs, 7);
});
