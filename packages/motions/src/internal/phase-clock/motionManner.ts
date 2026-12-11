import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import { readMotionManner } from "./readMotionManner";

/**
 * The modifiers of an action's manner, drawn from the action's own seeded
 * channel.
 *
 * A manner is how an action is performed, as distinct from which action it
 * is: how fast, how large, how forceful, how skilled and how varied. It is
 * resolved once into modifiers. The tempo and the hold factor change
 * durations through the clock; the extent, the curvature and the bend change
 * sizes through the phrases. A manner never changes a goal on a solid place:
 * a phrase that states a contact keeps its place, and only a place in the
 * air, an excursion about the base or a free-space amplitude is scaled. The
 * absent manner is neutral.
 *
 * The performer's timing and path skills govern the temporal and spatial
 * spreads when the manner leaves consistency unspecified. Moving spans also
 * take the action's own time scale (`IHumanActionContext.tempo`) with or
 * without a manner; its holds keep their seconds.
 *
 * @param context The action's skill, draw streams and time scale.
 * @param manner The manner; neutral when absent.
 * @returns The modifiers.
 */
export function motionManner(
  context: Pick<IAutoMovieMotionHumanActionContext, "skill" | "random" | "tempo">,
  manner: IAutoMovieMotionManner | undefined,
): IAutoMovieMotionManner.IModifiers {
  return requireHumanValidation(readMotionManner(context, manner));
}
