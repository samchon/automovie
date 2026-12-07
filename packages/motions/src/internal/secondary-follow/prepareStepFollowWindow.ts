import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareStepFollowSource } from "../prepared-track-sampling/prepareStepFollowSource";
import type { IFollowSource } from "./IFollowSource";
import type { IFollowWindow } from "./IFollowWindow";

/** Read a grounded partner's complete schedule with a follower lag. */
export function prepareStepFollowWindow(
  context: IAutoMovieMotionHumanActionContext,
  props: IFollowWindow,
): IAutoMovieMotionHumanPreparedPart {
  const partner: string = AutoMovieMotionHumanEntry.partner(context, {
    partner: props.partner,
    axis: "partner",
  });
  const anchor: string | undefined = props.anchor;
  if (anchor === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "anchor",
      value: null,
      reason: `the subject ${partner} alone supplies no placed support schedule`,
      fix: "name the partner's earlier placed action in anchor",
    });
  let placed: IFollowSource;
  try {
    placed = props.source ?? context.action(anchor);
  } catch (error: unknown) {
    if (!(error instanceof Error)) throw error;
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "anchor",
      value: anchor,
      reason: error.message,
      fix: "name a partner action placed earlier in the performance",
    });
  }
  return prepareStepFollowSource(
    context, { ...props, anchor }, placed, partner, () => context.performer(partner).body,
  ).place();
}
