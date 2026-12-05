import type {
  IAutoMovieMotionHumanTrampoline,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

/**
 * The shapes held at the apex: hip flexion, knee flexion and leg spread,
 * degrees (provisional).
 */
export const TRAMPOLINE_BOUNCE_SHAPES: Readonly<
  Record<
    IAutoMovieMotionHumanTrampoline.Shape,
    IAutoMovieMotionHumanExerciseKey.ILimb
  >
> = {
  straight: { hip: 0, knee: 0 },
  tuck: { hip: 110, knee: 120 },
  pike: { hip: 100, knee: 0 },
  straddle: { hip: 90, knee: 0, spread: 45 },
};
