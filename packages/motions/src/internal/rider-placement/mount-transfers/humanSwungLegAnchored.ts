import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import type { IHumanSwungLegJoints } from "./IHumanSwungLegJoints";
import type { IHumanSwungLegKeys } from "./IHumanSwungLegKeys";
import type { IHumanSwungLegLegField } from "./IHumanSwungLegLegField";
import type { IHumanSwungLegSwing } from "./IHumanSwungLegSwing";
import { humanSwungLegAngles } from "./humanSwungLegAngles";
import { prepareHumanSwungLegLegField } from "./prepareHumanSwungLegLegField";

/**
 * Prepare the three joint keys of a swing chosen by the law. Its release and
 * landing keep the support trajectory's fitted poses. Only the airborne middle
 * fits the world goal independently, where there is no support to continue.
 * Parameter body: The performer.
 * Parameter side: The swinging leg.
 * Parameter span: The exact release and landing, action seconds.
 * Parameter supported: The law's prepared world goals at the two contacts.
 * Parameter middle: The law's airborne midpoint goal on the same clock.
 * Returns: The keys of the swing read by `at`.
 */
export function humanSwungLegAnchored(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  [start, end]: IHumanSwungLegSwing,
  supported: (t: number) => IAutoMovieMotionHumanPosture,
  middle: IAutoMovieMotionHumanPosture,
): IHumanSwungLegKeys {
  const field: IHumanSwungLegLegField = prepareHumanSwungLegLegField(side);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const fitted = (
    posture: IAutoMovieMotionHumanPosture,
  ): IHumanSwungLegJoints =>
    humanSwungLegAngles(
      side,
      resolve({
        ...posture,
        limbs: field.only(posture.limbs),
      }).pose,
    );
  return {
    start,
    end,
    from: fitted(supported(start)),
    apex: fitted(middle),
    to: fitted(supported(end)),
  };
}
