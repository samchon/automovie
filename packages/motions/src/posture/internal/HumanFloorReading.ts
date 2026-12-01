import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { poseBones } from "./poseBones";
import { prepareResolveHumanPosture } from "./resolveHumanPosture";
import type { IHumanFloorReadingReading } from "./IHumanFloorReadingReading";
import { prepareHumanColliderPlacement } from "./HumanColliderPlacement";

/*
 * The reading of a posture.
 * Parameter body: The body.
 * Parameter bearing: Each bearing part, as the bones it bears through.
 * Parameter targets: The points read: each a bone and a point in its frame, its
 * origin when absent.
 * Returns: The reader of the reading at the posture, written by its joint angles
 * alone.
 */
export function prepareHumanFloorReading(
  body: IAutoMovieMotionHumanBody,
  bearing: readonly RegExp[],
  targets: readonly IOfTargetsItem[],
): (posture: IAutoMovieMotionHumanPosture) => IHumanFloorReadingReading {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  const segments: readonly ISegment[] = body.colliders.segments.map(
    ({ bone, shapes }): ISegment => ({
      bone: AutoMovieEngineBoneIndex[bone as AutoMovieHumanoidBone],
      bears: bearing.flatMap((bears: RegExp, k: number): number[] =>
        bears.test(bone) ? [k] : [],
      ),
      candidates: shapes.map(
        (
          shape: IAutoMoviePhysicalShape,
        ): ReturnType<typeof prepareCandidates> | undefined =>
          shape.kind === "hull" ? undefined : prepareCandidates(shape),
      ),
    }),
  );
  const read: readonly ITarget[] = targets.map(
    ({ bone, point }: IOfTargetsItem): ITarget => ({
      bone: AutoMovieEngineBoneIndex[bone],
      point,
    }),
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IHumanFloorReadingReading => {
  const bones: IAutoMovieResolvedBones = poseBones(body, resolve(posture).pose);
  const present: readonly ISegment[] = segments.filter(
    ({ bone }: ISegment): boolean => bones[bone] !== undefined,
  );
  const lows: number[] = [];
  const owners: AutoMovieHumanoidBone[] = [];
  const heights: number[] = [];
  const spots: IAutoMovieVector3[] = [];
  const of: number[] = [];
  const parts: number[] = bearing.map((): number => Infinity);
  const members: number[][] = bearing.map((): number[] => []);
  place(bones).forEach((segment, s: number): void => {
    const { bears, candidates }: ISegment = present[s]!;
    segment.shapes.forEach((shape, i: number): void => {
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
      const supports: readonly ICandidate[] =
        candidates[i]?.(centre, rotation) ?? found;
      for (const c of supports) {
        heights.push(c.point.y - c.lift);
        spots.push(c.point);
        of.push(lows.length - 1);
      }
      for (const k of bears) {
        parts[k] = Math.min(parts[k]!, box.min.y);
        members[k]!.push(lows.length - 1);
      }
    });
  });
  return {
    parts,
    members,
    points: read.map((target: ITarget): IAutoMovieVector3 => {
      const at: IAutoMovieResolvedBone = bones[target.bone]!;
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
    turns: read.map(
      (target: ITarget): IAutoMovieQuaternion =>
        bones[target.bone]!.worldRotation,
    ),
    lows,
    owners,
    heights,
    spots,
    of,
    bones,
  };
  };
}

/*
 * A collider segment: its bone's index, the bearing parts that bear through it
 * and each of its shapes' support candidates, none for a hull.
 */
interface ISegment {
  bone: number;
  bears: readonly number[];
  candidates: readonly (ReturnType<typeof prepareCandidates> | undefined)[];
}

/*
 * A point read: its bone's index and the point in its frame, its origin when
 * absent.
 */
interface ITarget {
  bone: number;
  point: IAutoMovieVector3 | undefined;
}

/*
 * Prepare a collider's support candidates: the points its lowest point is
 * the least of, each with how far below it the collider reaches. A collider's
 * lowest height is the least of theirs, so each is a smooth function of the
 * posture where their least is not: a shank lying flat has two, its knee end
 * and its ankle end, and the one lowest turns from one to the other as the leg
 * turns. Centre and rotation are the same freshly composed shape frame already
 * consumed by the bounds owner, so no transform is applied twice. Hull vertices
 * are transferred by that owner; this reader visits sphere, capsule and box
 * points in the original end/corner order.
 */
function prepareCandidates(
  shape: Exclude<
    IAutoMoviePhysicalShape,
    ICandidatesShape
  >,
): (
  centre: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
) => ICandidate[] {
  if (shape.kind === "sphere") {
    const lift: number = shape.radius;
    return (centre: IAutoMovieVector3): ICandidate[] => [
      { point: centre, lift },
    ];
  }
  const local: ICandidate[] = [];
  if (shape.kind === "capsule")
    for (let end: number = -1; end <= 1; end += 2)
      local.push({
        point: { x: 0, y: end * shape.halfLength, z: 0 },
        lift: shape.radius,
      });
  else
    for (let x: number = -1; x <= 1; x += 2)
      for (let y: number = -1; y <= 1; y += 2)
        for (let z: number = -1; z <= 1; z += 2)
          local.push({
            point: {
              x: x * shape.halfExtents.x,
              y: y * shape.halfExtents.y,
              z: z * shape.halfExtents.z,
            },
            lift: 0,
          });
  return (
    centre: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): ICandidate[] =>
    local.map(
      ({ point, lift }: ICandidate): ICandidate => ({
        point: AutoMovieEngineVector3.add(
          centre,
          AutoMovieEngineQuaternion.rotateVector(rotation, point),
        ),
        lift,
      }),
    );
}

type ICandidatesShape = { kind: "hull" };


type IOfBox = { min: IAutoMovieVector3; max: IAutoMovieVector3 };

interface IOfTargetsItem {
  bone: AutoMovieHumanoidBone;
  point?: IAutoMovieVector3;
}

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
