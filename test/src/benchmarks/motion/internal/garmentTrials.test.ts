import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { channel } from "node:diagnostics_channel";
import { test } from "vitest";

import { markGarment } from "./markGarment.ts";
import { traceGarment } from "./traceGarment.ts";

test("a moved or duplicated sweep site cannot masquerade as a solver with no sweeps", () => {
  const { instrument, finish } = markGarment();
  const file = "packages/physics/src/internal/loose-simulation/sweepMeshes.ts";
  const line = "const own: ILooseMeshSpan = span.meshes!;";
  assert.equal(instrument("packages/physics/src/other.ts", line), line);
  assert.throws(() => instrument(file, ""), /Expected one/u);
  assert.throws(() => instrument(file, line + line), /Expected one/u);
  const marked = instrument(file, line);
  assert.ok(marked.includes(line));
  assert.equal(marked.split('kind: "sweep"').length, 2);
  assert.throws(() => instrument(file, line), /Already marked/u);
  assert.throws(finish, /Missing/u);
});

test("garment counts retain each solve, the first look and all frame displacements in order", () => {
  const marks = channel("automovie.benchmark.garment");
  for (const count of [32, 64]) {
    const { value, stages } = traceGarment(() => {
      marks.publish({ kind: "begin", phase: "sewing" });
      marks.publish({ kind: "look", movement: null });
      marks.publish({ kind: "look", movement: 0.002 });
      marks.publish({
        kind: "end",
        phase: "sewing",
        gap: 0.003,
        extension: 0.07,
      });
      marks.publish({ kind: "begin", phase: "weight" });
      for (let i = 0; i < count; ++i) marks.publish({ kind: "sweep" });
      marks.publish({ kind: "frame", movement: 0.01, steps: 3 });
      marks.publish({ kind: "frame", movement: 0, steps: 2 });
      marks.publish({ kind: "end", phase: "weight", extension: 0.02 });
      for (const phase of ["carry", "settle", "check"]) {
        marks.publish({ kind: "begin", phase });
        if (phase === "settle") marks.publish({ kind: "round" });
        marks.publish({ kind: "end", phase });
      }
      return count;
    });
    assert.equal(value, count);
    assert.deepEqual(
      stages.map(({ phase, sweeps, rounds }) => [phase, sweeps, rounds]),
      [
        ["sewing", 0, 0],
        ["weight", count, 0],
        ["carry", 0, 0],
        ["settle", 0, 1],
        ["check", 0, 0],
      ],
    );
    assert.deepEqual(stages[0]!.looks, [null, 0.002]);
    assert.deepEqual(stages[1]!.frames, [0.01, 0]);
    assert.equal(stages[0]!.steps, 0);
    assert.equal(stages[1]!.steps, 5);
    assert.equal(stages[0]!.gap, 0.003);
    assert.equal(stages[0]!.extension, 0.07);
    assert.equal(stages[1]!.extension, 0.02);
    assert.ok(stages.every(({ diagnosticMs }) => diagnosticMs >= 0));
  }
});

test("failed and truncated trials release their subscriptions and cannot pass as an empty measurement", () => {
  const marks = channel("automovie.benchmark.garment");
  assert.throws(
    () =>
      traceGarment(() => {
        throw new Error("interrupted");
      }),
    /interrupted/u,
  );
  assert.throws(
    () => traceGarment(() => marks.publish({ kind: "sweep" })),
    /outside/u,
  );
  assert.throws(
    () => traceGarment(() => marks.publish({ kind: "begin", phase: "weight" })),
    /Unfinished/u,
  );
  assert.throws(
    () =>
      traceGarment(() => {
        marks.publish({ kind: "begin", phase: "carry" });
        marks.publish({ kind: "end", phase: "check" });
      }),
    /Mismatched/u,
  );
  assert.throws(() => traceGarment(() => 0), /No garment/u);
  assert.deepEqual(traceGarment(() => null, (value) => value === null), { value: null, stages: [] });
  assert.throws(() => traceGarment(() => {
    marks.publish({ kind: "begin", phase: "sewing" });
    return null;
  }, (value) => value === null), /Unfinished/u);
  assert.equal(marks.hasSubscribers, false);
});

test("the counted garment bundle reaches all seven current Physics owners once", () => {
  const marker = markGarment();
  for (const path of [
    "garment-wear/wearGarment", "garment-carry/prepareGarmentCarrying", "dressing/createDressingFit",
    "garment-carry/prepareGarmentSettle", "loose-simulation/solveSheetRest",
    "loose-simulation/sweepMeshes", "loose-simulation/stepFrame",
  ]) {
    const file = "packages/physics/src/internal/" + path + ".ts";
    const text = readFileSync(resolve(__dirname, "../../../../..", file), "utf8");
    const marked = marker.instrument(file, text);
    assert.match(marked, /garmentMarks\.publish/u);
    for (const operation of ["goneFrom(", "measureGarmentExtension("])
      assert.equal(marked.split(operation).length, text.split(operation).length, path + " " + operation);
    assert.throws(() => markGarment().instrument(file, text + "\n" + text), /Expected one/u);
  }
  assert.deepEqual(marker.finish(), { garment: true });
});
