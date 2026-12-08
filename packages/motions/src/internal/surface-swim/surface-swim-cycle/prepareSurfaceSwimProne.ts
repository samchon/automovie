import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";
import { prepareSurfaceSwimRoll } from "./prepareSurfaceSwimRoll";
import { surfaceSwimCrawlDepth } from "./surfaceSwimCrawlDepth";

/**
 * The root of a crawling body: prone, its hips under the plane, rolling about
 * its long axis, and travelling one stroke length a cycle.
 */
export function prepareSurfaceSwimProne(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanPosture,
  water: number,
  period: number,
  stroke: number,
  stationary: boolean,
): IAutoMovieMotionHumanPrimitive["write"] {
  const forward: IAutoMovieVector3 | undefined = stationary
    ? undefined
    : prepareHumanFramePoint({
        origin: { x: 0, y: 0, z: 0 },
        yaw: entry.yaw,
      })({ x: 0, y: 0, z: 1 });
  const heading: IAutoMovieQuaternion = humanPostureHeading({
    ...entry,
    pitch: 90,
  });
  const hipOffset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    heading,
    body.rest[AutoMovieEngineBoneIndex.hips]!,
  );
  const turn: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(
      AutoMovieEngineQuaternion.rotateVector(heading, { x: 0, y: 1, z: 0 }),
    );
  const roll: (t: number) => number = prepareSurfaceSwimRoll(period);
  const speed: number = stroke / period;
  const start: IAutoMovieVector3 = {
    x: entry.root.x,
    y: water - surfaceSwimCrawlDepth(body, entry, hipOffset, turn),
    z: entry.root.z,
  };
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture => {
    const hips: IAutoMovieVector3 =
      forward === undefined
        ? start
        : AutoMovieEngineVector3.add(
            start,
            AutoMovieEngineVector3.scale(forward, speed * t),
          );
    return {
      ...posture,
      pitch: 90,
      root: AutoMovieEngineVector3.subtract(hips, hipOffset),
      rotation: { about: hips, turn: turn(roll(t)) },
    };
  };
}
