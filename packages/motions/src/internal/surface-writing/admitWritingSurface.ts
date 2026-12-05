import type { IWritingToolProp } from "./IWritingToolProp";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Admit a carried tool distinct from the stationary writing surface.
 */
export function admitWritingSurface(
  tool: string,
  on: string,
  prop: Pick<IWritingToolProp, "fixed" | "motion">,
  stationary: () => boolean,
): void {
  if (
    on === tool ||
    prop.fixed === true ||
    prop.motion !== undefined ||
    !stationary()
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "on",
      value: on,
      reason:
        "writing needs a carried tool and a separate stationary surface",
      fix: "give a fixed support without articulation and a grip-driven tool",
    });
}
