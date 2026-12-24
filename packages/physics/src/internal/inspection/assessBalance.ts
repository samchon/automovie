import {
  AutoMovieGeometryMath as G,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalBalance as Balance,
  IAutoMovieCompilerInspection,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { evaluateSupportMargin } from "../center-of-mass/evaluateSupportMargin";
import { resolveCapturePoint } from "../center-of-mass/resolveCapturePoint";
import { insetSupport } from "./insetSupport";
import { placementError } from "./placementError";

// IHMC 4d2cfcc capturePoint/CapturePointTools.java:46-50,248-255
// and CapturePointToolsTest.java:23-48,116-173. Project onto world XZ.
export const assessBalance: IAutoMovieCompilerInspection["balance"] = (
  input,
) => {
  const { center, velocity, gravity, floor, supports, pattern, maximumStep, margin, unavailable,
    spin, pressure, inset = 0, swingDuration = 0 } = input;
  const invalid = (
    path: string,
    expected: string,
  ): ReturnType<IAutoMovieCompilerInspection["balance"]> =>
    ({
      success: false,
      value: null,
      errors: [placementError(path, null, expected)],
    });
  const phases: Map<string, number> = new Map(
    pattern.limbs.map(({ bone, phase }) => [bone, phase]),
  );
  if (gravity <= 0 || maximumStep <= 0 || margin < 0 || inset < 0 || swingDuration < 0 ||
      !pattern.limbs.length ||
      pattern.limbs.some(({ phase }) => phase < 0 || phase >= 1) ||
      phases.size !== pattern.limbs.length || new Set(supports.map((patch) => patch.bone)).size !== supports.length ||
      supports.some(({ bone }) => !phases.has(bone)) || !Number.isInteger(pattern.minimumSupports) ||
      pattern.minimumSupports < 0 || pattern.minimumSupports > phases.size)
    return invalid("balance", "positive gravity and travel, nonnegative margins and distinct declared limbs");
  const height: number = center.y - floor;
  let omega: number = 0;
  let capturePoint: Vector = {
    x: center.x + (spin?.x ?? 0),
    y: floor,
    z: center.z + (spin?.z ?? 0),
  };
  if (height > 0) {
    const resolved = resolveCapturePoint({ center, velocity, floor, gravity });
    if (!resolved.success)
      return invalid("balance.capturePoint", "representable pendulum frequency and horizontal capture");
    omega = resolved.value.frequency;
    capturePoint = {
      x: resolved.value.capturePoint.x + (spin?.x ?? 0),
      y: floor,
      z: resolved.value.capturePoint.z + (spin?.z ?? 0),
    };
  }
  // Adding velocity/spin offsets to capturePoint can overflow binary64.
  if (overflowsVector(capturePoint))
    return invalid("balance.capturePoint", "representable pendulum frequency and horizontal capture");
  const points: Vector[] = supports.flatMap((patch) =>
    patch.points.map((p) => ({ ...p })),
  );
  const evaluation = evaluateSupportMargin(capturePoint, points, margin);
  const polygon: Vector[] = [...evaluation.hull];
  const outside: number = evaluation.margin >= 0 ? 0 : -evaluation.margin;
  const insetEval = inset
    ? evaluateSupportMargin(capturePoint, insetSupport(polygon, inset), margin)
    : evaluation;
  const beyond: number = insetEval.margin >= 0 ? 0 : -insetEval.margin;
  const result = (state: Balance.IResult["state"], step?: Balance.IResultStep):
    ReturnType<IAutoMovieCompilerInspection["balance"]> => ({
      success: true,
      value: {
        state,
        polygon,
        capturePoint,
        outside,
        beyond,
        ...(step ? { step } : {}),
      },
    });
  if (height <= 0 || !polygon.length) return result("unrecoverable");
  if (!input.force && beyond <= margin) return result("supported");
  if (input.swing || input.pair || input.heading)
    return invalid("balance.step", "a single step without a prescribed swing profile or lateral restriction");
  if (swingDuration && !pressure)
    return invalid("balance.pressure", "a constant pressure point during the swing");
  const target: Vector = swingDuration && pressure
    ? {
        ...V.addScaled(pressure, V.subtract(capturePoint, pressure), Math.exp(omega * swingDuration)),
        y: floor,
      }
    : capturePoint;
  // Exponential capture-point divergence over swingDuration can overflow binary64.
  if (overflowsVector(target))
    return invalid("balance.step", "a representable landing position");
  const grounded = supports.filter((patch) => patch.points.length);
  if (grounded.length <= pattern.minimumSupports)
    return result("unrecoverable");
  const direction: Vector = V.horizontal(V.subtract(target, center));
  const hull: ReturnType<typeof G.prepareConvexHull2D> = G.prepareConvexHull2D();
  const candidates = grounded.flatMap(({ bone, position }) => {
    const travel: number = V.horizontalDistance(position, target);
    if (unavailable.includes(bone) || travel > maximumStep) return [];
    const remaining = grounded.flatMap((p) => p.bone === bone ? [] : p.points);
    const support = inset ? insetSupport(hull(remaining), inset) : remaining;
    const holds: boolean = !!pressure && evaluateSupportMargin(pressure, support, 0).status === "supported";
    return [
      {
        bone,
        travel,
        holds,
        lead: V.dot(direction, position),
        phase: phases.get(bone)!,
      },
    ];
  });
  candidates.sort((a, b) => Number(b.holds) - Number(a.holds) ||
    Number(a.bone === input.recent) - Number(b.bone === input.recent) ||
    a.travel - b.travel || b.lead - a.lead || a.phase - b.phase);
  return candidates.length
    ? result("recovery", { bone: candidates[0]!.bone, target: { ...target } })
    : result("unrecoverable");
};

function overflowsVector(v: Vector): boolean {
  return G.overflowsBinary64(v.x) ||
    G.overflowsBinary64(v.y) ||
    G.overflowsBinary64(v.z);
}
