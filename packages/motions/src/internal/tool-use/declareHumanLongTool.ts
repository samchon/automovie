import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPartReachBoth,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanTimedOperation,
  IAutoMovieMotionHumanTool,
} from "@automovie/interface";

import type { HumanLongToolPhase } from "./HumanLongToolPhase";
import type { IHumanLongToolKey } from "./IHumanLongToolKey";
import { listHumanLongToolKeys } from "./listHumanLongToolKeys";

/**
 * Swing a long tool through its strokes with both hands, the leading hand
 * sliding along the shaft.
 */
export function declareHumanLongTool(
  props: IAutoMovieMotionHumanTool.ITwoHanded,
): IAutoMovieMotionHumanTimedOperation<
  HumanLongToolPhase,
  IAutoMovieMotionHumanPartReachBoth<HumanLongToolPhase | "end">
> {
  const { side, prop, count = 3, relax = 0.4 } = props;
  const lead: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const keys: readonly IHumanLongToolKey[] = listHumanLongToolKeys(props);
  const phases: IAutoMovieMotionHumanPhases.IPhase<HumanLongToolPhase>[] = [
    { name: "approach", length: 0.4, event: false },
  ];
  const trailing: IAutoMovieMotionHumanReach.IStage<HumanLongToolPhase>[] = [];
  const leading: IAutoMovieMotionHumanReach.IStage<HumanLongToolPhase>[] = [];
  for (let stroke: number = 1; stroke <= count; stroke++)
    for (const [index, key] of keys.entries()) {
      const start: HumanLongToolPhase =
        stroke === 1 && index === 0 ? "ready" : `${key.name}${stroke}`;
      phases.push({ name: start, length: key.seconds });
      trailing.push({
        type: "goal",
        start,
        goal: {
          effector: {
            type: "held",
            prop,
            site: key.site,
            ...(key.free ? {} : { axis: { from: "grip", to: "face" } }),
          },
          target: key.target,
        },
      });
      leading.push({
        type: "goal",
        start,
        goal: {
          effector: { type: "hand", side: lead, surface: "grip" },
          target: {
            type: "between",
            a: { type: "site", entity: prop, site: "grip" },
            b: { type: "site", entity: prop, site: "face" },
            share: key.slide,
          },
          align: "contact",
        },
      });
    }
  phases.push({ name: "recover", length: relax });
  function arm(
    which: AutoMovieHumanSide,
  ): Omit<IAutoMovieMotionHumanReach.IArm<HumanLongToolPhase | "end">, "phases"> {
    return {
      side: which,
      stages: which === side ? trailing : leading,
      shape: "fist",
      recourse: ["lower", "lean"],
      ...(relax === 0 ? {} : { back: "end" }),
    };
  }
  return {
    clock: { phases },
    operation: {
      type: "reachBoth",
      props: { left: arm("left"), right: arm("right") },
    },
  };
}
