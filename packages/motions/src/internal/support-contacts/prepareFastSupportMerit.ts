import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BODY_FIT_BAND } from "../body-fit/HUMAN_BODY_FIT_BAND";
import { HUMAN_BODY_FIT_MM } from "../body-fit/HUMAN_BODY_FIT_MM";
import { HUMAN_BODY_FIT_REQUIRED_TOLERANCE } from "../body-fit/HUMAN_BODY_FIT_REQUIRED_TOLERANCE";
import type { HumanFloorBearing } from "../body-fit/HumanFloorBearing";
import type { IHumanBodyFitMeritEvaluation } from "../body-fit/IHumanBodyFitMeritEvaluation";
import type { IHumanBodyFitMeritMisses } from "../body-fit/IHumanBodyFitMeritMisses";
import type { IHumanBodyFitRowsReading } from "../body-fit/IHumanBodyFitRowsReading";
import type { IHumanFitPairsGap } from "../body-fit/pairs/IHumanFitPairsGap";
import type { IHumanFitPairsPair } from "../body-fit/pairs/IHumanFitPairsPair";
import { prepareHumanFitPairGap } from "../body-fit/pairs/prepareHumanFitPairGap";
import { prepareBodyFloorShapes } from "../body-fit/prepareBodyFloorShapes";
import { prepareHumanBodyFitLowest } from "../body-fit/prepareHumanBodyFitLowest";
import { humanFitVariablesWeight } from "../body-fit/variables/humanFitVariablesWeight";
import { prepareHumanFitVariablesWritten } from "../body-fit/variables/prepareHumanFitVariablesWritten";
import type { ICandidate } from "../body-kinematics/prepare-human-floor-reading/ICandidate";
import type { IPad } from "../body-kinematics/prepare-human-floor-reading/IPad";
import type { ITarget } from "../body-kinematics/prepare-human-floor-reading/ITarget";
import { prepareAssembleSelectedHumanPosture } from "../body-kinematics/prepareAssembleSelectedHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanFitTargetsMisses } from "../fit-targets/prepareHumanFitTargetsMisses";
import type { IHumanFloorReadingReading } from "../floor-support/IHumanFloorReadingReading";
import type { IFastSupportMerit } from "./IFastSupportMerit";

/**
 * Prepare a fast active-segment floor merit for inner reduced-DOF LM steps.
 *
 * Reuses immutable per-body rest collider closures (`prepareBodyFloorShapes`)
 * and evaluates only bearing segments plus segments within 25 cm of the floor
 * at the seed (~6-10 segments instead of all 35). The caller validates the
 * converged pose once against the full body-fit merit before admitting it.
 */
export function prepareFastSupportMerit(
  body: IAutoMovieMotionHumanBody,
  bodyShapes: ReturnType<typeof prepareBodyFloorShapes>,
  variables: readonly IAutoMovieMotionHumanJacobian.IVariable[],
  posture: IAutoMovieMotionHumanPosture,
  targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
  bearing: readonly HumanFloorBearing[],
  pairs: readonly IHumanFitPairsPair[],
  key: Float64Array,
  price: number,
  positionTolerance: number,
  angleTolerance: number,
  seedEvaluation?: IHumanBodyFitMeritEvaluation,
): IFastSupportMerit {
  const n: number = variables.length;
  const BAND: number = Math.min(HUMAN_BODY_FIT_BAND, positionTolerance / 2);
  const MM: number = HUMAN_BODY_FIT_MM;
  const write: (x: Float64Array) => IAutoMovieMotionHumanPosture =
    prepareHumanFitVariablesWritten(variables, posture);
  const { resolve, segments: allSegments } = bodyShapes;

  const matches: readonly HumanFloorBearing[] = bearing.map(
    (part: HumanFloorBearing): HumanFloorBearing =>
      part instanceof RegExp ? new RegExp(part) : part,
  );
  const activeBones: Set<AutoMovieHumanoidBone> | undefined =
    seedEvaluation === undefined ? undefined : new Set<AutoMovieHumanoidBone>();
  if (activeBones !== undefined && seedEvaluation !== undefined) {
    let minLow: number = Infinity;
    for (let s: number = 0; s < seedEvaluation.r.lows.length; ++s)
      if (seedEvaluation.r.lows[s]! < minLow)
        minLow = seedEvaluation.r.lows[s]!;
    const threshold: number =
      Number.isFinite(minLow) && minLow <= 0.05
        ? 0.15
        : Math.max(0.25, (Number.isFinite(minLow) ? minLow : 0) + 0.3);
    for (let s: number = 0; s < seedEvaluation.r.lows.length; ++s)
      if (seedEvaluation.r.lows[s]! <= threshold)
        activeBones.add(seedEvaluation.r.owners[s]!);
    for (const target of targets) activeBones.add(target.bone);
  }

  const members: number[][] = matches.map((): number[] => []);
  const owners: AutoMovieHumanoidBone[] = [];
  const activeSegments: Array<{
    boneIndex: number;
    bears: number[];
    shapes: Array<{
      index: number;
      radius: number | undefined;
      transform: (typeof allSegments)[number]["shapes"][number]["transform"];
      hullCoords: Float64Array | undefined;
      bounds: (typeof allSegments)[number]["shapes"][number]["bounds"];
      candidates: (typeof allSegments)[number]["shapes"][number]["candidates"];
    }>;
  }> = [];

  for (let s: number = 0; s < allSegments.length; ++s) {
    const seg = allSegments[s]!;
    const bears: number[] = [];
    for (let k: number = 0; k < matches.length; ++k) {
      const match: HumanFloorBearing = matches[k]!;
      if (!(match instanceof RegExp)) {
        if (match.includes(seg.bone)) bears.push(k);
      } else {
        match.lastIndex = 0;
        if (match.test(seg.bone)) bears.push(k);
      }
    }
    if (
      activeBones !== undefined &&
      bears.length === 0 &&
      !activeBones.has(seg.bone)
    )
      continue;
    const shapes = seg.shapes.map((sh) => {
      const index: number = owners.push(seg.bone) - 1;
      for (const k of bears) members[k]!.push(index);
      return { index, ...sh };
    });
    activeSegments.push({
      boneIndex: AutoMovieCoreBoneIndex[seg.bone],
      bears,
      shapes,
    });
  }

  const readTargets: readonly ITarget[] = targets.map(
    ({ bone, point }): ITarget => ({
      bone: AutoMovieCoreBoneIndex[bone],
      point,
    }),
  );
  const readCount: number = readTargets.length;
  const pads: IPad[] = [];
  if (members.length !== 0) {
    for (const [target, { bone, point }] of targets.entries()) {
      if (point === undefined || (bone !== "leftToes" && bone !== "rightToes"))
        continue;
      const socket: IAutoMovieVector3 =
        bone === "leftToes"
          ? body.surfaces.sockets.toeLeft.point
          : body.surfaces.sockets.toeRight.point;
      if (point.x !== socket.x || point.y !== socket.y || point.z !== socket.z)
        continue;
      const shape: number = owners.indexOf(bone);
      const groups: number[] = members.flatMap(
        (indices: number[], k: number): number[] =>
          indices.includes(shape) ? [k] : [],
      );
      if (groups.length === 0) continue;
      const owner: number = owners.push(bone) - 1;
      for (const k of groups) members[k]!.push(owner);
      pads.push({ target, owner, groups });
    }
  }
  const ownerCount: number = owners.length;
  const memberCount: number = members.length;
  const lowestAt = prepareHumanBodyFitLowest(members);
  const weights: readonly number[] = variables.map((v): number =>
    humanFitVariablesWeight(v),
  );
  const goals = targets.map((target, k: number) => ({
    misses: prepareHumanFitTargetsMisses(target, k),
    required: target.required === true,
    bounded: target.bound !== undefined,
    pointCount: target.bound !== undefined ? 1 : (target.axes?.length ?? 3),
    weight: target.required === true ? 1 : (target.price ?? price) / price,
    tolerance:
      target.required === true ? HUMAN_BODY_FIT_REQUIRED_TOLERANCE : positionTolerance,
    angleTolerance:
      target.required === true ? HUMAN_BODY_FIT_REQUIRED_TOLERANCE : angleTolerance,
  }));
  // Filter self-collision pairs at the seed to those within 15 cm of contact;
  // `runFastDescent` validates the converged pose once against the full merit
  // (checking every pair) before admitting it.
  const clearGap: IHumanFitPairsGap | undefined =
    seedEvaluation?.gaps[0] === undefined
      ? undefined
      : { ...seedEvaluation.gaps[0], distance: 1 };
  const activePairs: readonly boolean[] | undefined =
    seedEvaluation === undefined || clearGap === undefined
      ? undefined
      : seedEvaluation.gaps.map(
          (gap: IHumanFitPairsGap): boolean => gap.distance <= 0.15,
        );
  const gapsAt: readonly (ReturnType<typeof prepareHumanFitPairGap> | undefined)[] =
    pairs.map(
      (
        pair: IHumanFitPairsPair,
        i: number,
      ): ReturnType<typeof prepareHumanFitPairGap> | undefined =>
        activePairs === undefined || activePairs[i]
          ? prepareHumanFitPairGap(pair)
          : undefined,
    );

  // Only the seeded descent has a reduced demand. The full-body admission
  // and its fallback solve keep the original reader.
  const posing: ReturnType<typeof preparePoseBones> =
    seedEvaluation === undefined ? bodyShapes.posing : prepareActiveFrames();
  function prepareActiveFrames(): ReturnType<typeof preparePoseBones> {
    const demand: Set<AutoMovieHumanoidBone> = new Set(owners);
    for (const target of targets) demand.add(target.bone);
    for (const variable of variables) {
      if (variable.kind !== "angle") continue;
      demand.add(variable.bone);
      // FK computes ancestors, but only returns explicitly requested
      // frames. The Jacobian reads the parent's rotation at each pivot.
      const parent: AutoMovieHumanoidBone | null | undefined =
        body.bones[AutoMovieCoreBoneIndex[variable.bone]]?.parent;
      if (parent !== undefined && parent !== null) demand.add(parent);
    }
    for (const [i, pair] of pairs.entries()) {
      if (activePairs !== undefined && !activePairs[i]) continue;
      demand.add(pair.a.bone);
      demand.add(pair.a.end);
      demand.add(pair.b.bone);
      demand.add(pair.b.end);
    }
    return preparePoseBones(body, [...demand]);
  }
  const scratchRotated: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const scratchCentre: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  // The variable writer clears limb goals and only changes the named
  // clinical joints, root and heading. Keep the first projection of every
  // fixed joint private to this merit. Live digit goals still need a full
  // fit, and a single evaluation never prepares the second reader.
  let first: IAutoMoviePose | undefined;
  let update: ((written: IAutoMovieMotionHumanPosture) => IAutoMoviePose) | undefined;
  function projected(written: IAutoMovieMotionHumanPosture): IAutoMoviePose {
    if (written.digits !== undefined) return resolve(written).pose;
    if (first === undefined) return (first = resolve(written).pose);
    if (update === undefined) {
      const held: readonly IAutoMovieJointPose[] = first.joints;
      const changing: Set<AutoMovieHumanoidBone> = new Set();
      for (const variable of variables)
        if (variable.kind === "angle") changing.add(variable.bone);
      const indices: number[] = [];
      const selected: IAutoMovieBone[] = [];
      for (let i: number = 0; i < held.length; ++i) {
        const bone: AutoMovieHumanoidBone = held[i]!.bone;
        if (!changing.has(bone)) continue;
        selected.push(body.bones[AutoMovieCoreBoneIndex[bone]]!);
        indices.push(i);
      }
      const assemble: ReturnType<typeof prepareAssembleSelectedHumanPosture> =
        prepareAssembleSelectedHumanPosture(body, selected);
      update = (current: IAutoMovieMotionHumanPosture): IAutoMoviePose => {
        const moved: IAutoMoviePose = assemble(current).pose;
        const joints: IAutoMovieJointPose[] = held.slice();
        for (let i: number = 0; i < indices.length; ++i)
          joints[indices[i]!] = moved.joints[i]!;
        return { ...moved, joints };
      };
    }
    return update(written);
  }

  type FloorDetails = Pick<IHumanFloorReadingReading, "lows" | "spots" | "parts">;
  type FloorSample = Omit<IHumanFloorReadingReading, keyof FloorDetails>;

  /** Only full evaluations expose 3D witnesses and per-collider minima. */
  function floorAt(
    p: IAutoMovieMotionHumanPosture,
    details?: FloorDetails,
  ): FloorSample {
    const bones: IAutoMovieResolvedBones = posing(projected(p));
    const heights: number[] = [];
    const of: number[] = [];
    for (let s: number = 0; s < activeSegments.length; ++s) {
      const seg: (typeof activeSegments)[number] = activeSegments[s]!;
      const bone: IAutoMovieResolvedBone = bones[seg.boneIndex]!;
      const posePos: IAutoMovieVector3 = bone.worldPosition;
      const poseRot: IAutoMovieQuaternion = bone.worldRotation;
      const bears: readonly number[] = seg.bears;
      const bearCount: number = bears.length;
      const shapes: typeof seg.shapes = seg.shapes;
      for (let j: number = 0; j < shapes.length; ++j) {
        const { index, radius, transform, hullCoords, bounds, candidates }: (typeof shapes)[number] =
          shapes[j]!;
        AutoMovieCoreQuaternion.rotateVectorInto(
          poseRot,
          transform.position,
          scratchRotated,
        );
        const cx: number = posePos.x + scratchRotated.x;
        const cy: number = posePos.y + scratchRotated.y;
        const cz: number = posePos.z + scratchRotated.z;
        let minY: number;
        if (radius !== undefined) {
          // A sphere has one support, independent of its orientation.
          minY = cy - radius;
          heights.push(minY);
          details?.spots.push({ x: cx, y: cy, z: cz });
          of.push(index);
        } else if (hullCoords !== undefined) {
          // Compose quaternion scalars directly and project only Y across
          // flat packed hull vertices; materialize full 3D spots solely for
          // near-floor/penetrating vertices or the lowest bearing witness.
          const ax: number = poseRot.x;
          const ay: number = poseRot.y;
          const az: number = poseRot.z;
          const aw: number = poseRot.w;
          const tRot: IAutoMovieQuaternion = transform.rotation;
          const bx: number = tRot.x;
          const by: number = tRot.y;
          const bz: number = tRot.z;
          const bw: number = tRot.w;
          const qx: number = aw * bx + ax * bw + ay * bz - az * by;
          const qy: number = aw * by - ax * bz + ay * bw + az * bx;
          const qz: number = aw * bz + ax * by - ay * bx + az * bw;
          const qw: number = aw * bw - ax * bx - ay * by - az * bz;
          const m10: number = 2 * (qx * qy + qw * qz);
          const m11: number = 1 - 2 * (qx * qx + qz * qz);
          const m12: number = 2 * (qy * qz - qw * qx);
          const len: number = hullCoords.length;
          minY = Infinity;
          let minO: number = -1;
          // Record each penetrating witness while we already have its height.
          // The first lowest vertex represents a clear bearing hull.
          const first: number = heights.length;
          // Residuals and seed ranking use only the Y row. Keep the other
          // rows in scalars, computed once per hull only for full witnesses.
          let m00: number = 0;
          let m01: number = 0;
          let m02: number = 0;
          let m20: number = 0;
          let m21: number = 0;
          let m22: number = 0;
          if (details !== undefined) {
            m00 = 1 - 2 * qy * qy - 2 * qz * qz;
            m01 = 2 * qx * qy - 2 * qw * qz;
            m02 = 2 * qx * qz + 2 * qw * qy;
            m20 = 2 * qx * qz - 2 * qw * qy;
            m21 = 2 * qy * qz + 2 * qw * qx;
            m22 = 1 - 2 * qx * qx - 2 * qy * qy;
          }
          for (let o: number = 0; o < len; o += 3) {
            const px: number = hullCoords[o]!;
            const py: number = hullCoords[o + 1]!;
            const pz: number = hullCoords[o + 2]!;
            const y: number = cy + m10 * px + m11 * py + m12 * pz;
            if (y < minY) {
              minY = y;
              minO = o;
            }
            if (y < 0) {
              heights.push(y);
              details?.spots.push({
                x: cx + m00 * px + m01 * py + m02 * pz,
                y,
                z: cz + m20 * px + m21 * py + m22 * pz,
              });
              of.push(index);
            }
          }
          if (bearCount > 0 && first === heights.length && minO >= 0) {
            heights.push(minY);
            if (details !== undefined) {
              const px: number = hullCoords[minO]!;
              const py: number = hullCoords[minO + 1]!;
              const pz: number = hullCoords[minO + 2]!;
              details.spots.push({
                x: cx + m00 * px + m01 * py + m02 * pz,
                y: minY,
                z: cz + m20 * px + m21 * py + m22 * pz,
              });
            }
            of.push(index);
          }
        } else {
          scratchCentre.x = cx;
          scratchCentre.y = cy;
          scratchCentre.z = cz;
          const rotation: IAutoMovieQuaternion =
            AutoMovieCoreQuaternion.multiply(poseRot, transform.rotation);
          minY =
            details === undefined ? Infinity : bounds(scratchCentre, rotation, undefined).min.y;
          const supports: readonly ICandidate[] = candidates!(
            scratchCentre,
            rotation,
          );
          for (let c: number = 0; c < supports.length; ++c) {
            const cand: ICandidate = supports[c]!;
            heights.push(cand.point.y - cand.lift);
            details?.spots.push(cand.point);
            of.push(index);
          }
        }
        if (details !== undefined) {
          details.lows[index] = minY;
          for (let b: number = 0; b < bearCount; ++b) {
            const k: number = bears[b]!;
            details.parts[k] = Math.min(details.parts[k]!, minY);
          }
        }
      }
    }
    const points: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(readCount);
    const turns: IAutoMovieQuaternion[] = new Array<IAutoMovieQuaternion>(
      readCount,
    );
    for (let i: number = 0; i < readCount; ++i) {
      const target: ITarget = readTargets[i]!;
      const at: IAutoMovieResolvedBone = bones[target.bone]!;
      turns[i] = at.worldRotation;
      if (target.point === undefined) {
        points[i] = at.worldPosition;
      } else {
        const out: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
        AutoMovieCoreQuaternion.rotateVectorInto(
          at.worldRotation,
          target.point,
          out,
        );
        out.x += at.worldPosition.x;
        out.y += at.worldPosition.y;
        out.z += at.worldPosition.z;
        points[i] = out;
      }
    }
    for (const { target, owner, groups } of pads) {
      const pad: IAutoMovieVector3 = points[target]!;
      details?.spots.push(pad);
      heights.push(pad.y);
      of.push(owner);
      if (details !== undefined) {
        details.lows[owner] = pad.y;
        for (const k of groups)
          details.parts[k] =
          Math.min(details.parts[k]!, pad.y);
      }
    }
    return {
      members,
      points,
      turns,
      owners,
      heights,
      of,
      bones,
    };
  }

  function beyond(miss: number): number {
    return Math.max(0, miss - BAND);
  }
  function inside(d: number): boolean {
    return d <= positionTolerance;
  }
  function all(
    values: readonly number[],
    test: (d: number) => boolean,
  ): boolean {
    for (let i: number = 0; i < values.length; ++i)
      if (!test(values[i]!)) return false;
    return true;
  }

  /** Keep the same addition order and millimetre rounding as full evaluation. */
  function goalCost(g: (typeof goals)[number], j: number, d: number): number {
    return g.weight * (g.bounded && j === 0
      ? Math.max(0, d)
      : g.required
        ? Math.abs(d)
        : beyond(Math.abs(d)));
  }

  const monotone: boolean = goals.every(
    (goal: (typeof goals)[number]): boolean => goal.weight >= 0,
  );
  let floorScratch: number[] | undefined;
  function seedViolation(x: Float64Array, incumbent: number): number {
    if (monotone && incumbent <= 0) return incumbent;
    const r: FloorSample = floorAt(write(x));
    const floor: number[] = floorScratch ??= [];
    for (let i: number = 0; i < r.heights.length; ++i)
      floor[i] = -r.heights[i]!;
    for (const i of lowestAt(r)) floor[i] = Math.abs(r.heights[i]!);
    let violation: number = 0;
    for (let i: number = 0; i < r.heights.length; ++i)
      violation += beyond(floor[i]!);
    for (let i: number = 0; i < gapsAt.length; ++i) {
      if (monotone && violation * MM >= incumbent) return incumbent;
      const gap: IHumanFitPairsGap = gapsAt[i] === undefined
        ? clearGap!
        : gapsAt[i]!(r.bones);
      violation += beyond(-gap.distance);
    }
    for (const goal of goals) {
      if (monotone && violation * MM >= incumbent) return incumbent;
      const misses: number[] = goal.misses(r);
      for (let j: number = 0; j < misses.length; ++j)
        violation += goalCost(goal, j, misses[j]!);
    }
    const score: number = violation * MM;
    return score < incumbent ? score : incumbent;
  }

  return {
    seedViolation,
    supportResidual: (x: Float64Array): number[] => {
      const r: FloorSample = floorAt(write(x));
      const residual: number[] = [];
      for (const goal of goals) residual.push(...goal.misses(r));
      for (let i: number = 0; i < gapsAt.length; ++i)
        residual.push(
          gapsAt[i] !== undefined
            ? Math.min(0, gapsAt[i]!(r.bones).distance)
            : 0,
        );
      const offset: number = residual.length;
      for (const h of r.heights) residual.push(Math.min(0, h));
      for (const i of lowestAt(r)) residual[offset + i] = r.heights[i]!;
      return residual;
    },
    evaluate: (x: Float64Array): IHumanBodyFitMeritEvaluation => {
      const written: IAutoMovieMotionHumanPosture = write(x);
      const details: FloorDetails = {
        lows: new Array<number>(ownerCount).fill(Infinity),
        spots: [],
        parts: new Array<number>(memberCount).fill(Infinity),
      };
      const r: IHumanBodyFitRowsReading = {
        ...floorAt(written, details),
        ...details,
        angles: [],
        written,
      };
      const touching: number[] = lowestAt(r);
      const gaps: IHumanFitPairsGap[] = new Array<IHumanFitPairsGap>(
        gapsAt.length,
      );
      for (let i: number = 0; i < gapsAt.length; ++i)
        gaps[i] =
          gapsAt[i] !== undefined
            ? gapsAt[i]!(r.bones)
            : clearGap!;
      const floor: number[] = new Array<number>(r.heights.length);
      for (let i: number = 0; i < r.heights.length; ++i)
        floor[i] = -r.heights[i]!;
      for (let i: number = 0; i < touching.length; ++i) {
        const c: number = touching[i]!;
        floor[c] = Math.abs(r.heights[c]!);
      }
      const goalMisses: number[][] = new Array<number[]>(goals.length);
      for (let k: number = 0; k < goals.length; ++k)
        goalMisses[k] = goals[k]!.misses(r);
      const pairMisses: number[] = new Array<number>(gaps.length);
      for (let i: number = 0; i < gaps.length; ++i)
        pairMisses[i] = -gaps[i]!.distance;
      const m: IHumanBodyFitMeritMisses = {
        floor,
        balance: [],
        goals: goalMisses,
        angles: [],
        centre: [],
        pairs: pairMisses,
      };
      let pull: number = 0;
      for (let i: number = 0; i < n; ++i)
        pull += 0.5 * weights[i]! * (x[i]! - key[i]!) ** 2;
      let violation: number = 0;
      let greatest: number = 0;
      for (let i: number = 0; i < floor.length; ++i) {
        const t: number = beyond(floor[i]!);
        violation += t;
        if (t > greatest) greatest = t;
      }
      for (let i: number = 0; i < pairMisses.length; ++i) {
        const t: number = beyond(pairMisses[i]!);
        violation += t;
        if (t > greatest) greatest = t;
      }
      for (let k: number = 0; k < goals.length; ++k) {
        const g = goals[k]!;
        const gm = goalMisses[k]!;
        for (let j: number = 0; j < gm.length; ++j) {
          const d: number = gm[j]!;
          const t: number = goalCost(g, j, d);
          violation += t;
          if (t > greatest) greatest = t;
        }
      }
      return {
        objective: pull,
        violation: violation * MM,
        greatest: greatest * MM,
        r,
        misses: m,
        touching,
        gaps,
      };
    },
    holds: (m: IHumanBodyFitMeritMisses): boolean =>
      all(m.floor, inside) &&
      all(m.pairs, inside) &&
      goals.every(
        (
          { bounded, pointCount, tolerance, angleTolerance: turnTol },
          k: number,
        ): boolean =>
          m.goals[k]!.every((d: number, j: number): boolean =>
            bounded && j === 0
              ? d <= 0
              : Math.abs(d) <= (j < pointCount ? tolerance : turnTol),
          ),
      ),
  };
}
