import type {
  IAutoMovieRigLoose,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { prepareBallSweep } from "../internal/clearance/prepareBallSweep";
import { readLooseSweepCells } from "../internal/clearance/readLooseSweepCells";
import type { AutoMoviePhysicsClearance } from "./AutoMoviePhysicsClearance";

/**
 * Conservative-advancement straight-line swept-ball clearance against rigid
 * link solids, static world-bounded obstacles, and deformable simplicial loose
 * parts at one posed instant.
 */
export namespace AutoMoviePhysicsBallSweep {
  /** One rigid or static obstacle entry matching a prepared clearance pair slot. */
  export interface ISolidObstacle {
    /** Caller-assigned identifier returned on overlap or hit. */
    readonly id: string;

    /** Owning body index for dynamic links; omit for static world obstacles. */
    readonly body?: number;

    /** Whether a dynamic body's link is present at this instant (defaults to `true`). */
    readonly active?: boolean;

    /** World AABB for broadphase segment pruning of static obstacles (metres). */
    readonly bounds?: IAutoMovieWorldBounds;

    /**
     * Whether the link is one convex solid: a box, sphere, capsule, cylinder or
     * hull. Two readings then bound the gap over the rest of a line. Never set
     * it for a mesh, a terrain or several solids, whose gap can fall faster
     * than that bound. With static bounds this also certifies a shallow
     * approach to a support when the line allows contact at its end.
     */
    readonly convex?: boolean;
  }

  /** One deformable simplicial mesh (cord, sheet, or volume) at one posed instant. */
  export interface ILooseObstacle {
    /** Caller-assigned identifier returned on overlap or hit. */
    readonly id: string;

    /** Owning body index for exclusion filtering; omit when independent. */
    readonly body?: number;

    /** Vertex count per cell: 2 (cord segment), 3 (sheet triangle), or 4 (volume tetrahedron). */
    readonly corners: 2 | 3 | 4;

    /** Half-thickness or cord radius added to the probe ball radius (metres, `>= 0`). */
    readonly radius: number;

    /** Posed vertex coordinates `[x0, y0, z0, ...]` in world space (metres). */
    readonly points: Float32Array;

    /** Flat cell vertex indices of length `corners * cellCount`. */
    readonly cells: Uint32Array;
  }

  /** Extracted rest cell topology and thickness radius of a loose part. */
  export interface ILooseCells {
    readonly corners: 2 | 3 | 4;
    readonly cells: Uint32Array;
    readonly radius: number;
  }

  /** Prepared probe ball descriptor within the clearance reader's link and pair arrays. */
  export interface IProbe {
    /** Link index of the probe sphere inside `places` (offset `7 * link`). */
    readonly link: number;

    /** First pair index in `distances` corresponding to `solids[0]`. */
    readonly pairOffset: number;

    /** Inflated probe ball radius in metres (including `slack`), used for AABB and loose-cell queries. */
    readonly radius: number;
  }

  /** Straight-line sweep request from `from` to `to` for one prepared probe ball. */
  export interface ILine {
    readonly from: IAutoMovieVector3;
    readonly to: IAutoMovieVector3;
    readonly probe: IProbe;

    /** Body indices excluded from this sweep. Absent, all active bodies count. */
    readonly excluded?: ReadonlySet<number>;

    /** Obstacle identifiers allowed to intersect this sweep. Absent, none allowed. */
    readonly allowed?: ReadonlySet<string>;

    /**
     * When `true`, exclude a shallow contact at the destination after positive
     * travel (signed distance in `(-2 * slack, 0)`). This includes the
     * connected overlap due to inflation alone where a static convex
     * obstacle's bounds prove the ball stays outside until the end.
     * The origin always counts.
     */
    readonly ignoreEndTouch?: boolean;
  }

  /** Scene state and prepared clearance reader bound for repeated sweeps at one instant. */
  export interface IProps {
    /** Probe inflation available for advancement and endpoint support (metres, `> 0`). */
    readonly slack: number;

    /** Prepared clearance reader over probe-solid pairs. */
    readonly distances: AutoMoviePhysicsClearance.Reader;

    /** Link world poses `[x, y, z, qx, qy, qz, qw, ...]` at this instant (not mutated). */
    readonly places: Float64Array;

    /** Rigid and static obstacles aligned with `distances` pairs starting at `probe.pairOffset`. */
    readonly solids: readonly ISolidObstacle[];

    /** Deformable loose parts posed at this instant. */
    readonly loose: readonly ILooseObstacle[];
  }

  /** No active obstacle intersected the swept ball along `[from, to]`. */
  export interface IClear {
    readonly type: "clear";
  }

  /** An obstacle already overlapped the ball at `from` (`fraction = 0`). */
  export interface IInitialOverlap {
    readonly type: "initial-overlap";
    readonly obstacle: string;
  }

  /** The first unsafe sample and the preceding certified prefix, both in shares of the line. */
  export interface IHit {
    readonly type: "hit";
    readonly obstacle: string;
    /**
     * The distance or interpolation bound leaves contact unresolved. The safe
     * share is zero at an unresolved origin. The unsafe share is one when the
     * slack is finer than the spacing of the travel, so nothing beyond the safe
     * share could be sampled.
     */
    readonly undecided?: true;
    readonly safeFraction: number;
    readonly unsafeFraction: number;
  }

  /** Outcome of a straight-line swept-ball clearance query. */
  export type ISweep = IClear | IInitialOverlap | IHit;

  /** Evaluates straight-line swept-ball clearance queries against the bound instant. */
  export type Reader = (line: ILine) => ISweep;

  /**
   * Bind one posed instant for repeated straight-line swept-ball clearance queries.
   */
  export function prepare(props: IProps): Reader {
    return prepareBallSweep(props);
  }

  /**
   * Extract simplicial cell topology and half-thickness radius from a loose-part declaration.
   */
  export function readLooseCells(loose: IAutoMovieRigLoose): ILooseCells | null {
    return readLooseSweepCells(loose);
  }
}
