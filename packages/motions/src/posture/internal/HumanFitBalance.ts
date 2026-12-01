import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanJacobian, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";

import { HumanFitBalanceBase } from "./HumanFitBalanceBase";
import { readHumanFoot } from "./readHumanFoot";
import type { IHumanFitBalanceRider } from "./IHumanFitBalanceRider";
import { humanFitBalanceCentre } from "./humanFitBalanceCentre";
import { humanFitBalanceVelocities } from "./humanFitBalanceVelocities";
import type { IHumanFitBalanceBaseCorner } from "./IHumanFitBalanceBaseCorner";
import type { IHumanFitBalanceBaseThrough } from "./HumanFitBalanceBase";
import { humanJacobianVelocity } from "./HumanJacobian";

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
  bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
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
              const b: IAutoMovieResolvedBone = bones.get(owners[c.i]!)!;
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

/*
 * A posed body's balance.
 */
export interface IHumanFitBalanceReading {
  /*
   * The centre of mass, world metres; may share the same reading's positional
   * goal value and is not mutated by balance consumers.
   */
  com: IAutoMovieVector3;

  /*
   * A point on the floor each half-plane of the base of support passes
   * through: a hull's corners in order round it, a segment's first end thrice
   * and its second, or a point four times.
   */
  anchors: IReadingAnchorsItem[];

  /*
   * Each half-plane's unit inward direction, in the anchors' order.
   */
  normals: IReadingNormalsItem[];

  /*
   * Each half-plane's signed distance of the centre inside it, metres, in the
   * anchors' order.
   */
  inside: number[];

  /*
   * The base's corners as points riding the bones they bear through, in hull
   * order, where the bearing points' bones were given (`of`'s `owners`);
   * absent, the base is read as fixed in the world.
   */
  riders?: IHumanFitBalanceRider[];

  /*
   * Each half-plane's corners among `riders`, in the anchors' order, present
   * with `riders`.
   */
  through?: IHumanFitBalanceBaseThrough[];
}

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
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  com: IAutoMovieVector3,
): number {
  const through: IHumanFitBalanceBaseThrough | undefined =
    reading.through?.[k];
  if (reading.riders === undefined || through === undefined)
    return humanFitBalanceDistance(reading.anchors, k, com, reading.normals[k]!);
  function placed(r: IHumanFitBalanceRider): IAutoMovieVector3 {
    const b: IAutoMovieResolvedBone = bones.get(r.bone)!;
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
 * A point's signed distance inside one half-plane of a reading's base.
 * Parameter anchors: The reading's half-plane anchors (`IReading.anchors`).
 * Parameter k: The half-plane.
 * Parameter point: The point, world metres; its height is not read.
 * Parameter normal: The half-plane's unit inward direction
 * (`IReading.normals[k]`).
 * Returns: Metres, positive inside.
 */
export function humanFitBalanceDistance(
  anchors: readonly IDistanceAnchorsItem[],
  k: number,
  point: IAutoMovieVector3,
  normal: IDistanceNormal,
): number {
  const a: IDistanceA = anchors[k]!;
  return normal.x * (point.x - a.x) + normal.z * (point.z - a.z);
}

/*
 * Each edge's row slope: how fast each variable moves the centre inside that
 * edge, metres per the variable's unit.
 * Parameter body: The body.
 * Parameter bones: The resolved bones the motions were read on.
 * Parameter motions: The variables' motions.
 * Parameter reading: The balance read on those bones.
 * Parameter columns: Optional current centre velocities for these same body,
 * bones and ordered motions; computed here when absent.
 * Returns: One slope row per edge, one entry per variable.
 */
export function humanFitBalanceSlopes(
  body: IAutoMovieMotionHumanBody,
  bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  motions: readonly IAutoMovieMotionHumanJacobian.IMotion[],
  reading: IHumanFitBalanceReading,
  columns: readonly IAutoMovieVector3[] = humanFitBalanceVelocities(body, bones, motions),
): number[][] {
  const riders: IHumanFitBalanceRider[] | undefined = reading.riders;
  const corners: IAutoMovieVector3[][] | undefined = riders?.map(
    (r: IHumanFitBalanceRider): IAutoMovieVector3[] =>
      motions.map(
        (m: IAutoMovieMotionHumanJacobian.IMotion): IAutoMovieVector3 =>
          humanJacobianVelocity(m, r.bone, r.world),
      ),
  );
  const c: IAutoMovieVector3 = reading.com;
  return reading.anchors.map((_: ISlopes, k: number): number[] => {
    const n: ISlopesN = reading.normals[k]!;
    const through: IHumanFitBalanceBaseThrough | undefined =
      reading.through?.[k];
    if (corners === undefined || through === undefined)
      return columns.map(
        (v: IAutoMovieVector3): number => n.x * v.x + n.z * v.z,
      );
    const p: IAutoMovieVector3 = riders![through.p]!.world;
    const vp: IAutoMovieVector3[] = corners[through.p]!;
    if (through.kind === "point")
      return columns.map(
        (v: IAutoMovieVector3, j: number): number =>
          n.x * (v.x - vp[j]!.x) + n.z * (v.z - vp[j]!.z),
      );
    const q: IAutoMovieVector3 = riders![through.q]!.world;
    const vq: IAutoMovieVector3[] = corners[through.q]!;
    const length: number = Math.hypot(q.x - p.x, q.z - p.z);
    const t: ISlopesT = {
      x: (q.x - p.x) / length,
      z: (q.z - p.z) / length,
    };
    if (through.kind === "cap") {
      // The cap turns with the segment: the centre's offset across it
      // times the segment's own turn.
      const across: number = -t.z * (c.x - p.x) + t.x * (c.z - p.z);
      return columns.map(
        (v: IAutoMovieVector3, j: number): number =>
          t.x * (v.x - vp[j]!.x) +
          t.z * (v.z - vp[j]!.z) +
          (across *
            (-t.z * (vq[j]!.x - vp[j]!.x) + t.x * (vq[j]!.z - vp[j]!.z))) /
            length,
      );
    }

    // A side moves at its corners' velocities blended where the
    // centre projects on it.
    const s: number = (t.x * (c.x - p.x) + t.z * (c.z - p.z)) / length;
    return columns.map(
      (v: IAutoMovieVector3, j: number): number =>
        n.x * (v.x - (1 - s) * vp[j]!.x - s * vq[j]!.x) +
        n.z * (v.z - (1 - s) * vp[j]!.z - s * vq[j]!.z),
    );
  });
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

/*
 * The record of `ISideResult`'s site.
 */
type ISideResult = { x: number; z: number };

/*
 * The record of `ISlopesT`'s site.
 */
type ISlopesT = { x: number; z: number };

/*
 * The record of `ISlopesN`'s site.
 */
type ISlopesN = { x: number; z: number };

/*
 * The record of `ISlopes`'s site.
 */
type ISlopes = { x: number; z: number };

/*
 * The record of `IDistanceA`'s site.
 */
type IDistanceA = { x: number; z: number };

/*
 * The record of `IDistanceNormal`'s site.
 */
type IDistanceNormal = { x: number; z: number };

/*
 * The record of `IDistanceAnchorsItem`'s site.
 */
type IDistanceAnchorsItem = { x: number; z: number };

/*
 * The record of `IAtWas`'s site.
 */
type IAtWas = { x: number; z: number };

/*
 * The record of `IAtT`'s site.
 */
type IAtT = { x: number; z: number };

/*
 * The record of `IAtN`'s site.
 */
type IAtN = { x: number; z: number };

/*
 * The record of `IOf`'s site.
 */
type IOf = { x: number; z: number };

/*
 * The record of `IReadingNormalsItem`'s site.
 */
type IReadingNormalsItem = { x: number; z: number };

/*
 * The record of `IReadingAnchorsItem`'s site.
 */
type IReadingAnchorsItem = { x: number; z: number };
