import type { IAutoMovieStagingNumber } from "@automovie/interface";

import type { IAutoMovieMotionBend } from "../../primitives/act/IAutoMovieMotionBend";
import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import type { IShown } from "../expression/IShown";
import { bodyOf } from "../statement/bodyOf";
import { WITHIN } from "./WITHIN";

/** Degrees of joints by `joint.axis` as wishes on a body. */
export function bendsOf(
  body: IAutoMovieMotionBody,
  shown: IShown<IAutoMovieStagingNumber>,
): readonly IAutoMovieMotionBend[] {
  return Object.entries(shown).map(([key, value]): IAutoMovieMotionBend => {
    const [of, axis] = key.split(".") as [string, string];
    return { coordinate: bodyOf.joint(body, of, axis), value, spread: WITHIN };
  });
}
