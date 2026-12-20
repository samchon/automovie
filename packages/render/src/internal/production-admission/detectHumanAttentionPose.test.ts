import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import assert from "node:assert/strict";

import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { isBlockingInspectionFinding } from "../delivery-verification/isBlockingInspectionFinding";
import { detectHumanAttentionPose } from "./detectHumanAttentionPose";

const IDENTITY_ROT = { x: 0, y: 0, z: 0, w: 1 };

function makeBones(positions: Partial<Record<AutoMovieHumanoidBone, IAutoMovieVector3>>): IAutoMovieResolvedBones {
  const out: (IAutoMovieResolvedBone | undefined)[] = [];
  for (const [name, pos] of Object.entries(positions)) {
    const bone: AutoMovieHumanoidBone = name as AutoMovieHumanoidBone;
    const idx: number = AutoMovieGeometryBoneIndex[bone];
    out[idx] = {
      bone,
      worldPosition: pos!,
      worldRotation: IDENTITY_ROT,
      localRotation: IDENTITY_ROT,
    };
  }
  return out;
}

const ATTENTION_BONES: IAutoMovieResolvedBones = makeBones({
  hips: { x: 0, y: 0.95, z: 0 },
  chest: { x: 0, y: 1.38, z: 0 },
  leftUpperArm: { x: -0.2, y: 1.42, z: 0 },
  leftLowerArm: { x: -0.21, y: 1.12, z: 0 },
  leftHand: { x: -0.22, y: 0.85, z: 0 },
  rightUpperArm: { x: 0.2, y: 1.42, z: 0 },
  rightLowerArm: { x: 0.21, y: 1.12, z: 0 },
  rightHand: { x: 0.22, y: 0.85, z: 0 },
  leftUpperLeg: { x: -0.1, y: 0.92, z: 0 },
  leftLowerLeg: { x: -0.1, y: 0.48, z: 0 },
  leftFoot: { x: -0.1, y: 0.06, z: 0 },
  rightUpperLeg: { x: 0.1, y: 0.92, z: 0 },
  rightLowerLeg: { x: 0.1, y: 0.48, z: 0 },
  rightFoot: { x: 0.1, y: 0.06, z: 0 },
});

const ATHLETIC_GUARD_BONES: IAutoMovieResolvedBones = makeBones({
  hips: { x: 0, y: 0.78, z: 0 },
  chest: { x: 0, y: 1.18, z: 0.14 },
  leftUpperArm: { x: -0.22, y: 1.22, z: 0.14 },
  leftLowerArm: { x: -0.42, y: 1.1, z: 0.3 },
  leftHand: { x: -0.5, y: 1.18, z: 0.48 },
  rightUpperArm: { x: 0.22, y: 1.22, z: 0.14 },
  rightLowerArm: { x: 0.42, y: 1.1, z: 0.3 },
  rightHand: { x: 0.5, y: 1.18, z: 0.48 },
  leftUpperLeg: { x: -0.16, y: 0.76, z: 0 },
  leftLowerLeg: { x: -0.22, y: 0.44, z: 0.18 },
  leftFoot: { x: -0.26, y: 0.06, z: 0.02 },
  rightUpperLeg: { x: 0.16, y: 0.76, z: 0 },
  rightLowerLeg: { x: 0.22, y: 0.44, z: 0.18 },
  rightFoot: { x: 0.26, y: 0.06, z: 0.02 },
});

describe("detectHumanAttentionPose", (): void => {
  test("warns non-blockingly when a performer holds a rigid upright attention pose for >= 1.5 s and ignores athletic stances or declared holds", (): void => {
    const source = {
      start: 0,
      end: 4,
      paths: {
        stiff: "actor.stiff",
        guard: "actor.guard",
        brief: "actor.brief",
        beat: "actor.beat",
      },
      rhythm: {
        holds: [{ subject: "beat", start: 0, end: 4 }],
      },
      performance: {
        end: 4,
        performers: [
          { subject: "stiff" },
          { subject: "guard" },
          { subject: "brief" },
          { subject: "beat" },
        ],
        bones: (subject: string) => (t: number): IAutoMovieResolvedBones => {
          if (subject === "guard") return ATHLETIC_GUARD_BONES;
          if (subject === "brief") return t < 1.0 ? ATTENTION_BONES : ATHLETIC_GUARD_BONES;
          return ATTENTION_BONES;
        },
      },
    };

    const read = detectHumanAttentionPose(source, 30, 4);
    assert.ok(read !== undefined);

    const endSample = read(4);
    assert.equal(endSample.findings.length, 1);
    const finding = endSample.findings[0]!;
    assert.equal(finding.check, "acting-rhythm");
    assert.equal(finding.code, "attention-pose");
    assert.equal(finding.category, "warning");
    assert.equal(finding.confidence, "confirmed");
    assert.deepEqual(finding.paths, ["actor.stiff"]);
    assert.equal(isBlockingInspectionFinding(finding), false);
    assert.deepEqual(finding.witness.interval, { start: 0, end: 4 });
    assert.ok(finding.witness.point !== undefined);

    const midSample = read(2);
    assert.equal(midSample.findings.length, 1);
    assert.equal(midSample.findings[0]!.witness.point, undefined);
  });
});
