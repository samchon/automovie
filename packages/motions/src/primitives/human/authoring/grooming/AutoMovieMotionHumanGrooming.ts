import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPartCustodyMove,
  IAutoMovieMotionHumanPartGripOn,
  IAutoMovieMotionHumanPartHandShape,
  IAutoMovieMotionHumanPartTraceAlong,
  IAutoMovieMotionHumanTrace,
} from "@automovie/interface";

import { AutoMovieMotionHumanTrace } from "../contact/AutoMovieMotionHumanTrace";
import { AutoMovieMotionHumanCustody } from "../custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanHand } from "../hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "../reach/AutoMovieMotionHumanReach";

/**
 * Declares casual self-touch on the performer's own head and garments: fingers
 * sweeping hair along a head-side contour, a palm brushing cloth, or a
 * precision grip pinching a collar, cuff, hem or lapel site and drawing it
 * inward.
 *
 * Each function returns one operation of a composition whose clock names the
 * operation's instants. The compiler finds the limb's path, avoids the face,
 * ears and torso, and refuses a goal out of reach.
 */
export namespace AutoMovieMotionHumanGrooming {
  /** A hand's or a held tool's visit to a region of the performer's own head or face. */
  export interface IHeadTouch<
    Instant extends string,
  > extends Pick<AutoMovieMotionHumanReach.IWipe<Instant>, "stroke"> {
    /** The acting hand. */
    side: AutoMovieHumanSide;

    /** The head or face region the hand or tool visits. */
    region: AutoMovieHumanoidRegion;

    /**
     * How the hand meets the region: `touch` with the index tip, `wipe` drawing
     * the palm across it once, or `cover` laying the palm over it.
     */
    contact: "touch" | "wipe" | "cover";

    /** The hand arrives. */
    start: Instant;

    /** The hand leaves; held to the action's end when absent. */
    end?: Instant;

    /** A held grooming tool brought to the region; bare hand when absent. */
    prop?: string;

    /** Working site of the held tool; a unique site when absent. */
    site?: string;
  }

  /**
   * Bring the fingertips, palm or a held tool to the performer's own head or
   * face along the named face contact.
   *
   * @param props The hand, the region, the contact, the wipe's way, the prop and
   *   the window.
   * @returns The reach: held on the region, or drawn over it for a wipe.
   */
  export function head<Instant extends string>(
    props: IHeadTouch<Instant>,
  ): ReturnType<typeof AutoMovieMotionHumanReach.face<Instant>> {
    return AutoMovieMotionHumanReach.face<Instant>(props);
  }

  /**
   * Sweep a hand surface or a held tool along a contour path over a window.
   *
   * Use it for fingers along a head-side or ear contour, a palm brushing dust
   * from a shoulder or sleeve, or a lapel drawn inward across the chest. Give
   * the frame of the contour and its path as authored points in that frame.
   *
   * @param props The effector, the path, its frame, the contact and the window.
   * @returns The traced path.
   */
  export function sweep<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanTrace.IAlong<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartTraceAlong<Instant> {
    return AutoMovieMotionHumanTrace.along<Instant>(props);
  }

  /** A precision grip of one hand on a garment's own site. */
  export interface IPinch<Instant extends string> {
    /** The pinching hand. */
    side: AutoMovieHumanSide;

    /** The garment site gripped, its entity the garment. */
    target: IAutoMovieMotionFrameTargetSite & { entity: string };

    /** The hand leaves for the garment. */
    start?: Instant;

    /** The digits close on the garment site. */
    time: Instant;

    /** The hand opens again; held past the action when absent. */
    release?: Instant;

    /** The arm is back at entry after opening; stays when absent. */
    back?: Instant;

    /** What the closed hand may move freely on the site; the site's own when absent. */
    freedom?: IAutoMovieMotionHumanGrip.IOn<Instant>["freedom"];
  }

  /**
   * Pinch a garment site with the thumb, index and middle fingers and take the
   * garment in hand, as fingers catch a collar, cuff, hem or lapel.
   *
   * @param props The hand, the garment site and the grip window.
   * @returns The precision grip that keeps custody of the garment.
   */
  export function pinch<Instant extends string>(
    { freedom, ...props }: IPinch<Instant>,
  ): IAutoMovieMotionHumanPartGripOn<Instant> {
    return AutoMovieMotionHumanGrip.on<Instant>({
      ...props,
      ...(freedom === undefined ? {} : { freedom }),
      grip: "precision",
      take: true,
    });
  }

  /**
   * Draw a taken garment to an authored frame, such as a chest region.
   *
   * Each path key states the garment's own pose in `frame`, not the pinched
   * edge's; the hand keeps the garment's offset from its grip.
   *
   * @param props The garment, the leading hand, the destination frame and the
   *   path of the garment's poses in it.
   * @returns The held garment's move.
   */
  export function draw<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanCustody.IMove<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartCustodyMove<Instant> {
    return AutoMovieMotionHumanCustody.move<Instant>(props);
  }

  /** A finger shape held while the arm performs its self-touch. */
  export interface IFingers<Instant extends string> {
    /** The hand. */
    side: AutoMovieHumanSide;

    /** The shape the digits hold. */
    shape: IAutoMovieMotionHumanHand.Shape;

    /** Extra flexion of every finger joint, degrees; 0 when absent. */
    curl?: number;

    /** The shape starts forming. */
    start: Instant;

    /** The digits relax; held to the action's end when absent. */
    end?: Instant;
  }

  /**
   * Hold the fingers in a named shape, such as curved fingertips gathering
   * hair or a flat palm smoothing cloth.
   *
   * @param props The hand, the shape, the curl and the window.
   * @returns The held hand shape.
   */
  export function fingers<Instant extends string>(
    props: IFingers<Instant>,
  ): IAutoMovieMotionHumanPartHandShape<Instant> {
    return AutoMovieMotionHumanHand.shape<Instant>(props);
  }
}
