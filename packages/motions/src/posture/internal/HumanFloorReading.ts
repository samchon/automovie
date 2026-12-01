import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { poseBones } from "./poseBones";
import { prepareHumanPoseResolution } from "./prepareHumanPoseResolution";
import { resolveHumanPosture } from "./resolveHumanPosture";
import type { IHumanFloorReadingReading } from "./IHumanFloorReadingReading";
import { HumanColliderPlacement } from "./HumanColliderPlacement";

/*
 * The reading of a posture.
 * Parameter body: The body.
 * Parameter posture: The posture, written by its joint angles alone.
 * Parameter bearing: Each bearing part, as the bones it bears through.
 * Parameter targets: The points read: each a bone and a point in its frame, its
 * origin when absent.
 * Parameter source: Optional exact FK reader or lazy supplier borrowed only during
 * this synchronous reading.
 * Returns: The reading.
 */
export function HumanFloorReading(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  bearing: readonly RegExp[],
  targets: readonly IOfTargetsItem[],
  source?: IAutoMoviePoseResolution.ISource,
): IHumanFloorReadingReading {
  const resolution: IAutoMoviePoseResolution.Getter | undefined =
    source === undefined ? undefined : prepareHumanPoseResolution(source);
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    body,
    resolution === undefined
      ? resolveHumanPosture(body, posture).pose
      : resolveHumanPosture(
          body,
          posture,
          undefined,
          undefined,
          resolution,
        ).pose,
    resolution?.(),
  );
  const lows: number[] = [];
  const owners: AutoMovieHumanoidBone[] = [];
  const heights: number[] = [];
  const spots: IAutoMovieVector3[] = [];
  const of: number[] = [];
  const parts: number[] = bearing.map((): number => Infinity);
  const members: number[][] = bearing.map((): number[] => []);
  for (const segment of HumanColliderPlacement(body, bones))
    for (const shape of segment.shapes) {
      const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        segment.pose.position,
        AutoMovieEngineQuaternion.rotateVector(
          segment.pose.rotation,
          shape.transform.position,
        ),
      );
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        segment.pose.rotation,
        shape.transform.rotation,
      );
      const found: ICandidate[] = [];
      const box: IOfBox = AutoMovieEnginePhysics.physicalShapeBoundsFromFrame(
        centre,
        rotation,
        shape,
        shape.kind !== "hull"
          ? undefined
          : (point: IAutoMovieVector3): void => {
              point.x = centre.x + point.x;
              point.y = centre.y + point.y;
              point.z = centre.z + point.z;
              found.push({ point, lift: 0 });
            },
      );
      lows.push(box.min.y);
      owners.push(segment.bone);
      if (shape.kind !== "hull") candidates(centre, rotation, shape, found);
      for (const c of found) {
        heights.push(c.point.y - c.lift);
        spots.push(c.point);
        of.push(lows.length - 1);
      }
      bearing.forEach((bears: RegExp, k: number): void => {
        if (bears.test(segment.bone)) {
          parts[k] = Math.min(parts[k]!, box.min.y);
          members[k]!.push(lows.length - 1);
        }
      });
    }
  return {
    parts,
    members,
    points: targets.map((target: IOfTarget): IAutoMovieVector3 => {
      const at: IAutoMovieResolvedBone = bones.get(target.bone)!;
      return target.point === undefined
        ? at.worldPosition
        : AutoMovieEngineVector3.add(
            at.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(
              at.worldRotation,
              target.point,
            ),
          );
    }),
    turns: targets.map(
      (target: IOfTarget2): IAutoMovieQuaternion =>
        bones.get(target.bone)!.worldRotation,
    ),
    lows,
    owners,
    heights,
    spots,
    of,
    bones,
  };
}

/*
 * Append a placed collider's support candidates: the points its lowest point is
 * the least of, each with how far below it the collider reaches. A collider's
 * lowest height is the least of theirs, so each is a smooth function of the
 * posture where their least is not: a shank lying flat has two, its knee end
 * and its ankle end, and the one lowest turns from one to the other as the leg
 * turns. Centre and rotation are the same freshly composed shape frame already
 * consumed by the bounds owner, so no transform is applied twice. Hull vertices
 * are transferred by that owner; this appender visits sphere, capsule and box
 * points in the original end/corner order.
 */
function candidates(
  centre: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  shape: Exclude<
    Parameters<typeof AutoMovieEnginePhysics.physicalShapeBounds>[1],
    ICandidatesShape
  >,
  out: ICandidate[],
): void {
  function at(local: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      centre,
      AutoMovieEngineQuaternion.rotateVector(rotation, local),
    );
  }
  if (shape.kind === "sphere") {
    out.push({ point: centre, lift: shape.radius });
    return;
  }
  if (shape.kind === "capsule") {
    for (let end: number = -1; end <= 1; end += 2)
      out.push({
        point: at({ x: 0, y: end * shape.halfLength, z: 0 }),
        lift: shape.radius,
      });
    return;
  }
  for (let x: number = -1; x <= 1; x += 2)
    for (let y: number = -1; y <= 1; y += 2)
      for (let z: number = -1; z <= 1; z += 2)
        out.push({
          point: at({
            x: x * shape.halfExtents.x,
            y: y * shape.halfExtents.y,
            z: z * shape.halfExtents.z,
          }),
          lift: 0,
        });
}

/*
 * The record of `ICandidatesShape`'s site.
 */
type ICandidatesShape = { kind: "hull" };

/*
 * The record of `IOfTarget2`'s site.
 */
type IOfTarget2 = { bone: AutoMovieHumanoidBone };

/*
 * The record of `IOfTarget`'s site.
 */
type IOfTarget = {
  bone: AutoMovieHumanoidBone;
  point?: IAutoMovieVector3;
};

/*
 * The record of `IOfBox`'s site.
 */
type IOfBox = { min: IAutoMovieVector3; max: IAutoMovieVector3 };

/*
 * The record of `IOfTargetsItem`'s site.
 */
type IOfTargetsItem = {
  bone: AutoMovieHumanoidBone;
  point?: IAutoMovieVector3;
};

/*
 * A smooth support point and the downward radius extending beneath it.
 */
interface ICandidate {
  /*
   * Actual world point on the shape's rigid frame.
   */
  point: IAutoMovieVector3;

  /*
   * Metres below that point; zero for a corner or hull vertex.
   */
  lift: number;
}
