import type {
  IAutoMovieConstraintError,
  IAutoMovieGarmentAerodynamics,
  IAutoMovieGarmentControl,
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentTopology,
  IAutoMovieMotionIndexedCloth,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { certifyGarmentControl } from "../internal/garment-control/certifyGarmentControl";
import { replayGarmentControl } from "../internal/garment-control/replayGarmentControl";
import { replayGarment } from "../internal/garment-motion/replayGarment";
import type { AutoMoviePhysicsSoftBody as Soft } from "../soft/AutoMoviePhysicsSoftBody";

/** Carry a worn garment through the motion of the body that wears it. */
export namespace AutoMoviePhysicsGarmentMotion {
  /** One rigid part of the wearer, drawn by convex shapes in its own frame. */
  export interface ISolid {
    readonly id: string;
    /** The solid it hangs from, or null for the first one. */
    readonly parent: string | null;
    readonly shapes: readonly IAutoMoviePhysicalShape[];
  }

  /** A surface that bends with the wearer. */
  export interface ISkin {
    /** Vertex triples of its outward faces. */
    readonly indices: readonly number[];
    /** World `XYZ` triples of its vertices at each pose of `approach`. */
    readonly approach: readonly Float64Array[];
    /** The same at each boundary sample. */
    readonly frames: readonly Float64Array[];
    /** Metres that it may stand out of the skin that the garment was fitted on. */
    readonly deviation: number;
  }

  /** The sewn garment and the body under it. */
  export interface IWorn {
    readonly wearer: string;
    /** Its particles are the domain's, in the domain's order. */
    readonly topology: IAutoMovieGarmentTopology;
    readonly pattern: IAutoMovieGarmentPattern;
    readonly fabric: IAutoMovieGarmentFabric;
    /** Largest extension per metre of flat cloth in any direction. */
    readonly stretch: number;
    /** Smallest metres between the skin and the middle of the cloth. */
    readonly clearance: number;
    /**
     * The wearer's rigid parts. The air blows around them, and a wearer without a `skin`
     * bears the cloth with them.
     */
    readonly solids: readonly ISolid[];
    /** The skin that the garment was fitted on, as it is drawn in every pose. */
    readonly skin?: ISkin;
    /**
     * World frames of the solids on the way from the stance that the garment was fitted
     * in, where the domain's rest positions lie, to the pose at step zero.
     */
    readonly approach: readonly (readonly IAutoMovieRigidTransform[])[];
    /** World frames of the solids at each boundary sample. */
    readonly frames: readonly (readonly IAutoMovieRigidTransform[])[];
    /** Ids of the closures that stay shut throughout. Absent: none. */
    readonly fastened?: readonly string[];
    /** The air around and inside the garment. Absent: no air acts on it. */
    readonly aerodynamics?: IAutoMovieGarmentAerodynamics;
    /** Cuts made in the cloth while it moves. Absent: none. */
    readonly cuts?: readonly ICut[];
    /** A coarser mesh to solve in the garment's place. Absent: the garment's own. */
    readonly control?: IAutoMovieGarmentControl;
  }

  /** A cut made in the cloth while it moves. */
  export type ICut = ILineCut | IBladeCut;

  /** A cut along a line of the flat cloth, at an even speed. */
  export interface ILineCut {
    readonly type: "line";
    readonly id: string;
    readonly panel: string;
    /** Points of the line in the panel's chart, in metres. */
    readonly points: readonly IAutoMovieVector2[];
    /** Seconds from step zero at which it begins and ends. */
    readonly start: number;
    readonly end: number;
  }

  /** A cut wherever a straight blade passes through the cloth. */
  export interface IBladeCut {
    readonly type: "blade";
    readonly id: string;
    /** World ends of the edge at each boundary sample, or null while it does not cut. */
    readonly edges: readonly (readonly [IAutoMovieVector3, IAutoMovieVector3] | null)[];
  }

  /** Where a worn garment lies on the way to the entry pose, and from step zero on. */
  export interface IHistory extends Soft.IHistory {
    /** Its particles once the body stands in each approach pose. */
    readonly approach: readonly Float64Array[];
    /**
     * The cloth with all its cuts, whose particles every pose lists. A particle that a cut
     * makes lies before it where the cloth it comes from does. Absent: the cloth stayed whole.
     */
    readonly cut?: { readonly topology: IAutoMovieGarmentTopology; readonly domain: IAutoMovieMotionIndexedCloth };
  }

  /** A solved garment under another one of the same wearer. */
  export interface ILayer {
    readonly id: string;
    /** Particles of its triangles. */
    readonly indices: readonly number[];
    /** Its fabric's thickness in metres. */
    readonly thickness: number;
    /** Its particles before the approach. */
    readonly start: readonly number[];
    readonly history: IHistory;
  }

  /**
   * Integrate a worn garment over the supplied boundaries.
   *
   * The body stands in for the domain's capsules of the same wearer. A solid takes part
   * if the cloth surrounds it, or if it is joined to one that the cloth surrounds, so an
   * arm that crosses the outside of a pair of trousers does not press them. Frame zero
   * lies on the entry pose and goes on at the speed of the wearer's first solid, so a take
   * that begins in the middle of a run does not brake the cloth.
   *
   * A piece of cloth that has come to rest sleeps, without any drift, until something
   * near it moves. Cloth in the air never sleeps.
   *
   * The joins of a boundary hold during the step that ends there, and those of step
   * zero hold during the approach.
   *
   * @param below The garments under this one, which move as they were solved and do not
   * feel it. They share this one's boundaries and approach poses.
   */
  export function replay(
    domain: IAutoMovieMotionIndexedCloth,
    boundaries: readonly IAutoMovieSoftBodyBoundarySample[],
    worn: IWorn,
    below: readonly ILayer[] = [],
  ): IAutoMovieResult<IHistory, IAutoMovieConstraintError, null> {
    return worn.control
      ? replayGarmentControl(domain, boundaries, worn, worn.control, below)
      : replayGarment(domain, boundaries, worn, below);
  }

  /**
   * Measure what a coarser mesh shows of one motion against the full solve of it.
   *
   * @param full History without the `control` of `worn`.
   * @param shown History with it.
   * @param below The garments under this one as they lie beside `shown`.
   */
  export function certify(
    domain: IAutoMovieMotionIndexedCloth,
    boundaries: readonly IAutoMovieSoftBodyBoundarySample[],
    worn: IWorn & Required<Pick<IWorn, "control">>,
    full: IHistory,
    shown: IHistory,
    below: readonly ILayer[] = [],
  ): IAutoMovieResult<IAutoMovieGarmentControl.ICertificate, IAutoMovieConstraintError, null> {
    return certifyGarmentControl(domain, boundaries, worn, full, shown, below);
  }
}
