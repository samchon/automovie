import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISign } from "./ISign";
import { certifiedSign } from "./certifiedSign";
import { normalProduct } from "./normalProduct";

/**
 * Classify a positive X-axis ray crossing. The YZ edge determinants must
 * agree strictly for the projection to lie inside the triangle. Their sign
 * then gives the X normal's sign, and the translated plane determinant
 * decides whether the intersection lies ahead. A disagreement misses the
 * triangle; an uncertified edge or plane sign defers.
 *
 * The magnitude filter exceeds Shewchuk's first error bounds for orient2d
 * and orient3d. Nonzero subnormal edge products are excluded so a lost term
 * cannot pass the filter after multiplication by an X component.
 *
 * @see {@link https://www.cs.cmu.edu/~quake/robust.html}
 */
export function collisionCrossing(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
  point: IAutoMovieVector3,
): ISign | undefined {
  const ay: number = a.y - point.y;
  const az: number = a.z - point.z;
  const by: number = b.y - point.y;
  const bz: number = b.z - point.z;
  const cy: number = c.y - point.y;
  const cz: number = c.z - point.z;
  const abLeft: number = ay * bz;
  const abRight: number = az * by;
  const bcLeft: number = by * cz;
  const bcRight: number = bz * cy;
  const caLeft: number = cy * az;
  const caRight: number = cz * ay;
  if (
    !normalProduct(abLeft, ay, bz) ||
    !normalProduct(abRight, az, by) ||
    !normalProduct(bcLeft, by, cz) ||
    !normalProduct(bcRight, bz, cy) ||
    !normalProduct(caLeft, cy, az) ||
    !normalProduct(caRight, cz, ay)
  )
    return undefined;
  const ab: number = abLeft - abRight;
  const bc: number = bcLeft - bcRight;
  const ca: number = caLeft - caRight;
  const boundAB: number = Math.abs(abLeft) + Math.abs(abRight);
  const boundBC: number = Math.abs(bcLeft) + Math.abs(bcRight);
  const boundCA: number = Math.abs(caLeft) + Math.abs(caRight);
  const sAB: ISign = certifiedSign(ab, boundAB);
  const sBC: ISign = certifiedSign(bc, boundBC);
  const sCA: ISign = certifiedSign(ca, boundCA);
  if (
    (sAB < 0 || sBC < 0 || sCA < 0) &&
    (sAB > 0 || sBC > 0 || sCA > 0)
  )
    return 0;
  if (sAB === 0 || sBC === 0 || sCA === 0) return undefined;
  const ax: number = a.x - point.x;
  const bx: number = b.x - point.x;
  const cx: number = c.x - point.x;
  const sPlane: ISign = certifiedSign(
    ax * bc + bx * ca + cx * ab,
    Math.abs(ax) * boundBC + Math.abs(bx) * boundCA + Math.abs(cx) * boundAB,
  );
  return sPlane === 0 ? undefined : sPlane === sAB ? sAB : 0;
}
