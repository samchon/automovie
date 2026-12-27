import type * as THREE from "three";

import type { ITriangleReading } from "./ITriangleReading";
import { prepareTriangleConnectivity } from "./prepareTriangleConnectivity";

/**
 * Read the triangles between two places of an index buffer, or consecutive
 * vertices without one.
 *
 * A deforming mesh keeps its index buffer, so its next pose takes the reading
 * before, as long as the buffer and the places are the same.
 *
 * @param before The latest reading of the same geometry.
 */
export function readTriangleConnectivity(
  index: THREE.BufferAttribute | null,
  start: number,
  end: number,
  before?: ITriangleReading,
): ITriangleReading {
  const array: ITriangleReading["array"] = index?.array;
  const version: ITriangleReading["version"] = index?.version;
  if (
    before !== undefined && before.index === index && before.array === array && before.version === version &&
    before.start === start && before.end === end
  )
    return before;
  const triangles: Uint32Array = new Uint32Array(end - start);
  for (let i: number = start; i < end; ++i)
    triangles[i -
    start] = index?.getX(i) ?? i;
  return {
    index,
    array,
    version,
    start,
    end,
    connectivity: prepareTriangleConnectivity(triangles),
  };
}
