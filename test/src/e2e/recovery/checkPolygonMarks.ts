import assert from "node:assert/strict";

import type { IRegeneration } from "./IRegeneration";

/**
 * Remeasure the rendered ring vertices in the registered frame, in metres.
 *
 * Each ring has the size that the person's own record states. The waist was
 * measured on a plane, so both modules beside it hold that ring. The chest is read
 * at its bind pivot, because its lower cap tapers to one vertex, which is no
 * anatomical landmark.
 */
export function checkPolygonMarks(
  { parameters, parts, chestHeight }: IRegeneration,
): void {
  const { anatomy } = parameters.body;
  for (const { ids, height, depth, breadth } of [
    {
      ids: ["hips", "spine"], height: anatomy.waistHeight,
      depth: anatomy.waistDepth, breadth: anatomy.waistBreadth,
    },
    {
      ids: ["chest"], height: 1000 * chestHeight,
      depth: anatomy.chestDepth, breadth: anatomy.chestBreadth,
    },
  ])
    for (const id of ids) {
      assert.ok(
        height !== undefined && depth !== undefined && breadth !== undefined,
        id,
      );
      const vertices: number[] = parts[id]!;
      const forward: number[] = [];
      const left: number[] = [];
      for (let i: number = 0; i < vertices.length; i += 3)
        if (Math.abs(vertices[i + 1]! - height / 1000) <= PRECISION) {
          forward.push(vertices[i]!);
          left.push(vertices[i + 2]!);
        }
      for (const [name, values, size] of [
        ["depth", forward, depth],
        ["breadth", left, breadth],
      ] as const)
        assert.ok(
          Math.abs(Math.max(...values) - Math.min(...values) - size / 1000) <= PRECISION,
          `${id} ${name}`,
        );
    }
}

/**
 * Metres. Float32 attributes are local to each module, and the allowance of the
 * polygon round trip covers their world transform.
 */
const PRECISION: number = 1e-6;
