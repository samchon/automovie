import { AutoMovieEngineVector3, AutoMovieEngineBoneIndex, AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieVector3, IAutoMovieMotionHumanActionPlan, AutoMovieHumanSide, IAutoMovieResolvedBones, IAutoMovieMotionHumanEntryState, IAutoMovieMotionHumanFoot, IAutoMovieMotionHumanContactWindow } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanPosture } from "../../../posture/AutoMovieMotionHumanPosture";
import { prepareHumanFootSockets } from "../../foot-support/prepareHumanFootSockets";

import { admitStepMovingOpening } from "./admitStepMovingOpening";
import { SIDES as PREPARE_STEP_LOCOMOTION_TURN_SIDES } from "./SIDES";
import { fail as prepareStepLocomotionTurnFail } from "./fail";
import type { IAnchor as IPrepareStepLocomotionTurnAnchor } from "./IAnchor";

/** Verify the existing stride continuation against the displayed cut pose. */
export function prepare(
  context: IAutoMovieMotionHumanActionContext,
  first: IAutoMovieVector3 | undefined,
  opening: number,
): (plan: IAutoMovieMotionHumanActionPlan) => void {
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  admitStepMovingOpening(opening);
  const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.horizontal(
    entry.velocity.linear,
  );
  if (first === undefined || AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.horizontal(AutoMovieEngineVector3.subtract(first, entry.posture.root)),
    velocity,
  ) <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "entry",
      value: "moving",
      reason: "the first leg does not continue in the direction of the displayed travel",
      fix: "start along the incoming travel before the corner or enter the turn from rest",
    });
  const plants: AutoMovieHumanSide[] = PREPARE_STEP_LOCOMOTION_TURN_SIDES.filter(
    (side): boolean => entry.feet[side].planted,
  );
  if (plants.length === 0)
    prepareStepLocomotionTurnFail("support", "airborne", "the moving cut needs a displayed ground plant");
  const before: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    entry.pose,
  );
  const anchors: readonly IPrepareStepLocomotionTurnAnchor[] = plants.map((side): IPrepareStepLocomotionTurnAnchor => {
    const part: IPrepareStepLocomotionTurnAnchor["part"] = `${side}Foot`;
    const support: IAutoMovieMotionHumanEntryState.ISupport | undefined = entry.supports.find((one): boolean =>
      one.part === part && one.support.kind === "ground" && (one.kind === "plant" || one.kind === "pivot"),
    );
    if (support === undefined)
      return prepareStepLocomotionTurnFail("support", part, "the displayed foot has no declared ground bearing");
    const sockets: ReturnType<typeof prepareHumanFootSockets> = prepareHumanFootSockets(body, side);
    const visible: IAutoMovieMotionHumanFoot.ISocket[] = sockets(before);
    const contact: IAutoMovieMotionHumanFoot.ISocket = support.kind === "pivot"
      ? visible.find(({ socket }): boolean => socket === "ball")!
      : visible.reduce((lower, next): IAutoMovieMotionHumanFoot.ISocket => next.point.y < lower.point.y ? next : lower);
    return { part, sockets, contact };
  });
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  return (plan): void => {
    const shown: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
      display(plan.posture(0)),
    );
    for (const bone of ["hips", "leftFoot", "rightFoot"] as const) {
      const index: number = AutoMovieEngineBoneIndex[bone];
      const entered: IAutoMovieVector3 = before[index]!.worldPosition;
      const fitted: IAutoMovieVector3 = shown[index]!.worldPosition;
      const jump: number = AutoMovieEngineVector3.distance(fitted, entered);
      if (jump > AutoMovieEngineFilmTolerance.JUMP)
        prepareStepLocomotionTurnFail(
          "entry",
          bone,
          `the fitted gait jumps ${jump.toFixed(4)} m at the displayed cut (limit ${AutoMovieEngineFilmTolerance.JUMP} m, vertical change ${(fitted.y - entered.y).toFixed(4)} m)`,
        );
    }
    for (const { part, sockets, contact } of anchors) {
      const window: IAutoMovieMotionHumanContactWindow | undefined = plan.contacts.find((one): boolean =>
        one.part === part && one.start === 0 && one.end > 0 &&
        (one.kind === "plant" || one.kind === "pivot") && one.support.kind === "ground",
      );
      if (window === undefined)
        return prepareStepLocomotionTurnFail("support", part, "the fitted gait drops the entered floor contact at the cut");
      const opening: IAutoMovieVector3 = sockets(shown).find(
        ({ socket }): boolean => socket === contact.socket,
      )!.point;
      if (AutoMovieEngineVector3.distance(opening, contact.point) > AutoMovieEngineFilmTolerance.SLIP)
        prepareStepLocomotionTurnFail("support", part, "the fitted gait moves the displayed floor contact at the cut");
    }
  };
}
