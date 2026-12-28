import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMoviePlacedContinuity as Continuity,
  IAutoMovieConstraintError,
  IAutoMovieTransform,
} from "@automovie/interface";

import { placementError } from "./placementError";

export function measureContinuity(
  input: Continuity.IProps,
): Continuity.IResult {
  const { path } = input;
  const violations: IAutoMovieConstraintError[] = [];
  function unsupported(): Continuity.IResult {
    return {
      success: false,
      value: { type: "unsupported" },
      errors: [placementError(path, null, "an observable continuity relation")],
    };
  }
  switch (input.kind) {
    case "custody":
      if (input.holder === undefined) return unsupported();
      if (!input.allowed.includes(input.holder))
        violations.push(placementError(path, input.holder, "an allowed holder"));
      break;
    case "transform":
      if (!input.observation) return unsupported();
      if (
        input.observation.kind === "missing" ||
        !valid(input.observation.transform)
      )
        violations.push(placementError(path, null, "a present and invertible transform"));
      break;
    case "step": {
      if (input.boundary === "cut" || input.boundary === "discontinuity")
        return { success: true, value: { type: "excluded" } };
      if (input.boundary === "unavailable" || !input.before || !input.after ||
          !valid(input.before.transform) || !valid(input.after.transform)) return unsupported();
      const a: IAutoMovieTransform = input.before.transform;
      const b: IAutoMovieTransform = input.after.transform;
      const distance: number = V.distance(a.translation, b.translation);
      const angle: number = Q.angleAfterNormalize(a.rotation, b.rotation);
      if (input.maxDistance !== undefined) {
        const withinDistance: boolean =
          distance >= 0 && distance < Infinity && distance <= input.maxDistance;
        if (!withinDistance)
          violations.push(
            placementError(
              path + ".distance",
              distance,
              "at most " + input.maxDistance,
              distance - input.maxDistance,
            ),
          );
      }
      if (input.maxAngle !== undefined) {
        const withinAngle: boolean =
          angle >= 0 && angle < Infinity && angle <= input.maxAngle;
        if (!withinAngle)
          violations.push(
            placementError(
              path + ".angle",
              angle,
              "at most " + input.maxAngle,
              angle - input.maxAngle,
            ),
          );
      }
      return {
        success: true,
        value: { type: "checked", violations, motion: { distance, angle } },
      };
    }
  }
  return { success: true, value: { type: "checked", violations } };
}

/** Whether a transform has finite placement, finite attitude and finite non-zero axis scales. */
function valid({ translation: t, rotation: q, scale: s }: IAutoMovieTransform): boolean {
  const qNorm: number = AutoMovieGeometryMath.hypot(q.x, q.y, q.z, q.w);
  return (
    Math.abs(t.x) < Infinity &&
    Math.abs(t.y) < Infinity &&
    Math.abs(t.z) < Infinity &&
    Math.abs(q.x) < Infinity &&
    Math.abs(q.y) < Infinity &&
    Math.abs(q.z) < Infinity &&
    Math.abs(q.w) < Infinity &&
    qNorm > 0 &&
    qNorm < Infinity &&
    Math.abs(s.x) > 0 &&
    Math.abs(s.x) < Infinity &&
    Math.abs(s.y) > 0 &&
    Math.abs(s.y) < Infinity &&
    Math.abs(s.z) > 0 &&
    Math.abs(s.z) < Infinity
  );
}
