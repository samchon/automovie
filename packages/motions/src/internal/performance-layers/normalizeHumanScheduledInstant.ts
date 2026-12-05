import type {
  AutoMovieMotionHumanScheduledInstant,
  IAutoMovieMotionHumanScheduledInstantSource,
} from "@automovie/interface";

/** Tag film seconds and saved references, returning already tagged inputs by identity. */
export function normalizeHumanScheduledInstant(
  at: AutoMovieMotionHumanScheduledInstant,
): IAutoMovieMotionHumanScheduledInstantSource {
  if (typeof at === "number") return { type: "film", time: at };
  if (at.type === undefined) return { ...at, type: "reference" };
  return at;
}
