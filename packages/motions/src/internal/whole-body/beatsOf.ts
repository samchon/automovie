import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { beat } from "./beat";
import type { floorWays } from "./floorWays";
import { standsOn } from "./standsOn";

/** The beats of a course through positions of a body. The first one sets out from the beat `still`. */
export function beatsOf(who: standsOn.IStanding, positions: readonly Omit<floorWays.IPosition, "arms" | "hands">[]): readonly AutoMovieMotionPassage.ICourse.IBeat[] {
  const { hipsAt, chestAt } = standsOn(who);
  return positions.map(({ name, arrives, over, hips, chest = hips, feet = [], sets = null }, index) => beat(name, arrives, {
    root: hips === null ? null : hipsAt(hips, over), named: [...(chest === null ? [] : [chestAt(chest, over)]), ...feet], sets: index === 0 ? "still" : sets,
  }));
}
