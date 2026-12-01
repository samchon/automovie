import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HumanFitBalanceBase } from "./HumanFitBalanceBase";
import { readHumanFoot } from "./readHumanFoot";
import type { IHumanFitBalanceRider } from "./IHumanFitBalanceRider";
import { humanFitBalanceCentre } from "./humanFitBalanceCentre";
import type { IHumanFitBalanceBaseCorner } from "./IHumanFitBalanceBaseCorner";
import type { IHumanFitBalanceReading } from "./IHumanFitBalanceReading";
import { humanFitBalanceDistance } from "./humanFitBalanceDistance";

/*
 * The balance of a posed body.
 * Parameter body: The body.
 * Parameter bones: Its resolved bones.
 * Parameter points: The points that bear, world metres, whose convex hull on the
 * floor is the base; the feet's bearing outline (`readHumanFoot`) when
 * absent.
 * Parameter com: Optional already computed centre for this unchanged body and
 * bones, borrowed without mutation; computed here when absent.
 * Parameter owners: The bone each of `points` rides, in their order: the base's
 * corners then move with the posture (`IReading.riders`); absent, the base is
 * read as fixed in the world.
 * Returns: The reading.
 */
export function HumanFitBalance(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  points: readonly IAutoMovieVector3[] = readHumanFoot(body, bones).base(),
  com: IAutoMovieVector3 = humanFitBalanceCentre(body, bones),
  owners?: readonly AutoMovieHumanoidBone[],
): IHumanFitBalanceReading {
  // Each corner of the hull keeps the index of the bearing point it
  // projects, so it is known as the point that rides its bone.
  const planes: ReturnType<typeof HumanFitBalanceBase> =
    HumanFitBalanceBase(points);
  const corners: IHumanFitBalanceBaseCorner[] = planes.corners;
  return {
    com,
    anchors: planes.anchors,
    normals: planes.normals,
    inside: planes.anchors.map((_: IOf, k: number): number =>
      humanFitBalanceDistance(planes.anchors, k, com, planes.normals[k]!),
    ),
    ...(owners === undefined
      ? {}
      : {
          riders: corners.map(
            (c: IHumanFitBalanceBaseCorner): IHumanFitBalanceRider => {
              const b: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[owners[c.i]!]]!;
              const world: IAutoMovieVector3 = points[c.i]!;
              return {
                bone: owners[c.i]!,
                local: AutoMovieEngineQuaternion.rotateVector(
                  AutoMovieEngineQuaternion.inverse(b.worldRotation),
                  AutoMovieEngineVector3.subtract(world, b.worldPosition),
                ),
                world,
              };
            },
          ),
          through: planes.through,
        }),
  };
}

type IOf = { x: number; z: number };
