import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { HumanPerformanceCustody } from "./HumanPerformanceCustody";
import { HumanPerformanceGrips } from "./HumanPerformanceGrips";
import { HumanPerformanceHits } from "./HumanPerformanceHits";
import { HumanPerformanceHold } from "./HumanPerformanceHold";
import { HumanPerformanceObject } from "./HumanPerformanceObject";
import { HumanPerformanceSoft } from "./HumanPerformanceSoft";
import { HumanPropFlight } from "./HumanPropFlight";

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
  for (const prop of self.props.values())
    self.writers.set(prop.subject, HumanPerformanceObject.collect(self, prop));
  for (const prop of self.props.values()) {
    const grips: IAutoMovieMotionHumanPerformanceState.IGrip[] =
      HumanPerformanceGrips.assemble(self, prop.subject);
    self.grips.set(prop.subject, grips);
    // Seating fills offsets only, which no custody selection reads.
    HumanPerformanceCustody.prepare(grips);
    for (const grip of grips)
      if (grip.offset === undefined)
        grip.offset = HumanPerformanceHold.seat(
          self,
          prop.subject,
          grips,
          grip,
        );
  }
  for (const prop of self.props.values())
    self.flights.set(prop.subject, HumanPropFlight.sweep(self, prop.subject));

  self.hits = HumanPerformanceHits.solve(self);
  for (const prop of self.props.values())
    if (soft(prop))
      self.soft.set(
        prop.subject,
        HumanPerformanceSoft.prepare(self, prop.subject),
      );
}

/*
 * Whether a prop declares a soft domain.
 */
function soft(prop: IAutoMovieMotionHumanProp): boolean {
  return prop.soft !== undefined;
}
