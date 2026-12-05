import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionFrameTargetSurface,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

/**
 * Test whether two hold targets name the same place, field by field.
 *
 * Absent targets are equal only to each other.
 */
export function sameHoldTarget(
  a: IAutoMovieMotionHumanBase.IHoldTarget | undefined,
  b: IAutoMovieMotionHumanBase.IHoldTarget | undefined,
): boolean {
  if (a === undefined || b === undefined) return a === b;
  if (a.type === "offset")
    return (
      b.type === "offset" &&
      (a.axes ?? "of") === (b.axes ?? "of") &&
      AutoMovieEngineVector3.equals(a.transform.position, b.transform.position) &&
      a.transform.rotation.x === b.transform.rotation.x &&
      a.transform.rotation.y === b.transform.rotation.y &&
      a.transform.rotation.z === b.transform.rotation.z &&
      a.transform.rotation.w === b.transform.rotation.w &&
      sameAnchor(a.of, b.of)
    );
  return b.type !== "offset" && sameAnchor(a, b);
}

/** Test whether two anchors name the same site or the same surface point. */
function sameAnchor(
  a: IAutoMovieMotionFrameTargetSite | IAutoMovieMotionFrameTargetSurface,
  b: IAutoMovieMotionFrameTargetSite | IAutoMovieMotionFrameTargetSurface,
): boolean {
  if (a.type === "site")
    return b.type === "site" && a.entity === b.entity && a.site === b.site;
  return b.type === "surface" && AutoMovieEngineVector3.equals(a.under, b.under);
}
