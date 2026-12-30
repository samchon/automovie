import assert from "node:assert/strict";

import { digest } from "./digest.ts";

interface IMesh {
  readonly positions: readonly number[];
  readonly indices: readonly number[];
  readonly normals: readonly number[];
  readonly input: object;
  readonly diagnostics: readonly { readonly node: string; readonly contract: string; readonly detail: string }[];
  readonly boundaries?: Readonly<Record<string, Int32Array>>;
  readonly openBoundaries?: ReadonlySet<string>;
}

/** Check the entire indexed surface and retain a compact identity independent of phase timing. */
export function consumeMesh({ positions, indices, normals, input, diagnostics, boundaries, openBoundaries }: IMesh) {
  const vertices = positions.length / 3;
  assert(vertices > 0 && Number.isInteger(vertices) && normals.length === positions.length);
  assert(indices.length > 0 && indices.length % 3 === 0);
  for (const values of [positions, normals])
    for (const value of values) assert(Number.isFinite(value), "Non-finite mesh component");
  for (const index of indices)
    assert(Number.isInteger(index) && index >= 0 && index < vertices, "Invalid mesh index");
  const paths = Object.entries(boundaries ?? {}).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  for (const [name, rows] of paths) {
    assert(rows.length >= (openBoundaries?.has(name) ? 2 : 3), "Empty boundary " + name);
    for (const index of rows)
      assert(Number.isInteger(index) && index >= 0 && index < vertices, "Invalid boundary index in " + name);
  }
  return {
    vertices, triangles: indices.length / 3, normals: normals.length / 3,
    digest: digest([positions, indices, normals].map((values) => digest(Float64Array.from(values)))),
    inputHash: digest(input),
    diagnostics: diagnostics.map(({ node, contract, detail }) => ({ node, contract, detail })),
    boundaryCount: paths.length,
    boundaryHash: digest(paths.map(([name, rows]) => [name, openBoundaries?.has(name) ?? false, digest(rows)])),
  };
}
