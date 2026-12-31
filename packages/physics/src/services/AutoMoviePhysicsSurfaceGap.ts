import { boundGapMeeting } from "../internal/surface-gap/boundGapMeeting";
import { holdsGap } from "../internal/surface-gap/holdsGap";
import { prepareGapWay } from "../internal/surface-gap/prepareGapWay";
import { proveGap } from "../internal/surface-gap/proveGap";
import { proveShallowPassage } from "../internal/surface-gap/proveShallowPassage";
import type { AutoMoviePhysicsSurfaceCrossing } from "./AutoMoviePhysicsSurfaceCrossing";

/**
 * Prove that surfaces of triangles keep apart, at one moment and between two of them.
 *
 * Every proof is one-sided: without it nothing is known, and `AutoMoviePhysicsSurfaceCrossing`
 * judges the pair. A gap that the rounding of the numbers or the stated error of the vertices
 * could close proves nothing.
 */
export namespace AutoMoviePhysicsSurfaceGap {
  /** Two surfaces at one moment. */
  export interface IPair {
    /** One surface. */
    readonly a: AutoMoviePhysicsSurfaceCrossing.ISurface;

    /** The other one. */
    readonly b: AutoMoviePhysicsSurfaceCrossing.ISurface;
  }

  /** What is asked of a pair at one moment. */
  export interface IProps extends IPair {
    /**
     * Metres that they have to keep. Absent, 0.
     *
     * @minimum 0
     */
    readonly least?: number;
  }

  /** The proof that two surfaces do not touch, made by `prove`. */
  export interface IProof {
    /**
     * Metres that they keep at least. It is the distance itself up to the errors only where
     * nothing cheaper proved enough. Infinite when one of them has no triangle.
     */
    readonly gap: number;

    /** Whether a piece of one lies within the other one, which is closed. */
    readonly nested: boolean;
  }

  /**
   * Prove that two surfaces keep more than a distance.
   *
   * Boxes in the frames of both are tried first, and the triangles only where these do not
   * suffice. An unbent surface keeps its local tree. Only surviving triangle pairs need world corners.
   *
   * @reference [FCL](https://github.com/flexible-collision-library/fcl): the descent of two trees
   *   to the least distance, each in the frame of its own surface
   * @returns The proof, or `null` where they come that near or nothing proves that they do not.
   */
  export function prove(props: IProps): IProof | null {
    return proveGap(props);
  }

  /** A proof, and the same two surfaces at another moment. */
  export interface IHeld extends IPair {
    /** What was proven. */
    readonly proof: IProof;
  }

  /**
   * Tell whether surfaces that moved are known to have room between them at their present places.
   *
   * As seen from one of them the other has moved by some metres. While these are fewer than the
   * proven gap, the two are apart now and `nested` is as it was. The proof keeps its first places,
   * so a slow drift adds up. What happened between the two moments is not told.
   *
   * @returns `false` when that is not known, also for a surface that was bent and for another
   *   shape.
   */
  export function holds(props: IHeld): boolean {
    return holdsGap(props);
  }

  /** One surface at the two ends of a time. Which vertices hang together stays as it was. */
  export interface IWayProps {
    /** At the beginning. */
    readonly from: AutoMoviePhysicsSurfaceCrossing.ISurface;

    /** At the end. */
    readonly to: AutoMoviePhysicsSurfaceCrossing.ISurface;

    /**
     * Greatest metres, at any moment, between a point of the surface and the straight line that
     * joins its places at both ends, at the same share of the time.
     *
     * With it the proofs hold for every motion that strays no farther. `Infinity` tells that
     * nothing is known of the motion, so no meeting is excluded. Absent, the surface moves as
     * `prepareWay` states.
     *
     * @minimum 0
     */
    readonly straying?: number;
  }

  /** A surface on its way, made by `prepareWay`, for any number of pairs. */
  export interface IWay {
    /** Metres by which a place of it may be wrong at either end, by error and by rounding. */
    readonly unsure: number;
  }

  /**
   * Join the ends of a way. What its proofs need of it alone is worked out once for all pairs.
   *
   * On the way an unbent surface turns evenly about one axis, by the lesser angle, while the middle
   * of its box goes straight. The vertices of a bent one go straight, each by itself. Two places do
   * not show whether a surface moved so, and one that a turning carrier takes along does not. A
   * caller that does not know it states `straying`, or the proofs are about this motion alone.
   */
  export function prepareWay(props: IWayProps): IWay {
    return prepareGapWay(props);
  }

  /** Two surfaces on their ways. */
  export interface ITravel {
    /** One surface. */
    readonly a: IWay;

    /** The other one. */
    readonly b: IWay;

    /**
     * Metres up to which surfaces only touch.
     *
     * @exclusiveMinimum 0
     */
    readonly tolerance: number;
  }

  /** The part of a time in which two surfaces may meet, in shares from 0 to 1. */
  export interface IMeeting {
    /** Before this moment they are proven apart. */
    readonly from: number;

    /** After this moment they are proven apart. */
    readonly to: number;
  }

  /**
   * Bound when two surfaces may meet on the motions that `prepareWay` states, or on any that stray
   * no farther than their ways allow, between two moments at which the caller knows how they stand.
   *
   * A pair that these motions move by less than the tolerance against each other, at every moment,
   * keeps what it has at the ends and needs no gap. To stand alike at both ends is not enough.
   * Whether two surfaces lie in each other at both ends alike is asked of the crossing at these
   * moments.
   *
   * @reference B. Mirtich, "Impulse-based dynamic simulation of rigid body systems", 1996,
   *   conservative advancement: a gap over the greatest speed of closing is a time without touch
   * @returns The time in which they may meet, not in which they do, or `null` where they are
   *   proven apart all the way. Where one of them bends it is the whole time.
   */
  export function boundMeeting(props: ITravel): IMeeting | null {
    return boundGapMeeting(props);
  }

  /** Two surfaces on their ways, which may lie in each other. */
  export interface ISinking extends ITravel {
    /**
     * Metres that they may lie in each other.
     *
     * @minimum 0
     */
    readonly depth: number;
  }

  /**
   * Prove that two surfaces that touch, such as a ball that lies on a floor, sink no deeper into
   * each other than the depth and the tolerance together, on the motions of their ways.
   *
   * A plane has to part them all the way but for that. Along a fixed direction the room between
   * them is the least of one minus the greatest of the other. Where every vertex goes straight it
   * is nowhere smaller than at the ends. The stated straying is taken off, and without one the
   * height of the arc on which a turn leads a vertex away from its straight way.
   *
   * @reference S. Boyd and L. Vandenberghe, "Convex Optimization", 2004, section 3.2.3: the
   *   pointwise minimum of concave functions is concave
   * @returns Whether one of the directions tried proves it.
   */
  export function sinksNoDeeper(props: ISinking): boolean {
    return proveShallowPassage(props);
  }
}
