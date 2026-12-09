import type { AutoMovieHumanoidBone } from "@automovie/interface";
import * as THREE from "three";

import type { IPoseCoco18Pose } from "./IPoseCoco18Pose";

/**
 * Derive a posed skeleton's OpenPose BODY_18 joints and 21-keypoint hands
 * from its bones' world positions.
 *
 * Joints are bones: shoulders at the upper-arm heads, elbows the forearms,
 * wrists the hands, hips the thighs, knees the shins, ankles the feet. The
 * neck is the shoulders' midpoint, as DWPose computes it from the detected
 * shoulders — never the neck bone. Eyes are the eye bones. Nose and ears have
 * no bones: they are placed on the head frame the eye midpoint, the head bone
 * and the torso direction span, at fixed proportions of the eye spacing, so a
 * rig without eye bones still draws a face from its head. A fingertip extends
 * its distal bone by one distal segment along the bone's direction. A bone a
 * rig omits produces no joint.
 */
export function derivePoseCoco18Pose(
  bones: ReadonlyMap<AutoMovieHumanoidBone, THREE.Vector3>,
): IPoseCoco18Pose {
  const leftShoulder: THREE.Vector3 | undefined = bones.get("leftUpperArm");
  const rightShoulder: THREE.Vector3 | undefined = bones.get("rightUpperArm");
  const neck: THREE.Vector3 | null =
    leftShoulder !== undefined && rightShoulder !== undefined
      ? leftShoulder.clone().add(rightShoulder).multiplyScalar(0.5)
      : null;

  const head: THREE.Vector3 | undefined = bones.get("head");
  const leftEyeBone: THREE.Vector3 | undefined = bones.get("leftEye");
  const rightEyeBone: THREE.Vector3 | undefined = bones.get("rightEye");
  let nose: THREE.Vector3 | null = null;
  let leftEye: THREE.Vector3 | null = null;
  let rightEye: THREE.Vector3 | null = null;
  let leftEar: THREE.Vector3 | null = null;
  let rightEar: THREE.Vector3 | null = null;
  if (head !== undefined) {
    const eyeMid: THREE.Vector3 =
      leftEyeBone !== undefined && rightEyeBone !== undefined
        ? leftEyeBone.clone().add(rightEyeBone).multiplyScalar(0.5)
        : head.clone();
    const anchor: THREE.Vector3 | undefined =
      neck ?? bones.get("spine") ?? bones.get("hips");
    const up: THREE.Vector3 =
      anchor === undefined
        ? new THREE.Vector3(0, 1, 0)
        : head.clone().sub(anchor).normalize();
    if (up.lengthSq() === 0) up.set(0, 1, 0);
    // The eyes sit in front of the head joint, so their offset from it,
    // perpendicular to the torso, is the direction the face looks.
    const gaze: THREE.Vector3 = eyeMid
      .clone()
      .sub(head)
      .addScaledVector(up, -eyeMid.clone().sub(head).dot(up));
    const forward: THREE.Vector3 =
      gaze.lengthSq() === 0 ? new THREE.Vector3(0, 0, 1) : gaze.normalize();
    const side: THREE.Vector3 = new THREE.Vector3()
      .crossVectors(up, forward)
      .normalize();
    const spacing: number =
      leftEyeBone !== undefined && rightEyeBone !== undefined
        ? leftEyeBone.distanceTo(rightEyeBone)
        : Math.max(
            anchor === undefined ? 1 : head.distanceTo(anchor),
            1e-6,
          ) * 0.35;
    if (leftEyeBone !== undefined && rightEyeBone !== undefined) {
      leftEye = leftEyeBone.clone();
      rightEye = rightEyeBone.clone();
    } else {
      leftEye = eyeMid.clone().addScaledVector(side, -spacing / 2);
      rightEye = eyeMid.clone().addScaledVector(side, spacing / 2);
    }
    nose = eyeMid.clone().addScaledVector(forward, spacing * 0.8);
    leftEar = eyeMid
      .clone()
      .addScaledVector(side, -spacing * 1.3)
      .addScaledVector(forward, -spacing * 0.3);
    rightEar = eyeMid
      .clone()
      .addScaledVector(side, spacing * 1.3)
      .addScaledVector(forward, -spacing * 0.3);
  }

  const body: (THREE.Vector3 | null)[] = [
    nose,
    neck,
    rightShoulder?.clone() ?? null,
    bones.get("rightLowerArm")?.clone() ?? null,
    bones.get("rightHand")?.clone() ?? null,
    leftShoulder?.clone() ?? null,
    bones.get("leftLowerArm")?.clone() ?? null,
    bones.get("leftHand")?.clone() ?? null,
    bones.get("rightUpperLeg")?.clone() ?? null,
    bones.get("rightLowerLeg")?.clone() ?? null,
    bones.get("rightFoot")?.clone() ?? null,
    bones.get("leftUpperLeg")?.clone() ?? null,
    bones.get("leftLowerLeg")?.clone() ?? null,
    bones.get("leftFoot")?.clone() ?? null,
    rightEye,
    leftEye,
    rightEar,
    leftEar,
  ];
  return {
    body,
    leftHand: deriveHand(bones, "left"),
    rightHand: deriveHand(bones, "right"),
  };
}

/** Wrist plus five four-keypoint fingers, extending tips past distal bones. */
function deriveHand(
  bones: ReadonlyMap<AutoMovieHumanoidBone, THREE.Vector3>,
  side: "left" | "right",
): (THREE.Vector3 | null)[] | null {
  const wrist: THREE.Vector3 | undefined = bones.get(`${side}Hand`);
  if (wrist === undefined) return null;
  const joints: (THREE.Vector3 | null)[] = [wrist.clone()];
  const fingers: readonly (readonly [
    AutoMovieHumanoidBone,
    AutoMovieHumanoidBone,
    AutoMovieHumanoidBone,
  ])[] = [
    [
      `${side}ThumbMetacarpal`,
      `${side}ThumbProximal`,
      `${side}ThumbDistal`,
    ],
    [
      `${side}IndexProximal`,
      `${side}IndexIntermediate`,
      `${side}IndexDistal`,
    ],
    [
      `${side}MiddleProximal`,
      `${side}MiddleIntermediate`,
      `${side}MiddleDistal`,
    ],
    [
      `${side}RingProximal`,
      `${side}RingIntermediate`,
      `${side}RingDistal`,
    ],
    [
      `${side}LittleProximal`,
      `${side}LittleIntermediate`,
      `${side}LittleDistal`,
    ],
  ];
  for (const [base, middle, distal] of fingers) {
    const a: THREE.Vector3 | undefined = bones.get(base);
    const b: THREE.Vector3 | undefined = bones.get(middle);
    const c: THREE.Vector3 | undefined = bones.get(distal);
    joints.push(a?.clone() ?? null);
    joints.push(b?.clone() ?? null);
    joints.push(c?.clone() ?? null);
    // The tip carries the distal segment one segment further.
    const root: THREE.Vector3 | undefined = c ?? b;
    const toward: THREE.Vector3 | undefined = c !== undefined ? b ?? a : a;
    joints.push(
      root === undefined || toward === undefined
        ? null
        : root.clone().add(root.clone().sub(toward)),
    );
  }
  return joints;
}
