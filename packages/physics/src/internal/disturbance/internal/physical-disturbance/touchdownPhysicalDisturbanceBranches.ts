import type { PhysicalDisturbanceForm } from "../../physics/dynamics/PhysicalDisturbanceForm";
import type { PhysicalDisturbanceResponse } from "../../physics/dynamics/PhysicalDisturbanceResponse";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";
import { PHYSICAL_ICP_PLANNER_DEFAULTS } from "../icp-planner/PHYSICAL_ICP_PLANNER_DEFAULTS";
import { toPhysicalIcpPlannerStanding } from "../icp-planner/toPhysicalIcpPlannerStanding";
import { physicalPushRecoveryReset } from "../physical-push-recovery/physicalPushRecoveryReset";
import type { PhysicalDisturbanceBranchesFoot } from "./PhysicalDisturbanceBranchesFoot";
import { preparePhysicalDisturbanceResponsePair } from "./preparePhysicalDisturbanceResponsePair";
import { preparePhysicalDisturbanceResponseSupport } from "./preparePhysicalDisturbanceResponseSupport";
import { solesPhysicalDisturbanceResponse } from "./solesPhysicalDisturbanceResponse";
import { testPhysicalDisturbanceResponse } from "./testPhysicalDisturbanceResponse";
import { transferPhysicalDisturbanceForm } from "./transferPhysicalDisturbanceForm";
import { withPhysicalDisturbanceResponseReference } from "./withPhysicalDisturbanceResponseReference";

export function touchdownPhysicalDisturbanceBranches(
  scope: PhysicalDisturbanceResponse.IResponse,
): PhysicalDisturbanceResponse.IResponse {
  const { t } = scope;
  const s: PhysicalDisturbanceResponse.IStep = scope.step!;
  const landing: PhysicalDisturbanceBranchesFoot = {
    ...s.swing,
    frame: { origin: s.target, forward: s.swing.frame.forward },
  };
  const last: PhysicalIcpPlannerTools.IFloor =
    scope.motion.at(t).position;
  const left: PhysicalDisturbanceBranchesFoot = s.support.side === "left"
    ? s.support
    : landing;
  const right: PhysicalDisturbanceBranchesFoot = s.support.side === "left"
    ? landing
    : s.support;
  const support = preparePhysicalDisturbanceResponseSupport(
    [...s.stance, landing],
    scope.omega,
  );
  const landed: PhysicalDisturbanceResponse.IResponse = {
    ...scope,
    placed: scope.placed.map(
      (
        foot: PhysicalDisturbanceBranchesFoot,
        place: number,
      ): PhysicalDisturbanceBranchesFoot => (place === s.limb
        ? landing
        : foot),
    ),
    contacts: [
      ...scope.contacts,
      { start: t, feet: [...s.planted, s.limb], outlines: support.outlines },
    ],
    branches: [
      ...scope.branches,
      { kind: "touchdown", time: t, bone: landing.bone },
    ],
    pair: preparePhysicalDisturbanceResponsePair(left, right),
    support,
  };
  const reference: PhysicalDisturbanceForm.IReference = transferPhysicalDisturbanceForm(
    t,
    toPhysicalIcpPlannerStanding({
      feet: { left, right },
      support: s.support.side,
      desired: last,
      center: landed.state.c,
    }),
    solesPhysicalDisturbanceResponse(landed),
  );
  return testPhysicalDisturbanceResponse({
    ...withPhysicalDisturbanceResponseReference(landed, reference),
    hold: {
      done: t + PHYSICAL_ICP_PLANNER_DEFAULTS.finalTransfer,
      checked: false,
    },
    mode: "toStanding",
    step: undefined,
    recovery: physicalPushRecoveryReset(landed.recovery),
  });
}
