import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanWardrobe } from "../../dressing/AutoMovieMotionHumanWardrobe";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { HumanThreadInput } from "../apparel/overhead/HumanThreadInput";
import type { IHumanThreadMeasure } from "../apparel/overhead/IHumanThreadMeasure";
import { WARDROBE_RECOVERY_CUTS } from "./WARDROBE_RECOVERY_CUTS";
import type { IThreadRow } from "./prepare-wardrobe-thread/IThreadRow";
import { THREAD_ROWS } from "./prepare-wardrobe-thread/THREAD_ROWS";

/** Retain the authored opening and recovery stops when the limb threads the garment. */
export function prepareWardrobeThread(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IThread>,
): IAutoMovieMotionHumanPrepared {
  const { kind, prop, side }: AutoMovieMotionHumanWardrobe.IThread =
    context.params;
  const row: IThreadRow = THREAD_ROWS[kind];
  const sleeve: boolean = row.limb === "Arm";
  const passing: HumanThreadInput = {
    garment: prop,
    limb: `${side}${row.limb}`,
    opening: sleeve ? `${side}SleeveOpening` : "opening",
    direction: row.direction,
  };
  // A length left out is the measured passage's own.
  const measured: IHumanThreadMeasure | undefined =
    context.params.approach === undefined ||
    context.params.passage === undefined ||
    context.params.recover === undefined
      ? AutoMovieMotionHumanReach.measureThread(context, passing)
      : undefined;
  const approach: number = context.params.approach ?? measured!.opening;
  const passage: number = context.params.passage ?? measured!.clear - measured!.opening;
  const recover: number = context.params.recover ?? measured!.end - measured!.clear;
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
      ...passing,
      phases,
      times: { opening: "crossing", clear: "recovery" },
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    family: "wardrobe",
    phases,
    base: sleeve ? AutoMovieMotionHumanBase.entered(context, { phases }) : part,
    parts: sleeve ? [part] : [],
    decisive: row.clearEvent,
    interrupts: WARDROBE_RECOVERY_CUTS,
  });
}
