import type { AutoMovieRenderClothDetail } from "../../scene/geometry/AutoMovieRenderClothDetail";
import { measureClothActors } from "./measureClothActors";
import { readClothCamera } from "./readClothCamera";

/**
 * Keep one mount's planner state between frames and call the planner once per
 * frame.
 */
export function createClothDetailDriver<
  State,
  Choice extends AutoMovieRenderClothDetail.IChoice,
>(
  props: AutoMovieRenderClothDetail.IDriverProps<State, Choice>,
): AutoMovieRenderClothDetail.IDriver<Choice> {
  let last: { state: State; time: number } | null = null;
  return {
    update: ({ camera, height, time, frames }): readonly Choice[] => {
      // The planner's history describes the frame before this one only while
      // the clock runs forward.
      const from: typeof last = last === null || time < last.time ? null : last;
      const planned: AutoMovieRenderClothDetail.IPlan<State, Choice> =
        props.plan({
          camera: readClothCamera(camera, height),
          actors: measureClothActors(props.actors, frames),
          previous: from === null ? null : from.state,
          elapsed: from === null ? 0 : time - from.time,
        });
      last = { state: planned.state, time };
      return planned.actors;
    },
    cut: (): void => {
      last = null;
    },
  };
}
