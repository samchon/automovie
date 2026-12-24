import type { IAutoMovieConstraintError } from "@automovie/interface";
import type * as THREE from "three";

import { setDrawFault } from "../draw-faults/setDrawFault";

/** Leave what a population lacks on its drawn object, one fault for each finding. */
export function tellPopulationFaults(
  root: THREE.Object3D,
  errors: readonly IAutoMovieConstraintError[],
): void {
  for (const { path, reason } of errors)
    setDrawFault(root, { code: "population-fault", about: path, message: reason });
}
