import { AutoMovieGeometryResultOperations } from "@automovie/geometry";
import type {
  IAutoMovieGarmentSolver,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { findOverlaps } from "../loose-simulation/findOverlaps";
import { measureDoubleArea } from "../loose-simulation/measureDoubleArea";
import { prepareOverlaps } from "../loose-simulation/prepareOverlaps";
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
  let inspect: ReturnType<typeof prepareOverlaps> | undefined;
  function request(rest: Float64Array): ReturnType<typeof requestGarment> {
    return requestGarment(
      {
        type: "sheet",
        id: fabric.id,
        rest,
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
    );
  }

  // A lost face changes the set of candidate edges. A sheet with no mass or
  // overflowing weights is carried instead, so neither can reuse this span.
  function intact(pose: Float64Array): boolean {
    if (pose.length !== 3 * count || !triangles.length) return false;
    const density: number = fabric.density;
    for (let i: number = 0; i < triangles.length; i += 3) {
      const area: number = measureDoubleArea(pose, triangles[i]!, triangles[i + 1]!, triangles[i + 2]!) / 2;
      const mass: number = density * area;
      if (!(mass > 0 && mass < Infinity)) return false;
    }
    return true;
  }
  return {
    success: true,
    value: (pose): readonly IAutoMovieGeometryError[] | null => {
      const rest = pose.subarray(0, 3 * count);
      const findings = intact(rest)
        ? (inspect ??= prepareOverlaps(request(rest.slice())))(rest)
        : findOverlaps(request(rest.slice()));
      const errors: readonly IAutoMovieGeometryError[] = findings.flatMap(({ reason, value, expected, fix }) =>
        refuseGeometry("measurement", reason, { path: "cloth", value, expected, fix }).errors,
      );
      return errors.length > 0 ? errors : null;
    },
  };
};
