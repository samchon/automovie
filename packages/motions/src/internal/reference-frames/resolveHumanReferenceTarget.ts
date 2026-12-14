import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionTarget,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { HUMAN_TARGET_DEFAULTS } from "./HUMAN_TARGET_DEFAULTS";
import { prepareResolveHumanTarget } from "./prepareResolveHumanTarget";
import { readHumanPersonFrameTarget } from "./readHumanPersonFrameTarget";

/** Resolve an authored target into a frame interpreted at the performer's entry. */
export function resolveHumanReferenceTarget(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFrame.IOf,
): IAutoMovieResult<IAutoMovieMotionFrameTarget, IAutoMovieMotionError, null> {
  const target: IAutoMovieMotionTarget = props.target;
  switch (target.kind) {
    case "person":
      return { success: true, value: readHumanPersonFrameTarget(target) };
    case "self":
      return { success: true, value: { type: "site", site: target.region } };
    case "prop":
      return {
        success: true,
        value: { type: "site", entity: target.subject, site: target.point },
      };
    case "point": {
      // The point in its own frame (world, the performer's or in
      // statures), placed as every legacy point target is.
      const placed: ReturnType<ReturnType<typeof prepareResolveHumanTarget>> =
        prepareResolveHumanTarget(context, target, HUMAN_TARGET_DEFAULTS.ahead)(
          context.entry.time,
          context.entry.posture,
        );
      if (!placed.success) return placed;
      function facing(point: IAutoMovieVector3): IAutoMovieQuaternion {
        if (props.facing === undefined) return AutoMovieEngineQuaternion.identity();
        const yaw: number = context.entry.posture.yaw;
        const turn: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
          AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
        if (props.facing === "entry") return turn(yaw);
        const bones: IAutoMovieResolvedBones = preparePoseBones(
          context.body, ["leftUpperArm", "rightUpperArm"],
        )(context.entry.pose);
        const right: boolean = props.facing.side === "right";
        const shoulder: IAutoMovieVector3 =
          bones[AutoMovieEngineBoneIndex[right
            ? "rightUpperArm"
            : "leftUpperArm"]]!.worldPosition;
        const other: IAutoMovieVector3 =
          bones[AutoMovieEngineBoneIndex[right
            ? "leftUpperArm"
            : "rightUpperArm"]]!.worldPosition;
        const inward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          other,
          shoulder,
        );
        const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          point,
          shoulder,
        );
        // The wrist sits behind the palm. Its offset shortens the reach
        // along one axis and moves the wrist away from the torso along the
        // other. Maximize the smaller projection per unit offset. The two
        // cosines agree at the midpoint of the shorter arc (Moakher 2002,
        // Means and Averaging in the Group of Rotations, Eq. 3.15).
        const across: number = inward.x === 0 && inward.z === 0
          ? yaw + (right ? 90 : -90)
          : AutoMovieEngineVector3.heading(inward);
        if (reach.x === 0 && reach.z === 0) return turn(across);
        const heading: number = AutoMovieEngineVector3.heading(reach);
        // Opposed headings have two means. Choose the one facing forward.
        if (Math.abs(heading - across) % 360 === 180)
          return turn(across + (right ? -90 : 90));
        return AutoMovieEngineQuaternion.prepareSlerp(turn(heading), turn(across))(
          0.5,
        );
      }
      return {
        ...placed,
        value: {
          type: "world",
          transform: {
            position: placed.value.point,
            rotation: facing(placed.value.point),
          },
        },
      };
    }
    case "none":
      return refuseHumanMotion(
        {
          kind: "parameter",
          axis: "target",
          value: target,
          performer: context.subject,
          reason: "the target names nothing a frame can be read on",
          fix: "name a person, a prop or a point",
        },
        context.entry.time,
      );
  }
}
