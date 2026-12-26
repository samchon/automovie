import { readEveryOrder } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeshShape } from "./ILooseMeshShape";
import { shapeMeshes } from "./shapeMeshes";

/** One tetrahedron of a sixth of a cubic metre, and its rest places when it has grown to twice its edges. */
const REST: Float64Array = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1);
const GROWN: Float64Array = REST.map((one) => 2 * one);

/** The volume grows evenly within a second and stays so. */
function grow(): { readonly shapeAt: (second: number) => ILooseMeshShape; readonly count: () => number } {
  let reads: number = 0;
  const volume = {
    first: 0, count: 4, rest: REST, part: { body: 0, loose: "jelly" }, volume: { id: "jelly" },
    mesh: { cells: Uint32Array.of(0, 1, 2, 3), parents: Uint32Array.of(0) },
    sizes: Float64Array.of(1 / 6), slopes: new Float64Array(12),
  };
  const one = {
    props: { changes: [] }, rest: REST, report: { open: () => undefined },
    meshes: { sheets: [], volumes: [{ volume }] },
  } as unknown as ILooseCase;
  const shapeAt = shapeMeshes(one, (second) => {
    ++reads;
    return second >= 1 ? GROWN : REST.map((place) => place * (1 + second));
  });
  return { shapeAt, count: () => reads };
}

test("the order of the seconds changes no rest shape", (): void => {
  const seconds: readonly number[] = [0, 0.25, 0.5, 1, 2];
  const { kept, fresh } = readEveryOrder(() => grow().shapeAt, seconds);
  assert.deepEqual(kept, fresh);
  for (const [at, second] of seconds.entries()) {
    const edge: number = 1 + Math.min(second, 1);
    assert.ok(Math.abs(kept.drawn![at]![0]!.volumes[0]!.sizes[0]! - (edge * edge * edge) / 6) <= 1e-15);
  }
});

test("one second is read once, and the places that stand behind a change give one shape", (): void => {
  const { shapeAt, count } = grow();
  const half: ILooseMeshShape = shapeAt(0.5);
  for (let time: number = 0; time < 8; ++time) assert.equal(shapeAt(0.5), half);
  assert.equal(count(), 1);
  const whole: ILooseMeshShape = shapeAt(1);
  assert.notEqual(whole, half);
  for (const second of [2, 3, 1]) assert.equal(shapeAt(second), whole);
});
