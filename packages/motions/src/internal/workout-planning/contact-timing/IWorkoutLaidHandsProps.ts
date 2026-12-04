import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanWorkoutKind,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * What the laid hands are built from.
 */
export interface IWorkoutLaidHandsProps {
  /**
   * The action's context.
   */
  context: IAutoMovieMotionHumanActionContext;

  /**
   * The exercise.
   */
  kind: IAutoMovieMotionHumanWorkoutKind;

  /**
   * The first key.
   */
  first: IAutoMovieMotionHumanExerciseKey.IKey;

  /**
   * The heading, degrees about +Y.
   */
  yaw: number;

  /**
   * Where the bearing bones stay, world metres.
   */
  at: IAutoMovieVector3;

  /**
   * The bones the pin holds.
   */
  pins: readonly AutoMovieHumanoidBone[];

  /**
   * Whether the hands are already laid by a held floor stance at the entry.
   */
  held: boolean;

  /**
   * The pose the body rises to, when it rises back to a recovered stance.
   */
  restored: IAutoMoviePose | undefined;

  /**
   * How present the exercise is at a second, in [0, 1].
   */
  present: (t: number) => number;

  /**
   * The action's clock.
   */
  clock: IAutoMovieMotionClock;
}
