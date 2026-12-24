import type { IAutoMovieGarmentTopology } from "@automovie/interface";

import type { IGarmentObstacle } from "../garment-barrier/IGarmentObstacle";
import type { GarmentPoint } from "./GarmentPoint";
import { clearGarmentStart } from "./clearGarmentStart";
import { measureGarmentEdges } from "./measureGarmentEdges";
import type { prepareGarmentDistance } from "./prepareGarmentDistance";
import { untangleGarmentStart } from "./untangleGarmentStart";

/**
 * Move a cloth off what lies below it and out of itself, so that everything is on its own side when it begins to
 * move.
 *
 * What lies too deep to tell the way out stays.
 *
 * @param topology The cloth, sewn or in pieces.
 * @param points World `XYZ` triples per particle, moved in place.
 * @param obstacles The body, then the garments worn on it, the innermost first.
 * @param surfaces The same, prepared for their nearest places.
 * @param gap Metres to keep off each.
 */
export function freeGarmentStart(
  topology: IAutoMovieGarmentTopology,
  points: Float64Array,
  obstacles: readonly IGarmentObstacle[],
  surfaces: readonly ReturnType<typeof prepareGarmentDistance>[],
  thickness: number,
  gap: number,
): void {
  const faces: readonly number[] = topology.indices.map((draw) => topology.particles[draw]!);
  const spots: (GarmentPoint | null)[] = topology.masses.map((_, i) => read(i));
  clearGarmentStart(spots, faces, surfaces, gap);
  write();
  untangleGarmentStart({
    points,
    faces,
    rest: measureGarmentEdges(topology),
    thickness,
    obstacles,
    clear: (moved): void => {
      for (const i of moved) spots[i] = read(i);
      clearGarmentStart(spots, faces, surfaces, gap, moved);
      write();
    },
  });

  function read(i: number): GarmentPoint {
    return [points[3 * i]!, points[3 * i + 1]!, points[3 * i + 2]!];
  }
  function write(): void {
    for (const [i, spot] of spots.entries()) points.set(spot!, 3 * i);
  }
}
