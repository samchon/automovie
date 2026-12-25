import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsGarmentSheet } from "../garment/AutoMoviePhysicsGarmentSheet";
import { clothBendingLength } from "../internal/cloth-properties/clothBendingLength";
import { clothFlexuralRigidity } from "../internal/cloth-properties/clothFlexuralRigidity";
import { prepareClothProperties } from "../internal/cloth-properties/prepareClothProperties";

/** Resolve general sheet cloth thickness and flexural rigidity from explicit material properties. */
export namespace AutoMoviePhysicsClothProperties {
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
  export function flexuralRigidity(props: IRigidityProps): number {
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
  export function bendingLength(props: IBendingLengthProps): number {
    return clothBendingLength(props.density, props.gravity, props.bending);
  }

  /**
   * Resolve a sheet cloth record from explicit material properties, reporting
   * named `missing` findings when required thickness or bending inputs are
   * omitted and `range` findings for any out-of-range explicit values.
   * Optional `warp`, `weft`, and `shear` default to `null` (inextensible /
   * unshearable) and optional `damping` is omitted when unstated.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieStagingResult<
    AutoMoviePhysicsGarmentSheet.ICloth,
    AutoMoviePhysicsGarmentSheet.ICloth
  > {
    return prepareClothProperties(props);
  }
}
