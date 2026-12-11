import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanWardrobe } from "../../dressing/AutoMovieMotionHumanWardrobe";
import { isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/** Drive the zip from its displayed start to the requested physical stop. */
export function prepareWardrobeZip(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IZip>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, null> {
  const { kind, prop, side } = context.params;
  let slide: IAutoMovieMotionHumanGrip.ISlideMeasurement;
  try {
    AutoMovieMotionHumanEntry.free(context, { side, axis: "side" });
    slide = AutoMovieMotionHumanGrip.measureSlide(context, {
      prop,
      site: "zip",
      to: kind === "closeZip" ? "forwardStop" : "rest",
      axis: "opening",
    });
  } catch (error: unknown) {
    if (!isHumanMotionAbort(error) || error.structural) throw error;
    return { success: false, value: null, errors: [error] };
  }
  const { travel, distance } = slide;
  const target: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: prop,
    site: "zip",
  };
  const reach: number = AutoMovieMotionHumanReach.prepareMeasure(context, {
    limb: side === "left" ? "leftArm" : "rightArm",
    side,
    target,
    effector: { type: "hand", side, surface: "grip" },
  })(0).travel;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "approach" | "zipHeld" | "strokeEnd" | "relax" | "end"
  > =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "approach",
          length: { type: "transport", reach },
          event: false,
        },
        {
          name: "zipHeld",
          length: { type: "transport", reach: distance },
        },
        { name: "strokeEnd", length: { type: "transport", reach } },
      ],
      names: { end: "relax" },
    });
  const value = AutoMovieMotionHumanAuthoring.prepare(context, {
    family: "wardrobe",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [{ target: "any", window: "fromRelax" }],
    }),
    accepts: AutoMovieMotionHumanCut.table({
      rows: [
        { target: "sit", window: { start: "seated", end: 1 } },
        {
          target: "pickUp",
          window: { start: "lifted", end: 1 },
          keep: ["grip"],
        },
      ],
    }),
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanGrip.drive(context, {
        phases,
        target,
        effector: { type: "hand", side, surface: "grip" },
        mechanism: { type: "slide", travel },
        time: "zipHeld",
        holdEnd: "strokeEnd",
        end: "end",
      }),
    ],
    decisive: "strokeEnd",
  });
  return { success: true, value };
}
