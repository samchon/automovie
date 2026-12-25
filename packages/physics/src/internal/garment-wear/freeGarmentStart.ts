import type { IAutoMovieGarmentTopology } from "@automovie/interface";

import type { GarmentPoint } from "./GarmentPoint";
import { clearGarmentStart } from "./clearGarmentStart";
import type { prepareGarmentDistance } from "./prepareGarmentDistance";
import { untangleGarmentStart } from "./untangleGarmentStart";

/**
 * Move a cloth off what lies below it and out of itself, so that everything is on its own side when it begins to
 * move.
 *
 * @param topology The cloth, sewn or in pieces.
 * @param points World `XYZ` triples per particle, moved in place.
 * @param surfaces The body, then the garments worn on it, the innermost first.
 * @param gap Metres to keep off each.
 * @returns Whether the cloth still crosses itself.
 */
export function freeGarmentStart(
  topology: IAutoMovieGarmentTopology,
  points: Float64Array,
  surfaces: readonly ReturnType<typeof prepareGarmentDistance>[],
  thickness: number,
  gap: number,
): boolean {
  const faces: readonly number[] = topology.indices.map((draw) => topology.particles[draw]!);
  const spots: (GarmentPoint | null)[] = topology.masses.map((_, i) => read(i));
  clearGarmentStart(spots, faces, surfaces, gap);
  write();
  return untangleGarmentStart({
    points,
    faces,
    thickness,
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
