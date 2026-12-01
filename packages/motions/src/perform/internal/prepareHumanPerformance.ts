import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import { collectHumanGrips } from "./collectHumanGrips";
import { HumanPerformanceHits } from "./HumanPerformanceHits";
import { HumanPerformanceHold } from "./HumanPerformanceHold";
import { HumanPerformanceObject } from "./HumanPerformanceObject";
import { HumanPerformanceSoft } from "./HumanPerformanceSoft";
import { HumanPropFlight } from "./HumanPropFlight";
import { prepareHumanSegments } from "./prepareHumanSegments";

/*
 * Prepare a resolved performance's props: each one's articulation writers, its
 * grip, worn and mounted spans with the offset each keeps from its start in film
 * order, its flights, the hit record and the soft props' lattices. The people
 * are already data, read frame by frame through the one evaluator.
 * Parameter self: The resolved performance, every action placed.
 */
export function prepareHumanPerformance(
  self: IAutoMovieMotionHumanPerformanceState,
): void {
  for (const state of self.props)
    state.writers = HumanPerformanceObject.collect(self, state.prop);
  for (const state of self.props) {
    const subject: string = state.prop.subject;
    const grips: IAutoMovieMotionHumanPerformanceState.IGrip[] =
      collectHumanGrips(self, subject);
    state.grips = grips;
    for (const grip of grips)
      if (grip.offset === undefined)
        grip.offset = HumanPerformanceHold.seat(self, subject, grips, grip);
  }
  for (const state of self.props)
    state.flights = HumanPropFlight.sweep(self, state.prop.subject);

  prepareHumanSegments(self.people);
  self.hits = HumanPerformanceHits.solve(self);
  for (const state of self.props)
    if (state.prop.soft !== undefined)
      state.soft = HumanPerformanceSoft.prepare(self, state.prop.subject);
}
