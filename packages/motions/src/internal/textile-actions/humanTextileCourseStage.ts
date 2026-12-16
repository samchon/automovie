import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

/** Meet the material with the exact same socket the soft-boundary reader uses. */
export function humanTextileCourseStage(
  side: AutoMovieHumanSide,
  time: string,
  target: IAutoMovieMotionFrameTarget,
  end: string = time,
): IAutoMovieMotionHumanReach.IStage<string> {
  return {
    type: "goal",
    start: time,
    end,
    touch: true,
    goal: { effector: { type: "hand", side, surface: "grip" }, target },
  };
}
