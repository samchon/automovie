import assert from "node:assert/strict";
import { test } from "vitest";

import { raiseSurface } from "./raiseSurface";

/** The eight corners of a cube of two metres, each face with corners of its own. */
function cube(): { readonly positions: readonly number[]; readonly indices: readonly number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let axis: number = 0; axis < 3; ++axis)
    for (const side of [-1, 1]) {
      const first: number = positions.length / 3;
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
        const corner: number[] = [0, 0, 0];
        corner[axis] = side;
        corner[(axis + 1) % 3] = u;
        corner[(axis + 2) % 3] = v;
        positions.push(...corner);
      }
      for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]] as const)
        indices.push(first + a, first + (side > 0 ? b : c), first + (side > 0 ? c : b));
    }
  return { positions, indices };
}

test("the faces of a cube go out by the stated way, and its corners close it", (): void => {
  const raised = raiseSurface(cube(), 0.1, "cube");
  assert.ok(raised);
  assert.ok(raised.closed);
  assert.equal(raised.positions.length, 3 * 8);
  // The mean normal of three square faces leans by the root of a third against each, which is above the least share.
  for (const value of raised.positions) assert.ok(Math.abs(Math.abs(value) - 1.1) < 1e-12, `${value}`);
});

test.each([0.125, 0])("opposed indexed faces keep independent normals and open rims at lift %s", (by) => {
  const triangle = [0, 0, 0, 1, 0, 0, 0, 1, 0];
  const touching = {
    positions: [...triangle, ...triangle], indices: [0, 1, 2, 3, 5, 4], incidence: "indices" as const,
  };
  const raised = raiseSurface(touching, by, "faces");
  assert.ok(raised);
  assert.equal(raised.closed, false);
  assert.equal(raised.positions.length, 18);
  for (let i = 0; i < 6; ++i)
    assert.ok(Math.abs(raised.positions[3 * i + 2]! - (i < 3 ? by : -by)) <= Number.EPSILON);
});

test("a flat patch goes straight up and stays open", (): void => {
  const raised = raiseSurface({ positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2] }, 0.25, "patch");
  assert.ok(raised);
  assert.equal(raised.closed, false);
  assert.deepEqual([...raised.positions], [0, 0, 0.25, 1, 0, 0.25, 0, 1, 0.25]);
});

test("triangles without an area make no surface", (): void => {
  assert.equal(raiseSurface({ positions: [0, 0, 0, 1, 0, 0, 2, 0, 0], indices: [0, 1, 2] }, 0.1, "line"), null);
});
