import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { HumanSkill } from "../../skill/internal/HumanSkill";

/*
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
): humanRideReach.IReach {
  const lag: number =
    take *
    HumanSkill.quantity(
      context.skill,
      "sequencing",
      humanRideReach.LAG[0],
      humanRideReach.LAG[1],
    );
  const reach: number =
    take *
    HumanSkill.quantity(
      context.skill,
      "speed",
      humanRideReach.REACH[0],
      humanRideReach.REACH[1],
    );
  const jitter: ReturnType<typeof HumanSkill.prepareJitter> =
    HumanSkill.prepareJitter(context.skill);
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function trajectory(side: AutoMovieHumanSide): ITrajectory {
    const start: number =
      side === humanRideReach.FIRST || sides.length < 2 ? 0 : lag;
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

/*
 * The ride's hand reach.
 */
export namespace humanRideReach {
  /*
   * A hand's movement time as a share of the take, novice and elite
   * (provisional: no study of reaching for a vehicle's grips was located; the
   * novice's 0.39 s and the elite's 0.33 s at the 0.6 s take bracket a
   * seated reach of the arm's length, and the elite's is the shorter, as
   * movement time falls with practice).
   */
  export const REACH: readonly [novice: number, elite: number] = [0.65, 0.55];

  /*
   * How long the second hand waits after the first as a share of the take,
   * novice and elite (provisional: a novice's grips are taken one after the
   * other, a skilled rider's together, as skill turns sequential sub-movements
   * into one coordinated movement, Fitts and Posner 1967).
   */
  export const LAG: readonly [novice: number, elite: number] = [0.25, 0];

  /*
   * The hand that sets off first (provisional: no study of which grip a rider
   * takes first was located; a seated rider's right hand can rest across the
   * left, and the left hand's straight trajectory clears it where the right
   * hand's crosses the left thumb).
   */
  export const FIRST: AutoMovieHumanSide = "left";

  /*
   * Each hand's progress and the trunk's.
   */
  export interface IReach {
    /*
     * A hand's progress to its grip.
     * Parameter side: The hand.
     * Returns: The reader of 0 at its free place to 1 holding, from seconds
     * into the ride.
     */
    ratio(side: AutoMovieHumanSide): (t: number) => number;

    /*
     * The trunk's progress to the lean that brings the grips in reach: as far
     * as the reaching hand furthest behind has come.
     * Parameter t: Seconds into the ride.
     * Returns: 0 seated as entered to 1 fully leant.
     */
    lean(t: number): number;
  }
}

/*
 * One hand's trajectory: when it sets off and how long it takes, seconds.
 */
interface ITrajectory {
  /*
   * Seconds into the ride the hand sets off.
   */
  start: number;

  /*
   * The length of the hand's trajectory to its grip, seconds.
   */
  span: number;
}

/*
 * The alternatives of `OfContext`'s site.
 */
type OfContext = "skill" | "random";
