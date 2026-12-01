import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanGripBones } from "../../compose/internal/humanGripBones";
import { humanGripChain } from "../../compose/internal/humanGripChain";
import { HUMAN_DIGIT_COUPLING } from "./HUMAN_DIGIT_COUPLING";
import { humanHandEmblem } from "./HumanHandShape";
import { preparePoseBones } from "./preparePoseBones";
import type { IHumanPoseBones } from "./IHumanPoseBones";
import { HumanHandShape } from "./HumanHandShape";
import { HUMAN_PINCH_CONTACT } from "./HUMAN_PINCH_CONTACT";
import type { IHumanPinchSeed } from "./IHumanPinchSeed";
import { poseHumanJoints } from "./poseHumanJoints";

/*
 * The precision pinch: the thumb and index pads opposed along one axis, an
 * item's width apart (pad-to-pad opposition, Napier 1956, J. Bone Joint Surg.
 * 38-B:902; Cutkosky 1989, IEEE Trans. Robot. Autom. 5:269, where the two pads
 * press on parallel faces along their common normal), solved on the neutral
 * wrist so every user turns the result onto its own item.
 *
 * This solves the digits: every free axis of every joint of the thumb (the
 * carpometacarpal's flexion, abduction and the twist that pronates it into
 * opposition, the metacarpophalangeal and the interphalangeal) and of the
 * index (the knuckle's flexion and abduction, the middle and end joints),
 * together, by one damped task-priority descent on the engine's kinematics
 * (`AutoMovieEngineKinematics.fitDigitDescent`). The first task is the pinch:
 * the two pad normals opposed and the index pad's normal along the line
 * between the pads (each misalignment an arc on the distal phalanx), and the
 * pads the width apart along it. The second, bettered only in what the pinch
 * leaves free, keeps the index's end joint following its middle joint
 * (`HUMAN_DIGIT_COUPLING`). The descent starts from the "ok" emblem with the
 * three idle fingers curled away, so the seed is deterministic for its input.
 *
 * `solveHumanPinch` places a box on the seed.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter width: The distance between the pads, metres.
 * Returns: The seed; `met` false where the pads cannot oppose at the width,
 * the digits then the nearest the descent reaches.
 */
export function solveHumanPinchSeed(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  width: number,
): IHumanPinchSeed {
  const joints: IAutoMovieMotionHumanPosture["joints"] = humanHandEmblem(
    side,
    "ok",
  );
  // A working pinch keeps the three idle fingers curled away from the item.
  const closed: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
    side,
    "fist",
  );
  const indexBones: readonly AutoMovieHumanoidBone[] = humanGripBones(
    side,
    "Index",
  );
  const digitBones: readonly AutoMovieHumanoidBone[] = [
    ...humanGripBones(side, "Thumb"),
    ...indexBones,
  ];
  for (const bone of Object.keys(closed) as AutoMovieHumanoidBone[])
    if (!digitBones.includes(bone)) joints[bone] = closed[bone]!;
  const start: IAutoMoviePose = AutoMovieEngineKinematics.clampPose(
    poseHumanJoints(body, joints),
    body.skeleton,
  );
  const others: readonly IAutoMovieJointPose[] = start.joints.filter(
    (joint: IAutoMovieJointPose): boolean => !digitBones.includes(joint.bone),
  );
  const thumbPad: IAutoMovieHumanoidSurfaces.IFrame = pad(body, side, "thumb");
  const indexPad: IAutoMovieHumanoidSurfaces.IFrame = pad(body, side, "index");
  const frames: IHumanPoseBones = preparePoseBones(
    body,
    new Set<AutoMovieHumanoidBone>([
      `${side}Hand`,
      thumbPad.bone,
      indexPad.bone,
    ]),
  );

  // Every free axis of every joint of both digits, in the digits' order.
  const variables: IVariable[] = [];
  for (const bone of digitBones) {
    const record: IAutoMovieBone | undefined = body.skeleton.bones.find(
      (b: IAutoMovieBone): boolean => b.bone === bone,
    );
    const constraint: IAutoMovieJointConstraint | null =
      AutoMovieEngineKinematics.getConstraint(bone, record?.constraint ?? null);
    for (const axis of AXES)
      if (constraint === null || constraint[axis] !== null)
        variables.push({ bone, axis });
  }
  function fitted(x: readonly number[]): IAutoMovieJointPose[] {
    return digitBones.map(
      (bone: AutoMovieHumanoidBone): IAutoMovieJointPose => {
        const joint: IAutoMovieJointPose = {
          bone,
          flexion: null,
          abduction: null,
          twist: null,
        };
        variables.forEach((v: IVariable, i: number): void => {
          if (v.bone === bone) joint[v.axis] = x[i]!;
        });
        return AutoMovieEngineKinematics.clampJointToSkeleton(
          joint,
          body.skeleton,
        );
      },
    );
  }
  function read(list: readonly IAutoMovieJointPose[]): number[] {
    return variables.map(
      (v: IVariable): number =>
        list.find((j: IAutoMovieJointPose): boolean => j.bone === v.bone)?.[
          v.axis
        ] ?? 0,
    );
  }
  function pose(x: readonly number[]): IAutoMoviePose {
    return { ...start, joints: [...others, ...fitted(x)] };
  }
  function pads(bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>): IPads {
    return {
      thumb: place(thumbPad, bones),
      index: place(indexPad, bones),
    };
  }

  // The pinch, metres: the opposition of the normals as an arc on the
  // distal phalanx, the pads' offset square to the index pad's normal, and
  // the distance along it less the width.
  const lever: number = AutoMovieEngineVector3.length(indexPad.point);
  function pinch(x: readonly number[]): number[] {
    const at: IPads = pads(frames(pose(x)));
    const opposed: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      at.thumb.normal,
      at.index.normal,
    );
    const between: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      at.thumb.point,
      at.index.point,
    );
    const along: number = AutoMovieEngineVector3.dot(
      between,
      at.index.normal,
    );
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      between,
      at.index.normal,
      -along,
    );
    return [
      opposed.x * lever,
      opposed.y * lever,
      opposed.z * lever,
      across.x,
      across.y,
      across.z,
      along - width,
    ];
  }
  // The index's end joint following its middle joint, as an arc.
  const middle: number = variables.findIndex(
    (v: IVariable): boolean =>
      v.bone === indexBones[1] && v.axis === "flexion",
  );
  const end: number = variables.findIndex(
    (v: IVariable): boolean =>
      v.bone === indexBones[2] && v.axis === "flexion",
  );
  function coupled(x: readonly number[]): number[] {
    return [
      ((x[end]! - HUMAN_DIGIT_COUPLING * x[middle]!) * Math.PI * lever) /
        180,
    ];
  }
  const solved: number[] = AutoMovieEngineKinematics.fitDigitDescent({
    start: read(start.joints),
    primary: pinch,
    secondary: coupled,
    project: (x: readonly number[]): number[] => read(fitted(x)),
    step: AutoMovieEngineRomTolerance,
    // The pads' motion for one resolution step of every variable: the
    // nearest the pinch can be met.
    tolerance: (
      _x: readonly number[],
      J1: readonly (readonly number[])[],
    ): number =>
      variables.reduce(
        (sum: number, _v: IVariable, i: number): number =>
          sum +
          Math.hypot(
            ...J1.map((row: readonly number[]): number => row[i]!),
          ) *
            AutoMovieEngineRomTolerance,
        0,
      ),
  });

  const result: IAutoMoviePose = pose(solved);
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = frames(result);
  const at: IPads = pads(bones);
  for (const joint of result.joints)
    joints[joint.bone] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  const wrist: IAutoMovieResolvedBone = bones.get(`${side}Hand`)!;
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    wrist.worldRotation,
  );
  const between: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    at.thumb.point,
    at.index.point,
  );
  const radius: number = Math.max(
    humanGripChain(body, side, "Thumb").radii[2],
    humanGripChain(body, side, "Index").radii[2],
  );
  return {
    joints,
    contact: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.lerp(at.thumb.point, at.index.point, 0.5),
        wrist.worldPosition,
      ),
    ),
    axis: AutoMovieEngineQuaternion.rotateVector(inverse, at.index.normal),
    met:
      opposes(at, between, radius) &&
      Math.abs(AutoMovieEngineVector3.length(between) - width) <= HUMAN_PINCH_CONTACT,
  };
}

/* The two pads' world frames. */
interface IPads {
  thumb: IPlace;
  index: IPlace;
}

/* A pad's world point and unit normal. */
interface IPlace {
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3;
}

/* One free axis of one joint of the pinching digits. */
interface IVariable {
  bone: AutoMovieHumanoidBone;
  axis: "flexion" | "abduction" | "twist";
}

/* Whether the pads oppose along the line between them within the tilt at
 * which a face still touches the pad itself (the radius times the tilt's sine
 * within the contact tolerance). */
function opposes(
  at: IPads,
  between: IAutoMovieVector3,
  radius: number,
): boolean {
  const limit: number = Math.cos(Math.asin(HUMAN_PINCH_CONTACT / radius));
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(between);
  return (
    -AutoMovieEngineVector3.dot(at.thumb.normal, at.index.normal) >= limit &&
    AutoMovieEngineVector3.dot(at.index.normal, axis) >= limit &&
    -AutoMovieEngineVector3.dot(at.thumb.normal, axis) >= limit
  );
}

/* A pad region of the hand's surfaces. */
function pad(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  digit: "thumb" | "index",
): IAutoMovieHumanoidSurfaces.IFrame {
  return body.surfaces.regions[
    `${digit}Pad${side === "left" ? "Left" : "Right"}` as AutoMovieHumanoidRegion
  ];
}

/* A pad's world point and unit normal on resolved bones. */
function place(
  frame: IAutoMovieHumanoidSurfaces.IFrame,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
): IPlace {
  const placed: IAutoMovieHumanoidSurfaces.IPlaceResult = AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
    frame,
    bones.get(frame.bone)!,
  );
  return {
    point: placed.point,
    normal: AutoMovieEngineVector3.normalize(placed.normal),
  };
}

/* A joint's three axes, in order. */
const AXES: readonly ["flexion", "abduction", "twist"] = [
  "flexion",
  "abduction",
  "twist",
];
