import type { IAutoMovieMotionHumanBreath } from "@automovie/interface";

import type { IBout } from "./IBout";
import { ONSET } from "./ONSET";
import { RECOVERY } from "./RECOVERY";
import { HumanMotionBound } from "../../human-refusal-diagnostics/HumanMotionBound";

export function admitExertion(
  exertion: readonly IAutoMovieMotionHumanBreath.IExertion[],
): IBout[] {
  return exertion.map((bout: IAutoMovieMotionHumanBreath.IExertion): IBout => {
    HumanMotionBound.within("exertion.level", bout.level, 0, 1);
    const recovery: number = bout.recovery ?? RECOVERY;
    HumanMotionBound.above("exertion.recovery", recovery, 0, "s");
    if (bout.start !== undefined)
      HumanMotionBound.least("exertion.end", bout.end, bout.start, "s");
    const weight: number = Math.cbrt(bout.level);
    const start: number = bout.start ?? -Infinity;
    const end: number = bout.end;
    return {
      start,
      end,
      recovery,
      drive: (t: number): number =>
        weight *
        Math.max(0, Math.min(1, (t - start) / ONSET, 1 - (t - end) / recovery)),
    };
  });
}
