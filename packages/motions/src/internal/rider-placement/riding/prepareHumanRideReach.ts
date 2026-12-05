import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";
import {
  type IHumanRideReachReach,
  HUMAN_RIDE_REACH_LAG,
  HUMAN_RIDE_REACH_REACH,
  HUMAN_RIDE_REACH_FIRST,
} from "./humanRideReach";
import { quantity as humanSkillQuantity } from "../../striking-timing/human-skill/quantity";
import { prepareJitter as humanSkillPrepareJitter } from "../../striking-timing/human-skill/prepareJitter";

/**
 * How a rider's hands reach the grips a ride names, within the ride's take:
 * both hands hold by `take` seconds at every skill, so a law that wraps the
 * ride and grips from the take on stays true, and skill and seed act inside
 * that window.
 *
 * Each hand reaches over its own minimum-jerk trajectory. Its movement time runs
 * from `REACH`'s novice share of the take to its elite share on the `speed`
 * axis, and a seeded draw varies it by the two-level timing law of
 * `HumanSkill.jitter` (Wing and Kristofferson 1973). The second hand sets off
 * `LAG` of the take after the first, from the novice's share to none on the
 * `sequencing` axis: a novice takes one grip and then the other, a skilled
 * rider takes both at once. The `FIRST` hand leads, and a hand that reaches
 * alone sets off at once. A trajectory drawn past the take ends at the take, so the
 * window holds. The trunk leans only as far as the reaching hand furthest
 * behind, so a hand still at rest is not carried into the thigh it lies on.
 * Parameter context: The ride's skill and draw streams.
 * Parameter take: Seconds by which both hands hold.
 * Parameter sides: The hands that reach for a grip.
 * Returns: Each hand's progress and the lean's.
 */
export function prepareHumanRideReach(
  context: Pick<IAutoMovieMotionHumanActionContext, OfContext>,
  take: number,
  sides: readonly AutoMovieHumanSide[],
): IHumanRideReachReach {
  const lag: number =
    take *
    humanSkillQuantity(
      context.skill,
      "sequencing",
      HUMAN_RIDE_REACH_LAG[0],
      HUMAN_RIDE_REACH_LAG[1],
    );
  const reach: number =
    take *
    humanSkillQuantity(
      context.skill,
      "speed",
      HUMAN_RIDE_REACH_REACH[0],
      HUMAN_RIDE_REACH_REACH[1],
    );
  const jitter: ReturnType<typeof humanSkillPrepareJitter> =
    humanSkillPrepareJitter(context.skill);
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function trajectory(side: AutoMovieHumanSide): ITrajectory {
    const start: number =
      side === HUMAN_RIDE_REACH_FIRST || sides.length < 2 ? 0 : lag;
    return {
      start,
      span: Math.min(
        take - start,
        jitter(context.random(`reach/${side}`), reach),
      ),
    };
  }
  function prepareRatio({ start, span }: ITrajectory): (t: number) => number {
    return (t: number): number =>
      share(Math.min(1, Math.max(0, (t - start) / span)));
  }
  const left: (t: number) => number = prepareRatio(trajectory("left"));
  const right: (t: number) => number = prepareRatio(trajectory("right"));
  const reaching: readonly ((t: number) => number)[] = sides.map(
    (side: AutoMovieHumanSide): ((t: number) => number) =>
      side === "left" ? left : right,
  );
  return {
    ratio: (side: AutoMovieHumanSide): ((t: number) => number) =>
      side === "left" ? left : right,
    lean: (t: number): number =>
      Math.min(
        1,
        ...reaching.map((ratio: (t: number) => number): number => ratio(t)),
      ),
  };
}

/**
 * One hand's trajectory: when it sets off and how long it takes, seconds.
 */
interface ITrajectory {
  /**
   * Seconds into the ride the hand sets off.
   */
  start: number;

  /**
   * The length of the hand's trajectory to its grip, seconds.
   */
  span: number;
}

/**
 * The alternatives of `OfContext`'s site.
 */
type OfContext = "skill" | "random";
