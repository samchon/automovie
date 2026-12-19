import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { handleTextile } from "../../../internal/textile-actions/handleTextile";
import { refuseHumanMotion } from "../../../internal/human-refusal-diagnostics/refuseHumanMotion";
import { readHumanPropBinding } from "../../../internal/human-performance-reading/readHumanPropBinding";
import { waveStaff } from "../../../internal/textile-actions/waveStaff";

/** Everyday handling of cloth and cord through physical hand contacts. */
export namespace AutoMovieMotionHumanTextile {
  /** A contact or target for each hand. */
  export type Hands<T> = Readonly<Record<AutoMovieHumanSide, T>>;

  /** The material particle and the frame the gripping socket meets. */
  export interface IPinch {
    /** Particle in the textile's native row-major order. */
    particle: number;
    /** Location of that particle when the fingers close. */
    at: IAutoMovieMotionFrameTarget;
  }

  /** One move of the held textile. */
  export interface IStroke {
    /** Seconds from the preceding pair of hand positions. */
    seconds: number;
    /** The gripping sockets' destinations. */
    to: Hands<IAutoMovieMotionFrameTarget>;
  }

  /** The grasp and release surrounding a two-handed material action. */
  export interface ICourse {
    /** The soft textile subject. */
    prop: string;
    /** The two free and distinct particles the hands take. */
    grasp: Hands<IPinch>;
    /** Seconds to reach and take the textile. */
    approach: number;
    /** Seconds to hold the final shape before letting go. */
    hold: number;
    /** Seconds to return the arms after release. */
    withdraw: number;
  }

  /** Lift the towel's free edge and bring it over the supported half. */
  export interface IFold extends ICourse {
    /** Give the edge room to turn above the work surface. */
    lift: IStroke;
    /** Bring the held corners over their opposite corners. */
    fold: IStroke;
  }

  /** A held flag and the course of its staff during the wave. */
  export interface IWave {
    /** The separate soft flag subject with its hoist bound to `staff`. */
    flag: string;
    /** The rigid staff already held by `side`. */
    staff: string;
    /** The hand that leads the flag. */
    side: AutoMovieHumanSide;
    /** The reference frame for the staff's poses. */
    frame: IAutoMovieMotionFrameTarget;
    /** The first staff pose and the travel time to it. */
    outward: IStaffStroke;
    /** The reverse stroke. */
    inward: IStaffStroke;
    /** The closing stroke and where the staff stays. */
    settle: IStaffStroke;
  }

  /** One posed staff key. */
  export interface IStaffStroke {
    /** Seconds from the preceding key. */
    seconds: number;
    /** The staff's frame in the authored reference frame, metres. */
    pose: IAutoMovieRigidTransform;
  }

  /** Snap a sheet out, then check its motion at an authored second pose. */
  export interface IShake extends ICourse {
    /** Lift and open the portion held between both hands. */
    open: IStroke;
    /** The sharp stroke that travels through the unsupported sheet. */
    snap: IStroke;
    /** Check the stroke and keep the sheet spread before release. */
    catch: IStroke;
  }

  /** Draw a rope from two named particles. */
  export interface IPull extends ICourse {
    /** Draw the two grips without changing which particles the hands hold. */
    pull: IStroke;
  }

  /** Cross, thread and cinch a shoelace that's supported at its centre. */
  export interface ITie extends ICourse {
    /** Cross the two free strands. */
    cross: IStroke;
    /** Carry a free end through the opening. */
    thread: IStroke;
    /** Bring the hands apart to tighten the threaded crossing. */
    cinch: IStroke;
  }

  /**
   * Fold a soft towel by taking its free corners, lifting and laying them.
   *
   * The receiving half may bear on a table or remain fixed by material anchors.
   * Events: `grasped`, `lifted`, `folded` and `released`.
   *
   * @param context The towel, hand contacts and trajectory.
   * @returns The prepared fold, decisive at `folded`, or its findings.
   */
  export function foldTowel(
    context: IAutoMovieMotionHumanActionContext<IFold>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return handleTextile(
      context,
      [
        { name: "lifted", ...context.params.lift },
        { name: "folded", ...context.params.fold },
      ],
      "folded",
    );
  }

  /**
   * Wave the held staff of a soft flag with its hoist attached to the staff.
   *
   * The staff stays in the hand. Events: `extended`, `reversed` and `settled`.
   *
   * @param context The flag, its held staff and three staff poses.
   * @returns The prepared wave, decisive at `reversed`, or its findings.
   */
  export function waveFlag(
    context: IAutoMovieMotionHumanActionContext<IWave>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return waveStaff(context);
  }

  /**
   * Use two grips to open and snap a soft sheet, and catch it before release.
   *
   * Events: `grasped`, `opened`, `snapped`, `caught` and `released`.
   *
   * @param context The sheet, hand contacts and trajectory.
   * @returns The prepared shake, decisive at `snapped`, or its findings.
   */
  export function shakeSheet(
    context: IAutoMovieMotionHumanActionContext<IShake>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return handleTextile(
      context,
      [
        { name: "opened", ...context.params.open },
        { name: "snapped", ...context.params.snap },
        { name: "caught", ...context.params.catch },
      ],
      "snapped",
    );
  }

  /**
   * Take and draw a soft rope using two distinct material contacts.
   *
   * Both hands hold through the draw. Events: `grasped`, `pulled` and
   * `released`.
   *
   * @param context The rope, hand contacts and pull trajectory.
   * @returns The prepared pull, decisive at `pulled`, or its findings.
   */
  export function pullRope(
    context: IAutoMovieMotionHumanActionContext<IPull>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return handleTextile(
      context,
      [{ name: "pulled", ...context.params.pull }],
      "pulled",
    );
  }

  /**
   * Cross and thread supported shoelace ends and draw the crossing tight.
   *
   * The authored course positions the hands for threading; native material
   * self-contact constrains the moving strands through the crossing. Events:
   * `grasped`, `crossed`, `threaded`, `cinched` and `released`.
   *
   * @param context The anchored lace, free end contacts and threading course.
   * @returns The prepared tie, decisive at `cinched`, or its findings.
   */
  export function tieShoelace(
    context: IAutoMovieMotionHumanActionContext<ITie>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const prop: ReturnType<typeof readHumanPropBinding> = readHumanPropBinding(
      context,
      context.params.prop,
    );
    if (!prop.success) return prop;
    const soft = prop.value.prop.soft;
    const anchors: readonly unknown[] | undefined = soft !== undefined &&
      "anchors" in soft && Array.isArray(soft.anchors)
      ? soft.anchors
      : undefined;
    if (anchors === undefined || anchors.length === 0)
      return refuseHumanMotion({
        kind: "affordance",
        axis: "prop",
        value: context.params.prop,
        reason: "a lace tied around itself needs a fixed anchor",
        fix: "anchor one particle of the lace",
      }, context.offset);
    return handleTextile(
      context,
      [
        { name: "crossed", ...context.params.cross },
        { name: "threaded", ...context.params.thread },
        { name: "cinched", ...context.params.cinch },
      ],
      "cinched",
    );
  }
}
