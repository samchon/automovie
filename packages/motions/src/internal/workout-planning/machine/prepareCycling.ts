import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGymMachine,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareMachineRide } from "./prepareMachineRide";

/** Count complete turns of the actual crank. */
export function prepareCycling(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGymMachine.ICycling>,
): IAutoMovieMotionHumanPrepared {
  const { count, period, ready, crank, feet } = context.params;
  const { above, integer } = AutoMovieMotionHumanRefusal.Bound;
  above("period", period, 0, "s");
  above("ready", ready, 0, "s");
  const reps: number[] = Array.from({ length: integer("count", count) }, (_, index: number): number => index + 1);
  const phases: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "acquire", length: ready, fixed: true },
      { name: "ready", length: 0, fixed: true },
      ...reps.map((n: number): IAutoMovieMotionHumanPhases.IPhase => ({
        name: `drive${n}`, length: period, fixed: true,
      })),
      { name: "pedalled", length: 0, fixed: true },
    ],
  });
  const keys: AutoMovieEngineMotionKeyCurve.IKey[] = [
    { type: "stop", time: 0, value: 0 },
    { type: "stop", time: ready, value: 0 },
    ...reps.map((n: number): AutoMovieEngineMotionKeyCurve.IKey => ({
      type: n === count ? "stop" : "pass",
      time: n === count ? phases.end : phases.time(`drive${n + 1}`),
      value: 360 * n,
    })),
  ];
  return prepareMachineRide(context, context.params, [{
    id: crank, kind: "crank", keys, followers: [feet.left, feet.right],
  }], "pedalled");
}
