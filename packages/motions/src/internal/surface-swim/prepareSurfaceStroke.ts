import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanSwim,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { SwimStroke } from "../../sport/internal/SwimStroke";
import { planSwimSurfacePaddle } from "../../sport/internal/planSwimSurfacePaddle";
import { prepareSurfaceSwimTransfer } from "../../sport/internal/prepareSurfaceSwimTransfer";
import { motionManner } from "../../compose/internal/motionManner";
import type { IHumanPlan } from "../../compose/prepared/IHumanPlan";
import { planHumanAction } from "../../compose/prepared/planHumanAction";
import { SURFACE_SWIM_CYCLE_CLEAR } from "./SURFACE_SWIM_CYCLE_CLEAR";
import { planSurfaceSwimCycle } from "./planSurfaceSwimCycle";

/*
 * Prepare the surface stroke from the displayed entry and water plane. The
 * surface action and pool race use their authored travel. The in-place base
 * supplies its already admitted cycle count instead.
 */
export function prepareSurfaceStroke(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwim.IParams>,
  inPlace?: { cycles: number },
): IHumanPlan {
  const { body, params } = context;
  const { kind, count, turn, manner }: IAutoMovieMotionHumanSwim.IParams =
    params;
  const stationary: boolean = inPlace !== undefined;
  const cycles: number =
    inPlace?.cycles ??
    AutoMovieMotionHumanRefusal.Bound.whole(
      "count",
      count ?? (kind === "falter" ? 1 : 3),
    );
  if (!stationary && kind === "falter")
    AutoMovieMotionHumanRefusal.Bound.within("count", cycles, 1, 1);
  const trajectoryTurn: number = AutoMovieMotionHumanRefusal.Bound.within(
    "turn",
    turn ?? 0,
    kind === "dogPaddle" ? -90 : 0,
    kind === "dogPaddle" ? 90 : 0,
    "deg",
  );
  const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
    context,
    manner,
  );
  const { entry, connect } = prepareSurfaceSwimTransfer(
    context,
    modifiers.tempo,
  );
  const water: number = params.water ?? entry.root.y + body.measure.chestHeight;
  let plan: IAutoMovieMotionHumanActionPlan;
  if (kind === "dogPaddle" || kind === "falter")
    plan = planSwimSurfacePaddle({
      body,
      entry,
      water,
      cycles,
      tempo: modifiers.tempo,
      turn: trajectoryTurn,
      falter: kind === "falter",
      stationary,
    });
  else if (kind === "treadWater" || kind === "frontCrawl")
    plan = planSurfaceSwimCycle(context, {
      entry,
      water,
      prone: kind === "frontCrawl",
      stationary,
      cycles,
      modifiers,
    });
  else
    plan = SwimStroke.plan(
      {
        body,
        entry,
        stroke: kind,
        water,
        cycles,
        tempo: modifiers.tempo,
        stationary,
      },
      SURFACE_SWIM_CYCLE_CLEAR,
    );
  return planHumanAction(connect(plan), context);
}
