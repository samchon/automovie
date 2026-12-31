import type { IAutoMovieFluidWavesGerstner, IAutoMovieFluidWavesSea } from "@automovie/interface";

import type { AutoMoviePhysicsFluidWaves } from "../../fluid/AutoMoviePhysicsFluidWaves";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { SPARE } from "../free-flight/SPARE";
import type { IWaveChange } from "./IWaveChange";
import type { IWaveMiss } from "./IWaveMiss";
import type { IWaveMode } from "./IWaveMode";
import { surfaceRates } from "./surfaceRates";

/**
 * Prepare how fast waves can change beside a place that moves over them.
 *
 * Each wave turns its phase by its wavenumber over the way and by its frequency over the time, and no sine or cosine
 * changes faster than its phase. Waves that move the water sideways are read at the rest place of the water that comes to
 * the place. That one goes by no more than the way and the sideways speed over the least share to which the map
 * shrinks a distance.
 *
 * All bounds are those of readings, so they hold by how much a reading misses the waves. Its height states that itself. Its normal
 * and its flow belong to a place beside the asked one, and its phases are rounded. That rounding is within the error of the
 * height, where each wave counts by its amplitude, and for waves that move the water sideways also within the distance of
 * that place, where each counts by its sideways way. The last bits of the sums behind the normal and the flow are not in it.
 *
 * @param waves Their statement, whose order the prepared waves keep.
 * @returns The bound, or `null` where the surface may be as steep as it likes.
 */
export function prepareWaveChange(
  waves: IAutoMovieFluidWavesGerstner | IAutoMovieFluidWavesSea,
  { spectrum, crest, reach }: Pick<AutoMoviePhysicsFluidWaves.IPrepared, "spectrum" | "crest" | "reach">,
): IWaveChange | null {
  const { displaced, slope, error, residual, waves: listed } = spectrum();
  if (slope === Infinity) return null;
  const modes: readonly IWaveMode[] = listed.map(({ kx, kz, omega, amplitude }, index) => {
    const number: number = upperHypot3(kx, kz, 0);
    // A drawn sea moves each wave sideways by the same share of its height.
    const shift: number = !displaced
      ? 0
      : (waves.type === "sea" ? amplitude * (reach / crest) : waves.waves[index]!.steepness / number) * (1 + SPARE);
    return { amplitude, number, omega, shift };
  });
  /** Sums over all waves of their heights and sideways ways, times powers of their wavenumber and frequency. */
  let rises: number = 0;
  let leans: number = 0;
  let bends: number = 0;
  let tips: number = 0;
  let drifts: number = 0;
  let squeezes: number = 0;
  let pulses: number = 0;
  /** The same for the speeds of the water. */
  let flows: number = 0;
  let sways: number = 0;
  let gains: number = 0;
  for (const { amplitude, number, omega, shift } of modes) {
    const lean: number = upperProduct(amplitude, number);
    const flow: number = upperProduct(upperHypot3(amplitude, shift, 0), omega);
    flows = upperSum(flows, flow);
    sways = upperSum(sways, upperProduct(flow, number));
    gains = upperSum(gains, upperProduct(flow, omega));
    rises = upperSum(rises, upperProduct(amplitude, omega));
    leans = upperSum(leans, lean);
    bends = upperSum(bends, upperProduct(lean, number));
    tips = upperSum(tips, upperProduct(lean, omega));
    drifts = upperSum(drifts, upperProduct(shift, omega));
    squeezes = upperSum(squeezes, upperProduct(upperProduct(shift, number), number));
    pulses = upperSum(pulses, upperProduct(upperProduct(shift, number), omega));
  }
  /** Greatest share by which a way over the water is longer at its rest places. */
  const stretch: number = displaced ? upperDiv(slope, leans * (1 - SPARE * modes.length)) : 1;
  const miss: IWaveMiss = missOfWaves(modes, error, residual);
  /** What rounded phases add to the rise at a place, at both readings. */
  const blur: number = upperProduct(2 * stretch, upperSum(miss.rise, upperProduct(slope, miss.map)));
  const fastest: number = upperSum(flows, miss.flow);
  let phase: number = 0;
  let frequency: number = 0;
  let wavenumber: number = 0;
  let amplitudes: number = 0;
  if (!displaced)
    for (const [index, mode] of modes.entries()) {
      phase = Math.max(phase, Math.abs(listed[index]!.phase));
      frequency = Math.max(frequency, Math.abs(mode.omega));
      wavenumber = Math.max(wavenumber, mode.number);
      amplitudes = upperSum(amplitudes, Math.abs(mode.amplitude));
    }
  const heightRound: number = Math.min(error, upperProduct(ROUNDING, upperSum(Math.abs(waves.level), amplitudes)));
  const tiltRound: number = Math.min(blur, upperProduct(2 * ROUNDING, leans));
  const flowRound: number = Math.min(miss.flow, upperProduct(ROUNDING, flows));
  return {
    slope,
    fastest,
    read: (way, seconds, domain) => {
      const goes: number = upperSum(way, upperProduct(drifts, seconds));
      const rest: number = upperProduct(stretch, goes);
      /** The way between the rest places that both readings find. */
      const found: number = upperProduct(stretch, upperSum(goes, 2 * residual));
      const lean: number = upperSum(upperProduct(bends, found), upperProduct(tips, seconds));
      const squeeze: number = upperSum(upperProduct(squeezes, found), upperProduct(pulses, seconds));
      // With no sideways motion there is no inverse residual. In the
      // short reduction of Geometry's reduceAngle, the 33-bit leading
      // part of pi/2 times a 16-bit integer is exact. For a phase sum
      // below 2^16, even 64 roundings at that scale cost < 2^-30.
      // The reduced sine and cosine polynomials on |r| < 0.8 and up to
      // 2^16 additions cost less again. Allow 2^-27 per reading on the
      // absolute sums, including the level in the height accumulation.
      const direct: boolean = !displaced && domain !== undefined && modes.length <= SHORT &&
        upperSum(phase, upperSum(upperProduct(wavenumber, domain.reach), upperProduct(frequency, domain.time))) < SHORT;
      const heightMiss: number = direct ? heightRound : error;
      const tiltMiss: number = direct ? tiltRound : blur;
      const flowMiss: number = direct ? flowRound : miss.flow;
      return {
        height: upperSum(2 * heightMiss, upperSum(upperProduct(rises, seconds), upperProduct(leans, rest))),
        lean: upperSum(tiltMiss, upperProduct(stretch, upperSum(lean, upperProduct(slope, squeeze)))),
        flow: Math.min(2 * fastest, upperSum(2 * flowMiss, upperSum(upperProduct(sways, found), upperProduct(gains, seconds)))),
      };
    },
    rates: (place) => surfaceRates(modes, slope, stretch, place, miss),
  };
}

/** Absolute error per unit of the sum of magnitudes in the short phase range. */
const ROUNDING: number = 1 / 134_217_728;

/** Bound on both phase magnitude in radians and mode count for that estimate. */
const SHORT: number = 65_536;

/** Bound by how much one reading misses the waves. */
function missOfWaves(modes: readonly IWaveMode[], error: number, residual: number): IWaveMiss {
  const shifts: number = modes.reduce((sum, { shift }) => sum + shift, 0) * (1 - SPARE * (modes.length + 2));
  /** Radians by which the phase of a wave is off that moves the water sideways. */
  const turn: number = shifts > 0 ? upperDiv(residual, shifts) : 0;
  let [rise, map, flow]: number[] = [0, 0, 0];
  /** Greatest wavenumber and frequency of the other waves. */
  let [number, omega]: number[] = [0, 0];
  for (const mode of modes)
    if (mode.shift > 0) {
      rise = upperSum(rise!, upperProduct(turn, upperProduct(mode.amplitude, mode.number)));
      map = upperSum(map!, upperProduct(turn, upperProduct(mode.shift, mode.number)));
      flow = upperSum(flow!, upperProduct(turn, upperProduct(upperHypot3(mode.amplitude, mode.shift, 0), mode.omega)));
    } else {
      number = Math.max(number!, mode.number);
      omega = Math.max(omega!, mode.omega);
    }
  return {
    height: error,
    place: residual,
    rise: upperSum(rise!, upperProduct(number!, error)),
    map: map!,
    flow: upperSum(flow!, upperProduct(omega!, error)),
  };
}
