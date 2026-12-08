import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import {
  prepareAlignHumanHandSurface,
} from "../hand-kinematics/prepareAlignHumanHandSurface";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { prepareReadPreparedRotation } from "./prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "./prepareReadPreparedVector";

/** Bring the free hand to the exact wrist of its prepared grip at the apex. */
export function prepareHumanOverHeadBrace(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  apex: IAutoMovieRigidTransform,
  lifted: number,
  bearing: IAutoMovieMotionHumanPreparedPart,
): IAutoMovieMotionHumanPreparedPart {
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "approach", length: lifted, fixed: true, event: false }],
  });
  const held: IAutoMovieMotionHumanPreparedLimb = bearing.tracks.find(
    (track): track is IAutoMovieMotionHumanPreparedLimb =>
      track.type === "limb" && track.limb === `${side}Arm`,
  )!;
  const rest = humanHandPrepareOffset(context.body, side, "wrist")();
  const socket = prepareAlignHumanHandSurface({
    normal: { x: 0, y: 1, z: 0 },
    forward: { x: 0, y: 0, z: 1 },
  })(rest);
  const wrist: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareCompose(apex)({
      position: prepareReadPreparedVector(held.position)(lifted),
      rotation: prepareReadPreparedRotation(held.rotation)(lifted),
    });
  return AutoMovieMotionHumanReach.arm(context, {
    phases,
    side,
    recourse: [],
    stages: [
      {
        type: "goal",
        start: "end",
        touch: true,
        goal: {
          effector: { type: "hand", side, surface: "wrist" },
          target: {
            type: "world",
            transform: {
              position: wrist.position,
              rotation: AutoMovieEngineQuaternion.multiply(
                wrist.rotation,
                socket,
              ),
            },
          },
        },
      },
    ],
  });
}
