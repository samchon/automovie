import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGymMachine,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { prepareMachineRide } from "./prepareMachineRide";
import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../../human-refusal-diagnostics/HumanMotionBound";

/** Drive the machine's two sliders on one catch, drive, finish and recovery clock. */
export function prepareMachineRowing(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGymMachine.IRowing>,
): IAutoMovieMotionHumanPrepared {
  const { count, ready, legs, pull, handsAway, recover, seat, hands, seatTravel, handleTravel, seatStroke, handleStroke } = context.params;
  const { above, integer } = HumanMotionBound;
  for (const [name, seconds] of Object.entries({ ready, legs, pull, handsAway, recover })) above(name, seconds, 0, "s");
  above("seatStroke", seatStroke, 0, "m");
  above("handleStroke", handleStroke, seatStroke, "m");
  if (seatTravel === handleTravel)
    throw createHumanMotionAbort({
      kind: "affordance", axis: "handleTravel", value: handleTravel,
      reason: "the handle and seat use separate slides",
      fix: "name the independent seat and handle axes on the ergometer",
    });
  const reps: number[] = Array.from({ length: integer("count", count) }, (_, index: number): number => index + 1);
  const phases: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "acquire", length: ready, fixed: true },
      { name: "ready", length: 0, fixed: true },
      ...reps.flatMap((n: number): IAutoMovieMotionHumanPhases.IPhase[] => [
        { name: `catch${n}`, length: legs, fixed: true },
        { name: `legsEnd${n}`, length: pull, fixed: true },
        { name: `finish${n}`, length: handsAway, fixed: true },
        { name: `handsAway${n}`, length: recover, fixed: true },
      ]),
      { name: "returned", length: 0, fixed: true },
    ],
  });
  function curve(stroke: number, pulled: number): AutoMovieEngineMotionKeyCurve.IKey[] {
    return [
      { type: "stop", time: 0, value: 0 },
      { type: "stop", time: ready, value: 0 },
      ...reps.flatMap((n: number): AutoMovieEngineMotionKeyCurve.IKey[] => [
        { type: "stop", time: phases.time(`legsEnd${n}`), value: seatStroke },
        { type: "stop", time: phases.time(`finish${n}`), value: stroke },
        { type: "stop", time: phases.time(`handsAway${n}`), value: pulled },
        { type: "stop", time: n === count ? phases.end : phases.time(`catch${n + 1}`), value: 0 },
      ]),
    ];
  }
  return prepareMachineRide(context, context.params, phases, [
    { id: seatTravel, kind: "slider", keys: curve(seatStroke, seatStroke), followers: [seat] },
    { id: handleTravel, kind: "slider", keys: curve(handleStroke, seatStroke), followers: [hands.left, hands.right] },
  ], `finish${count}`);
}
