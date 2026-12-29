import assert from "node:assert/strict";

import { digest } from "./digest.ts";

interface IMesh {
  readonly positions: readonly number[];
  readonly indices: readonly number[];
  readonly normals: readonly number[];
}

/** Check the entire indexed surface and retain a compact identity independent of phase timing. */
export function consumeMesh({ positions, indices, normals }: IMesh) {
  const vertices = positions.length / 3;
  assert(vertices > 0 && Number.isInteger(vertices) && normals.length === positions.length);
  assert(indices.length > 0 && indices.length % 3 === 0);
  for (const values of [positions, normals])
    for (const value of values) assert(Number.isFinite(value), "Non-finite mesh component");
  for (const index of indices)
    assert(Number.isInteger(index) && index >= 0 && index < vertices, "Invalid mesh index");
  return {
    vertices, triangles: indices.length / 3, normals: normals.length / 3,
    digest: digest([positions, indices, normals].map((values) => digest(Float64Array.from(values)))),
  };
}
