import { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";
import type {
  IAutoMovieCompiledPopulation,
  IAutoMovieFormationMotionState,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import { ROOT_ORIGIN } from "./ROOT_ORIGIN";

/**
 * Where one designed point stands inside the group node, once the unit's own
 * heading and the current spacing have opened or closed the arrangement.
 *
 * The arithmetic is the engine's, called rather than copied: this is
 * transformFormationPoint measured about the root's own origin, because
 * the group node above already carries the anchor, the cue's travel and the
 * cue's turn, so the unit state passed here is at rest apart from the spacing.
 *
 * Degree conversion by multiply-then-divide can round differently from a
 * pre-rounded PI/180 multiplier. The engine owns that order. Instance buffers
 * later narrow to Float32, while chunk-centre culling keeps double values;
 * sharing one placement law avoids independently rounded coordinates.
 */
export function prepareFormationSpacingOffset(
  anchor: IAutoMovieCompiledPopulation["anchor"],
  baseFacingDeg: number,
): (spacing: IAutoMovieFormationMotionState.ISpacingScale) =>
  (point: IAutoMovieVector3, target?: THREE.Vector3) => THREE.Vector3 {
  const place = AutoMovieGeometryPopulationFormation.prepareTransformFormationPoints(
    ROOT_ORIGIN,
    baseFacingDeg,
  );
  const relative: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };
  return (spacing) => {
    const offset = place({
      translation: ROOT_ORIGIN,
      facingOffsetDeg: 0,
      spacingScale: spacing,
    });
    return (point, target) => {
      relative.x = point.x - anchor.x;
      relative.y = point.y - anchor.y;
      relative.z = point.z - anchor.z;
      const placed = offset(relative);
      if (target !== undefined) return target.set(placed.x, placed.y, placed.z);
      return new THREE.Vector3(placed.x, placed.y, placed.z);
    };
  };
}
