import { holdsGap } from "../internal/surface-gap/holdsGap";
import { proveGap } from "../internal/surface-gap/proveGap";
import { provePassage } from "../internal/surface-gap/provePassage";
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
   * suffice. No vertex of an unbent surface is carried into the world.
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
   * Tell whether surfaces that moved are known to have room between them still.
   *
   * As seen from one of them the other has moved by some metres. While these are fewer than the
   * proven gap they have not met on the way, and `nested` holds as well. The proof keeps its
   * first places, so a slow drift adds up.
   *
   * @returns `false` when that is not known, also for a surface that was bent and for another
   *   shape.
   */
  export function holds(props: IHeld): boolean {
    return holdsGap(props);
  }

  /** One surface at the two ends of a time. Which vertices hang together stays as it was. */
  export interface IWay {
    /** At the beginning. */
    readonly from: AutoMoviePhysicsSurfaceCrossing.ISurface;

    /** At the end. */
    readonly to: AutoMoviePhysicsSurfaceCrossing.ISurface;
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

  /**
   * Prove that two surfaces do not meet between two moments at which the caller knows how they
   * stand.
   *
   * An unbent surface turns evenly about one axis while its middle goes straight. The vertices of
   * a bent one go straight, each by itself. A pair that moves as one, by less than the
   * tolerance against each other, keeps what it has at the ends and needs no gap.
   *
   * @reference B. Mirtich, "Impulse-based dynamic simulation of rigid body systems", 1996,
   *   conservative advancement: a gap over the greatest speed of closing is a time without touch
   * @returns Whether it is proven. `false` says that they may meet, not that they do.
   */
  export function staysApart(props: ITravel): boolean {
    return provePassage(props);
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
   * each other between two moments than the depth and the tolerance together.
   *
   * A plane has to part them all the way but for that. Along a fixed direction the room between
   * them is the least of one minus the greatest of the other. Where every vertex goes straight it
   * is nowhere smaller than at the ends. A turn leads a vertex away from its straight way by no
   * more than the height of its arc, which is taken off.
   *
   * @reference S. Boyd and L. Vandenberghe, "Convex Optimization", 2004, section 3.2.3: the
   *   pointwise minimum of concave functions is concave
   * @returns Whether one of the directions tried proves it.
   */
  export function sinksNoDeeper(props: ISinking): boolean {
    return proveShallowPassage(props);
  }
}
