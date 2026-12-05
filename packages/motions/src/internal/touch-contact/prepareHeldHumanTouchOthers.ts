import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPerformerReader,
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBones,
  AutoMovieHumanoidRegion,
} from "@automovie/interface";
import { prepareTouchPartnerRest } from "../partner-contact/prepareTouchPartnerRest";
import type { IHumanTouchPartnerPartition } from "./IHumanTouchPartnerPartition";
import { prepareHumanTouchHolding } from "./prepareHumanTouchHolding";
import { HELD as HUMAN_PERCEPTION_HELD } from "../law/human-perception/HELD";
import { REACTION as HUMAN_PERCEPTION_REACTION } from "../law/human-perception/REACTION";

/**
 * The partner's colliders a touch keeps its arm clear of, and the ones it
 * lays the hand on: the segments of the bone that carries the touched region
 * and of the bones jointed to it (`HumanPosture.IGoal.rests`), whose surfaces
 * a hand laid on the region meets, apart from the rest
 * (`HumanPosture.IGoal.clear`).
 * Parameter context: The action's context.
 * Parameter target: The partner and the region the hand is laid on.
 * Parameter clock: The touch's clock.
 * Returns: The colliders at a time since the action's start, `clear` and
 * `rests`: where the partner was a feedback delay before during the hold,
 * where the performer saw them a reaction time earlier otherwise.
 */
export function prepareHeldHumanTouchOthers(
  context: Pick<IAutoMovieMotionHumanActionContext, OthersContext>,
  target: IPerceivedTarget,
  clock: IAutoMovieMotionClock,
): (posture: IAutoMovieMotionHumanPosture, t: number) => IHumanTouchPartnerPartition {
  const partner: IAutoMovieMotionHumanPerformerReader = context.performer(
    target.subject,
  );
  const requested: readonly AutoMovieHumanoidBone[] =
    partner.body.colliders.bones;
  const resting = prepareTouchPartnerRest(
    partner.body,
    requested,
    target.region,
    context.body.measure.hand,
  );
  const partnerBones = partner.prepareBones(requested);
  const holding: (t: number) => boolean = prepareHumanTouchHolding(clock);
  return (_: IAutoMovieMotionHumanPosture, t: number): IHumanTouchPartnerPartition => {
    const bones: IAutoMovieResolvedBones = partnerBones(
      context.offset +
        t -
        (holding(t) ? HUMAN_PERCEPTION_HELD : HUMAN_PERCEPTION_REACTION),
    );
    return resting(bones)();
  };
}

/**
 * The record of `IPerceivedTarget`'s site.
 */
type IPerceivedTarget = { subject: string; region: AutoMovieHumanoidRegion };

/**
 * The alternatives of `OthersContext`'s site.
 */
type OthersContext = "performer" | "offset" | "body";
