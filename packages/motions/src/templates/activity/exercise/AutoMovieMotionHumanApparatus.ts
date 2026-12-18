import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetRoot,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBaseClimbHands,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanFlightRebound,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRopeTraverseRope,
  IAutoMovieResult,
} from "@automovie/interface";

import { apparatusHold } from "../../../internal/apparatus/apparatusHold";
import { apparatusMonkeyTraverse } from "../../../internal/apparatus/apparatusMonkeyTraverse";
import { apparatusRopeSwing } from "../../../internal/apparatus/apparatusRopeSwing";
import { apparatusRopeTraverse } from "../../../internal/apparatus/apparatusRopeTraverse";
import { apparatusSwing } from "../../../internal/apparatus/apparatusSwing";
import { apparatusTrampolineBounce } from "../../../internal/apparatus/apparatusTrampolineBounce";

/** Gymnastics actions on staged apparatus. */
export namespace AutoMovieMotionHumanApparatus {
  /** Apparatus that can carry a bilateral hold. */
  export type Apparatus = "bar" | "rings" | "pommel" | "beam";

  /** A contact site on a named piece of apparatus. */
  export interface ISite extends IAutoMovieMotionFrameTargetSite {
    /** The apparatus's scene subject. */
    entity: string;
  }

  /** A site or a material offset, such as a hand's place along a bar. */
  export type Target = ISite | IAutoMovieMotionFrameTargetOffset<ISite>;

  /** Stage a fixed apparatus hold near the performer's entry posture. */
  export interface IHold {
    /** Selects which body parts bear and how they contact the apparatus. */
    apparatus: Apparatus;

    /** The left hand or foot's contact in the fixture's frame. */
    left: Target;

    /** The right hand or foot's contact in the fixture's frame. */
    right: Target;

    /**
     * Seconds to settle onto both contacts.
     *
     * @exclusiveMinimum 0
     */
    approach: number;

    /**
     * Seconds to retain the contacts.
     *
     * @exclusiveMinimum 0
     */
    hold: number;

    /** The posture held where the contacts allow it. The entry's when absent. */
    prefer?: IAutoMovieMotionHumanLieDown.IPose;
  }

  /** A body hanging on an entered grip or two co-axial grips. */
  export interface ISwing {
    /** The existing hand contacts on the fixed horizontal hinge. */
    grips: readonly [IGrip, ...IGrip[]];

    /**
     * The entry's angle from bottom, in degrees, between 0 and 180 exclusive.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 180
     */
    amplitude: number;

    /**
     * Seconds displayed from the opening turning point, positive and finite.
     *
     * @exclusiveMinimum 0
     */
    seconds: number;
  }

  /** A trampoline bed and the bouncing on it. */
  export interface ITrampolineBounce
    extends Omit<IAutoMovieMotionHumanFlightRebound, "type"> {
    /** The bed's surface at rest: origin on it under the feet, +Y up. */
    bed: IAutoMovieMotionFrameTargetRoot & {
      /** The bed's scene subject. */
      entity: string;
    };

    /** The bed's spring. */
    stiffness: Omit<IAutoMovieMotionHumanFlight.IBedSpring, "type">;

    /**
     * Whole flights.
     *
     * @minimum 1
     * @multipleOf 1
     */
    count: number;

    /** Seconds through the last landing and settlement. */
    seconds: number;
  }

  /** An entered rope, the landing and the second the hands let go. */
  export interface IRopeSwing {
    /** The rope's anchor, its pivot. */
    anchor: IAutoMovieMotionFrameTarget;

    /** Where the body lands: origin on the landing surface, +Y up. */
    landing: IAutoMovieMotionFrameTarget;

    /** The rope's line both hands hold. */
    rope: IAutoMovieMotionFrameTargetSite;

    /** Seconds from entry to letting go. */
    release: number;

    /** Seconds from entry through the landing settlement. */
    seconds: number;
  }

  /** A hanging traverse between fixed named holds. */
  export interface IRopeTraverse extends Pick<
    IAutoMovieMotionHumanBaseClimbHands,
    "body"
  > {
    /** Take these holds in order, starting with the one already gripped. */
    holds: readonly [ISite, ISite, ...ISite[]];

    /** Seconds through the last transfer. */
    seconds: number;

    /** Seconds to retain the last grip after the transfer. */
    hold?: number;
  }

  /** A fixed rope, its level bar affordance and signed travel in metres. */
  export interface IMonkeyTraverse extends Omit<
    IAutoMovieMotionHumanRopeTraverseRope,
    "kind" | "style"
  > {
    /** Begin from a completed hanging course on this bar. Omit to mount from standing. */
    entry?: IAutoMovieMotionHumanBase.IHookedTraverseContinuation["entry"];

    /** Signed metres from the standing root's projection or the entered leading grip. */
    along: number;
  }

  /** One hand's entered grip on the apparatus. */
  export interface IGrip {
    /** The hand that bears on the grip. */
    side: "left" | "right";

    /** The grip site, with +X along the hinge for a one-handed swing. */
    target: ISite;
  }

  /**
   * Settle onto two fixed gymnastics contacts and retain them.
   *
   * Stage the body close to the supported posture before entry. Choose two
   * overhead grips for `bar` or `rings`, two palm supports for `pommel`, or
   * two planted feet along the top of a `beam`. For still rings, stage each
   * ring's grip at its settled position. For pommel support, stage the legs
   * clear of the horse.
   *
   * Both contacts start at `supported`, the decisive instant, and remain at
   * `held`, the end. Cuts at the end keep the grips on bar or rings, or the
   * stance foot on beam. Pommel support must finish before the next act.
   * Skill and seed leave the two durations unchanged.
   *
   * @param context The occurrence, with the apparatus sites and hold clock.
   * @returns The hold, ending hanging from bar or rings and standing on a beam.
   */
  export function hold(
    context: IAutoMovieMotionHumanActionContext<IHold>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return apparatusHold(context, context.params.apparatus);
  }

  /**
   * Swing beneath stationary horizontal grips and keep holding them.
   *
   * Enter hanging from the high bar or fixed trapeze bar, with the body at the
   * initial turning point. The swing holds the entry's shape and emits
   * `bottom1`, `bottom2` and so on for each crossing. A cut at the end keeps the
   * grips.
   *
   * @param context The occurrence with its entered grips and displayed window.
   * @returns The swing, ending hanging.
   */
  export function swing(
    context: IAutoMovieMotionHumanActionContext<ISwing>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return apparatusSwing(context);
  }

  /**
   * Bounce on a trampoline bed and settle on it.
   *
   * Enter with both feet at the rest height. The apexes build up to `apex` and
   * then hold. `relax`, the decisive end, opens the next bout or a stand.
   *
   * @param context The occurrence, trampoline and authored bounce window.
   * @returns The bounces and the stand on the moving bed.
   */
  export function trampolineBounce(
    context: IAutoMovieMotionHumanActionContext<ITrampolineBounce>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return apparatusTrampolineBounce(context);
  }

  /**
   * Swing from both entered rope grips, let go and land.
   *
   * The body flies on with the velocity it has at `release`, the decisive
   * instant. `relax` opens a stand once the feet have settled on the landing.
   *
   * @param context The occurrence, entered rope, landing and authored clock.
   * @returns The swing, the flight and the planted landing.
   */
  export function ropeSwing(
    context: IAutoMovieMotionHumanActionContext<IRopeSwing>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return apparatusRopeSwing(context);
  }

  /**
   * Traverse a fixed rope or bar from a single entered grip.
   *
   * Enter hanging with the other hand free. Each hand lets go as the other
   * grasps. `settle` marks the last transfer, and the final hand keeps its grip
   * into the next traverse.
   *
   * @param context The hanging entry, named holds and authored clock.
   * @returns The traverse, ending hanging.
   */
  export function ropeTraverse(
    context: IAutoMovieMotionHumanActionContext<IRopeTraverse>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return apparatusRopeTraverse(context);
  }

  /**
   * Mount and cross a fixed level rope with alternating hand grips and foot hooks.
   *
   * Stage the performer standing at rest just beneath and facing across the
   * rope, with both feet on the ground and both hands free. The rope is a fixed
   * prop with a level `bar` affordance. Give `along` in metres from the entered
   * root's projection on the bar, along its signed +X axis.
   *
   * Set `entry: "hanging"` to continue from the preceding course on the same
   * bar, with both grips and foot hooks still in place. `along` then starts at
   * the entered leading grip and keeps the direction of travel.
   *
   * When mounting, the performer takes both grips, leaves the ground and hooks
   * one foot at a time. One hand advances while the other hand and both feet
   * hold, then the feet advance separately. All four contacts remain at the end.
   *
   * @param context The staged entry, fixed rope and requested travel.
   * @returns The crossing, ending hanging.
   */
  export function monkeyTraverse(
    context: IAutoMovieMotionHumanActionContext<IMonkeyTraverse>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return apparatusMonkeyTraverse(context);
  }
}
