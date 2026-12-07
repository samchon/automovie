import { AutoMovieEngineRomTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import type { OptionalAngle } from "./prepareFixedSeatFootSwing-operations/OptionalAngle";
import type { PostureAtAngle } from "./prepareFixedSeatFootSwing-operations/PostureAtAngle";
import { prepareFixedSeatGrounded } from "./prepareFixedSeatGrounded";

/**
 * Prepare a tilt between neutral and the request with both original floor
 * contacts. The caller fixes the bearing before asking for the range. Angular
 * resolution is the rig's own; each trial solves only the two legs, and checks
 * the actual ankle and the sole point carried by the actual foot rotation. The
 * body fixes the feet's reader and the leg's length.
 */
export function prepareFixedSeatFootSwing(
  body: IAutoMovieMotionHumanBody,
): (at: PostureAtAngle, requested: number) => OptionalAngle {
  const grounded: ReturnType<typeof prepareFixedSeatGrounded> =
    prepareFixedSeatGrounded(body);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (at: PostureAtAngle, requested: number): OptionalAngle => {
    const neutral: IAutoMovieMotionHumanPosture = at(0);
    for (const goal of [neutral.limbs.leftLeg, neutral.limbs.rightLeg]) {
      if (
        !goal?.planted ||
        goal.on !== undefined ||
        !goal.contact ||
        !goal.rotation
      )
        return undefined;
    }
    function supported(degrees: number): boolean {
      const posture: IAutoMovieMotionHumanPosture = at(degrees);
      const legs: IAutoMovieMotionHumanPosture = {
        ...posture,
        limbs: {
          leftLeg: posture.limbs.leftLeg,
          rightLeg: posture.limbs.rightLeg,
        },
      };
      return grounded(legs.limbs, resolve(legs).pose);
    }
    if (!supported(0)) return undefined;
    if (supported(requested)) return requested;
    let near: number = 0;
    let far: number = requested;
    while (Math.abs(far - near) > AutoMovieEngineRomTolerance) {
      const trial: number = (near + far) / 2;
      if (supported(trial)) near = trial;
      else far = trial;
    }
    return near;
  };
}
