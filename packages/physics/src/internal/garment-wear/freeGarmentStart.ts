import type { IAutoMovieGarmentTopology } from "@automovie/interface";

import type { GarmentPoint } from "./GarmentPoint";
import type { IGarmentStartIncident } from "./IGarmentStartIncident";
import { buildGarmentStartIncident } from "./buildGarmentStartIncident";
import { clearGarmentStart } from "./clearGarmentStart";
import { prepareGarmentCharts } from "./prepareGarmentCharts";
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
 * @param begins Receives the edge piercings after clearing the supports, before untangling.
 * @returns Where the cloth still crosses itself, as `untangleGarmentStart` gives it.
 */
export function freeGarmentStart(
  topology: Pick<IAutoMovieGarmentTopology, "indices" | "particles" | "masses" | "flat" | "panels">,
  points: Float64Array,
  surfaces: readonly ReturnType<typeof prepareGarmentDistance>[],
  thickness: number,
  gap: number,
  begins?: (crossings: number) => void,
): ReturnType<typeof untangleGarmentStart> {
  const faces: readonly number[] = topology.indices.map(
    (draw) => topology.particles[draw]!,
  );
  const spots: (GarmentPoint | null)[] = topology.masses.map((_, i) => read(i));
  const incident: IGarmentStartIncident = buildGarmentStartIncident(
    faces,
    spots.length,
  );
  clearGarmentStart(spots, faces, surfaces, gap, undefined, incident);
  write();
  return untangleGarmentStart({
    points,
    faces,
    incident,
    charts: prepareGarmentCharts(
      faces,
      spots.length,
      (corner) => topology.flat[topology.indices[corner]!]!,
      (corner) => topology.panels[topology.indices[corner]!]!,
    ),
    thickness,
    begins,
    clear: (moved): void => {
      if (moved.size === 0) return;
      for (const i of moved) spots[i] = read(i);
      clearGarmentStart(spots, faces, surfaces, gap, moved, incident);
      write();
    },
  });

  function read(i: number): GarmentPoint {
    const base: number = 3 * i;
    return [points[base]!, points[base + 1]!, points[base + 2]!];
  }
  function write(): void {
    for (let i: number = 0; i < spots.length; ++i) {
      const spot: GarmentPoint = spots[i]!;
      const base: number = 3 * i;
      points[base] = spot[0];
      points[base + 1] = spot[1];
      points[base + 2] = spot[2];
    }
  }
}
