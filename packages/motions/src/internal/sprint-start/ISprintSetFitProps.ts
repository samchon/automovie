import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

/** Body, prior pose and target supports used for fitting the sprint set. */
export interface ISprintSetFitProps {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The seed posture, its limbs cleared.
   */
  posture: IAutoMovieMotionHumanPosture;

  /**
   * The seed's resolved pose, whose joints start the fit.
   */
  seed: IAutoMoviePose;

  /**
   * Each foot's placement on its block, world metres.
   */
  feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>;

  /**
   * Whether the feet stand on placed plates, held in all three axes, rather
   * than on body-scaled blocks held along the floor.
   */
  placed: boolean;

  /**
   * Each hand's bridge targets at the line.
   */
  bridges: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanBodyFitTypes.ITarget[]
  >;

  /**
   * The front foot.
   */
  front: AutoMovieHumanSide;

  /**
   * The front knee's included angle, degrees: a value or a range.
   */
  knee: IAutoMovieMotionHumanFitGoals.IDegrees;

  /**
   * The rear knee's included angle range, degrees.
   */
  rear: IAutoMovieMotionHumanFitGoals.IDegrees;

  /**
   * The front hip's included angle range, degrees.
   */
  hip: IAutoMovieMotionHumanFitGoals.IDegrees;

  /**
   * The centre of mass row, absent on placed plates.
   */
  centre: IAutoMovieMotionHumanFitGoals.ICentre | undefined;
}
