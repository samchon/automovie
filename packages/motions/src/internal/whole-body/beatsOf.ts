import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { beat } from "./beat";
import { bendsOf } from "./bendsOf";
import type { floorWays } from "./floorWays";
import { standsOn } from "./standsOn";

/**
 * The beats of a course through positions of a body.
 *
 * @param first Beat from which the first position sets out.
 */
export function beatsOf(who: standsOn.IStanding, positions: readonly beatsOf.IPosition[], first: string = "still", carries?: readonly string[]): readonly AutoMovieMotionPassage.ICourse.IBeat[] {
  const { hipsAt, massOver, chestAt, trunkAt } = standsOn(who);
  return positions.map(({ name, arrives, over, bears, hips, leans, chest = bears === undefined && leans === undefined ? hips : null, feet = [], bends, sets = null }, index) => {
    // The centre of mass over what bears it carries an upright trunk, unless the position says another one.
    const lean: number | null = leans !== undefined ? leans : bears === undefined || chest !== null ? null : 0;
    const placed = hips ?? (bears === undefined ? null : OPEN_HIPS);
    return beat(name, arrives, {
      root: placed === null ? null : hipsAt(placed, over),
      named: [...(bears === undefined ? [] : [massOver(bears, carries)]), ...(chest === null ? [] : [chestAt(chest, over)]), ...(lean === null ? [] : [trunkAt(lean)]), ...feet],
      ...(bends === undefined ? {} : { bends: bendsOf(who.body, bends) }), sets: index === 0 ? first : sets,
    });
  });
}
export namespace beatsOf {
  /** How the body is at a beat, and when, counted from the one before. What its arms and hands do is a further act. */
  export interface IPosition extends Omit<floorWays.IPosition, "arrives" | "arms" | "hands"> {
    readonly arrives: AutoMovieMotionWhen;
  }
}

/** Hips that face ahead, wherever they are. */
const OPEN_HIPS = { x: null, y: null, z: null } as const;
