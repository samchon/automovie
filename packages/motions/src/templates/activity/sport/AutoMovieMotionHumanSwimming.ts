import type {
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanSwimImmersed,
} from "@automovie/interface";

import { AutoMovieMotionHumanWater } from "../../../primitives/human/perform/AutoMovieMotionHumanWater";
import { AutoMovieMotionHumanAquatic } from "./AutoMovieMotionHumanAquatic";

/** Swimming actions on a level water plane. */
export namespace AutoMovieMotionHumanSwimming {
  /** Float, glide head first or make one immersed breaststroke for a fixed duration. */
  export function immersed(
    props: IAutoMovieMotionHumanSwimImmersed,
  ): IAutoMovieMotionHumanPlay {
    const { duration, ...motion } = props;
    return {
      name: "immersed",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: "immersed", name: "water" },
        parts: [],
        policy: { family: "swim" },
      },
      binding: {
        timing: {
          phases: [
            { name: "immersion", length: duration, fixed: true, event: false },
          ],
        },
        operands: {
          water: AutoMovieMotionHumanWater.immersed({
            ...motion,
            start: "start",
            end: "end",
          }),
        },
      },
    };
  }

  /** The water height in metres and whole cycles at V50 cadence. */
  export interface IButterfly {
    water: number;
    cycles: number;
  }

  /** The stroke owns the measured cadence of Chollet et al. (2006), Tables 1–3. */
  export function butterfly(props: IButterfly): IAutoMovieMotionHumanPlay {
    return AutoMovieMotionHumanAquatic.swim({
      kind: "butterfly",
      water: props.water,
      count: props.cycles,
    });
  }
}
