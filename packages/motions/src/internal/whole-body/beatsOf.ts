import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { beat } from "./beat";
import type { floorWays } from "./floorWays";
import { standsOn } from "./standsOn";

/**
 * The beats of a course through positions of a body.
 *
 * @param first Beat from which the first position sets out.
 */
export function beatsOf(who: standsOn.IStanding, positions: readonly beatsOf.IPosition[], first: string = "still"): readonly AutoMovieMotionPassage.ICourse.IBeat[] {
  const { hipsAt, chestAt } = standsOn(who);
  return positions.map(({ name, arrives, over, hips, chest = hips, feet = [], sets = null }, index) => beat(name, arrives, {
    root: hips === null ? null : hipsAt(hips, over), named: [...(chest === null ? [] : [chestAt(chest, over)]), ...feet], sets: index === 0 ? first : sets,
  }));
}
export namespace beatsOf {
  /** How the body is at a beat, and when, counted from the one before. What its arms and hands do is a further act. */
  export interface IPosition extends Omit<floorWays.IPosition, "arrives" | "arms" | "hands"> {
    readonly arrives: AutoMovieMotionWhen;
  }
}
