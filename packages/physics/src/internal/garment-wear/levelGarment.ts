import {
  AutoMovieGeometryGarment,
  AutoMovieGeometryGarmentPlacement,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentTopology,
} from "@automovie/interface";

import type { IGarmentLevel } from "./IGarmentLevel";
import { firstGarmentRow } from "./firstGarmentRow";

/**
 * List the particles the support holds, each with its level.
 *
 * The vertices of a held rim stay at its level and are free to slide along
 * it. A held band hangs below its rim by its flat distance. An opening that is held
 * round a part of the wearer has its level across the line of that part, and its band lies on the
 * side of that level on which it starts.
 *
 * @param level Height of the support's point, where an opening round no part is held.
 * @param around The parts of the wearer, with the starting place of each draw vertex. An opening round a part
 *   that is not among them is held by nothing.
 * @reference [GarmentCode](https://github.com/maria-korosteleva/GarmentCode):
 *   labelling garment rim particles for support height holds
 */
export function levelGarment(
  cut: Pick<IAutoMovieGarmentCut, "holds" | "pattern">,
  topology: IAutoMovieGarmentTopology,
  level: number,
  around?: { readonly rings: ReadonlyMap<string, AutoMovieGeometryGarmentPlacement.IGarmentRing>; readonly places: Float64Array },
): IGarmentLevel[] {
  const frames = new Map<AutoMovieGeometryGarmentPlacement.IGarmentRing, AutoMovieGeometryGarmentPlacement.IGarmentRing.IFrame>();
  const row = firstGarmentRow(topology.particles);
  return AutoMovieGeometryGarment.heldParticles(cut, topology).flatMap(
    ({ particle, below, hold }): IGarmentLevel[] => {
      if (hold.around === undefined)
        return [{ particle, height: level - below }];
      const ring: AutoMovieGeometryGarmentPlacement.IGarmentRing | undefined = around?.rings.get(hold.around);
      if (!ring) return [];
      let frame = frames.get(ring);
      if (!frame) {
        frame = AutoMovieGeometryGarmentPlacement.frameGarmentPart(ring);
        frames.set(ring, frame);
      }
      const { origin, along: up } = frame;
      const rim: number = AutoMovieGeometryVector3.dot(origin, up) + (hold.level ?? 0);
      const first: number = 3 * row(particle);
      const start: number = AutoMovieGeometryVector3.dot(
        {
          x: around!.places[first]!,
          y: around!.places[first + 1]!,
          z: around!.places[first + 2]!,
        },
        up,
      );
      return [{ particle, height: start < rim ? rim - below : rim + below, up }];
    },
  );
}
