import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBaseSwum,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { AutoMovieMotionHumanAquatic } from "../../sport/AutoMovieMotionHumanAquatic";
import { measureBaseSwim } from "./measureBaseSwim";
import { prepareBaseSwim } from "./prepareBaseSwim";

/** Prepare an immersed swimmer's stroke after checking that both hands are free. */
export function prepareSurfaceSwimInPlace(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanAquatic.ISurfaceInPlace>,
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.base(context, ["immersed"]);
  AutoMovieMotionHumanEntry.free(context, { side: "left", axis: "leftHand" });
  AutoMovieMotionHumanEntry.free(context, {
    side: "right",
    axis: "rightHand",
  });
  const { kind, water, cycles }: AutoMovieMotionHumanAquatic.ISurfaceInPlace = context.params;
  const request: IAutoMovieMotionHumanBase.IMeasureSwim = {
    stroke: kind,
    water,
    ...(cycles === undefined ? {} : { cycles }),
  };
  const measured: IAutoMovieMotionHumanBaseSwum =
    AutoMovieMotionHumanRefusal.unwrap(
      measureBaseSwim(context, request),
    );
  const phases: IAutoMovieMotionHumanPhases<"start" | "surface" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "surface",
          length: measured.duration,
          fixed: true,
          event: false,
        },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: prepareBaseSwim(context, {
      ...request,
      cycles: measured.cycles,
      phases,
      start: "start",
      end: "end",
    }),
    parts: [],
    family: "swim",
    interrupts: SURFACE_CUTS,
  });
}

/** A new surface bout can enter when the preceding bout reaches `relax`. */
const SURFACE_CUTS: IAutoMovieMotionHumanPrepared["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [{ target: "swim", window: "fromRelax", blend: "smooth" }],
  });
