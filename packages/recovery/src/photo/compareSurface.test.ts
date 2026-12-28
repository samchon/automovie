import { AutoMovieGeometryMeshExtract } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";
import { nclose } from "@automovie/config";

import { AutoMovieRecoveryHumanPhoto } from "./AutoMovieRecoveryHumanPhoto";
import type { IPhotoMarks } from "./IPhotoMarks";

const { compareSurface } = AutoMovieRecoveryHumanPhoto;

// A two-metre pyramid, translated away from all three origin planes.
// The unreferenced vertex must not set the floor or change the scale.
const mesh = {
  positions: [
    1, 1, 2, 1.4, 1, 2, 1.4, 1, 2.8, 1, 1, 2.8,
    1.2, 3, 2.4, 0, -5, 0,
  ],
  indices: [0, 1, 2, 0, 2, 3, 0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0],
};
const front: IPhotoMarks = {
  type: "front",
  marks: {
    levels: { stature: 50, floor: 1050 },
    spans: { waistBreadth: { y: 550, left: 30, right: 220 } },
  },
};

test("compares the regenerated surface on the observed rows in each camera", () => {
  const side: IPhotoMarks = {
    type: "side",
    marks: {
      levels: { floor: 600 },
      length: 400, pixels: 100,
      spans: { waistDepth: { y: 350, left: 0, right: 42, evidence: "envelope", edgeError: 3 } },
    },
  };
  const result = compareSurface([front, side], mesh);
  assert.ok(result.success);
  assert.equal(result.value.length, 2);
  const [breadth, depth] = result.value;
  assert.equal(breadth!.scale, "relative");
  assert.equal(depth!.scale, "reference");
  // The halfway slice is 400 mm wide and 200 mm deep.
  assert.ok(nclose(breadth!.residual, 10, 1e-10));
  assert.ok(nclose(depth!.residual, 2, 1e-10));
  const sections = AutoMovieGeometryMeshExtract.prepareUpright(mesh);
  const calls: [number, boolean][] = [];
  const prepared = compareSurface([front, side], {
    ...sections,
    cut: (height, torso) => {
      calls.push([height, torso]);
      return sections.cut(height, torso);
    },
  });
  assert.deepEqual(prepared, result);
  assert.deepEqual(calls, [[1000, true]]);
  const edited = { ...mesh, positions: mesh.positions.slice() };
  edited.positions[13] = 5;
  // Holding the original scale fixed now cuts one quarter up the pyramid.
  const fixed = compareSurface([front], edited, 2000);
  assert.ok(fixed.success);
  assert.ok(nclose(fixed.value[0]!.residual, 110, 1e-10));
});

test("rejects broken geometry before it can contribute a partial outline", () => {
  for (const indices of [[0, 1], [0, 1, 42], [0, -1, 2], [0, 1, 1.5], [0, 1, 2]]) {
    const result = compareSurface([front], { ...mesh, indices });
    assert.ok(!result.success && result.value === null);
  }
});

test("separates the torso from a lateral arm at the same row", () => {
  const arm = mesh.positions.map((v, i) => i % 3 === 2 ? v + 1 : v);
  const body = {
    positions: [...mesh.positions, ...arm],
    indices: [...mesh.indices, ...mesh.indices.map((i) => i + 6)],
    owners: ["arm.right", "trunk"],
    coordinates: Array.from({ length: 12 }, (_, i) => [i < 6 ? 1 : 0, 0, 0]).flat(),
  };
  const result = compareSurface([front], body);
  assert.ok(result.success);
  assert.equal(result.value.length, 1);
  assert.ok(nclose(result.value[0]!.projected, 200, 1e-10));
  const unknown = compareSurface([front], { positions: body.positions, indices: body.indices });
  assert.ok(unknown.success);
  assert.equal(unknown.value.length, 0);
  for (const owner of [2, -1, 0.5, NaN]) {
    const coordinates = body.coordinates.slice();
    coordinates[0] = owner;
    const invalid = compareSurface([front], { ...body, coordinates });
    assert.ok(!invalid.success && invalid.value === null);
  }
  const staleOwner = compareSurface([front], {
    ...mesh,
    owners: ["trunk.crotch"],
    coordinates: Array.from({ length: 18 }, (): number => 0),
  });
  assert.ok(!staleOwner.success);
  assert.deepEqual(staleOwner.value, []);
  assert.ok(staleOwner.errors.length > 0 && staleOwner.errors.every((e) => e.path === "$input.mesh.owners"));
});
