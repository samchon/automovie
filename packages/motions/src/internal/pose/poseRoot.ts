import { AutoMovieEngineVector3, AutoMovieEngineQuaternion, AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPose, IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionHumanPosture, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanRootTrack } from "../prepared-tracks/prepareHumanRootTrack";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";

import { timed } from "./timed";
import { ZERO_VECTOR } from "./ZERO_VECTOR";
import { IDENTITY } from "./IDENTITY";

/**
 * Places the root rigidly along keys, keeping no plant: a body falling,
 * tipping or carried off its feet.
 */
export function poseRoot<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPose.IRoot<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const times: readonly number[] = timed(props.phases, props.keys);
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const base: IAutoMovieRigidTransform =
    (props.frame ?? "entry") === "entry"
      ? { position: entry.root, rotation: humanPostureHeading(entry) }
      : { position: ZERO_VECTOR, rotation: IDENTITY };
  // The keys in the world, fixed once.
  const placed: readonly IAutoMovieRigidTransform[] = props.keys.map(
    (key: IAutoMovieMotionHumanPose.IRootKey<Instant>): IAutoMovieRigidTransform => ({
      position: AutoMovieEngineVector3.add(
        base.position,
        AutoMovieEngineQuaternion.rotateVector(
          base.rotation,
          key.root.position,
        ),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(base.rotation, key.root.rotation),
      ),
    }),
  );
  // A key's declared velocity, turned from the keys' frame into the world.
  function toWorld(velocity: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(base.rotation, velocity);
  }
  const last: number = times.length - 1;
  return prepareHumanPart({
    tracks: [
      prepareHumanRootTrack({
        start: times[0]!,
        end: times[last]!,
        position: placed.map(
          (
            key: IAutoMovieRigidTransform,
            k: number,
          ): AutoMovieEngineMotionKeyCurve.IVectorKey => {
            const velocity: IAutoMovieVector3 | undefined =
              props.keys[k]!.velocity;
            const after: IAutoMovieVector3 | undefined =
              props.keys[k]!.after;
            if (velocity !== undefined)
              return {
                type: "velocity",
                time: times[k]!,
                value: key.position,
                velocity: toWorld(velocity),
                ...(after === undefined ? {} : { after: toWorld(after) }),
              };
            return {
              type: k === 0 || k === last ? "stop" : "pass",
              time: times[k]!,
              value: key.position,
            };
          },
        ),
        rotation: placed.map(
          (
            key: IAutoMovieRigidTransform,
            k: number,
          ): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
            type: k === 0 || k === last ? "stop" : "pass",
            time: times[k]!,
            value: key.rotation,
          }),
        ),
      }),
    ],
  });
}
