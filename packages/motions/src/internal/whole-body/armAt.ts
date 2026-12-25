import type { IAutoMovieNumberLength, IAutoMovieVector3 } from "@automovie/interface";

import type { IAutoMovieMotionBody } from "../../primitives/act/IAutoMovieMotionBody";
import { HEADINGS } from "./HEADINGS";
import { limbsOf } from "./limbsOf";

/**
 * The palm of an arm that swings ahead by so many degrees at the shoulder and is bent by so many
 * at the elbow. Both count from the chest, so an arm that hangs under a trunk leaning by 40
 * degrees swings by 40, and one that is level then by 130.
 *
 * @param out Arms from the middle of the chest to the palm, to its own side.
 */
export function armAt(body: IAutoMovieMotionBody, swing: number, elbow: number, out: number = 0.345): armAt.IPlace {
  const [upper, lower] = [swing, swing + elbow].map((degrees) => (degrees * Math.PI) / 180) as [number, number];
  const { arm } = limbsOf(body);
  return {
    // The upper arm and the lower one with the palm make the arm, whose shoulder is over the joint of the chest.
    out: arm(out), up: arm(0.345 - UPPER * Math.cos(upper) - (1 - UPPER) * Math.cos(lower)), ahead: arm(UPPER * Math.sin(upper) + (1 - UPPER) * Math.sin(lower)),
    fingers: { x: 0, y: -Math.cos(lower), z: Math.sin(lower) }, palm: HEADINGS.inward,
  };
}
export namespace armAt {
  /** Where a palm is, in lengths of the body from the joint of its chest, and where the hand points. */
  export interface IPlace {
    readonly out: IAutoMovieNumberLength;
    readonly up: IAutoMovieNumberLength;
    readonly ahead: IAutoMovieNumberLength;
    readonly fingers: IAutoMovieVector3;
    readonly palm: IAutoMovieVector3;
  }
}

/** Share of the upper arm in the arm. */
const UPPER: number = 0.466;
