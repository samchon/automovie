import * as archetypes from "@automovie/archetypes";
import * as compiler from "@automovie/compiler";
import * as geometry from "@automovie/geometry";
import * as render from "@automovie/render";
import assert from "node:assert/strict";
import * as three from "three";
import * as attributes from "three/src/renderers/webgl/WebGLAttributes.js";
import { test } from "vitest";

import type { IMotionRow } from "../IMotionRow.ts";
import { formations } from "../workloads/formations.ts";
import { compareRows } from "./compareRows.ts";
import { formationInput } from "./formationInput.ts";
import { runInput } from "./runInput.ts";

const source = { archetypes, compiler, geometry, render, three, attributes };

test.each([
  { count: "1", variant: "turn" },
  { count: "12", variant: "step" },
  { count: "12", variant: "distinct" },
])("delivers the $variant population of $count from declaration through retirement", async (input) => {
  const rows: IMotionRow[] = [];
  await runInput(formations, source, { input, labels: [undefined] }, 27, undefined,
    (row) => rows.push(row), (error) => { throw error; });
  assert.equal(rows.length, 1);
  const verdict = compareRows(formations, rows, rows, () => { throw new Error("Unexpected module read"); });
  assert.deepEqual(verdict, { status: "equal", faults: [] });
  const row = rows[0]!;
  assert.equal(row.matrixBuffers, input.variant === "distinct" ? 12 : 1);
  assert.equal(row.deliveryHash, row.expectedDeliveryHash);
  assert.equal(row.initialCalls, row.matrixBuffers);
  for (const memory of [row.hostMatrixCopies, row.placementMatrixCopies]) {
    const counts = memory as Record<string, number>;
    assert.equal(counts.freed, row.matrixBuffers);
    assert.equal(counts.retained, 0);
  }
  assert.equal(row.initialBytes, Number(input.count) * 64);
  assert.equal(row.repeatedBytes, 0);
  assert.equal(row.editedBytes, 64);
  assert.equal(row.playbackBytes, 61 * 64);
  if (input.variant === "turn")
    for (const key of ["joint", "morph", "material", "unchangedPose", "particles"])
      assert.equal((row[key] as { frames: number }).frames, 181);
});

test("a counted delivery without owner probes fails even when every matrix reaches its slot", async () => {
  const rows: IMotionRow[] = [];
  const input = { count: "1", variant: "turn" };
  await runInput(formations, source, { input, labels: [undefined] }, 27, [],
    (row) => rows.push(row), (error) => { throw error; });
  assert.equal(rows.length, 1);
  const verdict = compareRows(formations, rows, rows, () => { throw new Error("Unexpected module read"); });
  assert.equal(verdict.status, "fault");
  assert.ok(verdict.faults.some((fault) => fault.includes("repeat.slotSamples")));
  assert.equal(rows[0]!.expectedDeliveryHash, rows[0]!.deliveryHash);
});

test("distinct prototypes keep the same places, slot edit, camera scale and count", () => {
  const read = (variant: string) => {
    const { design, models, slotMotions } = formationInput(source, 12, variant, 27);
    const runtime = geometry.AutoMovieGeometryPopulationRuntime;
    const compiled = runtime.materializeCompiledPopulation({ population: design, models });
    const slot = runtime.preparePopulationSlot(compiled);
    const slots = Array.from({ length: 12 }, (_, i) => slot(i));
    return {
      prototypes: new Set(slots.map((s) => s.prototype)),
      positions: slots.map(({ position, rotation, scale3 }) => [position, rotation, scale3]),
      slotMotions,
    };
  };
  const repeated = read("turn");
  const distinct = read("distinct");
  assert.equal(repeated.prototypes.size, 1);
  assert.equal(distinct.prototypes.size, 12);
  assert.deepEqual(distinct.positions, repeated.positions);
  assert.deepEqual(distinct.slotMotions, repeated.slotMotions);
});
