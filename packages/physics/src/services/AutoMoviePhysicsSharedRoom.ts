import { judgeSharedRoom } from "../internal/shared-room/judgeSharedRoom";
import type { AutoMoviePhysicsSurfaceCrossing } from "./AutoMoviePhysicsSurfaceCrossing";

/** Tell whether two bodies fill the same room, also where no edge of one goes into the other. */
export namespace AutoMoviePhysicsSharedRoom {
  /**
   * What is asked of one pair.
   *
   * A place has on each surface the label of the nearest place there. It is asked where both labels
   * are, and it lies too deep where it lies deeper below both surfaces than is admitted between
   * them and the tolerance together.
   */
  export interface IProps {
    /** One surface. */
    readonly a: AutoMoviePhysicsSurfaceCrossing.IJudgedSide;

    /** The other one. */
    readonly b: AutoMoviePhysicsSurfaceCrossing.IJudgedSide;

    /**
     * Metres that the pair always admits. Absent, 0.
     *
     * @minimum 0
     */
    readonly give?: number;

    /** The present allowances of the pair. Absent, none. */
    readonly allowances?: readonly AutoMoviePhysicsSurfaceCrossing.IJudgedAllowance[];

    /**
     * Metres up to which bodies only touch.
     *
     * @exclusiveMinimum 0
     */
    readonly tolerance: number;

    /**
     * Greatest number of tests: a cut of a piece of room, a search for the nearest triangle or for
     * the inside each count as one. `Infinity` sets no limit.
     *
     * @minimum 0
     */
    readonly budget: number;
  }

  /** What is known of the room of one pair. */
  export type IVerdict = IShared | IUnshared;

  /** Two bodies that share a place deeper than the give and the tolerance together. */
  export interface IShared {
    readonly type: "shared";

    /** Tests that were spent. */
    readonly tests: number;

    /** A place inside both bodies, in the world, metres. */
    readonly point: readonly [number, number, number];

    /**
     * Metres from that place to the nearer surface at least, so a ball of this radius lies in both
     * bodies. Another place may lie deeper.
     */
    readonly depth: number;

    /** Metres admitted there. */
    readonly allowed: number;

    /** Whether an allowance admits this place. Then no place that is asked lies too deep. */
    readonly permitted: boolean;
  }

  /** A pair of which no common place is told. */
  export interface IUnshared {
    /**
     * - `none`: no place that is asked lies too deep. The bodies may touch, stand apart or share
     *   less than that, which `AutoMoviePhysicsSurfaceGap` tells.
     * - `open`: not known. The deepest ball rests on edges or corners that point into the room and is
     *   within a hundredth as great as is admitted, a room lies too close to a border of two regions,
     *   the error of the vertices or the rounding of the numbers is too great for this tolerance, or
     *   the places of the vertices overflow.
     * - `budget`: not known, for the tests were used up.
     * - `unsupported`: a surface is not closed, so it holds no room.
     */
    readonly type: "none" | "open" | "budget" | "unsupported";

    /** Tests that were spent. */
    readonly tests: number;
  }

  /**
   * Seek a place that lies too deep below both surfaces.
   *
   * `AutoMoviePhysicsSurfaceCrossing` measures the edges of one body in the other. This asks for
   * the room itself, so it finds equal bodies in one place, a body whose edges all lie on the
   * surface around it, and bars that overlap along their axis.
   *
   * The way from the middle of any ball in both bodies to the nearest place of their surfaces ends
   * on a face, on an edge or at a corner. So sections over all of these at a height just below the
   * limit meet every such way. What lies nearer than that to either surface is cut off them, and
   * each piece that is left lies on one side of both as a whole. Where nothing is left in both,
   * there is no such ball, whatever it rests on.
   *
   * A surface that lies inside its own body, as that of overlapping pieces does, bounds the room as
   * well. A nearby triangle too narrow to establish its normal or the width of its section leaves
   * the search open unless another section establishes a violation.
   */
  export function judge(props: IProps): IVerdict {
    return judgeSharedRoom(props);
  }
}
