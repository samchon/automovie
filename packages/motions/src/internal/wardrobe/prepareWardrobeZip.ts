import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanWardrobe } from "../../dressing/AutoMovieMotionHumanWardrobe";

/** Drive the zip from its displayed start to the requested physical stop. */
export function prepareWardrobeZip(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IZip>,
): IAutoMovieMotionHumanPrepared {
  const { kind, prop, side } = context.params;
  AutoMovieMotionHumanEntry.free(context, { side, axis: "side" });
  const { travel, distance }: IAutoMovieMotionHumanGrip.ISlideMeasurement =
    AutoMovieMotionHumanGrip.measureSlide(context, {
      prop,
      site: "zip",
      to: kind === "closeZip" ? "forwardStop" : "rest",
      axis: "opening",
    });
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
  return AutoMovieMotionHumanAuthoring.prepare(context, {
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
}
