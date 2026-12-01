import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanFitBalanceRider } from "./IHumanFitBalanceRider";
import type { IHumanFitBalanceBaseThrough } from "./IHumanFitBalanceBaseThrough";
import type { IHumanFitBalanceReading } from "./IHumanFitBalanceReading";
import { humanFitBalanceDistance } from "./humanFitBalanceDistance";

/*
 * A half-plane's signed distance of a centre at another posture, its base's
 * corners carried by their bones there (`IReading.riders`): a side's line
 * through its two corners as they are placed, a cap across the segment as
 * placed, a point's axes through its corner. Without riders the base is the
 * reading's own, fixed.
 * Parameter reading: The balance read at the linearisation.
 * Parameter k: The half-plane.
 * Parameter bones: The other posture's resolved bones.
 * Parameter com: The centre at the other posture, world metres.
 * Returns: Metres, positive inside.
 */
export function humanFitBalanceAt(
  reading: IHumanFitBalanceReading,
  k: number,
  bones: IAutoMovieResolvedBones,
  com: IAutoMovieVector3,
): number {
  const through: IHumanFitBalanceBaseThrough | undefined =
    reading.through?.[k];
  if (reading.riders === undefined || through === undefined)
    return humanFitBalanceDistance(reading.anchors, k, com, reading.normals[k]!);
  function placed(r: IHumanFitBalanceRider): IAutoMovieVector3 {
    const b: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[r.bone]]!;
    return AutoMovieEngineVector3.add(
      b.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(b.worldRotation, r.local),
    );
  }
  const p: IAutoMovieVector3 = placed(reading.riders[through.p]!);
  const n: IAtN = reading.normals[k]!;
  if (through.kind === "point")
    return n.x * (com.x - p.x) + n.z * (com.z - p.z);
  const q: IAutoMovieVector3 = placed(reading.riders[through.q]!);
  const length: number = Math.hypot(q.x - p.x, q.z - p.z);
  const t: IAtT = {
    x: (q.x - p.x) / length,
    z: (q.z - p.z) / length,
  };
  if (through.kind === "cap")
    return t.x * (com.x - p.x) + t.z * (com.z - p.z);

  // A side keeps the reading's inward orientation of its line.
  const was: IAtWas = side(reading, through);
  const sign: number = n.x * -was.z + n.z * was.x >= 0 ? 1 : -1;
  return sign * (-t.z * (com.x - p.x) + t.x * (com.z - p.z));
}

/*
 * A side's unit direction from its first corner to its second at the reading.
 */
function side(
  reading: IHumanFitBalanceReading,
  through: IHumanFitBalanceBaseThrough,
): ISideResult {
  const p: IAutoMovieVector3 = reading.riders![through.p]!.world;
  const q: IAutoMovieVector3 = reading.riders![through.q]!.world;
  const length: number = Math.hypot(q.x - p.x, q.z - p.z);
  return { x: (q.x - p.x) / length, z: (q.z - p.z) / length };
}

type ISideResult = { x: number; z: number };

type IAtWas = { x: number; z: number };

type IAtT = { x: number; z: number };

type IAtN = { x: number; z: number };
