import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { garmentContact } from "../internal/garment-contact/garmentContact";
import { garmentFriction } from "../internal/garment-contact/garmentFriction";
import { prepareStationaryGarmentSkin } from "../internal/garment-contact/prepareStationaryGarmentSkin";

/** Admission of one proposed interval. An unsafe or uncertain trial changes no input. */
export namespace AutoMoviePhysicsGarmentContact {
  export interface IMotion {
    /** Packed XYZ metres in physical particle order at the two ends. */
    readonly start: ArrayLike<number>;
    readonly end: ArrayLike<number>;
    /** Triangle triples using physical indices, with chart splits already welded. */
    readonly indices: ArrayLike<number>;
    /**
     * Bound on each vertex's departure from its chord over this interval in metres.
     * Use zero for linear travel. For a rotation through at most half a turn,
     * use a bound on the arc departure or subdivide the supplied motion.
     *
     * @minimum 0
     */
    readonly deviation: number;
    /**
     * Optional tighter bounds in physical vertex order, each in [0, deviation].
     * The broad phase uses deviation. A candidate needs only the largest
     * displacement bound among the vertices of each participating feature.
     */
    readonly vertexDeviations?: ArrayLike<number>;
  }

  export interface ITrial {
    readonly cloth: IMotion;
    readonly wearer?: IMotion;
    /** Required body-to-cloth mid-surface distance in metres. */
    readonly clearance: number;
    /** Required separation of nonincident cloth features in metres. */
    readonly selfClearance: number;
    /** Extra broad-phase reach in metres, independent of physical thickness. */
    readonly activation: number;
    /** Maximum unresolved fraction of the interval before refusing refinement. */
    readonly timeTolerance: number;
    /** Maximum number of interval tests per candidate pair. */
    readonly budget: number;
    /**
     * Collect near skin features at the final pose within clearance plus
     * activation. Only an admitted interval supplies contact candidates.
     */
    readonly collectSupport?: boolean;
    /**
     * The vertex each cloth particle becomes once its seams are closed. Cloth
     * features that will share one are incident already, as `NNExclusion` of
     * Codim-IPC 9c6cbe3a (Apache-2.0), `FEM/Shell/IMPLICIT_EULER.h`, leaves out
     * stitched pairs. Defaults to each particle itself.
     */
    readonly sewn?: ArrayLike<number>;
  }

  /** A material point on a physical triangle, in that face's corner order. */
  export interface IPoint {
    readonly face: number;
    readonly weights: readonly [number, number, number];
  }

  /** A geometric candidate for frictionless support, without an assigned load. */
  export interface ISupport {
    readonly cloth: IPoint;
    readonly wearer: IPoint;
    /** Unit vector pointing from the skin point to the cloth point. */
    readonly normal: IAutoMovieVector3;
    /** Actual distance minus clearance in metres. */
    readonly gap: number;
  }

  /** Earliest unproved interval, sorted by lower endpoint then face order. */
  export interface IWitness {
    readonly kind: "overlap" | "unresolved";
    readonly pair: "wearer" | "self";
    readonly clothFace: number;
    /** Face on the wearer or second cloth face. */
    readonly otherFace: number;
    /** Closed interval in normalized time. */
    readonly from: number;
    readonly to: number;
    /** Fraction at which the signed gap was sampled on the linear chords. */
    readonly time: number;
    /** Distance minus physical clearance, in metres. */
    readonly gap: number;
    /** Which of the two triangles owns the edge tested against the opposite face. */
    readonly edgeOn: "cloth" | "other";
    /** Local ordinal of the edge's first corner. */
    readonly edge: number;
  }

  export interface IReport {
    readonly candidates: number;
    readonly intervals: number;
    readonly first: IWitness | null;
    readonly unresolved: number;
    /** Nearby feature pairs, possibly shared by several incident faces. */
    readonly support?: readonly ISupport[];
  }

  export type Result = IAutoMovieResult<IReport, IAutoMovieGeometryError, IReport | null>;

  /**
   * Check two-sided triangle separation, including nonincident features of
   * neighboring faces. The caller establishes the intended side at rest.
   * Retry a refused interval from the previous accepted pose.
   */
  export function check(trial: ITrial): Result {
    return garmentContact(trial);
  }

  /** A snapshot of one stationary wearer, reused across cloth trials. */
  export interface IStationary {
    readonly check: (trial: ITrial & { wearer?: never }) => Result;
  }

  /**
   * Validate and snapshot the complete skin, reserving scratch space for
   * the indicated number of physical cloth particles. Each call to check
   * still tests the supplied cloth motion and its own clearance bounds.
   */
  export function prepareStationary(
    positions: ArrayLike<number>,
    indices: ArrayLike<number>,
    clothParticles: number,
  ): IAutoMovieResult<IStationary, IAutoMovieGeometryError, null> {
    return prepareStationaryGarmentSkin(positions, indices, clothParticles);
  }

  /** One cloth witness and the travel of its corresponding moving support point. */
  export interface IFriction {
    readonly start: IAutoMovieVector3;
    readonly before: IAutoMovieVector3;
    readonly projected: IAutoMovieVector3;
    readonly supportTravel: IAutoMovieVector3;
    readonly coefficient: number;
  }

  /** Return a corrected trial point. Recheck the complete interval after correction. */
  export function friction(
    input: IFriction,
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieGeometryError, null> {
    return garmentFriction(input);
  }
}
