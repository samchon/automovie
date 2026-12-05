import type { IBoundGeometry } from "./IBoundGeometry";
import { TOPOLOGY } from "./TOPOLOGY";
import type { IReadTopology } from "./IReadTopology";
import type { ITopologyInput } from "./ITopologyInput";
import type { ICollisionTopology } from "./ICollisionTopology";
import { extract } from "./extract";

/**
 * A bound geometry's latest topology reading and its source revision.
 */
interface IPreparedTopology {
  readonly input: ITopologyInput;
  readonly topology: ICollisionTopology | null;
}

/*
 * Drawn triangles, bounds, closure, lazy posing and world boxes shared by every
 * collision source.
 */
/** Attach a stock geometry's reader without extracting triangles until used. */
export function bindCollisionGeometry(geometry: IBoundGeometry): void {
  if (geometry[TOPOLOGY] !== undefined || !Object.isExtensible(geometry))
    return;
  let current: IPreparedTopology | undefined;
  const read: IReadTopology = (input: ITopologyInput): ICollisionTopology | null => {
    const before: ITopologyInput | undefined = current?.input;
    if (
      before === undefined ||
      before.positions !== input.positions ||
      before.positionArray !== input.positionArray ||
      before.positionsVersion !== input.positionsVersion ||
      before.positionStride !== input.positionStride ||
      before.positionOffset !== input.positionOffset ||
      before.positionCount !== input.positionCount ||
      before.positionItemSize !== input.positionItemSize ||
      before.positionNormalized !== input.positionNormalized ||
      before.index !== input.index ||
      before.indexArray !== input.indexArray ||
      before.indexVersion !== input.indexVersion ||
      before.indexCount !== input.indexCount ||
      before.indexItemSize !== input.indexItemSize ||
      before.indexNormalized !== input.indexNormalized ||
      before.start !== input.start ||
      before.count !== input.count
    )
      current = { input, topology: extract(input) };
    return current!.topology;
  };
  Object.defineProperty(geometry, TOPOLOGY, { value: read });
}
