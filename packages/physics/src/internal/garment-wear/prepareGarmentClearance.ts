import { AutoMovieGeometryResultOperations } from "@automovie/geometry";
import type {
  IAutoMovieGarmentSolver,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { findOverlaps } from "../loose-simulation/findOverlaps";
import { prepareWearerObstacle } from "./prepareWearerObstacle";
import { raiseObstacles } from "./raiseObstacles";
import { requestGarment } from "./requestGarment";

const { refuseGeometry } = AutoMovieGeometryResultOperations;

/**
 * Prepare the check that a cloth keeps clear of the skin, itself and the garments
 * below it.
 *
 * It asks for the touches that the simulation finds where a cloth begins. So the check
 * and the solver never disagree about what is too near.
 */
export const prepareGarmentClearance: IAutoMovieGarmentSolver["prepareClearance"] = (
  { support: { wearer, fabric, clearance }, under, indices, count, thickness: measured },
) => {
  const thickness: number = measured?.base ?? fabric.thickness;
  const panels: { from: number; count: number; thickness: number }[] = [];
  if (measured?.faces) {
    for (let i: number = 0; i < measured.faces.length; ++i) {
      const full: number = measured.faces[i]!;
      if (full === thickness) continue;
      const last = panels.at(-1);
      if (last && last.thickness === full && last.from + last.count === i)
        ++last.count;
      else panels.push({ from: i, count: 1, thickness: full });
    }
  }
  const solids = raiseObstacles(
    [prepareWearerObstacle(wearer, clearance), ...under],
    measured ?? thickness,
  );
  const triangles: Uint32Array = Uint32Array.from(indices);
  return {
    success: true,
    value: (pose): readonly IAutoMovieGeometryError[] | null => {
      const errors: readonly IAutoMovieGeometryError[] = findOverlaps(
        requestGarment(
          {
            type: "sheet",
            id: fabric.id,
            rest: pose.slice(0, 3 * count),
            fixed: [],
            material: fabric.id,
            triangles,
            thickness,
            ...(panels.length ? { panels } : {}),
            density: fabric.density,
            stretch: null,
            shear: null,
            bend: 0,
          },
          thickness,
          solids,
          [],
          [],
          { x: 0, y: 0, z: 0 },
          fabric.friction,
        ),
      ).flatMap(({ reason, value, expected, fix }) =>
        refuseGeometry("measurement", reason, { path: "cloth", value, expected, fix }).errors,
      );
      return errors.length > 0 ? errors : null;
    },
  };
};
