import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { SPARE } from "../free-flight/SPARE";
import type { IRates } from "./IRates";
import type { IStreamShare } from "./IStreamShare";
import type { IWaterRates } from "./IWaterRates";
import { addRates } from "./addRates";
import { multiplyRates } from "./multiplyRates";
import { phaseRates } from "./phaseRates";
import { pickRates } from "./pickRates";
import { powerRates } from "./powerRates";
import { restRates } from "./restRates";
import { scaleRates } from "./scaleRates";
import { sizeTimes } from "./sizeTimes";
import { stillRates } from "./stillRates";

/**
 * Bound the factor of a stream at a place that moves through it.
 *
 * Each gust is a cosine of its phase, which goes on with the way along the stream and with the second. The growth with the
 * height is a power, which bends at the ground. Next to it the stream is taken for still where that proves more.
 *
 * @param place The place as it meets the fluid.
 * @param seconds Length of the time.
 */
export function streamRates(
  shear: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid["shear"],
  { harmonics }: Pick<IStreamShare, "harmonics">,
  { local, up }: Pick<IWaterRates.IMeeting, "local" | "up">,
  seconds: number,
): IRates {
  let swell: IRates = stillRates(1);
  for (let gust: number = 0; gust < harmonics.length; gust += 4) {
    const number: number = Math.abs(harmonics[gust + 1]!);
    const phase: IRates = {
      terms: local.terms.map((term, order) =>
        (sizeTimes(term, number) + (order === 1 ? Math.abs(harmonics[gust + 2]!) : 0)) * (1 + SPARE),
      ),
      rest: sizeTimes(local.rest, number) * (1 + SPARE),
    };
    swell = addRates(swell, scaleRates(phaseRates(phase), Math.abs(harmonics[gust]!)));
  }
  if (shear === undefined || shear.exponent <= 0) return swell;
  const { reference, exponent } = shear;
  return multiplyRates(swell, pickRates(
    seconds,
    powerRates(scaleRates(up.rates, 1 / reference), Math.max(0, up.least) / reference, exponent),
    restRates(stillRates(0), AutoMovieGeometryMath.pow(Math.max(0, up.greatest) / reference, exponent)),
  ));
}
