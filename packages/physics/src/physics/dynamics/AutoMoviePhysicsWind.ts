import type { IAutoMovieGeometryKernelError } from "@automovie/geometry";
import type {
  IAutoMovieResult,
  IAutoMovieVector3,
  IAutoMovieWind,
} from "@automovie/interface";

import type { IWindFinding } from "../../internal/wind/IWindFinding";
import { answerWind } from "../../internal/wind/answerWind";
import { prepareBranchSway } from "../../internal/wind/prepareBranchSway";
import { prepareLeafSway } from "../../internal/wind/prepareLeafSway";
import { prepareWindField } from "../../internal/wind/prepareWindField";
import { readWind } from "../../internal/wind/readWind";

/** The air's velocity, and how branches and leaves answer it. */
export namespace AutoMoviePhysicsWind {
  /** A wind prepared once. */
  export interface IField {
    /** The air's velocity at a world point and film second, metres per second. */
    at: (point: IAutoMovieVector3, t: number) => IAutoMovieVector3;

    /** Upper bound on speed in m/s. It can be infinite for unbounded shear. */
    peak: number;

    /** Kilograms per cubic metre of what flows. Absent, that of air at sea level. */
    density?: number;
  }

  /** A tapered branch or stalk. */
  export interface IBranch extends IBeam {
    /** Its base, world metres. */
    base: IAutoMovieVector3;

    /** Its direction at rest, unit, world. */
    direction: IAutoMovieVector3;
  }

  /** A tapered beam wherever it stands: a branch, a stalk or a leaf on its stem. */
  export interface IBeam {
    /**
     * Its length, metres, positive.
     *
     * @exclusiveMinimum 0
     */
    length: number;

    /**
     * The radius at its base, metres, positive.
     *
     * @exclusiveMinimum 0
     */
    radius: number;

    /**
     * The radius at its tip, metres, positive.
     *
     * @exclusiveMinimum 0
     */
    tip: number;

    /**
     * Young's modulus, pascals, positive.
     *
     * @exclusiveMinimum 0
     */
    stiffness: number;

    /**
     * Kilograms per cubic metre, positive.
     *
     * @exclusiveMinimum 0
     */
    density: number;

    /**
     * The leaf area it carries, square metres, not negative.
     *
     * @minimum 0
     */
    leaves: number;

    /**
     * Drag coefficient across it and its leaves. Absent, 1.
     *
     * @minimum 0
     */
    drag?: number;

    /**
     * The damping ratio, above 0. From 1 on it swings back without passing its rest.
     *
     * @exclusiveMinimum 0
     */
    damping: number;
  }

  /** A branch's bend at one second. */
  export interface IBend {
    /** The tip's displacement, world metres. */
    tip: IAutoMovieVector3;

    /**
     * The turn at a ratio of the length, 0 base to 1 tip, degrees.
     * Throws `RangeError` if `ratio` is non-finite or outside `[0, 1]`.
     */
    angle: (ratio: number) => number;

    /** The unit axis it turns about, world. */
    axis: IAutoMovieVector3;
  }

  /** A branch's bend by film second. */
  export interface ISway {
    /** Read the bend at one film second. */
    (t: number): IBend;

    /**
     * Upper bound on the tip's turn at every second, degrees: the turn when all
     * gusts push at once, or under `IField.peak` in a custom field.
     */
    readonly peak: number;
  }

  /**
   * How every leaf of one kind turns in one wind, as numbers a shader reads at
   * each leaf.
   *
   * A leaf whose rest midpoint `m` lies `d` from its base, `d` unit, turns
   * rigidly about its base by `atan(slope * p)` toward the wind across it,
   * about `d × across`, where
   *
   * - `across = s(m.y) * (mean - d (d · mean))`, `s(y) = (max(0, y) /
   *   shear.height)^shear.exponent` or 1 without shear;
   * - `p = |across|² * (1 + Σ gain_i cos(phase_i + wavenumber_i (direction · m) -
   *   rate_i t))`.
   *
   * That is the tip's turn `sway` gives the same beam at that place.
   */
  export interface ILeaves {
    /** The mean velocity at the shear's height, or anywhere without shear, m/s. */
    mean: IAutoMovieVector3;

    /** The unit direction the mean blows, or zero in still air. */
    direction: IAutoMovieVector3;

    /** The shear, or `null` for a uniform mean. */
    shear: IAutoMovieWind.IShear | null;

    /** The tangent of the tip's turn per square metre per square second. */
    slope: number;

    /** The gusts, as the leaves answer them; none in steady or still air. */
    harmonics: readonly IGust[];

    /**
     * The greatest turn, degrees, of a leaf whose midpoint is no higher than
     * `top`, world metres; `top` is read only under shear.
     */
    peak(top: number): number;
  }

  /** One gust harmonic as a leaf answers it. */
  export interface IGust {
    /** Factor on the mean load. */
    gain: number;

    /** Radians per metre along the wind. */
    wavenumber: number;

    /** Radians per second by which the phase falls. */
    rate: number;

    /** Phase at the origin at second 0, radians. */
    phase: number;
  }

  /** Whether a finding is about the wind or about the beam in it. */
  export type RefusalKind = "gusts" | "branch";

  /**
   * Prepare steady wind, optionally with the stated power-law shear.
   *
   * A positive shear exponent gives zero speed at and below world height zero;
   * zero gives uniform flow, as MuJoCo's `option.wind`. Longitudinal gusts follow the Kaimal spectrum (TurbSim v2, eq. 23)
   * in sixteen logarithmic bands from L/64 to 64L, normalized to the declared
   * intensity and carried downstream by the mean flow.
   *
   * @returns The wind. A shear or gusts whose numbers have no meaning are left out of it, a
   *   density without one is that of air, and each stands beside it as an error.
   * @see NREL/TP-5000-60429, Wind Resource Assessment, eq. 4-2.
   */
  export function prepare(
    wind: IAutoMovieWind,
  ): IAutoMovieResult<IField, IAutoMovieGeometryKernelError<RefusalKind>> {
    const errors: IWindFinding[] = [];
    return answerWind(prepareWindField(readWind(wind, errors)), errors);
  }

  /**
   * Prepare how a branch, a stalk or a blade of grass sways in a wind.
   *
   * Pose a drawn branch by `angle` along its length. The wind's seed is the only seed.
   *
   * A tapered cantilever uses the wind at its rest midpoint as a uniform
   * transverse load over the length. Gusts from `prepare` drive one damped
   * mode about the mean load. A custom field is read as a quasi-static load.
   *
   * Follows Habel, Kusternig and Wimmer 2009, "Physically guided animation of
   * trees", sections 4.1, 4.2 and 5.2.
   *
   * @param branch The branch.
   * @param field The wind.
   * @returns Its bend by film second. Each number of the branch without a meaning stands
   *   beside it as an error: without a length, a radius or a stiffness the branch stands
   *   still, without a density or a damping it follows each gust at once, and without a
   *   direction it stands upright.
   */
  export function sway(
    branch: IBranch,
    field: IField,
  ): IAutoMovieResult<ISway, IAutoMovieGeometryKernelError<RefusalKind>> {
    const errors: IWindFinding[] = [];
    return answerWind(prepareBranchSway(branch, field, errors), errors);
  }

  /**
   * Prepare how the leaves of one kind turn on their stems in a wind.
   *
   * Each leaf is one beam that turns rigidly about its base by the tip's turn
   * that `sway` gives the same beam at its place: its blade's area in `leaves`,
   * its stem's measures in the rest. A drawn leaf turns with no other state, so
   * any second is drawn alone.
   *
   * @param beam The stem and its blade.
   * @param wind The wind, the same that bends the limbs.
   * @returns The numbers of {@link ILeaves}, with the errors that `prepare` tells of the wind
   *   and `sway` of the beam.
   */
  export function leaves(
    beam: IBeam,
    wind: IAutoMovieWind,
  ): IAutoMovieResult<ILeaves, IAutoMovieGeometryKernelError<RefusalKind>> {
    const errors: IWindFinding[] = [];
    return answerWind(prepareLeafSway(beam, wind, errors), errors);
  }
}
