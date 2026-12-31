import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import { FRAME_RATES } from "./FRAME_RATES";
import type { IFluidSurface } from "./IFluidSurface";
import type { IFrameBounder } from "./IFrameBounder";
import type { IFrameRates } from "./IFrameRates";
import type { INumberRates } from "./INumberRates";
import type { IRateTime } from "./IRateTime";
import type { IRates } from "./IRates";
import type { IWaterRates } from "./IWaterRates";
import type { IWaveChange } from "./IWaveChange";
import type { IWaveRates } from "./IWaveRates";
import { addRates } from "./addRates";
import { boundCurveRates } from "./boundCurveRates";
import { boundWay } from "./boundWay";
import { chainFrameBound } from "./chainFrameBound";
import { multiplyRates } from "./multiplyRates";
import { numberRates } from "./numberRates";
import { rateOfRates } from "./rateOfRates";
import { stillRates } from "./stillRates";

/**
 * Prepare how fast a fluid can change beside places that move through it.
 *
 * In the axes of the frame that carries it the surface is still, or its waves run there. So a place is taken into these axes,
 * meets the waves, and what it meets is turned back.
 *
 * @param frame The stated frame of its surface.
 * @param level The curve by which the surface goes up in that frame, or `null`.
 * @returns The bound, or `null` where nothing tells how fast the surface goes or how steep its waves are.
 */
export function prepareWaterRates(
  frame: AutoMoviePhysicsInfluencePreparing.IFrame,
  level: IAutoMovieStagedCurve | null,
  { read, wave, change }: IFluidSurface,
  bodies: readonly Pick<AutoMoviePhysicsInfluencePreparing.IBody, "body">[],
): ((time: IRateTime) => IWaterRates) | null {
  const bounder: IFrameBounder<IFrameRates> | null = chainFrameBound(frame, bodies, FRAME_RATES);
  if (bounder === null || !bounder.turns) return null;
  const waves: IWaveChange | null = wave && (change?.() ?? null);
  if (wave !== null && waves === null) return null;
  return ({ from, to, seconds, begun, ended, links }) => {
    const base: IFrameRates = bounder.read(from, to, links);
    const { place, turn }: IFrameRates = level
      ? FRAME_RATES.carry(base, { place: boundCurveRates(level, from, to), turn: stillRates(1) })
      : base;
    const carriers: IWaterRates["carriers"] = [new Float64Array(FRAME), new Float64Array(FRAME)];
    read(from, begun, carriers[0]);
    read(to, ended, carriers[1]);
    const slides: IRates = rateOfRates(place);
    const turning: IRates = rateOfRates(turn);
    return {
      carriers,
      turn,
      spin: multiplyRates(turning, turn),
      meet: (places) => {
        // The waves of one second are prepared once for all places.
        const first: readonly Float64Array[] = places.map((one) => planeOf(wave, from, one.from, carriers[0]));
        const last: readonly Float64Array[] = places.map((one) => planeOf(wave, to, one.to, carriers[1]));
        // The phase rates use travel and its higher orders, never the
        // absolute position. Translated points often have identical motion.
        let prior: IRates | undefined;
        let cached: IWaveRates | undefined;
        return places.map((one, index) => {
          const planes: IWaterRates.IMeeting["planes"] = [first[index]!, last[index]!];
          const local: IRates = multiplyRates(
            turn,
            boundWay([carriers[0], one.from], [carriers[1], one.to], place, one.goes, seconds).vector,
          );
          const up: INumberRates = numberRates(heightOver(carriers[0], one.from), heightOver(carriers[1], one.to), local, seconds);
          const carried: IRates = addRates(slides, multiplyRates(turning, local));
          if (waves === null) return { planes, local, up, height: up, normal: turn, speed: carried };
          if (!prior || prior.rest !== local.rest || prior.terms.length !== local.terms.length ||
            local.terms.some((term, k) => k > 0 && term !== prior!.terms[k])) {
            prior = local;
            cached = waves.rates(local);
          }
          const met: IWaveRates = cached!;
          // Bound the separation before multiplying by a tilting normal.
          // The plane origin lies directly below or above this place in
          // carrier axes, even when the waves displace water sideways.
          const vertical: INumberRates = numberRates(
            up.from - heightOver(carriers[0], planes[0]),
            up.to - heightOver(carriers[1], planes[1]),
            addRates(up.rates, met.height),
            seconds,
          );
          return {
            planes,
            local,
            up,
            // The height over a plane is that over the surface right below times the upward part of its normal.
            height: numberRates(
              heightOver(planes[0], one.from),
              heightOver(planes[1], one.to),
              multiplyRates(met.normal, vertical.rates),
              seconds,
            ),
            normal: multiplyRates(turn, met.normal),
            speed: addRates(carried, multiplyRates(turn, met.flow)),
          };
        });
      },
    };
  };
}

/** Read the plane of the surface near a place. */
function planeOf(
  wave: IFluidSurface["wave"],
  second: number,
  place: readonly number[],
  carrier: Float64Array,
): Float64Array {
  if (wave === null) return carrier;
  const plane: Float64Array = carrier.slice();
  wave(second, place, plane);
  return plane;
}

/** Read the height of a place above the plane of a frame, along Y of it. */
function heightOver(frame: Float64Array, [x, y, z]: readonly number[] | Float64Array): number {
  return (x! - frame[0]!) * frame[4]! + (y! - frame[1]!) * frame[7]! + (z! - frame[2]!) * frame[10]!;
}
