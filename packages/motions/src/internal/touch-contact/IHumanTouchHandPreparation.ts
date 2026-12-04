import { prepareHumanTouchRegionReader } from "./prepareHumanTouchRegionReader";
import type { LayHumanTouch } from "./LayHumanTouch";
import type { IHumanTouchCrossedSupportAttempt } from "./IHumanTouchCrossedSupportAttempt";
import type {
  IAutoMovieMotionHumanTouchSiteSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTouch,
  AutoMovieHumanSide,
  IAutoMovieMotionTarget,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanTouchForm,
  IAutoMovieMotionHumanArmPlanned,
} from "@automovie/interface";
import type { prepareHumanTouchContactsSided } from "../touch-placement/prepareHumanTouchContactsSided";

/**
 * Companion types of touchHand.
 */
/**
 * What the touch's plan prepared before its hands.
 */
export interface IHumanTouchHandPreparation {
  site: IAutoMovieMotionHumanTouchSiteSite | undefined;
  /*
   * The touch's context.
   */
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>;

  /*
   * The first hand, which a site and a held prop belong to.
   */
  first: AutoMovieHumanSide;

  /*
   * A region at a second, on the posture as the stance leans it.
   */
  region: (
    target: IAutoMovieMotionTarget,
  ) => ReturnType<ReturnType<typeof prepareHumanTouchRegionReader>>;

  /*
   * The first hand's region without its site.
   */
  unsited: ReturnType<typeof prepareHumanTouchRegionReader>;

  /*
   * A region as the hand lying on a person feels it.
   */
  felt: ReturnType<typeof prepareHumanTouchRegionReader>;

  /*
   * Whether the stance leans.
   */
  leaning: boolean;

  /*
   * Each hand's layout on its region.
   */
  laid: LayHumanTouch;

  /*
   * The posture the arms are solved on at plan time.
   */
  reached: IAutoMovieMotionHumanPosture;

  /*
   * The posture the stroke is entered from.
   */
  risen: IAutoMovieMotionHumanPosture;

  /*
   * The touching part of the hand.
   */
  effector: IAutoMovieMotionHumanTouchEffector.IEffector;

  /*
   * A held tool's grasp the first hand keeps, if any.
   */
  kept: IAutoMovieMotionHumanGrasp.IKey | null;

  /*
   * The touch's clock.
   */
  clock: IAutoMovieMotionClock;

  /*
   * The touch's kind.
   */
  kind: IAutoMovieMotionHumanTouchForm.Kind;

  /*
   * The stroke's repetitions.
   */
  count: number;

  /*
   * The manner's extent.
   */
  extent: number;

  /*
   * The hands' shared trajectory, if any.
   */
  together: IAutoMovieMotionHumanArmPlanned.ITogether | undefined;

  /*
   * The crossed-support attempt this plan is, if any.
   */
  attempt: IHumanTouchCrossedSupportAttempt | undefined;

  /*
   * Each hand's rests.
   */
  resting: ReturnType<typeof prepareHumanTouchContactsSided>;

  /*
   * The hand's stand-off from its region, metres.
   */
  standoff: number;
}
