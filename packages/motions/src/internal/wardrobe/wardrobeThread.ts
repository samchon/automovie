import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartReachThread,
} from "@automovie/interface";

import type { AutoMovieMotionHumanWardrobe } from "../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { WARDROBE_FOOTWEAR } from "./WARDROBE_FOOTWEAR";
import { WARDROBE_SLEEVE } from "./WARDROBE_SLEEVE";
import type { WardrobeThreadPhase } from "./WardrobeThreadPhase";
import type { IThreadRow } from "./prepare-wardrobe-thread/IThreadRow";
import { THREAD_ROWS } from "./prepare-wardrobe-thread/THREAD_ROWS";

/** Pass the named limb through its opening, at authored or natural lengths. */
export function wardrobeThread(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IThread>,
): ReturnType<typeof WARDROBE_SLEEVE> {
  const {
    kind,
    prop,
    side,
    approach,
    passage,
    recover,
  }: AutoMovieMotionHumanWardrobe.IThread = context.params;
  const row: IThreadRow = THREAD_ROWS[kind];
  const sleeve: boolean = row.limb === "Arm";
  const operation: IAutoMovieMotionHumanPartReachThread<WardrobeThreadPhase> = {
    type: "reachThread",
    props: {
      garment: prop,
      limb: `${side}${row.limb}`,
      opening: sleeve ? `${side}SleeveOpening` : "opening",
      direction: row.direction,
      times: { opening: "crossing", clear: "recovery" },
    },
  };
  return (sleeve ? WARDROBE_SLEEVE : WARDROBE_FOOTWEAR)(context, {
    timing: {
      phases: [
        {
          name: "approach",
          length: approach ?? { type: "operation", operation, end: "opening" },
          fixed: true,
          event: false,
        },
        {
          name: "crossing",
          length: passage ?? {
            type: "operation",
            operation,
            start: "opening",
            end: "clear",
          },
          fixed: true,
          event: false,
        },
        {
          name: "recovery",
          length: recover ?? { type: "operation", operation, start: "clear" },
          fixed: true,
          event: false,
        },
      ],
      names: {
        crossing: row.openingEvent,
        recovery: row.clearEvent,
        end: "relax",
      },
    },
    operands: [operation],
    decisive: row.clearEvent,
  });
}
