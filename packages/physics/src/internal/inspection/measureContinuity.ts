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
        violations.push(placementError(path, null, "a present, finite and invertible transform"));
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
      if (input.maxDistance !== undefined && distance > input.maxDistance)
        violations.push(placementError(path + ".distance", distance, "at most " + input.maxDistance,
          distance - input.maxDistance));
      if (input.maxAngle !== undefined && angle > input.maxAngle)
        violations.push(placementError(path + ".angle", angle, "at most " + input.maxAngle,
          angle - input.maxAngle));
      return {
        success: true,
        value: { type: "checked", violations, motion: { distance, angle } },
      };
    }
  }
  return { success: true, value: { type: "checked", violations } };
}

function valid(frame: IAutoMovieTransform): boolean {
  const { rotation: q, translation: p, scale: s } = frame;
  return [q.x, q.y, q.z, q.w, p.x, p.y, p.z, s.x, s.y, s.z].every(Number.isFinite) &&
    AutoMovieGeometryMath.hypot(q.x, q.y, q.z, q.w) > 0 && s.x !== 0 && s.y !== 0 && s.z !== 0;
}
