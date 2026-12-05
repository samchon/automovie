import { prepareHumanTouchRegionReader } from "./prepareHumanTouchRegionReader";
import type { IHumanTouchCrossedSupportAttempt } from "./IHumanTouchCrossedSupportAttempt";
import type { LayHumanTouch } from "./LayHumanTouch";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTouch,
  IAutoMovieResolvedBones,
  AutoMovieHumanSide,
  IAutoMovieMotionTarget,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTouchForm,
} from "@automovie/interface";

/**
 * What the touch's plan prepared before its clock.
 */
export interface IHumanTouchClockPreparation {
  /**
   * The touch's context.
   */
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>;

  /**
   * The entry's bones, a presented arm's as presented.
   */
  bones: IAutoMovieResolvedBones;

  /**
   * Each touching hand and its region.
   */
  hands: [AutoMovieHumanSide, IAutoMovieMotionTarget][];

  /**
   * A region at a second, on the posture as the stance leans it.
   */
  region: (
    target: IAutoMovieMotionTarget,
  ) => ReturnType<ReturnType<typeof prepareHumanTouchRegionReader>>;

  /**
   * The touching part of the hand.
   */
  effector: IAutoMovieMotionHumanTouchEffector.IEffector;

  /**
   * The crossed-support attempt this plan is, if any.
   */
  attempt: IHumanTouchCrossedSupportAttempt | undefined;

  /**
   * The posture the arms are solved on at plan time.
   */
  reached: IAutoMovieMotionHumanPosture;

  /**
   * Each hand's layout on its region.
   */
  laid: LayHumanTouch;

  /**
   * The touch's kind.
   */
  kind: IAutoMovieMotionHumanTouchForm.Kind;

  /**
   * The stroke's repetitions.
   */
  count: number;

  /**
   * The hold after the strokes, seconds.
   */
  hold: number;

  /**
   * A given repetition's length, seconds, replacing the form's.
   */
  repeated: number | undefined;
}
