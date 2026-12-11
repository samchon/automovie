import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanCrossing,
  IAutoMovieResult,
} from "@automovie/interface";

import { preparePlanNamedVault } from "../body-kinematics/preparePlanNamedVault";
import { plan as stepOverPlan } from "../body-kinematics/step-over/plan";
import { prepareHumanFrame } from "../floor-support/crawl/prepareHumanFrame";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { planJump } from "../jump/planJump";
import type { IHumanFramePrepared } from "../stair-contact/IHumanFramePrepared";
import type { ILanding } from "./plan-named-crossing/ILanding";
import { prepareGapLanding } from "./plan-named-crossing/prepareGapLanding";
import { prepareObstacleLanding } from "./plan-named-crossing/prepareObstacleLanding";
import { prepareCrossingClearance } from "./prepareCrossingClearance";

/**
 * Cross a named obstacle or a gap between two named decks with the existing
 * laws, against the scene's actual shapes: a step uses `stepOver`, a vault
 * `planNamedVault`, and an obstacle or gap jump the ballistic `jump` landing
 * beyond the obstacle or on the far deck. The jump's departure contacts bear on
 * the departure deck. The whole displayed body is checked clear of the named
 * shapes over the crossing (`crossingClearance`), for a jump once its airborne
 * rotation is set.
 * @param context The entry and the selected crossing.
 * @returns The settled crossing or findings with any admitted support prefix.
 */
export function planNamedCrossing(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrossing.IParams>,
): IAutoMovieResult<
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionPlan | null
> {
  const request: IAutoMovieMotionHumanCrossing.IParams = context.params;
  if (request.kind === "step") {
    const prepared: IAutoMovieResult<ReturnType<typeof stepOverPlan>, IAutoMovieMotionError, null> = readHumanValidation(context, () => stepOverPlan({
      ...context,
      params: {
        obstacle: request.obstacle,
        ...(request.lead === undefined ? {} : { lead: request.lead }),
        ...(request.onto === undefined ? {} : { onto: request.onto }),
      },
    }));
    if (!prepared.success) return prepared;
    const walked: ReturnType<typeof stepOverPlan> = prepared.value;
    if (!walked.success) return walked;
    const cleared: IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, null> = readHumanValidation(context, () => {
      prepareCrossingClearance(context, [request.obstacle])(walked.value);
      return walked.value;
    });
    return { ...cleared, ...(walked.warnings === undefined ? {} : { warnings: walked.warnings }) };
  }
  if (request.kind === "vault") {
    const vault: IAutoMovieResult<ReturnType<ReturnType<typeof preparePlanNamedVault>>, IAutoMovieMotionError, null> = readHumanValidation(context, () =>
      preparePlanNamedVault(context, crossingFrame())(
        request.over,
        request.hand ?? "left",
      ),
    );
    return vault.success ? vault.value : vault;
  }
  return readHumanValidation(context, () => prepareFlight(request));

  function crossingFrame(): IHumanFramePrepared {
    return prepareHumanFrame({
      origin: { ...context.entry.posture.root, y: 0 },
      yaw: context.entry.posture.yaw,
    });
  }

  function prepareFlight(
    request: Exclude<IAutoMovieMotionHumanCrossing.IParams, { kind: "step" | "vault" }>,
  ): IAutoMovieMotionHumanActionPlan {
    const frame: IHumanFramePrepared = crossingFrame();

    const landing: ILanding =
      request.kind === "gap"
        ? prepareGapLanding(context, frame)(request)
        : prepareObstacleLanding(context, frame)(request.obstacle);
    const flown: IAutoMovieMotionHumanActionPlan = planJump({
      ...context,
      params: {
        ...landing.params,
        ...(request.apex === undefined ? {} : { apex: request.apex }),
      },
    });

    // The take-off foot bears on the departure deck, not the floor.
    const departure: string | undefined =
      request.kind === "gap" ? request.from.prop : undefined;
    const takeoff: number =
      flown.events.find(
        (event: IAutoMovieMotionHumanActionPlan["events"][number]): boolean =>
          event.name === "takeoff",
      )?.time ?? 0;
    const plan: IAutoMovieMotionHumanActionPlan =
      departure === undefined
        ? flown
        : {
            ...flown,
            contacts: flown.contacts.map(
              (
                window: IAutoMovieMotionHumanContactWindow,
              ): IAutoMovieMotionHumanContactWindow =>
                window.support.kind === "ground" && window.end * flown.end <= takeoff
                  ? { ...window, support: { kind: "prop", subject: departure } }
                  : window,
            ),
          };
    const airborne: IAutoMovieMotionHumanActionPlan["airborne"] = flown.airborne;
    if (plan.flight === undefined || airborne === undefined) {
      prepareCrossingClearance(context, landing.subjects)(plan);
      return plan;
    }

    // The flight's rotation is set by the performance after planning; the
    // displayed body is only known, and checked, once it is.
    return {
      ...plan,
      airborne: (
        turn: Parameters<
          NonNullable<IAutoMovieMotionHumanActionPlan["airborne"]>
        >[0],
      ): void => {
        airborne(turn);
        // Told once, so the fixtures are read, and refused, only here.
        prepareCrossingClearance(context, landing.subjects)(plan);
      },
    };
  }
}
