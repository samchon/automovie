import type { IAutoMovieGeometryKernelError } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentWater,
  IAutoMovieFluidWavesGerstner,
  IAutoMovieFluidWavesSea,
  IAutoMovieMotionGround,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFluidWaves } from "../internal/fluid-waves/prepareFluidWaves";
import { prepareWaveSum } from "../internal/fluid-waves/prepareWaveSum";
import { describeKernelRefusal } from "../internal/validation-shared/describeKernelRefusal";

/**
 * Deep-water gravity waves. Use `ground(t)` to bind the surface for a hull
 * fit, or `particle` to follow a point from its rest coordinates.
 */
export namespace AutoMoviePhysicsFluidWaves {
  /** The surface at a plan point and second. */
  export interface ISample {
    /** World metres along +Y. */
    height: number;

    /** The unit normal, upward. */
    normal: IAutoMovieVector3;

    /** The fluid's velocity there, metres per second. */
    velocity: IAutoMovieVector3;
  }

  /** The particles of prepared rest places at one film second. */
  export interface ILagrangianFrame {
    /**
     * Evaluate the displaced position of the particle whose rest place has the given index,
     * writing `(px, py, pz)` into `position` at `positionOffset` (default 0) and,
     * when `normal` is supplied, writing the unit upward analytical surface normal
     * into `normal` at `normalOffset` (default 0). Metres beyond 3.4e38 fit a
     * `Float64Array` alone.
     *
     * @throws RangeError If the position or upward normal in the format of its
     *   buffer is unrepresentable. Nothing is written then.
     */
    sampleInto: (
      place: number,
      position: Float64Array | Float32Array,
      positionOffset?: number,
      normal?: Float64Array | Float32Array | null,
      normalOffset?: number,
    ) => void;
  }

  /** One prepared wave, whose height is `amplitude * cos(kx * x + kz * z + phase - omega * t)`. */
  export interface IMode {
    /** Wavenumber along X, radians per metre. */
    kx: number;

    /** Wavenumber along Z, radians per metre. */
    kz: number;

    /** Angular frequency, radians per second. */
    omega: number;

    /** Phase, radians. */
    phase: number;

    /** Height of the crest above rest, metres. */
    amplitude: number;
  }

  /** The waves of a surface and what bounds its height between two places. */
  export interface ISpectrum {
    /** Whether a wave also moves the water sideways, so that the height is no plain sum of cosines. */
    displaced: boolean;

    /**
     * Upper bound of the rise per horizontal metre at every place and second,
     * or `Infinity` where none can be certified.
     */
    slope: number;

    /** Greatest error of a height that a reader gives, metres. */
    error: number;

    /**
     * Greatest horizontal distance between the place that is asked and the one at which a reader of the surface
     * finds the water, metres. It is 0 where no wave moves the water sideways.
     *
     * The rest place that belongs to it is off by up to this distance over the least share to which the waves shrink
     * one, by which `slope` counts too.
     */
    residual: number;

    /** The waves in the order of their statement. */
    waves: readonly IMode[];
  }

  /** A surface prepared once. */
  export interface IPrepared {
    /**
     * Height, normal and particle velocity at world horizontal coordinates.
     *
     * @throws RangeError If the phase or upward normal is unrepresentable,
     *   or the inverse cannot meet its residual target.
     */
    at: (x: number, z: number, t: number) => ISample;

    /**
     * Bind one film second for repeated world-space height, normal and
     * velocity queries with the same inverse and checks as `at`.
     *
     * @throws RangeError If the time phase is unrepresentable.
     */
    frame: (t: number) => (x: number, z: number) => ISample;

    /**
     * The reads of `at` for a declared path, X, Z and film second of each place
     * in turn, in the declared order.
     *
     * The path is visited in the order of its seconds and places, and each
     * inverse starts from a prediction off the previous one. A start that does
     * not converge, or a change of more than a radian of any wave, restarts from
     * zero offset. Each sample meets the same residual target as `at` and may
     * differ from it within that target; the order of the path changes no sample.
     *
     * @throws RangeError If the path is not three numbers for each place, or a
     *   read would throw for `at`.
     */
    series: (path: ArrayLike<number>) => ISample[];

    /**
     * World position of the particle whose rest coordinates are `x`, `z`.
     *
     * @throws RangeError If the phase or horizontal position is unrepresentable.
     */
    particle: (x: number, z: number, t: number) => IAutoMovieVector3;

    /**
     * Prepare the particles of rest places, X and Z of each in turn, for many film
     * seconds, and answer what binds one second. The angle of every wave at every
     * place is turned once, so a second asks one sine and cosine for each wave.
     *
     * @throws RangeError If the phase at a place, or of the bound second, is
     *   unrepresentable.
     */
    lagrangian: (plan: ArrayLike<number>) => (t: number) => ILagrangianFrame;

    /**
     * Bind one film second for repeated world horizontal surface queries.
     *
     * The resulting reads use the same residual target as `at`.
     *
     * @throws RangeError If the bound time gives an unrepresentable phase.
     *   Ground reads can likewise throw for an unrepresentable phase or
     *   normal, or an inverse that cannot meet its target.
     */
    ground: (t: number) => IAutoMovieMotionGround;

    /**
     * List the prepared waves with what bounds the surface between two read places.
     *
     * Each call makes a new list, so a caller asks once and keeps it.
     */
    spectrum: () => ISpectrum;

    /** Sum of the wave amplitudes, an upper bound in metres above rest. */
    crest: number;

    /** Sum of horizontal displacement amplitudes `Σ (steepness / k)`, an upper bound in metres from rest. */
    reach: number;
  }

  /** Why a surface cannot have the stated waves. */
  export type RefusalKind = "waves" | "steepness" | "spectrum";

  /**
   * Prepare authored waves in the phase convention `k · x - ωt + phase`,
   * with phase zero at a crest. Positions use metres and reads use film seconds.
   * A wave runs by the gravity that is given, in metres per second squared.
   *
   * Nonnegative steepnesses must sum to less than one. In exact arithmetic
   * this gives a globally invertible horizontal map with an upward normal.
   * Waves that no surface can have are told, and the value is then the still
   * surface at the stated level.
   * Eulerian reads resolve the rest coordinates to film position resolution
   * and limit the phase error at the highest wavenumber to film angle
   * resolution. Zero-steepness waves leave those coordinates unchanged.
   *
   * Preparation bounds the whole field by summing the magnitudes of the
   * sinusoid coefficients for height, displacement, slope and velocity.
   * The bounds are conservative over all phases and rely on no cancellation.
   * Preparation and forward reads are linear in the wave count. An inverse
   * trial evaluates only waves with horizontal displacement.
   *
   * @see {@link https://jtessen.people.clemson.edu/reports/papers_files/coursenotes2004.pdf#page=7 | Tessendorf, Simulating Ocean Water (2004), §4.1}
   * @see {@link https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models | Finch, GPU Gems (2004), §1.2.3}
   * Wind seas use the Phillips long-wave cutoff, the fully developed sea
   * tail coefficient 0.0081, and forward cosine-squared directional energy.
   * The shortest wavelength truncates the band. Choppiness scales the horizontal
   * displacement of each wave, which is as great as its amplitude at 1. Where
   * the steepnesses would sum to more than a half, it is limited to that sum,
   * which keeps the horizontal map invertible. A warning then names the
   * greatest choppiness that this sea can have.
   */
  export function prepare(
    sea: IAutoMovieFluidWavesGerstner | IAutoMovieFluidWavesSea,
    gravity: number,
  ): IAutoMovieResult<IPrepared, IAutoMovieGeometryKernelError<RefusalKind>> {
    const result = prepareFluidWaves(sea, gravity);
    return result.success
      ? result
      : {
          success: false,
          value: prepareWaveSum(sea.level, 0, 0, 0, null),
          errors: [describeKernelRefusal(result)],
        };
  }

  /**
   * Prepare the surface of a declared environment water body (`#8829`).
   *
   * When `water.waves` is absent, returns a still horizontal surface at `water.height`.
   * When `water.waves` is present, its wave law runs about `water.height + water.waves.level`
   * in the water's local frame, falling back to the still surface at `water.height` if refused.
   */
  export function prepareWater(
    water: IAutoMovieEnvironmentWater,
    gravity: number,
  ): IAutoMovieResult<IPrepared, IAutoMovieGeometryKernelError<RefusalKind>> {
    if (water.waves === undefined) {
      return {
        success: true,
        value: prepareWaveSum(water.height, 0, 0, 0, null),
      };
    }
    const sea: IAutoMovieFluidWavesGerstner | IAutoMovieFluidWavesSea = {
      ...water.waves,
      level: water.height + water.waves.level,
    };
    const result = prepareFluidWaves(sea, gravity);
    return result.success
      ? result
      : {
          success: false,
          value: prepareWaveSum(water.height, 0, 0, 0, null),
          errors: [describeKernelRefusal(result)],
        };
  }
}
