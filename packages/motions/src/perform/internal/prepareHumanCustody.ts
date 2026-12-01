import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { IHumanCustody } from "./IHumanCustody";
import { prepareSelectHumanCustody } from "./selectHumanCustody";

/*
 * A prop's custody in stages: its spans fix what each grip hands a reader, and
 * a second selects the grips that have the prop there.
 */
export function prepareHumanCustody<Value>(
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
  takeSocket: boolean,
  stage: (custody: IHumanCustody) => Value,
): (t: number) => Value {
  const select: (t: number, takeSocket: boolean) => IHumanCustody =
    prepareSelectHumanCustody(grips);
  return (t: number): Value => stage(select(t, takeSocket));
}
