import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionInfluence,
} from "@automovie/interface";
import { prepareReadHumanStance } from "../../authoring/internal/prepareReadHumanStance";
import { AutoMovieEngineMotionStack } from "@automovie/engine";
import { prepareHumanChange } from "../prepared-tracks/prepareHumanChange";
import { influenceKeyTimes } from "../../authoring/internal/influenceKeyTimes";
import type { IInfluenceKeyTime } from "../../authoring/internal/IInfluenceKeyTime";
import type { IHumanChangeKey } from "../prepared-tracks/IHumanChangeKey";
import type { IAuthoredHumanTrunkLean } from "./IAuthoredHumanTrunkLean";
import type { IAuthoredHumanTrunkDirection } from "./IAuthoredHumanTrunkDirection";
import { prepareAuthoredHumanTrunkDirection } from "./prepareAuthoredHumanTrunkDirection";
import { admitHumanTrunkLean } from "./admitHumanTrunkLean";
import { prepareHumanTrunkLeanedPose } from "./prepareHumanTrunkLeanedPose";
import { prepareHumanTrunkAnkleMidpoint } from "./prepareHumanTrunkAnkleMidpoint";

/**
 * A stated lean's primitive: the direction and angle shared as the share says,
 * then the hips' travel and the root lowered onto the planted legs.
 */
export function prepareHumanTrunkStatedLean(
  context: IAutoMovieMotionHumanActionContext,
  props: IAuthoredHumanTrunkLean,
): IAutoMovieMotionHumanPreparedTrack[] {
  const influence: IAutoMovieMotionInfluence = props.influence;
  const stance: (t: number) => IAutoMovieMotionHumanPosture =
    prepareReadHumanStance(context);
  const opening: IAutoMovieMotionHumanPosture = stance(influence.start);
  const direction: IAuthoredHumanTrunkDirection = prepareAuthoredHumanTrunkDirection(
    context,
    props.toward.type === "target" ? props.toward : undefined,
    opening,
    influence.start,
    props.toward.type === "heading" ? props.toward.azimuth : 0,
  );
  admitHumanTrunkLean(
    context.body,
    opening,
    props,
    direction.azimuth(opening, influence.start),
  );
  // A tip about the ankles turns about the feet where the posture at the
  // window's opening plants them, so a lean after a step tips about the feet
  // that step left.
  const leaned: (
    posture: IAutoMovieMotionHumanPosture,
    azimuth: number,
    weight: number,
  ) => IAutoMovieMotionHumanPosture = prepareHumanTrunkLeanedPose(
    context,
    props,
    prepareHumanTrunkAnkleMidpoint(context)(opening),
  );
  const weight: (t: number) => number =
    AutoMovieEngineMotionStack.prepareWeight(influence);
  return prepareHumanChange(
    context,
    influenceKeyTimes(influence, direction.live).map(
      (key: IInfluenceKeyTime): IHumanChangeKey => {
        const beneath: IAutoMovieMotionHumanPosture = stance(key.time);
        return {
          ...key,
          beneath,
          changed: leaned(
            beneath,
            (direction.azimuth(beneath, key.time) * Math.PI) / 180,
            weight(key.time),
          ),
        };
      },
    ),
    influence.start,
    influence.end,
  );
}
