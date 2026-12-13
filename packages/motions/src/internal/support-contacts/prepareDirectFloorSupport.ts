import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanQuadraticProgram,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReadHumanJacobian } from "../arm-trajectory/kinematics/prepareReadHumanJacobian";
import { HUMAN_BODY_FIT_BAND } from "../body-fit/HUMAN_BODY_FIT_BAND";
import { HUMAN_BODY_FIT_MM } from "../body-fit/HUMAN_BODY_FIT_MM";
import type { IHumanBodyFitMeritEvaluation } from "../body-fit/IHumanBodyFitMeritEvaluation";
import type { IHumanBodyFitMeritMerit } from "../body-fit/IHumanBodyFitMeritMerit";
import { HumanFitPairs } from "../body-fit/pairs/HumanFitPairs";
import type { IHumanFitPairsPair } from "../body-fit/pairs/IHumanFitPairsPair";
import { prepareHumanFitPairRow } from "../body-fit/pairs/prepareHumanFitPairRow";
import { prepareHumanBodyFitRows } from "../body-fit/prepareHumanBodyFitRows";
import { prepareHumanBodyFitRowsLow } from "../body-fit/prepareHumanBodyFitRowsLow";
import { prepareSupportDescent } from "../body-fit/prepareSupportDescent";
import { prepareSupportJacobian } from "../body-fit/prepareSupportJacobian";
import { humanFitVariablesUnit } from "../body-fit/variables/humanFitVariablesUnit";
import { prepareHumanFitVariablesBounds } from "../body-fit/variables/prepareHumanFitVariablesBounds";
import { prepareHumanFitVariablesVector } from "../body-fit/variables/prepareHumanFitVariablesVector";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { humanFrameForward } from "../floor-support/crawl/humanFrameForward";
import type { ContactPoint } from "./ContactPoint";
import type { IDirectFloorSupport } from "./IDirectFloorSupport";
import type { ISupportContactForm } from "./ISupportContactForm";
import type { ISupportContactPlaced } from "./ISupportContactPlaced";
import { supportContactOnFloor } from "./supportContactOnFloor";

/**
 * Directly construct multi-contact floor and side-plank stances in closed form
 * and reduced-DOF bearing-limb closure before invoking whole-body fitting.
 *
 * Stage 1 aligns the whole-body plane to the floor in 1 DOF: coronal roll for
 * lateral supports (`|roll| > 15 deg`, such as a side plank) or sagittal pitch
 * for front, back and seated supports (plank, wide plank, push-up bottom,
 * crouch, half-plank, quadruped, floor sit), then translates the root to anchor
 * horizontal contacts, levels the lowest collider to `y = 0`, and aligns
 * grounded sagittal toes in 1 DOF.
 *
 * Stage 2 drops hovering unanchored feet (e.g. the upper foot of a side plank,
 * staggered cleanly ahead of the lower foot) via analytic two-bone IK
 * (`ozz-animation` `744eb9d99f`, `IKTwoBoneJob`), then closes ONLY the bearing
 * limbs' active DOFs (holding spine, chest, neck, head, free limbs and bent
 * push-up elbows fixed) via bounded analytic Cholesky LM (`ceres-solver`
 * `70d6efc7c7`, `DenseNormalCholeskySolver`).
 *
 * Stage 3 validates every pose against the full body-fit merit so an admitted
 * stance skips whole-body SQP completely.
 */
export function prepareDirectFloorSupport(
  body: IAutoMovieMotionHumanBody,
  variables: readonly IAutoMovieMotionHumanJacobian.IVariable[],
  vector: ReturnType<typeof prepareHumanFitVariablesVector>,
): (
  preferred: IAutoMovieMotionHumanPosture,
  from: IAutoMovieMotionHumanPosture,
  contacts: readonly ISupportContactPlaced[],
  forms: readonly ISupportContactForm[],
  points: readonly ContactPoint[],
  floors: readonly (number | undefined)[],
  targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
  swings: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
  merit: IHumanBodyFitMeritMerit,
) => IDirectFloorSupport | undefined {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const refinement: number = AutoMovieEngineFilmTolerance.REFINEMENT;
  const angleRefinement: number =
    (AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180;
  const n: number = variables.length;
  const units: number[] = variables.map(
    (v: IAutoMovieMotionHumanJacobian.IVariable): number =>
      humanFitVariablesUnit(v),
  );
  const index: readonly number[] = Array.from(
    { length: n },
    (_: unknown, i: number): number => i,
  );
  const bounds: ReturnType<typeof prepareHumanFitVariablesBounds> =
    prepareHumanFitVariablesBounds(variables);
  const pairs: IHumanFitPairsPair[] = HumanFitPairs(body);
  const jacobian: ReturnType<typeof prepareReadHumanJacobian> =
    prepareReadHumanJacobian(body, variables);
  const low: ReturnType<typeof prepareHumanBodyFitRowsLow> =
    prepareHumanBodyFitRowsLow(units, body.colliders.bones, jacobian.moves);
  const pairRows: readonly ReturnType<typeof prepareHumanFitPairRow>[] =
    pairs.map((pair: IHumanFitPairsPair) =>
      prepareHumanFitPairRow(
        { units, index },
        jacobian.moves,
        pair,
        HUMAN_BODY_FIT_BAND,
        HUMAN_BODY_FIT_MM,
      ),
    );
  const limbDescent: ReturnType<typeof prepareSupportDescent> =
    prepareSupportDescent(
      units,
      bounds,
      prepareSupportJacobian(n, jacobian, low, pairRows),
    );

  return (
    preferred: IAutoMovieMotionHumanPosture,
    from: IAutoMovieMotionHumanPosture,
    contacts: readonly ISupportContactPlaced[],
    forms: readonly ISupportContactForm[],
    points: readonly ContactPoint[],
    floors: readonly (number | undefined)[],
    targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
    swings: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
    merit: IHumanBodyFitMeritMerit,
  ): IDirectFloorSupport | undefined => {
    if (contacts.length < 2) return undefined;
    for (let k: number = 0; k < contacts.length; ++k) {
      if (floors[k] === undefined) return undefined;
      const point: ContactPoint = points[k]!;
      if (point !== null && !supportContactOnFloor(point)) return undefined;
      if (forms[k]!.target.rotation !== undefined) return undefined;
    }

    // For a lifted-foot swing key, the preceding stance already holds the
    // kept supports; close ONLY the swinging limb + bearing limbs via reduced-DOF
    // analytic Cholesky LM before invoking whole-body fitting.
    if (swings.length > 0) {
      const swingBones: Set<string> = new Set<string>();
      for (const swing of swings) {
        if (swing.bone.startsWith("leftFoot") || swing.bone.startsWith("leftToes")) {
          swingBones.add("leftUpperLeg");
          swingBones.add("leftLowerLeg");
          swingBones.add("leftFoot");
          swingBones.add("leftToes");
        } else if (swing.bone.startsWith("rightFoot") || swing.bone.startsWith("rightToes")) {
          swingBones.add("rightUpperLeg");
          swingBones.add("rightLowerLeg");
          swingBones.add("rightFoot");
          swingBones.add("rightToes");
        } else if (swing.bone.startsWith("leftHand")) {
          swingBones.add("leftShoulder");
          swingBones.add("leftUpperArm");
          swingBones.add("leftLowerArm");
          swingBones.add("leftHand");
        } else if (swing.bone.startsWith("rightHand")) {
          swingBones.add("rightShoulder");
          swingBones.add("rightUpperArm");
          swingBones.add("rightLowerArm");
          swingBones.add("rightHand");
        }
      }
      if (swingBones.size === 0) return undefined;
      for (const contact of contacts) {
        if (contact.part === "leftHand" || contact.part === "rightHand") {
          const s: AutoMovieHumanSide = contact.part === "leftHand" ? "left" : "right";
          swingBones.add(`${s}Shoulder`);
          swingBones.add(`${s}UpperArm`);
          swingBones.add(`${s}LowerArm`);
          swingBones.add(`${s}Hand`);
        } else if (contact.part === "leftFoot" || contact.part === "rightFoot") {
          const s: AutoMovieHumanSide = contact.part === "leftFoot" ? "left" : "right";
          swingBones.add(`${s}UpperLeg`);
          swingBones.add(`${s}LowerLeg`);
          swingBones.add(`${s}Foot`);
          swingBones.add(`${s}Toes`);
        } else return undefined;
      }
      const stepRows: ReturnType<typeof prepareHumanBodyFitRows> =
        prepareHumanBodyFitRows(
          { body, units, index, targets, angles: [] },
          jacobian.moves,
          low,
        );
      const allowYaw: boolean = Math.abs(preferred.yaw - from.yaw) > 1e-4;
      const allowRoll: boolean =
        Math.abs(preferred.roll - from.roll) > 1 ||
        Math.abs(preferred.roll) > 15 ||
        Math.abs(from.roll) > 15;
      const fromEval: IHumanBodyFitMeritEvaluation = merit.evaluate(vector(from));
      if (merit.holds(fromEval.misses))
        return { posture: fromEval.r.written, evaluation: fromEval, admitted: true };
      const prefEval: IHumanBodyFitMeritEvaluation | undefined =
        preferred === from ? undefined : merit.evaluate(vector(preferred));
      if (prefEval !== undefined && merit.holds(prefEval.misses))
        return { posture: prefEval.r.written, evaluation: prefEval, admitted: true };
      const orderedSeeds: ReadonlyArray<{
        posture: IAutoMovieMotionHumanPosture;
        evaluation: IHumanBodyFitMeritEvaluation;
      }> =
        prefEval !== undefined && prefEval.violation < fromEval.violation
          ? [
              { posture: preferred, evaluation: prefEval },
              { posture: from, evaluation: fromEval },
            ]
          : prefEval !== undefined
            ? [
                { posture: from, evaluation: fromEval },
                { posture: preferred, evaluation: prefEval },
              ]
            : [{ posture: from, evaluation: fromEval }];
      const trySwing = (
        seedEntry: {
          posture: IAutoMovieMotionHumanPosture;
          evaluation: IHumanBodyFitMeritEvaluation;
        },
        includeTrunk: boolean,
      ): IHumanBodyFitMeritEvaluation | undefined => {
        const startVec: Float64Array = vector(seedEntry.posture);
        const startEval: IHumanBodyFitMeritEvaluation = seedEntry.evaluation;
        const rawLimits: IAutoMovieMotionHumanQuadraticProgram.IRow[] = bounds(
          startVec,
          Infinity,
        );
        const swingLimits: IAutoMovieMotionHumanQuadraticProgram.IRow[] = rawLimits.map(
          (
            row: IAutoMovieMotionHumanQuadraticProgram.IRow,
            i: number,
          ): IAutoMovieMotionHumanQuadraticProgram.IRow => {
            const v: IAutoMovieMotionHumanJacobian.IVariable = variables[i]!;
            if (v.kind === "place") return row;
            if (v.kind === "heading")
              return v.axis === "yaw" && !allowYaw ? { ...row, l: 0, u: 0 } : row;
            if (
              includeTrunk &&
              (v.bone === "spine" || v.bone === "chest") &&
              (v.axis === 0 || allowRoll)
            )
              return row;
            return swingBones.has(v.bone) ? row : { ...row, l: 0, u: 0 };
          },
        );
        const closed: IHumanBodyFitMeritEvaluation | undefined = limbDescent(
          merit,
          startVec,
          stepRows,
          targets,
          startEval,
          swingLimits,
        );
        return closed !== undefined && merit.holds(closed.misses)
          ? closed
          : undefined;
      };
      let solvedSwing: IHumanBodyFitMeritEvaluation | undefined;
      for (const includeTrunk of [false, true]) {
        for (const seedEntry of orderedSeeds) {
          solvedSwing = trySwing(seedEntry, includeTrunk);
          if (solvedSwing !== undefined) break;
        }
        if (solvedSwing !== undefined) break;
      }
      if (solvedSwing !== undefined)
        return {
          posture: solvedSwing.r.written,
          evaluation: solvedSwing,
          admitted: true,
        };
      return undefined;
    }

    // Direct floor construction applies strictly to floor-bearing stances
    // without raised surfaces or trunk-bearing contacts (glute bridge, sit-up).
    for (let k: number = 0; k < contacts.length; ++k)
      if (floors[k] === undefined) return undefined;

    const leftKnee: number = preferred.joints.leftLowerLeg?.[0] ?? 0;
    const rightKnee: number = preferred.joints.rightLowerLeg?.[0] ?? 0;
    const bothStraight: boolean = leftKnee < 35 && rightKnee < 35;
    const bothBent: boolean = leftKnee >= 35 && rightKnee >= 35;

    const upperIndices: number[] = [];
    const lowerIndices: number[] = [];
    for (let k: number = 0; k < contacts.length; ++k) {
      const part: ISupportContactPlaced["part"] = contacts[k]!.part;
      if (part === "leftHand" || part === "rightHand") upperIndices.push(k);
      else if (part === "leftFoot" || part === "rightFoot") lowerIndices.push(k);
      else return undefined;
    }
    if (lowerIndices.length === 0) return undefined;

    const lateral: boolean = Math.abs(preferred.roll) > 15;
    const forward: IAutoMovieVector3 = humanFrameForward(preferred.yaw);
    const sideRight: IAutoMovieVector3 = { x: -forward.z, y: 0, z: forward.x };
    const lateralAxis: IAutoMovieVector3 =
      preferred.roll >= 0 ? sideRight : AutoMovieEngineVector3.scale(sideRight, -1);

    /** World contact position of a contact index from resolved bones. */
    function contactPoint(
      bones: IAutoMovieResolvedBones,
      k: number,
    ): IAutoMovieVector3 {
      const target: IAutoMovieMotionHumanBodyFitTypes.ITarget = forms[k]!.target;
      const bone: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[target.bone]]!;
      return target.point === undefined
        ? bone.worldPosition
        : AutoMovieEngineVector3.add(
            bone.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, target.point),
          );
    }

    /** Translate root to match anchored horizontal contacts and level lowest bearing. */
    function alignRoot(
      candidate: IAutoMovieMotionHumanPosture,
    ): { posture: IAutoMovieMotionHumanPosture; evaluation: IHumanBodyFitMeritEvaluation } {
      const ev0: IHumanBodyFitMeritEvaluation = merit.evaluate(vector(candidate));
      const bones: IAutoMovieResolvedBones = ev0.r.bones;
      let dx: number = 0;
      let dz: number = 0;
      let anchored: number = 0;
      for (let k: number = 0; k < contacts.length; ++k) {
        const goal: ContactPoint = points[k]!;
        if (goal === null) continue;
        const actual: IAutoMovieVector3 = contactPoint(bones, k);
        dx += goal.x - actual.x;
        dz += goal.z - actual.z;
        ++anchored;
      }
      let lowest: number = Infinity;
      for (let i: number = 0; i < ev0.r.heights.length; ++i)
        if (ev0.r.heights[i]! < lowest) lowest = ev0.r.heights[i]!;
      const dy: number = Number.isFinite(lowest) ? -lowest : 0;
      if (anchored === 0 && Math.abs(dy) <= refinement / 4)
        return { posture: candidate, evaluation: ev0 };
      const shifted: IAutoMovieMotionHumanPosture = {
        ...candidate,
        root: {
          x: candidate.root.x + (anchored > 0 ? dx / anchored : 0),
          y: candidate.root.y + dy,
          z: candidate.root.z + (anchored > 0 ? dz / anchored : 0),
        },
      };
      return { posture: shifted, evaluation: merit.evaluate(vector(shifted)) };
    }

    /** Lowest collider height and horizontal position of a contact group. */
    function groupStats(
      ev: IHumanBodyFitMeritEvaluation,
      indices: readonly number[],
      lowestOnly: boolean,
    ): { y: number; x: number; z: number } {
      let y: number = Infinity;
      let x: number = 0;
      let z: number = 0;
      let bestX: number = 0;
      let bestZ: number = 0;
      for (const k of indices) {
        const floorIndex: number = floors[k]!;
        const partHeight: number = ev.r.parts[floorIndex]!;
        const p: IAutoMovieVector3 = contactPoint(ev.r.bones, k);
        if (partHeight < y) {
          y = partHeight;
          bestX = p.x;
          bestZ = p.z;
        }
        x += p.x / indices.length;
        z += p.z / indices.length;
      }
      return lowestOnly ? { y, x: bestX, z: bestZ } : { y, x, z };
    }

    /** Apply a 1-DOF tilt adjustment while keeping straight bearing arms plumb. */
    function tiltPosture(
      base: IAutoMovieMotionHumanPosture,
      deltaDegrees: number,
    ): IAutoMovieMotionHumanPosture {
      const joints: IAutoMovieMotionHumanPosture["joints"] = { ...base.joints };
      if (lateral) {
        const sign: number = base.roll >= 0 ? 1 : -1;
        const nextRoll: number = base.roll + sign * deltaDegrees;
        for (const k of upperIndices) {
          const part: ISupportContactPlaced["part"] = contacts[k]!.part;
          if (part !== "leftHand" && part !== "rightHand") continue;
          const side: AutoMovieHumanSide = part === "leftHand" ? "left" : "right";
          const elbow: readonly [number, number, number] =
            joints[`${side}LowerArm`] ?? [0, 0, 0];
          if (Math.abs(elbow[0]) > 30) continue;
          const armBone: AutoMovieHumanoidBone = `${side}UpperArm`;
          const current: readonly [number, number, number] = joints[armBone] ?? [0, 0, 0];
          joints[armBone] = [current[0], current[1] + deltaDegrees, current[2]];
        }
        return { ...base, roll: nextRoll, joints };
      }
      const nextPitch: number = base.pitch + deltaDegrees;
      for (const k of upperIndices) {
        const part: ISupportContactPlaced["part"] = contacts[k]!.part;
        if (part !== "leftHand" && part !== "rightHand") continue;
        const side: AutoMovieHumanSide = part === "leftHand" ? "left" : "right";
        const elbow: readonly [number, number, number] =
          joints[`${side}LowerArm`] ?? [0, 0, 0];
        if (Math.abs(elbow[0]) > 30) continue;
        const armBone: AutoMovieHumanoidBone = `${side}UpperArm`;
        const current: readonly [number, number, number] = joints[armBone] ?? [0, 0, 0];
        joints[armBone] = [current[0] + deltaDegrees, current[1], current[2]];
      }
      return { ...base, pitch: nextPitch, joints };
    }

    /** Align grounded sagittal toes directly in 1 DOF to match their floor normal. */
    function alignSagittalToes(
      candidate: { posture: IAutoMovieMotionHumanPosture; evaluation: IHumanBodyFitMeritEvaluation },
    ): { posture: IAutoMovieMotionHumanPosture; evaluation: IHumanBodyFitMeritEvaluation } {
      if (lateral) return candidate;
      const bones: IAutoMovieResolvedBones = candidate.evaluation.r.bones;
      let changed: boolean = false;
      const joints: IAutoMovieMotionHumanPosture["joints"] = { ...candidate.posture.joints };
      for (let k: number = 0; k < contacts.length; ++k) {
        const part: ISupportContactPlaced["part"] = contacts[k]!.part;
        if (part !== "leftFoot" && part !== "rightFoot") continue;
        const target: IAutoMovieMotionHumanBodyFitTypes.ITarget = forms[k]!.target;
        if (target.normal === undefined || (target.bone !== "leftToes" && target.bone !== "rightToes"))
          continue;
        const floorGap: number = candidate.evaluation.r.parts[floors[k]!]!;
        if (Math.abs(floorGap) > refinement * 2) continue;
        const bone: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[target.bone]]!;
        const currentNormal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          bone.worldRotation,
          target.normal.local,
        );
        const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
          currentNormal,
          target.normal.world,
        );
        const sine: number = AutoMovieEngineVector3.length(cross);
        if (sine <= angleRefinement / 3) continue;
        const angle: number =
          (Math.atan2(sine, AutoMovieEngineVector3.dot(currentNormal, target.normal.world)) * 180) /
          Math.PI;
        const sign: number = AutoMovieEngineVector3.dot(cross, sideRight) >= 0 ? -1 : 1;
        const existing: readonly [number, number, number] = joints[target.bone] ?? [0, 0, 0];
        const nextFlex: number = Math.max(-45, Math.min(85, existing[0] + sign * angle));
        if (Math.abs(nextFlex - existing[0]) < 1e-4) continue;
        joints[target.bone] = [nextFlex, existing[1], existing[2]];
        changed = true;
      }
      if (!changed) return candidate;
      const adjusted = alignRoot({ ...candidate.posture, joints });
      if (adjusted.evaluation.violation > candidate.evaluation.violation) {
        const revJoints: IAutoMovieMotionHumanPosture["joints"] = { ...candidate.posture.joints };
        for (let k: number = 0; k < contacts.length; ++k) {
          const target: IAutoMovieMotionHumanBodyFitTypes.ITarget = forms[k]!.target;
          if (target.bone !== "leftToes" && target.bone !== "rightToes") continue;
          const before: readonly [number, number, number] =
            candidate.posture.joints[target.bone] ?? [0, 0, 0];
          const tried: readonly [number, number, number] = joints[target.bone] ?? before;
          const delta: number = tried[0] - before[0];
          if (delta === 0) continue;
          revJoints[target.bone] = [
            Math.max(-45, Math.min(85, before[0] - delta)),
            before[1],
            before[2],
          ];
        }
        const reversed = alignRoot({ ...candidate.posture, joints: revJoints });
        if (reversed.evaluation.violation < candidate.evaluation.violation) return reversed;
        return candidate;
      }
      return adjusted;
    }

    /** Drop hovering unanchored floor feet (e.g., side-plank upper foot) via 2-bone IK. */
    function dropHoveringFeet(
      candidate: { posture: IAutoMovieMotionHumanPosture; evaluation: IHumanBodyFitMeritEvaluation },
    ): { posture: IAutoMovieMotionHumanPosture; evaluation: IHumanBodyFitMeritEvaluation } {
      const bones: IAutoMovieResolvedBones = candidate.evaluation.r.bones;
      const groundedFeet: IAutoMovieVector3[] = [];
      for (let k: number = 0; k < contacts.length; ++k) {
        const part: ISupportContactPlaced["part"] = contacts[k]!.part;
        if (part !== "leftFoot" && part !== "rightFoot") continue;
        if (Math.abs(candidate.evaluation.r.parts[floors[k]!]!) <= refinement * 3)
          groundedFeet.push(contactPoint(bones, k));
      }
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
      const dropped: AutoMovieHumanLimb[] = [];
      for (let k: number = 0; k < contacts.length; ++k) {
        const part: ISupportContactPlaced["part"] = contacts[k]!.part;
        if (part !== "leftFoot" && part !== "rightFoot") continue;
        if (points[k] !== null) continue;
        const floorGap: number = candidate.evaluation.r.parts[floors[k]!]!;
        if (floorGap <= refinement * 3) continue;
        const side: AutoMovieHumanSide = part === "leftFoot" ? "left" : "right";
        const limb: AutoMovieHumanLimb = `${side}Leg`;
        const actual: IAutoMovieVector3 = contactPoint(bones, k);
        const eff: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
        const mid: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!;
        let shiftX: number = 0;
        let shiftZ: number = 0;
        if (
          groundedFeet.some(
            (other: IAutoMovieVector3): boolean =>
              Math.hypot(actual.x - other.x, actual.z - other.z) < 0.18,
          )
        ) {
          shiftX = forward.x * 0.18;
          shiftZ = forward.z * 0.18;
        }
        const target: IAutoMovieMotionHumanBodyFitTypes.ITarget = forms[k]!.target;
        let rotation: IAutoMovieQuaternion = eff.worldRotation;
        if (target.normal !== undefined) {
          const normalBone: IAutoMovieResolvedBone =
            bones[AutoMovieEngineBoneIndex[target.bone]]!;
          const currentNormal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
            normalBone.worldRotation,
            target.normal.local,
          );
          rotation = AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineMath.rotationBetween(currentNormal, target.normal.world),
              eff.worldRotation,
            ),
          );
        }
        limbs[limb] = {
          point: {
            x: eff.worldPosition.x + shiftX,
            y: eff.worldPosition.y - floorGap,
            z: eff.worldPosition.z + shiftZ,
          },
          rotation,
          bend: AutoMovieEngineVector3.addScaled(mid.worldPosition, forward, 0.18),
        };
        dropped.push(limb);
      }
      if (dropped.length === 0) return candidate;
      const pose: IAutoMoviePose = resolve({ ...candidate.posture, limbs }).pose;
      const joints: IAutoMovieMotionHumanPosture["joints"] = { ...candidate.posture.joints };
      for (const limb of dropped) {
        const { chain } = body.chains[limb]!;
        for (const joint of pose.joints)
          if (
            joint.bone === chain.upper ||
            joint.bone === chain.lower ||
            joint.bone === chain.effector
          )
            joints[joint.bone] = [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
      }
      const closed = alignRoot({ ...candidate.posture, joints, limbs: {} });
      return closed.evaluation.violation < candidate.evaluation.violation ? closed : candidate;
    }

    // Stage 1: Exact 1-DOF tilt alignment (up to 3 passes) for extended
    // straight-leg hand+foot planks; skip tilt for standing-only or half-plank
    // stances where one knee is deeply bent.
    let current = alignRoot(preferred);
    if (merit.holds(current.evaluation.misses))
      return { posture: current.posture, evaluation: current.evaluation, admitted: true };

    if (upperIndices.length > 0 && bothStraight) {
      for (let pass: number = 0; pass < 3; ++pass) {
        const upper = groupStats(current.evaluation, upperIndices, false);
        const lower = groupStats(current.evaluation, lowerIndices, lateral);
        const dy: number = upper.y - lower.y;
        if (!Number.isFinite(dy) || Math.abs(dy) <= refinement / 4) break;
        const span: number = AutoMovieEngineVector3.dot(
          { x: upper.x - lower.x, y: 0, z: upper.z - lower.z },
          lateral ? lateralAxis : forward,
        );
        if (Math.abs(span) < 0.05) break;
        const deltaDegrees: number = Math.max(
          -25,
          Math.min(25, (Math.atan2(dy, span) * 180) / Math.PI),
        );
        const tilted = alignRoot(tiltPosture(current.posture, deltaDegrees));
        if (tilted.evaluation.violation < current.evaluation.violation) current = tilted;
        if (merit.holds(current.evaluation.misses))
          return { posture: current.posture, evaluation: current.evaluation, admitted: true };
      }

      current = alignSagittalToes(current);
      if (merit.holds(current.evaluation.misses))
        return { posture: current.posture, evaluation: current.evaluation, admitted: true };

      current = dropHoveringFeet(current);
      if (merit.holds(current.evaluation.misses))
        return { posture: current.posture, evaluation: current.evaluation, admitted: true };
    }

    // Stage 2b: Reduced-DOF analytic Cholesky LM over ONLY the bearing limbs'
    // DOFs (plus root.y and horizontal root when anchored), holding trunk
    // spine/chest/neck/head, free limbs, and bent push-up elbows locked so the
    // plank line stays straight and push-up depth is preserved.
    const activeBones: Set<string> = new Set<string>();
    let hasAnchored: boolean = false;
    for (let k: number = 0; k < contacts.length; ++k) {
      if (points[k] !== null) hasAnchored = true;
      const part: ISupportContactPlaced["part"] = contacts[k]!.part;
      if (part === "leftHand" || part === "rightHand") {
        const side: AutoMovieHumanSide = part === "leftHand" ? "left" : "right";
        activeBones.add(`${side}Shoulder`);
        activeBones.add(`${side}UpperArm`);
        activeBones.add(`${side}LowerArm`);
        activeBones.add(`${side}Hand`);
      } else if (part === "leftFoot" || part === "rightFoot") {
        const side: AutoMovieHumanSide = part === "leftFoot" ? "left" : "right";
        activeBones.add(`${side}Toes`);
        const floorGap: number = current.evaluation.r.parts[floors[k]!]!;
        const goalMiss: readonly number[] = current.evaluation.misses.goals[k]!;
        const missesFoot: boolean =
          lateral ||
          points[k] !== null ||
          Math.abs(floorGap) > refinement / 2 ||
          goalMiss.some((v: number): boolean => Math.abs(v) > angleRefinement / 2);
        if (missesFoot) {
          activeBones.add(`${side}UpperLeg`);
          activeBones.add(`${side}LowerLeg`);
          activeBones.add(`${side}Foot`);
        }
      }
    }

    if (activeBones.size > 0) {
      // For deep two-knee crouches with unanchored hands (e.g., mat crouch),
      // keep hands near the authored shoulder-front line by unlocking spine/chest
      // flexion and bounding pitch to +/-8 deg so hands never drift +40 cm forward
      // into unreachable decline push-up positions.
      const unanchoredHands: boolean =
        bothBent &&
        upperIndices.some((k: number): boolean => points[k] === null);
      const seedVec: Float64Array = vector(current.posture);
      const rawLimits: IAutoMovieMotionHumanQuadraticProgram.IRow[] = bounds(
        seedVec,
        Infinity,
      );
      const hasBentElbow: boolean =
        (preferred.joints.leftLowerArm?.[0] ?? 0) > 40 ||
        (preferred.joints.rightLowerArm?.[0] ?? 0) > 40;
      const makeReducedLimits = (
        shallowerDeg: number,
      ): IAutoMovieMotionHumanQuadraticProgram.IRow[] =>
        rawLimits.map(
          (
            row: IAutoMovieMotionHumanQuadraticProgram.IRow,
            i: number,
          ): IAutoMovieMotionHumanQuadraticProgram.IRow => {
            const v: IAutoMovieMotionHumanJacobian.IVariable = variables[i]!;
            if (v.kind === "place") {
              if (v.axis === "y" || hasAnchored) return row;
              return { ...row, l: 0, u: 0 };
            }
            if (v.kind === "heading") {
              const allowAxis: boolean = lateral ? v.axis === "roll" : v.axis === "pitch";
              if (!allowAxis) return { ...row, l: 0, u: 0 };
              const tiltBand: number = (unanchoredHands ? 8 : 12) / units[i]!;
              return {
                ...row,
                l: Math.max(row.l, -tiltBand),
                u: Math.min(row.u, tiltBand),
              };
            }
            if (
              !bothStraight &&
              (v.bone === "spine" || v.bone === "chest") &&
              v.axis === 0
            )
              return row;
            if (!activeBones.has(v.bone)) return { ...row, l: 0, u: 0 };
            // Keep intentionally bent push-up elbows near or deeper than authored
            // flexion so bottom stances retain full shoulder drop while letting
            // wide-stance wrists settle onto the mat.
            if (
              (v.bone === "leftLowerArm" || v.bone === "rightLowerArm") &&
              v.axis === 0
            ) {
              const authored: number = preferred.joints[v.bone]?.[0] ?? 0;
              if (authored > 40) {
                const shallower: number = shallowerDeg / units[i]!;
                const deeper: number = 10 / units[i]!;
                return {
                  ...row,
                  l: Math.max(row.l, -shallower),
                  u: Math.min(row.u, deeper),
                };
              }
            }
            return row;
          },
        );
      const stepRows: ReturnType<typeof prepareHumanBodyFitRows> =
        prepareHumanBodyFitRows(
          {
            body,
            units,
            index,
            targets,
            angles: [],
          },
          jacobian.moves,
          low,
        );
      let closed: IHumanBodyFitMeritEvaluation | undefined = limbDescent(
        merit,
        seedVec,
        stepRows,
        targets,
        current.evaluation,
        makeReducedLimits(2),
      );
      if (closed === undefined && hasBentElbow)
        closed =
          limbDescent(
            merit,
            seedVec,
            stepRows,
            targets,
            current.evaluation,
            makeReducedLimits(6),
          ) ??
          limbDescent(
            merit,
            seedVec,
            stepRows,
            targets,
            current.evaluation,
            makeReducedLimits(12),
          );
      if (closed !== undefined && merit.holds(closed.misses)) {
        // Guard against unanchored crouch hands drifting far ahead of the
        // authored crouch station (which would leave raised-surface steps
        // behind the body out of reach).
        if (unanchoredHands) {
          const handIndex: number = upperIndices[0]!;
          const beforePt: IAutoMovieVector3 = contactPoint(
            current.evaluation.r.bones,
            handIndex,
          );
          const afterPt: IAutoMovieVector3 = contactPoint(
            closed.r.bones,
            handIndex,
          );
          const forwardDrift: number = AutoMovieEngineVector3.dot(
            { x: afterPt.x - beforePt.x, y: 0, z: afterPt.z - beforePt.z },
            forward,
          );
          if (forwardDrift > 0.1) return undefined;
        }
        return {
          posture: closed.r.written,
          evaluation: closed,
          admitted: true,
        };
      }
    }

    return {
      posture: current.posture,
      evaluation: current.evaluation,
      admitted: merit.holds(current.evaluation.misses),
    };
  };
}
