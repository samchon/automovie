import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPropFlight,
} from "@automovie/interface";

import { collectHumanGrips } from "./collectHumanGrips";
import { HumanPerformanceHits } from "./HumanPerformanceHits";
import { HumanPerformanceHold } from "./HumanPerformanceHold";
import { HumanPerformanceObject } from "./HumanPerformanceObject";
import { HumanPerformanceSoft } from "./HumanPerformanceSoft";
import { beginHumanTether } from "./HumanPerformanceTether";
import { HumanPropFlight } from "./HumanPropFlight";
import { prepareHumanPropFrame } from "./prepareHumanPropFrame";
import { prepareHumanSegments } from "./prepareHumanSegments";
import { solveHumanHoldArrival } from "./solveHumanHoldArrival";

/*
 * Prepare a resolved performance's props, each stage once: each one's
 * articulation writers; its grip, worn and mounted spans with the offset each
 * keeps from its start in film order; its flights; the offset each hand arrives
 * at; and its reader, which only finds a second's interval and transforms. The
 * hit record and the soft props' lattices are read through those. The people
 * are already data, read frame by frame through the one evaluator.
 * Parameter self: The resolved performance, every action placed.
 */
export function prepareHumanPerformance(
  self: IAutoMovieMotionHumanPerformanceState,
): void {
  for (const state of self.props) {
    const writers: readonly IAutoMovieMotionHumanPerformanceState.IWriter[] =
      HumanPerformanceObject.collect(self, state.prop);
    state.writers =
      (): readonly IAutoMovieMotionHumanPerformanceState.IWriter[] => writers;
  }
  for (const { tethered } of self.props)
    for (const tied of tethered)
      tied.begins = beginHumanTether(self, tied.tether);
  const held: readonly IAutoMovieMotionHumanPerformanceState.IGrip[][] =
    self.props.map(
      (state): IAutoMovieMotionHumanPerformanceState.IGrip[] => {
        const subject: string = state.prop.subject;
        const grips: IAutoMovieMotionHumanPerformanceState.IGrip[] =
          collectHumanGrips(self, subject);
        state.grips = grips;
        for (const grip of grips)
          if (grip.offset === undefined)
            grip.offset = HumanPerformanceHold.seat(self, subject, grips, grip);
        return grips;
      },
    );
  const flown: readonly (readonly IAutoMovieMotionHumanPropFlight.IFlight[])[] =
    self.props.map(
      (state): readonly IAutoMovieMotionHumanPropFlight.IFlight[] => {
        const flights: readonly IAutoMovieMotionHumanPropFlight.IFlight[] =
          HumanPropFlight.sweep(self, state.prop.subject);
        state.flights =
          (): readonly IAutoMovieMotionHumanPropFlight.IFlight[] => flights;
        return flights;
      },
    );
  for (const [i, { prop }] of self.props.entries())
    for (const grip of held[i]!) {
      const arrives: ReturnType<typeof solveHumanHoldArrival> =
        solveHumanHoldArrival({
          state: self,
          prop: prop.subject,
          grips: held[i]!,
          grip,
          seconds: grip.to,
          path: [],
        });
      if (arrives !== undefined) grip.arrives = arrives;
    }
  for (const [i, state] of self.props.entries())
    state.frame = prepareHumanPropFrame(self, state, held[i]!, flown[i]!);

  prepareHumanSegments(self.people);
  self.hits = HumanPerformanceHits.solve(self);
  for (const state of self.props)
    if (state.prop.soft !== undefined)
      state.soft = HumanPerformanceSoft.prepare(self, state.prop.subject);
}
