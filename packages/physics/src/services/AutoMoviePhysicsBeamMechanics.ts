import type {
  IAutoMovieRigMass,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { criticalHingeDamping } from "../internal/beam-mechanics/criticalHingeDamping";
import { measureCircularSection } from "../internal/beam-mechanics/measureCircularSection";
import { prepareBeamHinges } from "../internal/beam-mechanics/prepareBeamHinges";
import * as subtreeTurningInertiaModule from "../internal/beam-mechanics/subtreeTurningInertia";
import { taperedBeamHingeStiffness } from "../internal/beam-mechanics/taperedBeamHingeStiffness";

/** Tapered beam hinge elasticity, subtree turning inertia, and viscous critical damping. */
export namespace AutoMoviePhysicsBeamMechanics {
  /** Geometric and elastic inputs of a linearly tapered round cantilever. */
  export interface ITaperedBeam {
    /**
     * Length of the beam, m.
     *
     * @exclusiveMinimum 0
     */
    readonly length: number;

    /**
     * Radius at the base of the beam, m.
     *
     * @exclusiveMinimum 0
     */
    readonly radius: number;

    /**
     * Radius at the tip of the beam, m.
     *
     * @exclusiveMinimum 0
     */
    readonly tip: number;

    /**
     * Young's modulus, Pa.
     *
     * @exclusiveMinimum 0
     */
    readonly stiffness: number;
  }

  /** Inputs for torsional viscous damping `c = 2 ζ √(k J)`. */
  export interface ICriticalDampingProps {
    /**
     * Torsional stiffness `k`, N·m/rad.
     *
     * @exclusiveMinimum 0
     */
    readonly stiffness: number;

    /**
     * Rotational inertia `J` about the hinge axis, kg·m².
     *
     * @exclusiveMinimum 0
     */
    readonly inertia: number;

    /**
     * Dimensionless damping ratio `ζ`.
     *
     * @minimum 0
     */
    readonly damping: number;
  }

  /** Directed joint transform connecting a parent link to a child link. */
  export interface IJointEdge {
    /** Parent link identifier. */
    readonly parent: string;

    /** Child link identifier. */
    readonly child: string;

    /** Child link rest frame relative to the parent link. */
    readonly frame: IAutoMovieRigidTransform;
  }

  /** Link identifier paired with its rest mass properties, or `null` when unknown. */
  export interface ILinkMass {
    /** Link identifier. */
    readonly id: string;

    /** Mass properties in the link's frame, or `null` when unstated. */
    readonly mass: IAutoMovieRigMass | null;
  }

  /** Inputs for aggregating rotational inertia of a link and its carried subtree. */
  export interface ISubtreeInertiaProps {
    /** Identifier of the root link of the carried subtree. */
    readonly link: string;

    /** Hinge axis direction stated in `link`'s own frame. */
    readonly axis: IAutoMovieVector3;

    /** Directed joint edges of the rig tree. */
    readonly joints: readonly IJointEdge[];

    /** Mass records for links in the rig. */
    readonly links: readonly ILinkMass[];
  }

  /** An elastic beam and the hinge that stands for it. */
  export interface IHingedBeam
    extends ITaperedBeam, Pick<ISubtreeInertiaProps, "axis" | "link"> {
    /**
     * Dimensionless damping ratio `ζ`.
     *
     * @minimum 0
     */
    readonly damping: number;
  }

  /** Inputs for computing equivalent hinge stiffness, inertia, and damping of a beam joint. */
  export interface IBeamHingeProps extends IHingedBeam, ISubtreeInertiaProps {}

  /** All elastic beams of one rig. */
  export interface IBeamHingesProps
    extends Pick<ISubtreeInertiaProps, "joints" | "links"> {
    /** The beams, each named by the link that it turns. */
    readonly beams: readonly IHingedBeam[];
  }

  /** Equivalent hinge spring and damping parameters for a tapered elastic beam. */
  export interface IBeamHinge {
    /**
     * Equivalent base torsional stiffness, N·m/rad, or `null` when a measure of
     * the beam is refused or the stiffness leaves the numerical range. Only a
     * beam without end has 0.
     */
    readonly stiffness: number | null;

    /** Carried subtree turning inertia about the hinge axis, kg·m², or `null` when any carried mass is unknown. */
    readonly inertia: number | null;

    /** Viscous torsional damping coefficient, N·m·s/rad, or `null` when inertia or stiffness is unavailable. */
    readonly damping: number | null;

    /** Internal beam bending introduces no Coulomb rubbing friction. */
    readonly friction: 0;
  }

  /** Second moment of area `I = π r⁴ / 4` of a solid circular cross-section, m⁴. */
  export function circularSecondMoment(
    radius: number,
  ): IAutoMovieStagingResult<number> {
    return measureCircularSection(radius);
  }

  /** Equivalent base hinge torsional stiffness `k = 3 E I (t / r) / L`, N·m/rad. */
  export function hingeStiffness(
    beam: ITaperedBeam,
  ): IAutoMovieStagingResult<number> {
    return taperedBeamHingeStiffness(beam);
  }

  /** Viscous torsional damping coefficient `c = 2 ζ √(k J)`, N·m·s/rad. */
  export function criticalDamping(
    props: ICriticalDampingProps,
  ): IAutoMovieStagingResult<number> {
    return criticalHingeDamping(props);
  }

  /**
   * Turning inertia of a link and all links carried by it about an axis through
   * the link's origin, kg·m². Missing masses give warnings, invalid axes
   * or mass properties give errors, and either leaves the inertia unknown.
   * Findings name a link before the links it carries, in joint order.
   */
  export function subtreeTurningInertia(
    props: ISubtreeInertiaProps,
  ): IAutoMovieStagingResult<number | null, null> {
    return subtreeTurningInertiaModule.subtreeTurningInertia(props);
  }

  /**
   * Compute equivalent hinge stiffness, carried subtree turning inertia, and
   * viscous damping for an elastic tapered beam joint, reporting findings for
   * missing carried masses or out-of-range beam parameters.
   */
  export function beamHinge(
    props: IBeamHingeProps,
  ): IAutoMovieStagingResult<IBeamHinge, IBeamHinge> {
    const { joints, links } = props;
    return prepareBeamHinges({ joints, links, beams: [props] })[0]!;
  }

  /**
   * Compute {@link beamHinge} for every beam of one rig, in the order of the
   * beams, each with its own findings. The rig is indexed once, and the beams
   * share the masses that they carry.
   */
  export function beamHinges(
    props: IBeamHingesProps,
  ): readonly IAutoMovieStagingResult<IBeamHinge, IBeamHinge>[] {
    return prepareBeamHinges(props);
  }
}
