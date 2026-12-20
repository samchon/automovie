import type { IAutoMovieVector3 } from "@automovie/interface";

import type { PhysicalDisturbancePlacement } from "../../physics/dynamics/PhysicalDisturbancePlacement";
import type { PhysicalDisturbanceResponse } from "../../physics/dynamics/PhysicalDisturbanceResponse";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";
import { physicalPushRecoverySingleSupport } from "../physical-push-recovery/physicalPushRecoverySingleSupport";
import { toPhysicalSupportSpanContactsLocal } from "../physical-support/toPhysicalSupportSpanContactsLocal";
import { preparePhysicalDisturbanceFollowSwing } from "./preparePhysicalDisturbanceFollowSwing";
import { preparePhysicalDisturbancePlacementPlace } from "./preparePhysicalDisturbancePlacementPlace";
import { segmentedPhysicalDisturbanceForm } from "./segmentedPhysicalDisturbanceForm";
import { testPhysicalDisturbanceResponse } from "./testPhysicalDisturbanceResponse";
import { withPhysicalDisturbanceResponseReference } from "./withPhysicalDisturbanceResponseReference";

export function pushPhysicalDisturbanceBranches(
  scope: PhysicalDisturbanceResponse.IResponse,
): PhysicalDisturbanceResponse.IResponse {
  const { t, omega } = scope;
  const jump: IAutoMovieVector3 = scope.pushes[0]!.velocity;
  const pushed: PhysicalDisturbanceResponse.IResponse = {
    ...scope,
    pushes: scope.pushes.slice(1),
    state: {
      xi: {
        x: scope.state.xi.x + jump.x / omega,
        z: scope.state.xi.z + jump.z / omega,
      },
      c: scope.state.c,
    },
    branches: [...scope.branches, { kind: "push", time: t }],
  };
  if (pushed.mode !== "single") return testPhysicalDisturbanceResponse(pushed);
  const s: PhysicalDisturbanceResponse.IStep = pushed.step!;
  const checked: PhysicalDisturbanceResponse.IResponse = {
    ...pushed,
    recovery: physicalPushRecoverySingleSupport({
      state: pushed.recovery,
      capture: toPhysicalSupportSpanContactsLocal(pushed.state.xi),
      desired: toPhysicalSupportSpanContactsLocal(pushed.motion.at(t).position),
    }),
  };
  const from: PhysicalIcpPlannerTools.IState =
    s.flight.at(t);
  const reachable = s.reachable(checked.state);
  const moved: PhysicalDisturbancePlacement.IPlaceResult =
    preparePhysicalDisturbancePlacementPlace(
      checked,
      s.swing,
      checked.support.polygon,
      reachable,
    )(from.position, s.touchdown - t);
  const { recovery } = moved;
  if (!moved.viable)
    return {
      ...checked,
      recovery,
      branches: [
        ...checked.branches,
        { kind: "fall", time: t, bone: s.swing.bone },
      ],
      fallen: t,
    };
  if (!moved.adjusted) return { ...checked, recovery };
  const flight = preparePhysicalDisturbanceFollowSwing({
    limb: s.limb,
    start: t,
    end: s.touchdown,
    from,
    to: moved.target,
  });
  const step: PhysicalDisturbanceResponse.IStep = {
    ...s,
    flight,
    target: moved.target,
    viable: moved.viable,
    plan: s.planAt(moved.target, s.touchdown - t),
  };
  return {
    ...withPhysicalDisturbanceResponseReference(
      checked,
      segmentedPhysicalDisturbanceForm(t, step.plan),
    ),
    recovery,
    step,
    swings: [...checked.swings, flight],
    footstep: {
      bone: s.swing.bone,
      position: step.target,
      viable: step.viable,
    },
  };
}
