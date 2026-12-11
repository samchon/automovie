import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanSwim,
  IAutoMovieMotionManner,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { motionManner } from "../phase-clock/motionManner";
import { SURFACE_SWIM_CYCLE_CLEAR } from "./SURFACE_SWIM_CYCLE_CLEAR";
import { planSurfaceSwimCycle } from "./planSurfaceSwimCycle";
import { planSwimSurfacePaddle } from "./planSwimSurfacePaddle";
import { prepareSurfaceSwimTransfer } from "./prepareSurfaceSwimTransfer";
import { plan as swimStrokePlan } from "./swim-stroke/plan";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";

/**
 * Prepare the surface stroke from the displayed entry and water plane. The
 * surface action and pool race use their authored travel. The in-place base
 * supplies its already admitted cycle count instead.
 */
export function prepareSurfaceStroke(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwim.IParams>,
  inPlace?: { cycles: number },
): IAutoMovieResult<IHumanPlan, IAutoMovieMotionError, IHumanPlan | null> {
  const prepared = readHumanValidation(context, () => planStroke(context, inPlace));
  return prepared.success ? prepared.value : prepared;
}

function planStroke(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwim.IParams>,
  inPlace: { cycles: number } | undefined,
): IAutoMovieResult<IHumanPlan, IAutoMovieMotionError, IHumanPlan | null> {
  const { body, params } = context;
  const { kind, count, turn, manner }: IAutoMovieMotionHumanSwim.IParams =
    params;
  const stationary: boolean = inPlace !== undefined;
  const cycles: number =
    inPlace?.cycles ??
    HumanMotionBound.whole(
      "count",
      count ?? (kind === "falter" ? 1 : 3),
    );
  if (!stationary && kind === "falter")
    HumanMotionBound.within("count", cycles, 1, 1);
  const trajectoryTurn: number = HumanMotionBound.within(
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
  let plan: IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, IAutoMovieMotionHumanActionPlan | null>;
  if (kind === "dogPaddle" || kind === "falter")
    plan = { success: true, value: planSwimSurfacePaddle({
      body,
      entry,
      water,
      cycles,
      tempo: modifiers.tempo,
      turn: trajectoryTurn,
      falter: kind === "falter",
      stationary,
    }) };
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
    plan = { success: true, value: swimStrokePlan(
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
    ) };
  const value = plan.value;
  if (value === null) return noHumanMotionValue(plan);
  return { ...plan, value: planHumanAction(connect(value), context) };
}
