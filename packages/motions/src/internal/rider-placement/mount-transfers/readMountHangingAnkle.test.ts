import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { readMountHangingAnkle } from "./readMountHangingAnkle";

function bone(name: AutoMovieHumanoidBone, worldPosition: IAutoMovieVector3): IAutoMovieResolvedBone {
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  return { bone: name, localRotation: rotation, worldPosition, worldRotation: rotation };
}

function bones(
  knees: Record<"left" | "right", IAutoMovieVector3>,
  ankles: Record<"left" | "right", IAutoMovieVector3>,
  hips?: Record<"left" | "right", IAutoMovieVector3>,
): (IAutoMovieResolvedBone | undefined)[] {
  const resolved: (IAutoMovieResolvedBone | undefined)[] = [];
  if (hips !== undefined) {
    resolved[AutoMovieEngineBoneIndex.leftUpperLeg] = bone("leftUpperLeg", hips.left);
    resolved[AutoMovieEngineBoneIndex.rightUpperLeg] = bone("rightUpperLeg", hips.right);
  }
  resolved[AutoMovieEngineBoneIndex.leftLowerLeg] = bone("leftLowerLeg", knees.left);
  resolved[AutoMovieEngineBoneIndex.rightLowerLeg] = bone("rightLowerLeg", knees.right);
  resolved[AutoMovieEngineBoneIndex.leftFoot] = bone("leftFoot", ankles.left);
  resolved[AutoMovieEngineBoneIndex.rightFoot] = bone("rightFoot", ankles.right);
  return resolved;
}

describe("readMountHangingAnkle", () => {
  test("hangs the ankle one shank length plumb below the knee", () => {
    // A seated shank swung forward: knee at 1.10 m, ankle 0.3 m ahead and 0.4 m
    // lower, so the shank is 0.5 m and the plumb ankle sits at 0.60 m.
    const posed = bones(
      { left: { x: 0.2, y: 1.1, z: 0.3 }, right: { x: -0.2, y: 1.1, z: 0.3 } },
      { left: { x: 0.2, y: 0.7, z: 0.6 }, right: { x: -0.2, y: 0.9, z: 0.3 } },
    );
    assert.ok(Math.abs(readMountHangingAnkle(posed, "left") - 0.6) <= 1e-12);
    // The right shank, 0.2 m and already plumb, keeps its ankle where it is.
    assert.ok(Math.abs(readMountHangingAnkle(posed, "right") - 0.9) <= 1e-12);
  });

  test("reads each side's own knee and ankle", () => {
    const posed = bones(
      { left: { x: 0.2, y: 1, z: 0 }, right: { x: -0.2, y: 1.2, z: 0 } },
      { left: { x: 0.2, y: 0.55, z: 0 }, right: { x: -0.5, y: 1.2, z: 0.4 } },
    );
    assert.ok(Math.abs(readMountHangingAnkle(posed, "left") - 0.55) <= 1e-12);
    // A horizontal 0.5 m shank (3-4-5) still hangs 0.5 m below its knee.
    assert.ok(Math.abs(readMountHangingAnkle(posed, "right") - 0.7) <= 1e-12);
  });

  test("accounts for the thigh straddling out to a tread outside the barrel", () => {
    // Straight hanging leg: hip at y=1.70, thigh=0.50 (knee y=1.20), shank=0.40 (ankle y=0.80).
    // Tread 0.30 m laterally outside the hip: straddled knee drops sqrt(0.5^2 - 0.3^2) = 0.40 m
    // to y=1.30, so the hanging ankle sits at 1.30 - 0.40 = 0.90 m.
    const posed: (IAutoMovieResolvedBone | undefined)[] = bones(
      { left: { x: 0.1, y: 1.2, z: 0 }, right: { x: -0.1, y: 1.2, z: 0 } },
      { left: { x: 0.1, y: 0.8, z: 0 }, right: { x: -0.1, y: 0.8, z: 0 } },
      { left: { x: 0.1, y: 1.7, z: 0 }, right: { x: -0.1, y: 1.7, z: 0 } },
    );
    assert.ok(
      Math.abs(readMountHangingAnkle(posed, "left", { x: 0.4, y: 0.95, z: 0 }) - 0.9) <= 1e-12,
    );
    // Zero horizontal offset matches the plumb thigh height.
    assert.ok(
      Math.abs(readMountHangingAnkle(posed, "right", { x: -0.1, y: 0.95, z: 0 }) - 0.8) <= 1e-12,
    );
    // An already-raised knee above the straddled height stays at its posed level.
    const raised: (IAutoMovieResolvedBone | undefined)[] = bones(
      { left: { x: 0.1, y: 1.5, z: 0.4 }, right: { x: -0.1, y: 1.2, z: 0 } },
      { left: { x: 0.1, y: 1.1, z: 0.4 }, right: { x: -0.1, y: 0.8, z: 0 } },
      { left: { x: 0.1, y: 1.7, z: 0 }, right: { x: -0.1, y: 1.7, z: 0 } },
    );
    assert.ok(
      Math.abs(readMountHangingAnkle(raised, "left", { x: 0.4, y: 0.95, z: 0 }) - 1.1) <= 1e-12,
    );
  });
});
