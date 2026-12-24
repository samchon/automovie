import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMoviePlacedContact as Contact,
  IAutoMovieConstraintError,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placementError } from "./placementError";

export function measureContact(input: Contact.IProps): Contact.IResult {
  const { path } = input;
  if (!input.sample) return { success: false, value: { type: "unsupported" },
    errors: [placementError(path, null, "an observed contact")] };
  const violations: IAutoMovieConstraintError[] = [];
  function check(name: string, value: number, limit: number): void {
    if (value > limit) violations.push(placementError(path + "." + name, value,
      "at most " + limit, value - limit));
  }
  function invalid(): Contact.IResult {
    return {
      success: false,
      value: { type: "invalid" },
      errors: [
        placementError(
          path,
          null,
          "finite measurements and nonnegative contact limits",
        ),
      ],
    };
  }
  if (input.kind === "support") {
    const { point, frame, anchor } = input.sample;
    const local: IAutoMovieVector3 = Rigid.prepareLocalPoint(frame)(point);
    const gap: number = local.y - anchor.y;
    const slip: number = Math.hypot(local.x - anchor.x, local.z - anchor.z);
    if (Math3.overflowsBinary64(gap) || Math3.overflowsBinary64(slip) ||
        input.maxGap < 0 || input.maxSlip < 0) return invalid();
    check("gap", Math.abs(gap), input.maxGap);
    check("slip", slip, input.maxSlip);
    return {
      success: true,
      value: { type: "measured", kind: "support", gap, slip, local, violations },
    };
  }
  const { hand, prop, expected } = input.sample;
  const actual: IAutoMovieRigidTransform = Rigid.prepareRelative(hand)(prop);
  const distance: number = V.distance(actual.position, expected.position);
  const angle: number = Q.angleAfterNormalize(
    actual.rotation,
    expected.rotation,
  );
  if (Math3.overflowsBinary64(distance) || Math3.overflowsBinary64(angle) ||
      input.maxDistance < 0 || input.maxAngle < 0 || input.maxAngle > Math.PI) return invalid();
  check("distance", distance, input.maxDistance);
  check("angle", angle, input.maxAngle);
  return {
    success: true,
    value: { type: "measured", kind: "grip", distance, angle, violations },
  };
}
