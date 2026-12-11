import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFloorStretch,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../../authoring/AutoMovieMotionHumanPose";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Keep the supine support while the partner raises the straight leg through two authored angles. */
export function preparePnfHamstring(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFloorStretch.IPnf>,
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.base(context, ["lying"]);
  if (!context.entry.supports.some(({ part }) => part === "back"))
    throw createHumanMotionAbort({
      kind: "base", axis: "base", value: context.entry.base,
      reason: "the contract-relax stretch starts with the back supported",
      fix: "lie supine before raising the stretched leg",
    });
  const { side, initial, relaxed, raise, acquire, contract, deepen, hold, release } = context.params;
  const { above } = HumanMotionBound;
  above("initial", initial, 0, "deg");
  above("relaxed", relaxed, initial, "deg");
  for (const [key, seconds] of Object.entries({ raise, acquire, contract, deepen, hold, release }))
    above(key, seconds, 0, "s");
  const phases: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "raise", length: raise, fixed: true },
      { name: "reachEnd1", length: acquire, fixed: true },
      { name: "contract", length: contract, fixed: true },
      { name: "relax", length: deepen, fixed: true },
      { name: "reachEnd2", length: hold, fixed: true },
      { name: "release", length: release, fixed: true },
    ],
  });
  const { posture } = context.entry;
  function leg(angle: number): IAutoMovieMotionHumanPosture {
    return {
      ...posture,
      joints: { ...posture.joints, [`${side}UpperLeg`]: [angle, 0, 0], [`${side}LowerLeg`]: [0, 0, 0] },
    };
  }
  const isometric: IAutoMovieMotionHumanPosture = leg(initial);
  const final: IAutoMovieMotionHumanPosture = leg(relaxed);
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.lie(context, { phases }),
    parts: [AutoMovieMotionHumanPose.keys(context, {
      phases,
      channels: [`${side}Leg`],
      keys: [
        { time: "start", posture },
        { time: "reachEnd1", posture: isometric, stop: true },
        { time: "relax", posture: isometric, stop: true },
        { time: "reachEnd2", posture: final, stop: true },
        { time: "release", posture: final, stop: true },
        { time: "end", posture },
      ],
    })],
    decisive: "reachEnd2",
  });
}
