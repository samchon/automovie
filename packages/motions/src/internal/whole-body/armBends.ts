import type { AutoMovieBodySide } from "@automovie/interface";

import type { IAutoMovieMotionBend } from "../../primitives/act/IAutoMovieMotionBend";
import type { IAutoMovieMotionBody } from "../../primitives/act/IAutoMovieMotionBody";
import { bodyOf } from "../statement/bodyOf";
import type { IArm } from "./IArm";
import { WITHIN } from "./WITHIN";
import { outOf } from "./outOf";

/** The joints of an arm that hangs, swings or is held up. No place of the palm is stated, so it fits an arm of any length. */
export function armBends({ body, side }: armBends.IWhose, [swing, elbow, aside = 0, pronates]: IArm): readonly IAutoMovieMotionBend[] {
  const bend = (joint: string, axis: string, value: number): IAutoMovieMotionBend => ({ coordinate: bodyOf.joint(body, `${side}${joint}`, axis), value, spread: WITHIN });
  return [
    // The shoulder is a ball, whose `y` turns the arm toward the right of the body.
    bend("UpperArm", "x", swing), bend("UpperArm", "y", -outOf(side) * aside + 0), bend("UpperArm", "twist", 0), bend("LowerArm", "flexion", elbow),
    ...(pronates === undefined ? [] : [bend("LowerArm", "twist", pronates)]),
  ];
}
export namespace armBends {
  /** Whose arm it is. */
  export interface IWhose {
    readonly body: IAutoMovieMotionBody;
    readonly side: AutoMovieBodySide;
  }
}
