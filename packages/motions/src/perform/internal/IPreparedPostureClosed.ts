import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

/*
 * A posture's goals closed beneath a transition's offsets, whose planted limbs
 * are placed again over them.
 */
export interface IPreparedPostureClosed {
  /* The planted goals. */
  plants: IAutoMovieMotionHumanPosture["limbs"];

  /* The fits just shown. */
  seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"];

  /* The toes as the goals were closed. */
  toes: Pick<
    IAutoMovieMotionHumanPosture["joints"],
    "leftToes" | "rightToes"
  >;

  /* The weight of its track. */
  share: number;
}
