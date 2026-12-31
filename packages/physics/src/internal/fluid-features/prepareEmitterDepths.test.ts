import type { IAutoMovieFluidDomain } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareFluidReader } from "../fluid-solver/prepareFluidReader";
import { STEP_HISTORY_BYTES } from "../step-history/STEP_HISTORY_BYTES";
import { prepareEmitterDepths } from "./prepareEmitterDepths";

const COLUMNS: number = 6;
const ROWS: number = 4;
const CELLS: number = COLUMNS * ROWS;
const FACES: number = (COLUMNS + 1) * ROWS + COLUMNS * (ROWS + 1);

/** A walled basin whose deep left third runs to the right, with two jets over one cell and a third over another. */
const basin: IAutoMovieFluidDomain = {
  version: 1,
  id: "basin",
  units: "meter",
  grid: { columns: COLUMNS, rows: ROWS, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
  solver: { fixedStepDuration: 0.05, gravity: 10, drag: 0, dryDepth: 0, referenceDepth: 1, maxSteps: 48 },
  boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
  bed: Array.from({ length: CELLS }, () => 0),
  depth: Array.from({ length: CELLS }, (_, cell) => (cell % COLUMNS < 2 ? 1 : 0.25)),
  solid: Array.from({ length: CELLS }, () => false),
  sources: [],
  drains: [],
  emitters: [[1, 1], [1, 1], [4, 2]].map(([column, row], index) => ({
    id: `jet${index}`,
    column: column!,
    row: row!,
    rate: 10,
    lifetime: 1,
    speed: 1,
    direction: { x: 0, y: 1, z: 0 },
    spread: 0,
    size: 0.02,
    seed: index,
  })),
};
/** The two cells below the jets. */
const JETS: readonly number[] = [COLUMNS + 1, 2 * COLUMNS + 4];

/** Count the numbers that a run lays in new buffers of 64 bits, in copies of them, and at the end of lists. */
function count<T>(run: () => T): { readonly value: T; readonly numbers: number } {
  const Original = globalThis.Float64Array;
  const typed = Object.getPrototypeOf(Original.prototype) as Pick<Float64Array, "slice">;
  const { slice } = typed;
  const { push } = Array.prototype;
  let numbers: number = 0;
  globalThis.Float64Array = new Proxy(Original, {
    construct(target, args, newTarget) {
      const made = Reflect.construct(target, args, newTarget) as Float64Array;
      numbers += made.length;
      return made;
    },
  });
  typed.slice = function (this: Float64Array, ...span): ReturnType<Float64Array["slice"]> {
    const made = slice.apply(this, span);
    numbers += made.length;
    return made;
  };
  Array.prototype.push = function (this: unknown[], ...items: unknown[]): number {
    for (const item of items) if (typeof item === "number") ++numbers;
    return push.apply(this, items);
  };
  try {
    return { value: run(), numbers };
  } finally {
    globalThis.Float64Array = Original;
    typed.slice = slice;
    Array.prototype.push = push;
  }
}

test("keeps one depth for each distinct emitter cell and step where whole states keep every cell and face", () => {
  const table = (steps: number): number => count(() => prepareEmitterDepths(basin).reach(steps)).numbers;
  const whole = (steps: number): number => count(() => prepareFluidReader(basin)(steps)).numbers;
  for (const steps of [12, 24]) {
    assert.equal(table(2 * steps) - table(steps), JETS.length * steps);
    assert.equal(whole(2 * steps) - whole(steps), (CELLS + FACES) * steps);
  }
});

test("gives the depths of the whole states in any order and solves no step again", () => {
  const depths = prepareEmitterDepths(basin);
  const read = prepareFluidReader(basin);
  assert.equal(depths.reach(48), 48);
  // The fluid still moves, so equal depths are not those of a rest.
  assert.notEqual(read(47).fluid.depth[JETS[0]!], read(48).fluid.depth[JETS[0]!]);
  const { numbers } = count(() => {
    for (const step of [48, 0, 17, 31, 17, 1])
      for (const cell of JETS) depths.depthAt(cell, step);
  });
  assert.equal(numbers, 0);
  for (const step of [48, 0, 17, 31, 17, 1])
    for (const cell of JETS)
      assert.ok(Object.is(depths.depthAt(cell, step), read(step).fluid.depth[cell]));
  assert.equal(depths.reach(60), 48);
});

test.each([8, 16])("indexes %i emitters once on either side of the depth budget", (size) => {
  let visits: number = 0;
  const emitters = Array.from({ length: size }, (_, index) => {
    const emitter = basin.emitters[index % basin.emitters.length]!;
    return { ...emitter, id: String(index), get column() { ++visits; return emitter.column; } };
  });
  const steps: number = STEP_HISTORY_BYTES / (JETS.length * Float64Array.BYTES_PER_ELEMENT);
  const read = prepareFluidReader(basin);
  for (const maxSteps of [steps - 1, steps]) {
    const domain = { ...basin, emitters, solver: { ...basin.solver, maxSteps } };
    visits = 0;
    const depths = prepareEmitterDepths(domain);
    assert.equal(visits, size);
    for (const step of [12, 0, 7, 12])
      for (const cell of JETS)
        assert.ok(Object.is(depths.depthAt(cell, step), read(step).fluid.depth[cell]));
    assert.equal(visits, size);
    const fresh = prepareEmitterDepths(domain);
    assert.equal(fresh.depthAt(JETS[0]!, 12), depths.depthAt(JETS[0]!, 12));
    assert.equal(visits, 2 * size);
  }
});
