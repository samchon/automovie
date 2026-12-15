import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanKick,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanVariation,
} from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";
import { STRIKING_RANGES } from "../STRIKING_RANGES";
import { SHORTEST } from "./SHORTEST";

/**
 * The delivery, launch to contact: a redirect's (entered from a round kick
 * before its chamber) is what is left of that kick's delivery, never under
 * `SHORTEST`; else the round kick's measured delivery at the skill.
 */
export function deliver(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKick.IParams>,
): number {
  const delivery: number = AutoMovieMotionHumanVariation.quantity(context, {
    range: STRIKING_RANGES.kickDelivery,
  }).value;
  const from: IAutoMovieMotionHumanActionContext["entry"]["from"] =
    context.entry.from;
  if (from === undefined || from.family !== "kick") return delivery;
  const contact: number | undefined = from.motion.events.find(
    (event): boolean => event.name === "impact",
  )?.time;
  if (contact === undefined) return delivery;
  return Math.max(SHORTEST, contact - from.share * from.motion.end);
}
