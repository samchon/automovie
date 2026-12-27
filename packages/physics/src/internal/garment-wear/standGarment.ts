import type { IAutoMovieGarmentCut } from "@automovie/interface";

import type { GarmentPoint } from "./GarmentPoint";
import { prepareGarmentPlacement } from "./prepareGarmentPlacement";

/**
 * Where a point of a flat piece stands, in the garment's frame.
 *
 * @reference [GarmentCode](https://github.com/maria-korosteleva/GarmentCode):
 *   placing flat panel points into the garment frame by pivot rotation and translation
 */
export function standGarment(
  placement: IAutoMovieGarmentCut.IPlacement,
  x: number,
  y: number,
): GarmentPoint {
  const p: ReturnType<typeof prepareGarmentPlacement> = prepareGarmentPlacement(
    placement,
  );
  const dx: number = x - p.pivotX;
  const dy: number = y - p.pivotY;
  const across: number = dx * p.cy;
  const out: number = -dx * p.sy;
  const up: number = dy * p.cp - out * p.sp;
  return [
    p.tx + across * p.cr - up * p.sr,
    p.ty + across * p.sr + up * p.cr,
    p.tz + dy * p.sp + out * p.cp,
  ];
}
