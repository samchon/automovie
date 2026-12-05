import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanWardrobe,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { requireWardrobeFreeHand } from "../apparel/hands/requireWardrobeFreeHand";
import { createWardrobeRefusal } from "../apparel/hands/createWardrobeRefusal";
import { readWardrobeAffordance } from "../apparel/hands/readWardrobeAffordance";

/**
 * The slider's declared range and current state set the end of the movement.
 * Grip.drive moves the fingers and the prop's visible slider together.
 */
export function wardrobeZip(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWardrobe>,
  side: AutoMovieHumanSide,
  reverse: boolean,
): IAutoMovieMotionHumanAuthoring.IPrepare {
  requireWardrobeFreeHand(side, context.entry.holds[side]);
  const prop: string = context.params.prop;
  const reader: IAutoMovieMotionHumanPropReader = context.prop(prop);
  const slider: IAutoMovieAffordance = readWardrobeAffordance(
    reader.prop,
    "zip",
    "slider",
  );
  if (
    slider.travel === undefined ||
    slider.travel <= 0 ||
    (slider.parts?.length ?? 0) <= 0
  )
    throw createWardrobeRefusal(
      "opening",
      "zip",
      "the closure must drive visible parts over a positive travel",
    );
  const base: number = reader.state?.(context.offset).zip ?? 0;
  const travel: number = (reverse ? 0 : slider.travel) - base;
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
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "approach",
          length: { type: "transport", reach },
          event: false,
        },
        {
          name: "zipHeld",
          length: { type: "transport", reach: Math.abs(travel) },
        },
        { name: "strokeEnd", length: { type: "transport", reach } },
      ],
      names: { end: "relax" },
    });
  return {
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
  };
}
