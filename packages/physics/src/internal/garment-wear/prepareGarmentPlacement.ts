import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type { IAutoMovieGarmentCut } from "@automovie/interface";

const { writeSineCosine } = AutoMovieGeometryBinary64Operations;

/**
 * Precompute the pivot, translation, and rotation sines and cosines of one flat panel placement.
 *
 * Callers that place many vertices of the same panel prepare these coefficients once per panel
 * instead of re-evaluating six trigonometric functions per vertex.
 *
 * @reference [GarmentCode](https://github.com/maria-korosteleva/GarmentCode):
 *   placing flat panel points into the garment frame by pivot rotation and translation
 */
export function prepareGarmentPlacement(
  { pivot, translation, turn }: IAutoMovieGarmentCut.IPlacement,
): IPreparedGarmentPlacement {
  const yaw: number = (turn.y * Math.PI) / 180;
  const pitch: number = ((turn.x ?? 0) * Math.PI) / 180;
  const roll: number = (turn.z * Math.PI) / 180;
  const trig: Float64Array = new Float64Array(6);
  writeSineCosine(yaw, trig, 0);
  writeSineCosine(pitch, trig, 2);
  writeSineCosine(roll, trig, 4);
  return {
    pivotX: pivot.x,
    pivotY: pivot.y,
    tx: translation.x,
    ty: translation.y,
    tz: translation.z,
    sy: trig[0]!,
    cy: trig[1]!,
    sp: trig[2]!,
    cp: trig[3]!,
    sr: trig[4]!,
    cr: trig[5]!,
  };
}

/** Precomputed placement coefficients for one flat panel. */
interface IPreparedGarmentPlacement {
  readonly pivotX: number;
  readonly pivotY: number;
  readonly tx: number;
  readonly ty: number;
  readonly tz: number;
  readonly cy: number;
  readonly sy: number;
  readonly cp: number;
  readonly sp: number;
  readonly cr: number;
  readonly sr: number;
}
