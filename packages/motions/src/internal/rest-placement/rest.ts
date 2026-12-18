import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhasesSplit,
  IAutoMovieMotionHumanRest,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { REST_PLACEMENT } from "./REST_PLACEMENT";
import { declareRestHands } from "./declareRestHands";

/**
 * Bring the hands to their rest places together, as two hands sent to unequal
 * distances arrive (Kelso, Southard and Goodman 1979, Science 203:1029), and
 * hold them. Crossed hands then close round the arms they lie on.
 */
export function rest(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRest.IParams>,
): ReturnType<typeof REST_PLACEMENT> {
  const left: IAutoMovieMotionHumanRest.Place = context.params.left ?? "side";
  const right: IAutoMovieMotionHumanRest.Place = context.params.right ?? "side";
  const hold: number = context.params.hold ?? 2;
  const hands: ReturnType<typeof declareRestHands> = declareRestHands(
    left,
    right,
  );
  if (hands === undefined)
    return REST_PLACEMENT(context, {
      timing: { phases: [{ name: "placed", length: hold, still: true }] },
      groups: [[]],
    });
  // The hold includes the closing of the fingers, in at most half of it.
  const wrap: Omit<IAutoMovieMotionHumanPhasesSplit, "take"> = {
    type: "split",
    of: hold,
    lead: { type: "default", key: "grip.closure" },
    most: 0.5,
  };
  if (left === "crossed")
    return REST_PLACEMENT(context, {
      timing: {
        phases: [
          {
            name: "reach",
            length: { type: "operation", operation: hands, end: "placed" },
          },
          { name: "placed", length: { ...wrap, take: "lead" } },
          { name: "wrapped", length: { ...wrap, take: "rest" }, still: true },
        ],
      },
      groups: [
        [
          hands,
          AutoMovieMotionHumanHand.close<"start" | "wrapped">({
            side: "left",
            target: { type: "site", site: "upperArmRight" },
            start: "wrapped",
            open: { start: "start" },
          }),
          AutoMovieMotionHumanHand.close<"start" | "wrapped">({
            side: "right",
            target: { type: "site", site: "upperArmLeft" },
            start: "wrapped",
            open: { start: "start" },
          }),
        ],
      ],
    });
  if (left === "claspedBehind")
    return REST_PLACEMENT(context, {
      timing: {
        phases: [
          {
            name: "reach",
            length: { type: "operation", operation: hands, end: "lowered" },
          },
          {
            name: "lowered",
            length: {
              type: "operation",
              operation: hands,
              start: "lowered",
              end: "placed",
            },
          },
          { name: "placed", length: hold, still: true },
        ],
      },
      groups: [[hands]],
    });
  return REST_PLACEMENT(context, {
    timing: {
      phases: [
        {
          name: "reach",
          length: { type: "operation", operation: hands, end: "placed" },
        },
        { name: "placed", length: hold, still: true },
      ],
    },
    groups: [[hands]],
  });
}
