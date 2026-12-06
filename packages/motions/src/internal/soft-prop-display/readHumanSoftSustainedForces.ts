import type {
  IAutoMovieMotionHumanPerformanceSoft,
  IAutoMovieMotionHumanSustainedForce,
} from "@automovie/interface";
import { collectHumanGrips } from "../prop-custody/collectHumanGrips";
import {
  uniqueHumanPerformanceSoftHands as hands,
} from "../human-performance-reading/uniqueHumanPerformanceSoftHands";
import { prepareHumanSoftGripLoad } from "./prepareHumanSoftGripLoad";
import { readHumanSoftHeldAnchors } from "./readHumanSoftHeldAnchors";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/** Read the solved grip loads in prop and grip order for one-way display coupling. */
export function readHumanSoftSustainedForces(
  state: IHumanPerformanceState,
): IAutoMovieMotionHumanSustainedForce[] {
  const out: IAutoMovieMotionHumanSustainedForce[] = [];
  for (const { prop, grips } of state.props) {
    if (prop.soft === undefined) continue;
    // A hand the domain itself anchors to bears the prop over the whole
    // performance; its record reads every particle that hand bears, so a
    // grip of the same hand adds no record of its own.
    const subject: string = prop.subject;
    const anchored: readonly IAutoMovieMotionHumanPerformanceSoft.IHand[] =
      hands(readHumanSoftHeldAnchors(prop.soft));
    for (const h of anchored)
      out.push({
        kind: "sustained",
        subject: h.person,
        at: {
          type: "region",
          region: h.side === "left" ? "palmLeft" : "palmRight",
        },
        start: 0,
        end: state.end,
        force: {
          type: "rule",
          read: prepareHumanSoftGripLoad(
            state,
            subject,
            h.person,
            h.side,
          ),
        },
      });
    for (const g of grips ?? collectHumanGrips(state, subject, prop)) {
      if (
        g.bone !== undefined ||
        anchored.some(
          (h: IAutoMovieMotionHumanPerformanceSoft.IHand): boolean =>
            h.person === g.subject && h.side === g.side,
        )
      )
        continue;
      out.push({
        kind: "sustained",
        subject: g.subject,
        at: {
          type: "region",
          region: g.side === "left" ? "palmLeft" : "palmRight",
        },
        start: g.start,
        end: g.end,
        force: {
          type: "rule",
          read: prepareHumanSoftGripLoad(
            state,
            subject,
            g.subject,
            g.side,
          ),
        },
      });
    }
  }
  return out;
}
