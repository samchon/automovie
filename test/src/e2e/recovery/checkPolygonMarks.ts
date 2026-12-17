import assert from "node:assert/strict";

import type { IRegeneration } from "./IRegeneration";

/** Remeasure the rendered ring vertices in the registered frame, in metres. */
export function checkPolygonMarks(
  { parts, chestHeight }: IRegeneration,
  scale: number = 1,
): void {
  // Float32 attributes are local to each module. The same micrometre
  // allowance as the polygon round trip covers their world transform.
  const precision: number = 1e-6;
  function check(
    id: string,
    height: number,
    depth: number,
    breadth: number,
  ): void {
    const vertices = parts[id]!;
    const forward: number[] = [];
    const left: number[] = [];
    for (let i: number = 0; i < vertices.length; i += 3)
      if (Math.abs(vertices[i + 1]! - height) <= precision) {
        forward.push(vertices[i]!);
        left.push(vertices[i + 2]!);
      }
    assert.ok(
      Math.abs(Math.max(...forward) - Math.min(...forward) - depth) <= precision,
      id + " depth",
    );
    assert.ok(
      Math.abs(Math.max(...left) - Math.min(...left) - breadth) <= precision,
      id + " breadth",
    );
  }
  // The waist plane was measured. Both adjoining modules must retain it.
  for (const id of ["hips", "spine"])
    check(id, scale, 0.2 * scale, 0.28 * scale);
  // Read the ring at the independent bind pivot. The inferior cap
  // tapers to a single lower vertex, not an anatomical landmark.
  check("chest", chestHeight, 0.24 * scale, 0.36 * scale);
}
