import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPlacedArm } from "../../../compose/internal/humanPlacedArm";
import { prepareHumanArmAnglesAngles } from "../../../compose/internal/prepareHumanArmAnglesAngles";
import { prepareHumanPlacedWrist } from "../../../compose/internal/prepareHumanPlacedWrist";
import { prepareHumanFramePoint } from "../../../posture/internal/prepareHumanFramePoint";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";
import { prepareStrikingTrunkBones } from "../../striking-body/prepareStrikingTrunkBones";
import { prepareExerciseKeyPinned } from "../../exercise-keys/prepareExerciseKeyPinned";
import { prepareExerciseKeyAt } from "../../exercise-keys/prepareExerciseKeyAt";
import type { IWorkoutLaidHandsProps } from "./IWorkoutLaidHandsProps";

/**
 * Prepare both arms to lay their palms at the workout's authored stations.
 */
export function prepareWorkoutLaidHands(
  props: IWorkoutLaidHandsProps,
): IAutoMovieMotionHumanPrimitive[] {
  const context: IAutoMovieMotionHumanActionContext = props.context;
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const duration: number = props.clock.end;
  const primitives: IAutoMovieMotionHumanPrimitive[] = [];
  const project: IAutoMovieMotionHumanPosture.Projection = body.projection;
  const forward: IAutoMovieVector3 = prepareHumanFramePoint({
    origin: { x: 0, y: 0, z: 0 },
    yaw: props.yaw,
  })({ x: 0, y: 0, z: 1 });
  const handBones: readonly AutoMovieHumanoidBone[] = ["leftHand", "rightHand"];
  const hands: ReturnType<ReturnType<typeof prepareStrikingTrunkBones>> =
    props.held
      ? preparePoseBones(body, handBones)(context.entry.pose)
      : prepareStrikingTrunkBones(
          body,
          handBones,
        )(
          prepareExerciseKeyPinned(
            body,
            props.yaw,
            props.kind.pin,
            props.pins,
          )(props.first, props.at, project),
        );
  const restored: IAutoMoviePose | undefined = props.restored;
  for (const side of ["left", "right"] as const) {
    const wrist: IAutoMovieVector3 = prepareExerciseKeyAt(
      body,
      `${side}Hand`,
    )(hands);
    const laid: IAutoMovieVector3 = prepareHumanPlacedWrist(body, side)({
      point: { x: 0, y: 0, z: 0 },
      facing: { x: 0, y: -1, z: 0 },
      forward,
    });
    const point: IAutoMovieVector3 = {
      x: wrist.x - laid.x,
      y: 0,
      z: wrist.z - laid.z,
    };
    const placed: ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> = {
      point,
      facing: { x: 0, y: -1, z: 0 },
      forward,
    };
    const anglesOf: ReturnType<typeof prepareHumanArmAnglesAngles> =
      prepareHumanArmAnglesAngles(side);
    function arm(
      start: number,
      end: number,
      rest: IAutoMoviePose,
    ): IAutoMovieMotionHumanPrimitive[] {
      return humanPlacedArm({
        body,
        side,
        start,
        end,
        rest: anglesOf(rest),
        weight: props.present,
        place: (): ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> =>
          placed,
      });
    }
    const release: number =
      restored === undefined ? duration : props.clock.time("release");
    primitives.push(
      ...arm(0, release, context.entry.pose),
      ...(restored === undefined ? [] : arm(release, duration, restored)),
    );
  }
  return primitives;
}
