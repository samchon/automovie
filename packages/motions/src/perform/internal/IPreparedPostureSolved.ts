import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

/*
 * A posture's goals solved beneath a transition's offsets, whose planted limbs
 * are solved again over them.
 */
export interface IPreparedPostureSolved {
  /* The planted goals. */
  plants: IAutoMovieMotionHumanPosture["limbs"];

  /* The fits just shown. */
  seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"];

  /* The toes as the goals were closed. */
  toes: Record<
    "leftToes" | "rightToes",
    readonly [number, number, number] | undefined
  >;

  /* The weight of its track. */
  share: number;
}
