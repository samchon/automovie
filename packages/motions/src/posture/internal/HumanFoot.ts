import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanFoot, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanFootHeadingPitch } from "./IHumanFootHeadingPitch";
import { humanFootHeading } from "./humanFootHeading";

/*
 * A placement turned on the floor about its ankle's vertical.
 * Parameter foot: The placement.
 * Parameter degrees: The turn about +Y, degrees.
 * Returns: The turned placement; the same one for no turn.
 */
export function humanFootTurned(
  foot: IAutoMovieMotionHumanFoot.IPlacement,
  degrees: number,
): IAutoMovieMotionHumanFoot.IPlacement {
  if (degrees === 0) return foot;
  return {
    ankle: foot.ankle,
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(YAW(degrees), foot.rotation),
    ),
  };
}

/*
 * A foot's pitch from its rotation, about the lateral axis `heading` reads,
 * so it runs past ±90° where the foot points past vertical.
 * Parameter rotation: The foot's world rotation, a heading and a pitch.
 * Returns: Degrees, positive toes up.
 */
export function humanFootPitch(rotation: IAutoMovieQuaternion): number {
  const toes: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  return pitchAt(toes, humanFootHeading(rotation));
}

/*
 * Read heading and toes-up pitch from the same foot rotation, sharing the
 * lateral-axis heading needed by both values.
 * Parameter rotation: The foot's world rotation.
 * Returns: A fresh degree-valued pair, preserving pitch beyond vertical.
 */
export function humanFootHeadingPitch(
  rotation: IAutoMovieQuaternion,
): IHumanFootHeadingPitch {
  const angle: number = humanFootHeading(rotation);
  const toes: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  return { heading: angle, pitch: pitchAt(toes, angle) };
}

/*
 * Pitch projected along the same lateral-axis heading, in clinical degrees.
 */
function pitchAt(toes: IAutoMovieVector3, angle: number): number {
  const yaw: number = (angle * Math.PI) / 180;
  return (
    (Math.atan2(toes.y, toes.x * Math.sin(yaw) + toes.z * Math.cos(yaw)) *
      180) /
    Math.PI
  );
}

/*
 * The unchanged world-up axis shared only as axis-angle scalar preparation.
 */
const YAW: (angleDeg: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
