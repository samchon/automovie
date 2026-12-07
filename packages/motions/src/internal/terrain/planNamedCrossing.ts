import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanCrossing,
} from "@automovie/interface";

import { preparePlanNamedVault } from "../body-kinematics/preparePlanNamedVault";
import { plan as stepOverPlan } from "../body-kinematics/step-over/plan";
import { prepareHumanFrame } from "../floor-support/crawl/prepareHumanFrame";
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
 * @returns A crossing that hands a settled exit to the following gait.
 * For geometry that does not span the path or a body
 * that enters a named shape.
 */
export function planNamedCrossing(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrossing.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const request: IAutoMovieMotionHumanCrossing.IParams = context.params;
  if (request.kind === "step") {
    const plan: IAutoMovieMotionHumanActionPlan = stepOverPlan({
      ...context,
      params: {
        obstacle: request.obstacle,
        ...(request.lead === undefined ? {} : { lead: request.lead }),
        ...(request.onto === undefined ? {} : { onto: request.onto }),
      },
    });
    prepareCrossingClearance(context, [request.obstacle])(plan);
    return plan;
  }

  const frame: IHumanFramePrepared = prepareHumanFrame({
    origin: { ...context.entry.posture.root, y: 0 },
    yaw: context.entry.posture.yaw,
  });
  if (request.kind === "vault")
    return preparePlanNamedVault(context, frame)(
      request.over,
      request.hand ?? "left",
    );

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
