import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanVariationDrawDisc } from "../../compose/internal/humanVariationDrawDisc";
import { HumanSkill } from "../../skill/internal/HumanSkill";

/*
 * How an aided walk spends one station's authored duration on its feet, by the
 * walker's skill and the take's seed. The station's duration and the aid's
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
 * The skill fixes the settle's share and the timing law; the station fixes
 * the draw and the seconds.
 * Parameter context: The walk's skill and draw streams.
 * Parameter walker: Whether the aid is a walker, which advances on both feet.
 * Returns: The reader of the station's stance, lead step and trailing step
 * duration, from the station's place in the route and its authored duration.
 */
export function prepareHumanAidWalkSteps(
  context: Pick<IAutoMovieMotionHumanActionContext, OfContext>,
  walker: boolean,
): (index: number, duration: number) => humanAidWalkSteps.ISteps {
  if (walker)
    return (
      _index: number,
      duration: number,
    ): humanAidWalkSteps.ISteps => ({
      settle: duration / 3,
      lead: duration / 3,
      trail: duration / 3,
    });
  const share: number = HumanSkill.quantity(
    context.skill,
    "sequencing",
    humanAidWalkSteps.SETTLE[0],
    humanAidWalkSteps.SETTLE[1],
  );
  const jitter: ReturnType<typeof HumanSkill.prepareJitter> =
    HumanSkill.prepareJitter(context.skill);
  return (index: number, duration: number): humanAidWalkSteps.ISteps => {
    const settle: number = duration * share;
    const half: number = (duration - settle) / 2;
    const lead: number = Math.min(
      1.5 * half,
      Math.max(0.5 * half, jitter(context.random(`step${index}`), half)),
    );
    return { settle, lead, trail: 2 * half - lead };
  };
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
   * One station's durations on the feet.
   */
  export interface ISteps {
    /*
     * Duration on both feet as the station opens: a walker frame's first
     * third, and none for a skilled cane or crutch user.
     */
    settle: number;

    /*
     * Duration of the lead step.
     */
    lead: number;

    /*
     * Duration of the trailing step.
     */
    trail: number;
  }

  /*
   * Where a stepping foot lands: its authored mark moved by endpoint scatter,
   * `HumanSkill.scatter` of the step's distance over its swing (Schmidt et al.
   * 1979), drawn on a disc of `HUMAN_VARIATION_DRAW_TRUNCATE`
   * spreads on the floor.
   * The skill fixes the scatter's impulse; the step fixes the draw, the marks
   * and the duration.
   * Parameter context: The walk's skill and draw streams.
   * Returns: The reader of the mark the foot lands on, world metres, from the
   * station's place in the route, the stepping foot, where the foot stood and
   * the authored mark, world metres, and the step's duration; its swing is
   * two thirds of it.
   */
  export function prepareLand(
    context: Pick<IAutoMovieMotionHumanActionContext, OfContext>,
  ): (
    index: number,
    side: AutoMovieHumanSide,
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    duration: number,
  ) => IAutoMovieVector3 {
    const scatter: ReturnType<typeof HumanSkill.prepareScatter> =
      HumanSkill.prepareScatter(context.skill);
    return (
      index: number,
      side: AutoMovieHumanSide,
      from: IAutoMovieVector3,
      to: IAutoMovieVector3,
      duration: number,
    ): IAutoMovieVector3 => {
      const spread: number = scatter(
        Math.hypot(to.x - from.x, to.z - from.z),
        (2 * duration) / 3,
      );
      const [x, z]: [number, number] = humanVariationDrawDisc({
        random: context.random(`land${index}/${side}`),
        index: 0,
      });
      return AutoMovieEngineVector3.add(to, {
        x: spread * x,
        y: 0,
        z: spread * z,
      });
    };
  }
}

/*
 * The alternatives of `OfContext`'s site.
 */
type OfContext = "skill" | "random";
