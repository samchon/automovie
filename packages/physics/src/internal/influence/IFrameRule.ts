import type { AutoMovieGeometryFrameRuleOperations } from "@automovie/geometry";

/** The placing of a frame from others by its rule. */
export interface IFrameRule {
  /** Places among the stated members of those that count, in the order in which `place` takes them. */
  readonly members: readonly number[];

  /** Whose axes tell those of the frame: all members, every member even for position alone, the first or second alone, or none. */
  readonly axes: "all" | "always" | "first" | "second" | "none";

  /** Place it, with the share by which each of these members carries it. */
  readonly place: (
    places: readonly AutoMovieGeometryFrameRuleOperations.IFramePlace[],
  ) => AutoMovieGeometryFrameRuleOperations.IRuledFrame;
}
