import { AutoMovieGeometryResultOperations } from "@automovie/geometry";
import type {
  IAutoMovieGarmentFabric,
  IAutoMovieGeometryError,
} from "@automovie/interface";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

export function validateGarmentFabric(
  fabric: IAutoMovieGarmentFabric,
): IAutoMovieGeometryError[] {
  const errors: IAutoMovieGeometryError[] = [];
  if (!fabric.id) errors.push(...refuseGeometry("measurement", "Missing material identity", {
    path: "fabric.id", value: fabric.id,
  }).errors);
  for (
    const key of
    [
      "density",
      "thickness",
      "warp",
      "weft",
      "shear",
      "bending",
      "damping",
    ] as const
  ) {
    const value: number = fabric[key];
    if (
      !(Number.isFinite(value) &&
      (key === "damping" ? value >= 0 : value > 0))
    )
      errors.push(...refuseGeometry("measurement", "Invalid material coefficient", {
        path: "fabric." + key, value,
      }).errors);
  }
  return errors;
}
