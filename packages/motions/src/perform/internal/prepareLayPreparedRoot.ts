import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import { prepareCarryPreparedFrame } from "./prepareCarryPreparedFrame";
import { prepareReadPreparedRotation } from "./prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "./prepareReadPreparedVector";
import { prepareReadPreparedWeight } from "./prepareReadPreparedWeight";

/*
 * Place the posture's root, or move and turn it about its own place.
 */
export function prepareLayPreparedRoot(
  track: IAutoMovieMotionHumanPreparedRoot,
): (
  t: number,
  inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture {
  const position: (t: number) => IAutoMovieVector3 = prepareReadPreparedVector(
    track.position,
  );
  const rotation: (t: number) => IAutoMovieQuaternion =
    prepareReadPreparedRotation(track.rotation);
  const adds: boolean = track.blend === "add";
  if (
    !adds &&
    track.source === undefined &&
    track.weight === undefined &&
    track.mask === undefined
  ) {
    const heading: Heading | undefined =
      track.rotation.degree === 0 && track.rotation.times.length <= 2
        ? humanPostureHeadingAngles(rotation(track.rotation.times[0]!))
        : undefined;
    return (t, _inputs, posture): IAutoMovieMotionHumanPosture => ({
      ...posture,
      root: position(t),
      ...(heading ?? humanPostureHeadingAngles(rotation(t))),
    });
  }
  const carry: ReturnType<typeof prepareCarryPreparedFrame> =
    prepareCarryPreparedFrame(track.source);
  const weight: (t: number) => number = prepareReadPreparedWeight(track);
  return (
    t: number,
    inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const read: IAutoMovieRigidTransform = {
      position: position(t),
      rotation: rotation(t),
    };
    const beneath: IAutoMovieQuaternion | undefined = adds
      ? humanPostureHeading(posture)
      : undefined;
    const placed: IAutoMovieRigidTransform =
      beneath === undefined
        ? carry(inputs, read)
        : {
            position: AutoMovieEngineVector3.add(posture.root, read.position),
            rotation: AutoMovieEngineQuaternion.multiply(read.rotation, beneath),
          };
    const whole: number = weight(t);
    const heading: Heading = humanPostureHeadingAngles(
      whole === 1
        ? placed.rotation
        : AutoMovieEngineQuaternion.prepareSlerp(
            beneath ?? humanPostureHeading(posture),
            placed.rotation,
          )(whole),
    );
    return {
      ...posture,
      root:
        whole === 1
          ? placed.position
          : AutoMovieEngineVector3.prepareLerp(posture.root, placed.position)(
              whole,
            ),
      yaw: heading.yaw,
      pitch: heading.pitch,
      roll: heading.roll,
    };
  };
}

type Heading = Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll">;
