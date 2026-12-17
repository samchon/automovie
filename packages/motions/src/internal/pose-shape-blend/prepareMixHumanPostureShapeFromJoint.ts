import type { PrepareMixHumanPostureShapeFromAngles as Angles } from "./PrepareMixHumanPostureShapeFromAngles";
import { prepareMixHumanPostureShapeFromLerp as lerp } from "./prepareMixHumanPostureShapeFromLerp";

export function prepareMixHumanPostureShapeFromJoint(
  a: Angles,
  b: Angles,
  weight: number,
): Angles {
  return [
    lerp(a[0], b[0], weight),
    lerp(a[1], b[1], weight),
    lerp(a[2], b[2], weight),
  ];
}
