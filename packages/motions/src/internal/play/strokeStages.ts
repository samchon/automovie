import type {
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

/** The stages of one arm that arrives at a place and strokes from it to another and back. */
export function strokeStages(
  props: strokeStages.IProps,
): readonly strokeStages.Stage[] {
  const { from, to, count, start, end, touch } = props;
  return [
    { type: "goal", start, goal: from, ...(touch ? { touch: true } : {}) },
    { type: "stroke", start, end, count, stroke: { type: "between", from, to } },
  ];
}

/** Companion types of {@link strokeStages}. */
export namespace strokeStages {
  export type Stage = IAutoMovieMotionHumanReach.IStage<string>;

  export interface IProps {
    /** Where every stroke opens and closes. */
    from: IAutoMovieMotionHumanEffectorGoal;
    /** Where every stroke turns back. */
    to: IAutoMovieMotionHumanEffectorGoal;
    count: number;
    start: string;
    end: string;
    /** Require the working surface to touch on arrival. */
    touch?: boolean;
  }
}
