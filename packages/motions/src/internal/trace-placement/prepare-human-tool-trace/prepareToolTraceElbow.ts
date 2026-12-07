import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanReach,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../authoring/AutoMovieMotionHumanBend";
import { prepareLiveHumanFrame } from "../../reference-frames/prepareLiveHumanFrame";
import type { IToolTraceGoal } from "./IToolTraceGoal";

/** Bind the chosen elbow rule to its fixed body, side and optional pole frame. */
export function prepareToolTraceElbow(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  elbow: IAutoMovieMotionHumanReach.IElbow | undefined,
): (
  posture: IAutoMovieMotionHumanPosture,
  time: number,
  frame: IAutoMovieRigidTransform,
  goal: IToolTraceGoal,
  opening: IAutoMovieVector3 | undefined,
) => Pick<IAutoMovieHumanLimbGoal, "bend" | "elbow"> {
  if (elbow === undefined)
    return (_posture, _time, _frame, _goal, opening) => ({ bend: opening! });
  if (elbow.type === "preset" || elbow.type === "pole") {
    const preset = elbow.type === "preset"
      ? AutoMovieMotionHumanBend.prepareArm(context.body, side, elbow.preset)
      : undefined;
    const pole = elbow.type === "pole"
      ? prepareLiveHumanFrame(context, elbow.target)
      : undefined;
    return (posture, time, frame) => ({
      bend: AutoMovieEngineRigidTransform.prepareLocalPoint(frame)(
        preset !== undefined
          ? preset(posture)
          : pole!.at(() => posture, time).position,
      ),
    });
  }
  const arm = { body: context.body, side };
  let solve: ReturnType<typeof AutoMovieMotionHumanBend.prepareSolve>;
  if (elbow.type === "strain" && !context.beneath?.length) {
    // Without an underlay, each key uses the same entry posture even when
    // its wrist is placed in a different frame. Share the placed sweep.
    const prepare = AutoMovieMotionHumanBend.prepareSolveAt(arm);
    let placed: ReturnType<typeof prepare> | undefined;
    solve = (moment) => (placed ??= prepare(moment))(moment);
  } else {
    solve = (
      elbow.type === "level"
        ? AutoMovieMotionHumanBend.prepareLevel
        : elbow.type === "forearmLevel"
          ? AutoMovieMotionHumanBend.prepareForearmLevel
          : AutoMovieMotionHumanBend.prepareSolve
    )(arm);
  }
  return (posture, _time, frame, goal) => {
    const world: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareCompose(frame)({
        position: goal.point,
        rotation: goal.rotation,
      });
    return {
      bend: AutoMovieEngineRigidTransform.prepareLocalPoint(frame)(
        solve({ posture, point: world.position, rotation: world.rotation }),
      ),
      elbow: "placed",
    };
  };
}
