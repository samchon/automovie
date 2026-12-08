import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionStack,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTrunk,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { placeHumanRoot } from "../body-placement/placeHumanRoot";
import { prepareReadHumanStance } from "../foot-support/prepareReadHumanStance";
import type { IHumanChangeKey } from "../prepared-tracks/IHumanChangeKey";
import { prepareHumanChange } from "../prepared-tracks/prepareHumanChange";
import { prepareHumanTrunkPoseBalanced } from "../trunk-pose/prepareHumanTrunkPoseBalanced";
import type { IInfluenceKeyTime } from "./IInfluenceKeyTime";
import { influenceKeyTimes } from "./influenceKeyTimes";
import { prepareHumanTrunkLedInfluence } from "./prepareHumanTrunkLedInfluence";

/**
 * Moves the hips back along the facing under a limb held out ahead (a kick's
 * leg, a load at arm's length) and forward again as it returns, by the least
 * shift that puts the centre of mass of the posture at `time` over the feet
 * where they bear.
 *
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
