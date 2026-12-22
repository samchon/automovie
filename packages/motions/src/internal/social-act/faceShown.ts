import type {
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

/** The face takes the channel weights between `onset` and `end`. */
export function faceShown(
  name: string,
  channels: IAutoMovieExpressionRecipe["channels"],
  times: faceShown.ITimes,
): IAutoMovieMotionHumanOperand<string> {
  return {
    type: "expression",
    props: {
      face: { type: "envelope", target: { name, bases: [], channels }, ...times },
    },
  };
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
