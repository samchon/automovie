import type { IAutoMovieStagingResult } from "@automovie/interface";

import { clothBendingLength } from "../internal/cloth-properties/clothBendingLength";
import { clothFlexuralRigidity } from "../internal/cloth-properties/clothFlexuralRigidity";
import { prepareClothProperties } from "../internal/cloth-properties/prepareClothProperties";

/** Resolve general flexible sheet thickness and flexural rigidity from explicit material properties. */
export namespace AutoMoviePhysicsClothProperties {
  /** Resolved mechanical properties of a flexible thin sheet. */
  export interface ISheet {
    /** Material identifier. */
    readonly id: string;

    /** Full thickness, m. */
    readonly thickness: number;

    /** Extensional stiffness along the primary material axis, N/m, or `null` for inextensible. */
    readonly warp: number | null;

    /** Extensional stiffness along the orthogonal material axis, N/m, or `null` for inextensible. */
    readonly weft: number | null;

    /** In-plane shear stiffness, N/m, or `null` for unshearable. */
    readonly shear: number | null;

    /** Flexural rigidity per unit width, N·m. */
    readonly bending: number;

    /** Kelvin-Voigt retardation time, s. Absent, omitted. */
    readonly damping?: number;
  }
  /** Explicit inputs for Peirce's flexural rigidity law `B = density * gravity * bendingLength^3`. */
  export interface IRigidityProps {
    /**
     * Areal mass density, kg/m².
     *
     * @exclusiveMinimum 0
     */
    readonly density: number;

    /**
     * Gravitational acceleration magnitude, m/s².
     *
     * @exclusiveMinimum 0
     */
    readonly gravity: number;

    /**
     * Cantilever bending length `c`, m.
     *
     * @minimum 0
     */
    readonly bendingLength: number;
  }

  /** Explicit inputs for cantilever bending length `c = (B / (density * gravity))^(1/3)`. */
  export interface IBendingLengthProps {
    /**
     * Areal mass density, kg/m².
     *
     * @exclusiveMinimum 0
     */
    readonly density: number;

    /**
     * Gravitational acceleration magnitude, m/s².
     *
     * @exclusiveMinimum 0
     */
    readonly gravity: number;

    /**
     * Flexural rigidity per unit width `B`, N·m.
     *
     * @minimum 0
     */
    readonly bending: number;
  }

  /** Material inputs for resolving sheet cloth properties. */
  export interface IProps {
    /** Material identifier. Absent, `"cloth"`. */
    readonly id?: string;

    /**
     * Areal mass density, kg/m².
     *
     * @exclusiveMinimum 0
     */
    readonly density: number;

    /**
     * Gravitational acceleration magnitude, m/s². Required when deriving
     * flexural rigidity from `bendingLength`.
     *
     * @exclusiveMinimum 0
     */
    readonly gravity?: number;

    /**
     * Full thickness, m. Takes precedence over `bulkDensity`.
     *
     * @exclusiveMinimum 0
     */
    readonly thickness?: number;

    /**
     * Bulk mass density, kg/m³, used as `thickness = density / bulkDensity`
     * when `thickness` is omitted.
     *
     * @exclusiveMinimum 0
     */
    readonly bulkDensity?: number;

    /**
     * Flexural rigidity per unit width, N·m. Takes precedence over
     * `bendingLength`.
     *
     * @minimum 0
     */
    readonly bending?: number;

    /**
     * Cantilever bending length `c`, m, used with `gravity` to derive
     * `bending = density * gravity * c^3` when `bending` is omitted.
     *
     * @minimum 0
     */
    readonly bendingLength?: number;

    /**
     * Extensional stiffness along the warp, N/m, or `null` for inextensible.
     * Absent, `null`.
     *
     * @minimum 0
     */
    readonly warp?: number | null;

    /**
     * Extensional stiffness along the weft, N/m, or `null` for inextensible.
     * Absent, `null`.
     *
     * @minimum 0
     */
    readonly weft?: number | null;

    /**
     * In-plane shear stiffness, N/m, or `null` for unshearable. Absent, `null`.
     *
     * @minimum 0
     */
    readonly shear?: number | null;

    /**
     * Kelvin-Voigt retardation time, s. Absent, omitted.
     *
     * @minimum 0
     */
    readonly damping?: number;
  }

  /**
   * Compute flexural rigidity per unit width `B = density * gravity * bendingLength^3`
   * in N·m by Peirce's cantilever bending law.
   */
  export function flexuralRigidity(
    props: IRigidityProps,
  ): IAutoMovieStagingResult<number> {
    return clothFlexuralRigidity(
      props.density,
      props.gravity,
      props.bendingLength,
    );
  }

  /**
   * Compute cantilever bending length `c = (bending / (density * gravity))^(1/3)`
   * in metres by the inverse of Peirce's law.
   */
  export function bendingLength(
    props: IBendingLengthProps,
  ): IAutoMovieStagingResult<number> {
    return clothBendingLength(props.density, props.gravity, props.bending);
  }

  /**
   * Resolve a flexible sheet material record from explicit physical properties,
   * reporting named `missing` findings when required thickness or bending
   * inputs are omitted and `range` findings for any out-of-range explicit
   * values. Optional `warp`, `weft`, and `shear` default to `null`
   * (inextensible / unshearable) and optional `damping` is omitted when
   * unstated.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieStagingResult<ISheet, ISheet> {
    return prepareClothProperties(props);
  }
}
