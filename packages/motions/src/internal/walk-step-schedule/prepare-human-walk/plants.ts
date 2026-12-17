import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedContact,
} from "@automovie/interface";

import { contact as humanSupportFrameContact } from "../../carrier-support/human-support-frame/contact";
import type { IHumanWalkPlan } from "../../walk-footprints/IHumanWalkPlan";
import type { IHumanWalkStep } from "../../walk-footprints/IHumanWalkStep";
import { type IHumanWalkBearing } from "../IHumanWalkBearing";

/**
 * Emit the named socket and time window of each prepared rocker.
 *
 * Each plant names the same material point the ankle path holds. The
 * transition evaluator can replant that point after applying its pose offset,
 * and the support audits read the displayed position of that same socket.
 */
export function plants(
  context: IAutoMovieMotionHumanActionContext,
  plan: IHumanWalkPlan,
  side: AutoMovieHumanSide,
  bearing: readonly IHumanWalkBearing[],
  start: number,
  duration: number,
): IAutoMovieMotionHumanPreparedContact[] {
  const part: "leftFoot" | "rightFoot" = `${side}Foot`;
  const first: IHumanWalkStep = plan.steps.find(
    (step: IHumanWalkStep): boolean => step.side === side,
  )!;
  const entered: boolean = context.entry.feet[side].planted;
  const support: IAutoMovieMotionHumanPreparedContact["support"] =
    humanSupportFrameContact(context, part);
  const contacts: IAutoMovieMotionHumanPreparedContact[] = [];
  if (entered && first.lifts === 0 && start > 0)
    contacts.push({
      part,
      kind: "plant",
      start: 0,
      end: start / duration,
      support,
      socket: "heel",
    });
  for (const phase of bearing) {
    const opening: boolean = phase.start < first.lands;
    if (opening && !entered) continue;
    contacts.push({
      part,
      kind: "plant",
      socket: phase.socket,
      start: phase.start === 0
        ? 0
        : Math.min(1, (start + phase.start) / duration),
      // Both final heels bear through the action's exact closing instant.
      end: phase.end >= plan.end ? 1 : Math.min(1, (start + phase.end) / duration),
      support: opening ? support : { kind: "ground" },
    });
  }
  return contacts;
}
