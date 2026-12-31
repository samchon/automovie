import { AutoMovieGeometrySheetMeshOperations } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsSheetMechanics } from "../../services/AutoMoviePhysicsSheetMechanics";
import { measureProperty } from "../findings/measureProperty";

/** Spread the distributed mass of a sheet over its triangulated surface, kg/m². */
export function sheetDensity(
  { mass, spread, points, triangles }: AutoMoviePhysicsSheetMechanics.IDensityProps,
): IAutoMovieStagingResult<number> {
  const area: number = AutoMovieGeometrySheetMeshOperations.measureSheetArea(points, triangles);
  const load: number = mass + spread;
  // Two finite masses can overflow before the area brings their sum back in range.
  const value: number = load === Infinity && mass < Infinity && spread < Infinity
    ? (mass / 2 + spread / 2) / (area / 2)
    : load / area;
  if (mass >= 0 && spread >= 0 && area > 0 && (value > 0 || load === 0) && value < Infinity)
    return { success: true, value };
  return measureProperty(
    "AutoMoviePhysicsSheetMechanics.density",
    [
      ["mass", mass, "kg", "nonnegative"],
      ["spread", spread, "kg", "nonnegative"],
      ["surface area", area, "m²", "positive"],
    ],
    () => value,
    load === 0 ? "nonnegative" : "positive",
  );
}
