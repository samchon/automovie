import type { AutoMovieHumanSide } from "@automovie/interface";

/** How much further planted legs let the hips sink, and which joint stops them. */
export interface IHumanTrunkCrouchRoom {
  /**
   * How much further the hip joints may sink straight down before a planted
   * joint reaches its flexion range, metres. Negative when one is already past
   * it; infinite in either sign where the path never meets that range.
   */
  drop: number;

  /** The leg whose joint stops the drop. */
  side: AutoMovieHumanSide;

  /** The joint that reaches its flexion range first. */
  joint: "hip" | "knee" | "ankle";
}
