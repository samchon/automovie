import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionTarget,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TARGET_DEFAULTS } from "./HUMAN_TARGET_DEFAULTS";
import { prepareResolveHumanTarget } from "./prepareResolveHumanTarget";
import { readHumanPersonFrameTarget } from "./readHumanPersonFrameTarget";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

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
      return { success: true, value: { type: "site", entity: target.subject, site: target.point } };
    case "point": {
      // The point in its own frame (world, the performer's or in
      // statures), placed as every legacy point target is.
      const placed: ReturnType<ReturnType<typeof prepareResolveHumanTarget>> =
        prepareResolveHumanTarget(context, target, HUMAN_TARGET_DEFAULTS.ahead)(
          context.entry.time,
          context.entry.posture,
        );
      if (!placed.success) return placed;
      // A level palm can turn about the surface normal. For an inward
      // stroke, split the turn between the reach and the transverse axis
      // equally. This provisional pose keeps the wrist on the working side
      // when the fingers cross the midline. Use the entry shoulder line
      // throughout the stroke so a subsequent lean cannot move the patch.
      function facing(point: IAutoMovieVector3): IAutoMovieQuaternion {
        if (props.facing === undefined) return AutoMovieEngineQuaternion.identity();
        const yaw: number = context.entry.posture.yaw;
        const turn: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
          AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
        if (props.facing === "entry") return turn(yaw);
        const across: number = yaw + (props.facing.side === "right" ? 90 : -90);
        const reach: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.subtract(point, context.entry.posture.root),
          AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.fromHeading(across),
            context.body.measure.shoulderHalfWidth,
          ),
        );
        const heading: number = reach.x === 0 && reach.z === 0
          ? yaw : AutoMovieEngineVector3.heading(reach);
        return AutoMovieEngineQuaternion.prepareSlerp(turn(heading), turn(across))(0.5);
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
      return refuseHumanMotion({
        kind: "parameter",
        axis: "target",
        value: target,
        performer: context.subject,
        reason: "the target names nothing a frame can be read on",
        fix: "name a person, a prop or a point",
      }, context.entry.time);
  }
}
