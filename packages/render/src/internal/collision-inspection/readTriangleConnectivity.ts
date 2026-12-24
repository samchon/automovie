import type * as THREE from "three";

import type { ITriangleConnectivity } from "./ITriangleConnectivity";
import { prepareTriangleConnectivity } from "./prepareTriangleConnectivity";

/** The latest reading of an index buffer with what it was read from. */
interface IRead {
  readonly array: ArrayLike<number>;
  readonly version: number;
  readonly start: number;
  readonly end: number;
  readonly connectivity: ITriangleConnectivity;
}

const latest: WeakMap<THREE.BufferAttribute, IRead> = new WeakMap();

/**
 * Read the triangles between two places of an index buffer, or consecutive
 * vertices without one.
 *
 * A deforming mesh keeps its index buffer, so its next pose reuses the reading.
 */
export function readTriangleConnectivity(
  index: THREE.BufferAttribute | null,
  start: number,
  end: number,
): ITriangleConnectivity {
  const known: IRead | undefined = index === null
    ? undefined
    : latest.get(index);
  if (
    known !== undefined && known.array === index!.array && known.version === index!.version &&
    known.start === start && known.end === end
  )
    return known.connectivity;
  const triangles: Uint32Array = new Uint32Array(end - start);
  for (let i: number = start; i < end; ++i)
    triangles[i -
    start] = index?.getX(i) ?? i;
  const connectivity: ITriangleConnectivity = prepareTriangleConnectivity(
    triangles,
  );
  if (index !== null)
    latest.set(index, { array: index.array, version: index.version, start, end, connectivity });
  return connectivity;
}
