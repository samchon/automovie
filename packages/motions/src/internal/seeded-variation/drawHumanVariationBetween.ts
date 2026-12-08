import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Draw a bounded quantity evenly between its bounds, once per instance and
 * keyed like a choice's draw.
 * Parameter context: The occurrence's context, whose draws apply.
 * Parameter props: The key, the bounds and their source.
 * Returns: The value and its report entry.
 * Throws: `parameter` (axis `maximum`) for a maximum below the minimum.
 */
export function drawHumanVariationBetween(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanVariation.IBetween,
): IAutoMovieMotionHumanVariation.IQuantified {
  if (!(props.maximum >= props.minimum))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "maximum",
      value: props.maximum,
      feasible: null,
      reason: "a quantity drawn between two bounds needs the greater bound at or above the lesser",
      fix: "give a maximum at or above the minimum",
    });
  const value: number =
    props.minimum +
    (props.maximum - props.minimum) *
      context.random(`variation/${props.key}/between`).float(0);
  return { value, use: { key: props.key, value, source: props.source } };
}
