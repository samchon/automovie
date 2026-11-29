import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanVariationDraw } from "../../compose/internal/AutoMovieMotionHumanVariationDraw";
import { HumanSkill } from "../../skill/internal/HumanSkill";

/*
 * How an aided walk spends one station's authored seconds on its feet, by the
 * walker's skill and the take's seed. The station's seconds and the aid's
 * advance are the author's (`HumanAidWalk.track` stages the aid from them
 * alone), so skill and seed act only inside the station.
 *
 * A walker's station is three equal thirds at every skill: the frame
 * advances on both feet, so the aid already leads the steps, and each step's
 * third is the least over which the support planner's stepping shin keeps a
 * path without an out-and-back spike (the `reversal` verdict), so no time is
 * taken from it. A cane or crutch station opens on both feet for `SETTLE` of
 * it, a share that falls from the novice's to none on the `sequencing` axis: a
 * skilled user swings the aid with the opposite step (a two-point pattern), a
 * novice lets the aid lead and steadies on it before the step leaves the
 * floor. The two steps share the rest: the lead step's time is drawn by the
 * two-level timing law of `HumanSkill.jitter` (Wing and Kristofferson 1973)
 * about half of it, bounded to half again either way, and the trailing step
 * takes what remains.
 * Parameter context: The walk's skill and draw streams.
 * Parameter walker: Whether the aid is a walker, which advances on both feet.
 * Parameter index: The station's place in the route.
 * Parameter seconds: The station's authored seconds.
 * Returns: The station's stance, lead step and trailing step seconds.
 */
export function humanAidWalkSteps(
  context: Pick<IAutoMovieMotionHumanActionContext, OfContext>,
  walker: boolean,
  index: number,
  seconds: number,
): humanAidWalkSteps.ISteps {
  if (walker)
    return { settle: seconds / 3, lead: seconds / 3, trail: seconds / 3 };
  const settle: number =
    seconds *
    HumanSkill.quantity(
      context.skill,
      "sequencing",
      humanAidWalkSteps.SETTLE[0],
      humanAidWalkSteps.SETTLE[1],
    );
  const half: number = (seconds - settle) / 2;
  const lead: number = Math.min(
    1.5 * half,
    Math.max(
      0.5 * half,
      HumanSkill.jitter(context.skill, context.random(`step${index}`), half),
    ),
  );
  return { settle, lead, trail: 2 * half - lead };
}

/*
 * The aided walk's steps.
 */
export namespace humanAidWalkSteps {
  /*
   * The share of a cane or crutch station's time that its user stands on
   * both feet before stepping, novice and elite (provisional: no study
   * measuring it was located; a novice moves the aid and then the
   * opposite foot, a skilled walker both at once, as skill turns sequential
   * sub-movements into one coordinated movement, Fitts and Posner 1967).
   */
  export const SETTLE: readonly [novice: number, elite: number] = [0.15, 0];

  /*
   * One station's seconds on the feet.
   */
  export interface ISteps {
    /*
     * Seconds on both feet as the station opens: a walker frame's first
     * third, and none for a skilled cane or crutch user.
     */
    settle: number;

    /*
     * Seconds of the lead step.
     */
    lead: number;

    /*
     * Seconds of the trailing step.
     */
    trail: number;
  }

  /*
   * Where a stepping foot lands: its authored mark moved by endpoint scatter,
   * `HumanSkill.scatter` of the step's distance over its swing (Schmidt et al.
   * 1979), drawn on a disc of `AutoMovieMotionHumanVariationDraw.TRUNCATE`
   * spreads on the floor.
   * Parameter context: The walk's skill and draw streams.
   * Parameter index: The station's place in the route.
   * Parameter side: The stepping foot.
   * Parameter from: Where the foot stood, world metres.
   * Parameter to: The authored mark, world metres.
   * Parameter seconds: The step's seconds; its swing is two thirds of it.
   * Returns: The mark the foot lands on, world metres.
   */
  export function land(
    context: Pick<IAutoMovieMotionHumanActionContext, OfContext>,
    index: number,
    side: AutoMovieHumanSide,
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    seconds: number,
  ): IAutoMovieVector3 {
    const spread: number = HumanSkill.scatter(
      context.skill,
      Math.hypot(to.x - from.x, to.z - from.z),
      (2 * seconds) / 3,
    );
    const [x, z]: [number, number] = AutoMovieMotionHumanVariationDraw.disc({
      random: context.random(`land${index}/${side}`),
      index: 0,
    });
    return AutoMovieEngineVector3.add(to, {
      x: spread * x,
      y: 0,
      z: spread * z,
    });
  }
}

/*
 * The alternatives of `OfContext`'s site.
 */
type OfContext = "skill" | "random";
