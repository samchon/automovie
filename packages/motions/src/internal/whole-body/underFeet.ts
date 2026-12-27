import type {
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
} from "@automovie/interface";

import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import { facing } from "../statement/facing";
import { held } from "../statement/held";
import { onPart } from "../statement/onPart";

/** Between both soles as they stood at a moment, with `+Y` up and `+Z` the way the toes look. */
export function underFeet(
  body: IAutoMovieMotionBody,
  stood: IAutoMovieInstantReference,
): IAutoMovieFrameReference {
  const sole = (side: "left" | "right") => ({
    frame: facing(held(onPart(body, `${side}Sole`), stood)),
    weight: 0.5,
  });
  return { type: "between", members: [sole("left"), sole("right")] };
}
