import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import type { productionSchedule } from "../../production-scheduling/productionSchedule";
import { createTestSchedule } from "./createTestSchedule";

/** Supply a successful Film read for a hand-counted edit in a Render planner test. */
export function createTestScheduleReader(
  counts: readonly number[],
  transitions: IAutoMovieCompilerFilm.ISchedule["transitionSpans"] = [],
): typeof productionSchedule {
  return (reader) => ({
    success: true,
    value: createTestSchedule(reader, counts, transitions),
  });
}
