import type { BufferAttribute, BufferGeometry } from "three";

import type { ITriangleRuns } from "./ITriangleRuns";
import { TRIANGLE_RUNS } from "./TRIANGLE_RUNS";
import { boundTriangleRuns } from "./boundTriangleRuns";

/**
 * Read the boxes of the triangle runs between two places of a geometry's index.
 *
 * They stay with the geometry until its buffers or drawn places change, so the
 * rays of every subject and of every later sample share one pass over it.
 */
export function readTriangleRuns(
  geometry: BufferGeometry,
  position: BufferAttribute,
  start: number,
  end: number,
): Float64Array | null {
  const index: BufferAttribute | null = geometry.index;
  const indices: ArrayLike<number> | null = index === null ? null : index.array;
  const kept: ITriangleRuns | undefined = TRIANGLE_RUNS.get(geometry);
  if (
    kept !== undefined &&
    kept.positions === position.array &&
    kept.positionsVersion === position.version &&
    kept.indices === indices &&
    kept.indicesVersion === index?.version &&
    kept.start === start &&
    kept.end === end
  )
    return kept.boxes;
  const boxes: Float64Array | null = boundTriangleRuns(
    position.array,
    indices,
    start,
    end,
  );
  if (Object.isExtensible(geometry))
    TRIANGLE_RUNS.set(geometry, {
      positions: position.array,
      positionsVersion: position.version,
      indices,
      indicesVersion: index?.version,
      start,
      end,
      boxes,
    });
  return boxes;
}
