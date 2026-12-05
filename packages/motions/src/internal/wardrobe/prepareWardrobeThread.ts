import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { AutoMovieMotionHumanWardrobe } from "../../dressing/AutoMovieMotionHumanWardrobe";
import { WARDROBE_RECOVERY_CUTS } from "./WARDROBE_RECOVERY_CUTS";

/** Retain the authored opening and recovery stops when the limb threads the garment. */
export function prepareWardrobeThread(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IThread>,
): IAutoMovieMotionHumanPrepared {
  const { kind, prop, side, approach, passage, recover }: AutoMovieMotionHumanWardrobe.IThread =
    context.params;
  const row: IThreadRow = THREAD_ROWS[kind];
  const sleeve: boolean = row.limb === "Arm";
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: approach, fixed: true, event: false },
      { name: "crossing", length: passage, fixed: true, event: false },
      {
        name: "recovery",
        length: AutoMovieMotionHumanRefusal.Bound.above(
          "recover",
          recover,
          0,
          "s",
        ),
        fixed: true,
        event: false,
      },
    ],
    names: {
      crossing: row.openingEvent,
      recovery: row.clearEvent,
      end: "relax",
    },
  });
  const part: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanReach.thread(context, {
      phases,
      garment: prop,
      limb: `${side}${row.limb}`,
      opening: sleeve ? `${side}SleeveOpening` : "opening",
      direction: row.direction,
      times: { opening: "crossing", clear: "recovery" },
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    family: "wardrobe",
    phases,
    base: sleeve
      ? AutoMovieMotionHumanBase.entered(context, { phases })
      : part,
    parts: sleeve ? [part] : [],
    decisive: row.clearEvent,
    interrupts: WARDROBE_RECOVERY_CUTS,
  });
}

interface IThreadRow {
  limb: "Arm" | "Leg";
  direction: "on" | "off";
  openingEvent: "sleeveOpening" | "footwearOpening";
  clearEvent: "sleeveClear" | "footwearWorn" | "footwearClear";
}

// Preserve the passage modes and cue names of 7c7029e77's wardrobe.
const THREAD_ROWS: Readonly<
  Record<AutoMovieMotionHumanWardrobe.IThread["kind"], IThreadRow>
> = {
  sleeveIn: {
    limb: "Arm",
    direction: "on",
    openingEvent: "sleeveOpening",
    clearEvent: "sleeveClear",
  },
  sleeveOut: {
    limb: "Arm",
    direction: "off",
    openingEvent: "sleeveOpening",
    clearEvent: "sleeveClear",
  },
  footwearOn: {
    limb: "Leg",
    direction: "on",
    openingEvent: "footwearOpening",
    clearEvent: "footwearWorn",
  },
  footwearOff: {
    limb: "Leg",
    direction: "off",
    openingEvent: "footwearOpening",
    clearEvent: "footwearClear",
  },
};
