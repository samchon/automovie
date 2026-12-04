import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTrunk,
} from "@automovie/interface";
import { prepareReadHumanStance } from "../../authoring/internal/prepareReadHumanStance";
import { prepareHumanTrunkPoseBalanced } from "../trunk-pose/prepareHumanTrunkPoseBalanced";
import { AutoMovieEngineFilmTolerance, AutoMovieEngineMotionStack } from "@automovie/engine";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanChange } from "../prepared-tracks/prepareHumanChange";
import { influenceKeyTimes } from "../../authoring/internal/influenceKeyTimes";
import type { IInfluenceKeyTime } from "../../authoring/internal/IInfluenceKeyTime";
import type { IHumanChangeKey } from "../prepared-tracks/IHumanChangeKey";
import { placeHumanRoot } from "../../compose/internal/placeHumanRoot";
import { prepareHumanTrunkLedInfluence } from "./prepareHumanTrunkLedInfluence";

/**
 * Moves the hips back along the facing under a limb held out ahead (a kick's
 * leg, a load at arm's length) and forward again as it returns, by the least
 * shift that puts the centre of mass of the posture at `time` over the feet
 * where they bear.
 *
 * Use it when a limb held out ahead would tip a standing body: a kick, a load
 * at arm's length, a long reach. For a lean the law states use `lean`; for a
 * general centre-of-mass hold over the feet use
 * `AutoMovieMotionHumanBalance.keep`. Skill reaches it only through
 * `prepares`, the anticipatory lead before the limb moves.
 *
 * The shift is solved once on the posture beneath at `time`, including a
 * limb held out by another part. The influence weighs the additive root
 * shift, and the supporting legs close again on the stance's ankles. A
 * shift within film refinement leaves the stance alone. It reports no
 * defaults and names no events.
 *
 * @param context The occurrence's context.
 * @param props The phases, the window and the instant of fullest extension.
 * @returns The part.
 * @throws {AutoMovieMotionHumanRefusal} `base` on `balance` when no place of
 *   the hips the search reaches brings the centre of mass inside the feet
 *   (fix: pitch the trunk less, hold the limbs nearer, or give the body a
 *   support or a step).
 */
export function prepareAuthoredHumanTrunkCounterbalance<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanTrunk.ICounterbalance<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { influence, variations } = prepareHumanTrunkLedInfluence(
    context,
    props,
    props.phases.influence(props),
  );
  const time: number = props.phases.time(props.time);
  const stance: (t: number) => IAutoMovieMotionHumanPosture =
    prepareReadHumanStance(context);
  const back: number = prepareHumanTrunkPoseBalanced(context.body)(
    stance(time),
  );
  if (
    Math.abs(back * influence.peak) <= AutoMovieEngineFilmTolerance.REFINEMENT
  )
    return prepareHumanPart({ variations });
  const weighted: (t: number) => number =
    AutoMovieEngineMotionStack.prepareWeight(influence);
  return prepareHumanPart({
    tracks: prepareHumanChange(
      context,
      influenceKeyTimes(influence, false).map(
        (key: IInfluenceKeyTime): IHumanChangeKey => {
          const beneath: IAutoMovieMotionHumanPosture = stance(key.time);
          return {
            ...key,
            beneath,
            changed: placeHumanRoot(beneath, {
              point: {
                x: 0,
                y: 0,
                z: -back * weighted(key.time),
              },
              yaw: 0,
            }),
          };
        },
      ),
      influence.start,
      influence.end,
    ),
    variations,
  });
}
