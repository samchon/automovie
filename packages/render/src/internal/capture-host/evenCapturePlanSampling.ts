import type { IAutoMovieCaptureSamplingEven } from "@automovie/interface";

import { CAPTURE_PLAN_DEFAULT_RATE } from "./CAPTURE_PLAN_DEFAULT_RATE";
import { boundedCapturePlanNumber } from "./boundedCapturePlanNumber";
import { refuseCapturePlanValue } from "./refuseCapturePlanValue";

/**
 * An even sampling from `from`, `to` and `rate`.
 */
export function evenCapturePlanSampling(
  read: (key: string) => string | null,
): IAutoMovieCaptureSamplingEven {
  const from: number =
    boundedCapturePlanNumber("from", read("from"), 0, Infinity) ?? 0;
  const to: number | null = boundedCapturePlanNumber(
    "to",
    read("to"),
    0,
    Infinity,
  );
  if (to !== null && to <= from)
    refuseCapturePlanValue("to", read("to")!, `a second after from (${from})`);
  const rate: number | null = boundedCapturePlanNumber(
    "rate",
    read("rate"),
    0,
    Infinity,
  );
  if (rate !== null && rate <= 0)
    refuseCapturePlanValue(
      "rate",
      read("rate")!,
      "a positive number of stills per second",
    );
  return { kind: "even", from, to, rate: rate ?? CAPTURE_PLAN_DEFAULT_RATE };
}
