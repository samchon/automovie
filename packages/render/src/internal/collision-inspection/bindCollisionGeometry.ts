import type { IBoundGeometry } from "./IBoundGeometry";
import type { ICollisionTopology } from "./ICollisionTopology";
import type { IPreparedTopology } from "./IPreparedTopology";
import type { IReadTopology } from "./IReadTopology";
import type { ITopologyInput } from "./ITopologyInput";
import { TOPOLOGY } from "./TOPOLOGY";
import { extract } from "./extract";
import { sameTopologyInput } from "./sameTopologyInput";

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
    if (!sameTopologyInput(current?.input, input))
      current = { input, topology: extract(input) };
    return current!.topology;
  };
  Object.defineProperty(geometry, TOPOLOGY, { value: read });
}
