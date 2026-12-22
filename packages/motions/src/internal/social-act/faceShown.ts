import type {
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

import { AutoMovieMotionHumanFaceExpression } from "../../primitives/human/authoring/face/AutoMovieMotionHumanFaceExpression";

/** The face takes the channel weights between `onset` and `end`. */
export function faceShown(
  name: string,
  channels: IAutoMovieExpressionRecipe["channels"],
  times: faceShown.ITimes,
): IAutoMovieMotionHumanOperand<string> {
  return AutoMovieMotionHumanFaceExpression.expression({
    face: { type: "envelope", target: { name, bases: [], channels }, ...times },
  });
}

/** Companion types of {@link faceShown}. */
export namespace faceShown {
  export interface ITimes {
    onset: string;
    hold: string;
    offset: string;
    end: string;
  }
}
