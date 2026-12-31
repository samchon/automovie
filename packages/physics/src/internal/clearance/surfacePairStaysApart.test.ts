import type { IAutoMovieRigSolidMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";

/** Flat closed slabs, 2 metres square and 0.1 thick, at these heights, as one mesh. */
function slabs(id: string, heights: readonly number[]): IAutoMovieRigSolidMesh {
  const positions: number[] = [];
  const indices: number[] = [];
  heights.forEach((height, slab) => {
    for (let corner = 0; corner < 8; ++corner)
      positions.push(corner & 1 ? 1 : -1, corner & 2 ? 1 : -1, height + (corner & 4 ? 0.05 : -0.05));
    for (const [a, b, c, d] of [
      [0, 4, 6, 2], [1, 3, 7, 5], [0, 1, 5, 4], [2, 6, 7, 3], [0, 2, 3, 1], [4, 5, 7, 6],
    ])
      indices.push(...[a!, b!, c!, a!, c!, d!].map((index) => 8 * slab + index));
  });
  return {
    kind: "mesh",
    id,
    material: "stone",
    closed: true,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    positions: Float64Array.from(positions),
    indices: Uint32Array.from(indices),
  };
}

/** Prove a gap while the first mesh slides two metres in x and the second goes from `from` to `to`. */
function slide(first: IAutoMovieRigSolidMesh, second: IAutoMovieRigSolidMesh, gap: number, rise: number = 0) {
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [first, second].map((solid) => ({ parent: -1, line: null, solids: [solid] })),
  });
  assert.ok(prepared.success);
  let poses = 0;
  const answer = AutoMoviePhysicsClearanceProof.prove({
    bodies: prepared.value,
    pairs: [{ type: "apart", a: 0, b: 1, gap }],
    domain: [{ from: 0, to: 1 }], slack: 0.001, resolution: Float64Array.of(0.001), until: "whole", most: 100000,
    place: (time, out) => {
      ++poses;
      const t = time[0]!;
      out.set([2 * t, 0, 0, 0, 0, 0, 1, t, 0, rise * t, 0, 0, 0, 1]);
    },
    vary: (from, to, out) => {
      const span = to[0]! - from[0]!;
      out.set([2 * span, 0, 0, Math.sqrt(1 + rise * rise) * span, 0, 0]);
    },
    bend: (_from, _to, out) => out.fill(0),
  });
  assert.ok(answer.success);
  return { type: answer.value[0]!.type, poses };
}

/** Heights 20 metres apart, so one more than `count` slabs stand around `count` of the other. */
const layers = (count: number): [IAutoMovieRigSolidMesh, IAutoMovieRigSolidMesh] => [
  slabs("comb", Array.from({ length: count + 1 }, (_, k) => 20 * k)),
  slabs("teeth", Array.from({ length: count }, (_, k) => 20 * k + 10)),
];

test.each([1, 2])("slabs that pass between those of another mesh need no pose between the ends (%i)", (count): void => {
  // The boxes of the two meshes overlap all the way, but every slab keeps 9.9 metres from the others.
  const [comb, teeth] = layers(count);
  assert.deepEqual(slide(comb, teeth, 9), { type: "clear", poses: 2 });
});

test("a slab that rises to within the gap of another is still found", (): void => {
  const [comb, teeth] = layers(1);
  const found = slide(comb, teeth, 9, 2);
  assert.equal(found.type, "below");
  assert.ok(found.poses > 2);
});
