import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanPhases,
} from "../../authoring";
import type { AutoMovieMotionHumanTextile } from "../../everyday/AutoMovieMotionHumanTextile";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Wave a rigid staff and let the cloth solver follow the sewn hoist. */
export function prepareHumanWaveFlag(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTextile.IWave>,
): IAutoMovieMotionHumanPrepared {
  const { flag, staff, side, frame, outward, inward, settle } = context.params;
  const domain = context.prop(flag).prop.soft;
  if (domain === undefined || !("lattice" in domain) || domain.lattice.columns < 2 ||
      domain.anchors.filter(({ particle, binding }) => particle < domain.lattice.columns &&
        binding?.kind === "node" && binding.node === staff).length !== domain.lattice.columns)
    throw createHumanMotionAbort({
      kind: "affordance",
      axis: "flag",
      value: flag,
      reason: "the flag's hoist does not follow the named rigid staff",
      fix: "place a soft flag with its complete hoist bound to this staff",
    });
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "swing", length: seconds("outward", outward.seconds), fixed: true, event: false },
      { name: "extended", length: seconds("inward", inward.seconds), fixed: true },
      { name: "reversed", length: seconds("settle", settle.seconds), fixed: true },
    ],
    names: { end: "settled" },
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [AutoMovieMotionHumanCustody.move(context, {
      phases,
      lead: side,
      prop: staff,
      frame,
      path: [
        { time: "extended", pose: outward.pose },
        { time: "reversed", pose: inward.pose },
        { time: "settled", pose: settle.pose },
      ],
      recourse: [],
    })],
    decisive: "reversed",
  });
}

/** Admit a positive authored stage duration. */
function seconds(axis: string, value: number): number {
  return HumanMotionBound.above(axis, value, 0, "s");
}
