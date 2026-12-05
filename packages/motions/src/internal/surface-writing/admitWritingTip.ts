import type { IAutoMovieAffordance } from "@automovie/interface";
import { AutoMovieEngineAffordanceArticulation } from "@automovie/engine";
import type { IWritingToolProp } from "./IWritingToolProp";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Admit a working point rigidly attached to its carried tool.
 */
export function admitWritingTip(
  prop: Pick<IWritingToolProp, "point" | "articulate">,
  site: Pick<IAutoMovieAffordance, "id" | "kind" | "rides">,
): void {
  if (
    prop.point !== undefined ||
    (prop.articulate !== undefined &&
      (site.rides !== undefined ||
        AutoMovieEngineAffordanceArticulation.KINDS.includes(site.kind)))
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "tip",
      value: site.id,
      reason: "writing needs a working point fixed to the held tool frame",
      fix: "use a fixed working point on the tool",
    });
}
