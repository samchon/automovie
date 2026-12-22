import type { IPhotoFacePoint } from "../../photo/runtime/structures/IPhotoFacePoint";
import { PHOTO_LIP_PAIRS } from "./PHOTO_LIP_PAIRS";

/**
 * Measure the widest gap between paired inner lip landmarks over the
 * interocular distance.
 *
 * The widest pair follows OFIQ's MouthClosed, the ISO/IEC 29794-5 reference
 * implementation (`MouthClosed::Execute` and `FaceMeasures::GetMaxPairDistance`
 * at BSI-OFIQ/OFIQ-Project f903e59e2fe1ac48418d253da8c17592464161d2, MIT). The
 * divisor is Face Mesh's interocular distance instead of OFIQ's eye-to-chin
 * distance, because the contact bound is stated in it.
 *
 * @returns Null when a landmark is missing or not finite, or the eye centres
 *   coincide.
 */
export function measurePhotoLipGap(
  points: readonly IPhotoFacePoint[],
): number | null {
  function distance(a: number, b: number): number | null {
    const p: IPhotoFacePoint | undefined = points[a];
    const q: IPhotoFacePoint | undefined = points[b];
    return p && q ? Math.hypot(p.x - q.x, p.y - q.y) : null;
  }
  function centre(a: number, b: number): IPhotoFacePoint | null {
    const p: IPhotoFacePoint | undefined = points[a];
    const q: IPhotoFacePoint | undefined = points[b];
    return p && q ? { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 } : null;
  }
  const right: IPhotoFacePoint | null = centre(33, 133);
  const left: IPhotoFacePoint | null = centre(263, 362);
  if (!right || !left) return null;
  const interocular: number = Math.hypot(left.x - right.x, left.y - right.y);
  if (interocular <= 0) return null;
  let gap: number = 0;
  for (const [upper, lower] of PHOTO_LIP_PAIRS) {
    const length: number | null = distance(upper, lower);
    // Detects arithmetic overflow in the paired lip chord length.
    if (length === null || length === Infinity) return null;
    gap = Math.max(gap, length);
  }
  const ratio: number = gap / interocular;
  // Detects arithmetic overflow in the interocular gap ratio.
  return ratio >= 0 && ratio < Infinity ? ratio : null;
}
