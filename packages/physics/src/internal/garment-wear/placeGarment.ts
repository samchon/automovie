import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentTopology,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGarmentRing } from "./IGarmentRing";
import { frameGarmentPart } from "./frameGarmentPart";
import { standGarment } from "./standGarment";

/**
 * Stand every flat piece at its declared place. GarmentCode's bodies all face
 * `+Z`, so a placement is stated toward the wearer's left, up and front. One within a
 * part stands in the frame of that part instead.
 *
 * @param left Unit level vector toward the wearer's left.
 * @param rings The parts of the wearer. A piece within a part that is not among them stands in the garment's frame.
 * @returns World `XYZ` triples per draw vertex.
 */
export function placeGarment(
  topology: Pick<IAutoMovieGarmentTopology, "flat" | "panels">,
  placements: IAutoMovieGarmentCut["placements"],
  at: IAutoMovieVector3,
  left: IAutoMovieVector3,
  rings?: ReadonlyMap<string, IGarmentRing>,
): Float64Array {
  const own: IGarmentRing.IFrame = {
    origin: at,
    side: left,
    along: { x: 0, y: 1, z: 0 },
    front: { x: -left.z, y: 0, z: left.x },
  };
  const frames: Map<string, IGarmentRing.IFrame> = new Map(
    Object.entries(placements).map(([id, { around, within }]) => {
      const ring: IGarmentRing | undefined = within && around !== undefined
        ? rings?.get(around)
        : undefined;
      return [id, ring ? frameGarmentPart(ring) : own];
    }),
  );
  const positions: Float64Array = new Float64Array(3 * topology.flat.length);
  for (const [i, { x, y }] of topology.flat.entries()) {
    const id: string = topology.panels[i]!;
    const { origin, side, along, front } = frames.get(id)!;
    const [aside, up, before] = standGarment(placements[id]!, x, y);
    for (const [k, axis] of (["x", "y", "z"] as const).entries())
      positions[3 * i +
        k] =
        origin[axis] + aside * side[axis] + up * along[axis] + before * front[axis];
  }
  return positions;
}
