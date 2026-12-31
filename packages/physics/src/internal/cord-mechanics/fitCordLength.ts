import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";
import type { IFinding } from "../findings/IFinding";
import { createFinding } from "../findings/createFinding";
import { TAUT_ROUNDING } from "./TAUT_ROUNDING";

/**
 * Preserve both free ends when the span between holds must be lengthened.
 *
 * Within {@link TAUT_ROUNDING} the held length is the anchor separation. Slack from
 * rounding alone would let a taut vertical cord hang folded.
 */
export function fitCordLength(
  props: AutoMoviePhysicsCordMechanics.IFitLengthProps,
): IAutoMovieStagingResult<AutoMoviePhysicsCordMechanics.IFit> {
  const { length, before, after, apart, stretchable } = props;
  const errors: IFinding[] = [];
  for (const [name, value] of [
    ["cord length", length],
    ["length before the first hold", before],
    ["length beyond the last hold", after],
    ["separation of the holds", apart],
  ] as const)
    if (value < 0)
      errors.push(createFinding(
        PRODUCER, "range", value, `a nonnegative ${name} in m`,
        `The ${name} is ${value} m.`, `Supply a nonnegative ${name}.`,
      ));
  if (errors.length > 0) return { success: false, value: null, errors };

  const left: number = length - before - after;
  const taut: boolean = Math.abs(left - apart) <= TAUT_ROUNDING * apart;
  const short: boolean = left <= 0 || (!stretchable && !taut && left < apart);
  const free: number = short || taut ? apart : left;
  const whole: number = short ? before + apart + after : length;
  // The lengths of the ends and the span can overflow when added.
  if (free < Infinity && whole < Infinity)
    return { success: true, value: { short, left, free, whole } };
  return {
    success: false,
    value: null,
    errors: [createFinding(
      PRODUCER, "range", null, "a representable cord length",
      "The fitted cord length exceeds the numerical range.",
      "Check the cord length, both free ends and the hold positions.",
    )],
  };
}

const PRODUCER: string = "AutoMoviePhysicsCordMechanics.fitLength";
