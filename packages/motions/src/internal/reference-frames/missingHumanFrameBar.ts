import type {
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanRefusal,
} from "@automovie/interface";

/** The target does not declare a finite bar. */
export function missingHumanFrameBar(props: IAutoMovieMotionHumanFrame.IBarProps): IAutoMovieMotionHumanRefusal.IProps {
  return {
    kind: "affordance",
    axis: "target",
    value: props.target,
    feasible: null,
    reason: "the target names no prop bar with a declared length",
    fix: "name a prop's bar affordance with a positive length",
  };
}
