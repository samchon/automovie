import { AutoMovieGeometryMath as G, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieCompilerInspection,
  IAutoMoviePhysicalBalance as Balance,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { representable } from "../xpbd/representable";
import { insetSupport } from "./insetSupport";
import { placementError } from "./placementError";

// IHMC 4d2cfcc capturePoint/CapturePointTools.java:46-50,248-255
// and CapturePointToolsTest.java:23-48,116-173. Project onto world XZ.
export const assessBalance: IAutoMovieCompilerInspection["balance"] = (input) => {
  const { center, velocity, gravity, floor, supports, pattern, maximumStep, margin, unavailable,
    spin, pressure, inset = 0, swingDuration = 0 } = input;
  const invalid = (path: string, expected: string): ReturnType<IAutoMovieCompilerInspection["balance"]> =>
    ({ success: false, value: null, errors: [placementError(path, null, expected)] });
  const phases: Map<string, number> = new Map(pattern.limbs.map(({ bone, phase }) => [bone, phase]));
  if (!(gravity > 0 && maximumStep > 0 && margin >= 0 && inset >= 0 && swingDuration >= 0) ||
      ![gravity, floor, maximumStep, margin, inset, swingDuration].every((v) => Math.abs(v) <= Number.MAX_VALUE) ||
      !representable(center) || !representable(velocity) || (spin && !representable(spin)) ||
      (pressure && !representable(pressure)) || !pattern.limbs.length ||
      pattern.limbs.some(({ phase }) => !(phase >= 0 && phase < 1)) ||
      supports.some((patch) => !representable(patch.position) || !patch.points.every(representable)) ||
      phases.size !== pattern.limbs.length || new Set(supports.map((patch) => patch.bone)).size !== supports.length ||
      supports.some(({ bone }) => !phases.has(bone)) || !Number.isInteger(pattern.minimumSupports) ||
      pattern.minimumSupports < 0 || pattern.minimumSupports > phases.size)
    return invalid("balance", "positive gravity and travel, nonnegative margins and distinct declared limbs");
  const height: number = center.y - floor;
  const omega: number = height > 0 ? Math.sqrt(gravity / height) : 0;
  const capturePoint: Vector = {
    x: center.x + (height > 0 ? velocity.x / omega : 0) + (spin?.x ?? 0), y: floor,
    z: center.z + (height > 0 ? velocity.z / omega : 0) + (spin?.z ?? 0),
  };
  if (!representable(capturePoint) || (height > 0 && !(omega > 0 && omega <= Number.MAX_VALUE)))
    return invalid("balance.capturePoint", "representable pendulum frequency and horizontal capture");
  const hull: ReturnType<typeof G.prepareConvexHull2D> = G.prepareConvexHull2D();
  const points: Vector[] = supports.flatMap((patch) => patch.points.map((p) => ({ ...p })));
  const polygon: Vector[] = hull(points);
  const outside: number = G.preparePointHullDistance(polygon)(capturePoint);
  const beyond: number = inset ? G.preparePointHullDistance(insetSupport(polygon, inset))(capturePoint) : outside;
  const result = (state: Balance.IResult["state"], step?: Balance.IResultStep):
    ReturnType<IAutoMovieCompilerInspection["balance"]> => ({
      success: true, value: { state, polygon, capturePoint, outside, beyond, ...(step ? { step } : {}) },
    });
  if (!(height > 0) || !polygon.length) return result("unrecoverable");
  if (!input.force && beyond <= margin) return result("supported");
  if (input.swing || input.pair || input.heading)
    return invalid("balance.step", "a single step without a prescribed swing profile or lateral restriction");
  if (swingDuration && !pressure)
    return invalid("balance.pressure", "a constant pressure point during the swing");
  const target: Vector = swingDuration && pressure
    ? { ...V.addScaled(pressure, V.subtract(capturePoint, pressure), Math.exp(omega * swingDuration)), y: floor }
    : capturePoint;
  if (!representable(target)) return invalid("balance.step", "a representable landing position");
  const grounded = supports.filter((patch) => patch.points.length);
  if (grounded.length <= pattern.minimumSupports) return result("unrecoverable");
  const direction: Vector = V.horizontal(V.subtract(target, center));
  const candidates = grounded.flatMap(({ bone, position }) => {
    const travel: number = V.horizontalDistance(position, target);
    if (unavailable.includes(bone) || travel > maximumStep) return [];
    const holds: boolean = !!pressure && G.preparePointHullDistance(insetSupport(
      hull(grounded.flatMap((p) => p.bone === bone ? [] : p.points)), inset,
    ))(pressure) === 0;
    return [{ bone, travel, holds, lead: V.dot(direction, position), phase: phases.get(bone)! }];
  });
  candidates.sort((a, b) => Number(b.holds) - Number(a.holds) ||
    Number(a.bone === input.recent) - Number(b.bone === input.recent) ||
    a.travel - b.travel || b.lead - a.lead || a.phase - b.phase);
  return candidates.length ? result("recovery", { bone: candidates[0]!.bone, target: { ...target } })
    : result("unrecoverable");
};
