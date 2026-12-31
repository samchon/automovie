import type { IAutoMovieGeometryKernelError } from "@automovie/geometry";
import type {
  IAutoMovieResult,
  IAutoMovieVector3,
  IAutoMovieWind,
} from "@automovie/interface";

import type { IWindFinding } from "../../internal/wind/IWindFinding";
import { answerWind } from "../../internal/wind/answerWind";
import { prepareBeamSway } from "../../internal/wind/prepareBeamSway";
import { preparePlateSway } from "../../internal/wind/preparePlateSway";
import { prepareWindField } from "../../internal/wind/prepareWindField";
import { readWind } from "../../internal/wind/readWind";

/** The air's velocity, and how elastic beams and the plates that they carry answer it. */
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

  /** A tapered beam that is held at its base and free at its tip. */
  export interface ICantilever extends IBeam {
    /** Its base, world metres. */
    base: IAutoMovieVector3;

    /** Its direction at rest, unit, world. */
    direction: IAutoMovieVector3;
  }

  /** An elastic round beam that tapers from its base to its tip, wherever it stands. */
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
     * The area of the plates it carries, square metres, not negative. The flow meets all of
     * it, spread evenly over the length.
     *
     * @minimum 0
     */
    area: number;

    /**
     * Drag coefficient across it and its plates. Absent, 1 is assumed and told, that of a
     * cylinder across the flow.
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

  /** A beam's bend at one second. */
  export interface IBend {
    /** The tip's displacement, world metres. */
    tip: IAutoMovieVector3;

    /**
     * The turn at a ratio of the length, 0 base to 1 tip, degrees.
     * Throws `RangeError` if `ratio` is outside `[0, 1]`.
     */
    angle: (ratio: number) => number;

    /** The unit axis it turns about, world. */
    axis: IAutoMovieVector3;
  }

  /** A beam's bend by film second. */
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
   * How every plate on one kind of beam turns in one wind, as numbers a shader reads at
   * each plate.
   *
   * A plate whose beam lies along the unit vector `d` from its base, with the rest
   * midpoint `m`, turns rigidly about that base by `atan(slope * p)` toward the wind
   * across it, about `d × across`, where
   *
   * - `across = s(m.y) * (mean - d (d · mean))`, `s(y) = (max(0, y) /
   *   shear.height)^shear.exponent` or 1 without shear;
   * - `p = |across|² * (1 + Σ gain_i cos(phase_i + wavenumber_i (direction · m) -
   *   rate_i t))`.
   *
   * That is the tip's turn `sway` gives the same beam at that place.
   */
  export interface IPlates {
    /** The mean velocity at the shear's height, or anywhere without shear, m/s. */
    mean: IAutoMovieVector3;

    /** The unit direction the mean blows, or zero in still air. */
    direction: IAutoMovieVector3;

    /** The shear, or `null` for a uniform mean. */
    shear: IAutoMovieWind.IShear | null;

    /** The tangent of the tip's turn for each square metre per square second. */
    slope: number;

    /** The gusts, as the plates answer them; none in steady or still air. */
    harmonics: readonly IGust[];

    /**
     * The greatest turn, degrees, of a plate whose midpoint is no higher than
     * `top`, world metres; `top` is read only under shear. From 45 degrees on the law of the
     * beam no longer holds. Without shear `plates` warns of that itself.
     */
    peak(top: number): number;
  }

  /** One gust harmonic as a plate answers it. */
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
  export type RefusalKind = "wind" | "beam";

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
    const told: IWindFinding[] = [];
    return answerWind(prepareWindField(readWind(wind, told)), told);
  }

  /**
   * Prepare how a beam that is held at its base sways in a wind.
   *
   * Turn what is drawn along the beam by `angle`. The wind's seed is the only seed.
   *
   * A tapered cantilever uses the wind at its rest midpoint as a uniform
   * transverse load over the length. Gusts from `prepare` drive one damped
   * mode about the mean load. A custom field is read as a quasi-static load.
   *
   * The load is that on the beam at rest and grows with the square of the flow across it. The
   * slope `s` is linear in the load, so the method holds for slopes well below 1, that is turns
   * well below 45 degrees. For a given load the turn errs by at most `s³ / 2` radians, and by at
   * most `3 s³ / 2` where the wind blows square to the beam and loses its hold as the beam turns.
   * Where the slope along the beam is `r`, `angle` errs by at most `r s² / 2` and `3 r s² / 2`.
   * Beyond it the beam nears the wind and never passes it. The beam keeps its length.
   *
   * These parts of the answer are bounded or are not:
   *
   * - A load that shear, the taper or a leaning beam makes uneven turns the tip by a static slope
   *   between those of its weakest and its strongest metre spread evenly.
   * - One mode with the whole mass at the tip swings. It is never faster than the bare beam, and has
   *   about half the rate of a bare cylinder. For a gust at `x` of its rate, `x` well below 1, the
   *   answer of a bare cylinder is wrong by some `2 x √(x² + 4 damping²)` of the static one.
   * - No bound holds for faster gusts, for the swing of a taper, or for plates that are not light
   *   beside the beam, since nobody states their mass.
   *
   * Follows Habel, Kusternig and Wimmer 2009, "Physically guided animation of
   * trees", sections 4.1, 4.2 and 5.2.
   *
   * @param beam The beam and how it stands.
   * @param field The wind.
   * @returns Its bend by film second. Each number of the beam without a meaning stands
   *   beside it as an error: without a length, a radius or a stiffness the beam stands
   *   still, without a density or a damping it follows each gust at once, and without a
   *   direction it stands upright. A drag that is not stated, the quasi-static reading of a
   *   custom field and a wind that can bend the tip to a slope of 1 or more stand beside it as
   *   warnings.
   */
  export function sway(
    beam: ICantilever,
    field: IField,
  ): IAutoMovieResult<ISway, IAutoMovieGeometryKernelError<RefusalKind>> {
    const told: IWindFinding[] = [];
    return answerWind(prepareBeamSway(beam, field, told), told);
  }

  /**
   * Prepare how all plates on one kind of beam turn in a wind, wherever they stand.
   *
   * Each plate is rigid and turns with its beam about the base of the beam, by the turn of
   * the tip that `sway` gives the same beam at its place. The plate's area is the `area` of
   * the beam. It meets the wind with all of it, however far it has turned, and the bounds and
   * limits of `sway` hold for it too. A plate turns with no other state, so any second is drawn alone.
   *
   * @param beam The beam with the area of its plate.
   * @param wind The wind, the same that sways other beams.
   * @returns The numbers of {@link IPlates}, with the findings that `prepare` tells of the wind
   *   and `sway` of the beam.
   */
  export function plates(
    beam: IBeam,
    wind: IAutoMovieWind | IField,
  ): IAutoMovieResult<IPlates, IAutoMovieGeometryKernelError<RefusalKind>> {
    const told: IWindFinding[] = [];
    return answerWind(preparePlateSway(beam, wind, told), told);
  }
}
