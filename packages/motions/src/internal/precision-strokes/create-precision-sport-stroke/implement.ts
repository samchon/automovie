import {
  AutoMovieMotionHumanRefusal,
} from "../../../law/AutoMovieMotionHumanRefusal";
import type { Stroke } from "./Stroke";

/**
 * The held implement an implement row names; a bare-hand row names none.
 */
export function implement(params: Stroke): string {
  if (params.tool !== undefined) return params.tool;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "tool",
    value: params.tool,
    reason: "an implement stroke needs the implement its hand holds",
    fix: "name the held implement in tool",
  });
}
