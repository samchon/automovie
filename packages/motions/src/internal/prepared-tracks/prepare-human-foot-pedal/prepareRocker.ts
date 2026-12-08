import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_FOOT_ROTATION_PITCH } from "../../foot-support/HUMAN_FOOT_ROTATION_PITCH";
import { prepareHumanFootOffset } from "../../jump/prepareHumanFootOffset";
import type { IPlacement } from "./IPlacement";
import type { IPlate } from "./IPlate";
import type { IPlateFrame } from "./IPlateFrame";
import type { IRocker } from "./IRocker";
import { pedalReach } from "./pedalReach";

/**
 * Bind the ball's circle about the heel or ankle. The circle-plane equation is
 * the one used by the stock piano rocker (AutoMovie e94d14e35,
 * handling/internal/pianoPedal.ts). The realized leg uses the shared two-bone
 * fit (Godot 7c97c297, scene/3d/two_bone_ik_3d.cpp).
 */
export function prepareRocker(
  context: IAutoMovieMotionHumanActionContext,
  side: IAutoMovieMotionHumanFoot.IPedal["side"],
  anchor: NonNullable<IAutoMovieMotionHumanFoot.IPedal["pivot"]>,
  plate: IPlate,
  resting: IPlateFrame,
  foot: IAutoMovieMotionHumanFoot.IPlacement,
  flexion: number,
): IRocker {
  const { body } = context;
  const heel: IAutoMovieVector3 = anchor === "heel"
    ? prepareHumanFootOffset(body, side, "heel")(flexion)
    : { x: 0, y: 0, z: 0 };
  const ball: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "ball")(
    flexion,
  );
  function turn(vector: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(foot.rotation, vector);
  }
  const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    foot.ankle,
    turn(heel),
  );
  const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(ball, heel);
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    pivot,
    turn({ x: 1, y: 0, z: 0 }),
    span.x,
  );
  const cosine: IAutoMovieVector3 = turn({ x: 0, y: span.y, z: span.z });
  const sine: IAutoMovieVector3 = turn({ x: 0, y: -span.z, z: span.y });
  const slope: number = AutoMovieEngineVector3.dot(resting.normal, sine);
  if (slope === 0)
    throw pedalReach(plate.site, "the entry ball's rocker arc is tangent to the plate");
  const radius: number = Math.max(
    Math.hypot(heel.y, heel.z),
    Math.hypot(span.y, span.z),
  );
  const step: number =
    4 * Math.asin(Math.sqrt(Math.min(1, AutoMovieEngineFilmTolerance.REFINEMENT / (2 * radius))));
  admit(foot.ankle, foot.rotation, resting);
  const rest: IPlacement = {
    ankle: foot.ankle,
    rotation: foot.rotation,
    pitch: 0,
    plate: resting,
  };

  function at(frame: IPlateFrame): IPlacement {
    const up: IAutoMovieVector3 = frame.normal;
    const y: number = AutoMovieEngineVector3.dot(up, cosine);
    const z: number = AutoMovieEngineVector3.dot(up, sine);
    const height: number = AutoMovieEngineVector3.dot(
      up,
      AutoMovieEngineVector3.subtract(frame.point, centre),
    );
    const radius: number = Math.hypot(y, z);
    if (Math.abs(height) >= radius)
      throw pedalReach(plate.site, "the pedal plane lies outside the ball's rocker arc");
    const angle: number = Math.asin(height / radius);
    const raw: number = (slope > 0 ? angle : Math.PI - angle) - Math.atan2(y, z);
    const pitch: number = Math.atan2(Math.sin(raw), Math.cos(raw));
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      foot.rotation,
      HUMAN_FOOT_ROTATION_PITCH((pitch * 180) / Math.PI),
    );
    const ankle: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      pivot,
      AutoMovieEngineQuaternion.rotateVector(rotation, heel),
    );
    admit(ankle, rotation, frame);
    return { ankle, rotation, pitch, plate: frame };
  }

  function admit(
    ankle: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    frame: IPlateFrame,
  ): void {
    const struck: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      ankle,
      AutoMovieEngineQuaternion.rotateVector(rotation, ball),
    );
    const face: IAutoMovieVector3 = frame.local(struck);
    const held: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      ankle,
      AutoMovieEngineQuaternion.rotateVector(rotation, heel),
    );
    if (
      Math.abs(face.x) > plate.halfWidth || Math.abs(face.z) > plate.halfDepth ||
      Math.abs(face.y) > AutoMovieEngineFilmTolerance.RIGID ||
      AutoMovieEngineVector3.distance(held, pivot) > AutoMovieEngineFilmTolerance.RIGID
    )
      throw pedalReach(plate.site, "the ball or pivot cannot stay on its support through the pedal stroke");
  }

  return { rest, step, at, admit };
}
