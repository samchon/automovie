import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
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
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHandPinchBox,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanGripBones } from "../../compose/internal/humanGripBones";
import { humanGripChain } from "../../compose/internal/humanGripChain";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanArmTrajectoryTerms } from "./HumanArmTrajectoryTerms";
import { HUMAN_DIGIT_COUPLING } from "./HUMAN_DIGIT_COUPLING";
import { humanHandEmblem } from "./HumanHandShape";
import { poseBones } from "./poseBones";
import { preparePoseBones } from "./preparePoseBones";
import type { IHumanPoseBones } from "./IHumanPoseBones";
import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";
import { prepareHumanCollidersPlaced } from "./HumanColliderPlacement";
import { HumanHandShape } from "./HumanHandShape";
import { alignHumanHandSurface } from "./alignHumanHandSurface";

/*
 * The precision pinch: the thumb and index pads opposed along one axis, an
 * item's width apart (pad-to-pad opposition, Napier 1956, J. Bone Joint Surg.
 * 38-B:902; Cutkosky 1989, IEEE Trans. Robot. Autom. 5:269, where the two pads
 * press on parallel faces along their common normal), solved on the neutral
 * wrist so every user turns the result onto its own item.
 *
 * `seed` solves the digits: every free axis of every joint of the thumb (the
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
 * `pinch` places a box on the seed: its pinched x faces on the two planes
 * square to the axis through the pads, centred on the pads, turned about the
 * axis so its support face looks away from the hand's bulk, and, on a
 * support, lowered within the pinch by the least that lifts every hand
 * collider `CONTACT` above the face the box rests on (closed form from the
 * hand's lowest collider point along that face's normal).
 */
export namespace HumanPinch {
  /* How far a pad may lie off its face, metres: the arm solver's tolerance. */
  export const CONTACT: number = HumanArmTrajectoryTerms.TOLERANCE / 1000;

  /* A solved seed, wrist-relative. */
  export interface ISeed {
    /* Clinical joint degrees for the complete hand. */
    joints: IAutoMovieMotionHumanPosture["joints"];
    /* The pads' midpoint relative to the neutral wrist, metres. */
    contact: IAutoMovieVector3;
    /* The opposition axis, from the index pad to the thumb pad: the index pad's normal. */
    axis: IAutoMovieVector3;
    /* Whether the pads oppose within the contact tolerance at the width. */
    met: boolean;
  }

  /*
   * The pad-opposition seed for a width (see the namespace).
   * Parameter body: The body.
   * Parameter side: The hand.
   * Parameter width: The distance between the pads, metres.
   * Returns: The seed; `met` false where the pads cannot oppose at the width,
   * the digits then the nearest the descent reaches.
   */
  export function seed(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    width: number,
  ): ISeed {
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
      posed(body, joints),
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
    function pads(bones: ReturnType<typeof frames>): IPads {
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
    const bones: ReturnType<typeof frames> = frames(result);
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
        Math.abs(AutoMovieEngineVector3.length(between) - width) <= CONTACT,
    };
  }

  /*
   * A pinch of two faces a width apart, or of a box by its x faces (see the
   * namespace).
   * Parameter body: The body.
   * Parameter props: The hand and what is pinched.
   * Returns: The digit angles, the pads' midpoint and axis, and a box's frame,
   * all relative to the wrist.
   * Throws: `affordance` (axis `item`) where the pads cannot oppose at the
   * width; `parameter` (axis `support`) for a support face not square to the
   * pinched faces; `affordance` (axis `support`) where the hand cannot clear
   * the support with the pads still on the faces.
   */
  export function pinch(
    body: IAutoMovieMotionHumanBody,
    props: IAutoMovieMotionHumanHand.IPinch,
  ): IAutoMovieMotionHumanHand.IPinched {
    const width: number =
      props.item.type === "box"
        ? 2 * props.item.box.halfExtents.x
        : props.item.width;
    const solved: ISeed = seed(body, props.side, width);
    if (!solved.met)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "item",
        value: width,
        reason: `the ${props.side} thumb and index pads cannot face each other ${(width * 1000).toFixed(1)} mm apart within their joints' ranges`,
        fix: "pinch a narrower pair of faces, or take the item in a grip of the palm",
      });
    if (props.item.type === "width")
      return {
        joints: solved.joints,
        contact: solved.contact,
        axis: solved.axis,
      };
    const box: IAutoMovieMotionHumanHandPinchBox = props.item;

    // On the neutral wrist, so the result is wrist-relative.
    const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      poseBones(body, posed(body, solved.joints));
    const wrist: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
      bones.get(`${props.side}Hand`)!,
    );
    const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      wrist.rotation,
      solved.axis,
    );
    const middle: IAutoMovieVector3 = AutoMovieEngineRigidTransform.compose(wrist, {
      position: solved.contact,
      rotation: AutoMovieEngineQuaternion.identity(),
    }).position;

    const up: IAutoMovieVector3 = box.support?.normal ?? Y;
    if (Math.abs(AutoMovieEngineVector3.dot(up, X)) > PARALLEL)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "support",
        value: AutoMovieEngineVector3.dot(up, X),
        reason: "the face the box rests on is not square to the two x faces the pads pinch",
        fix: "rest the box on a face square to the pinched x faces",
      });

    // The box's face away from the hand's bulk: the direction square to the
    // axis along which the whole hand stands farthest above the pads' line,
    // its lowest collider point read by each placed shape's span. Scanned
    // every `SCAN` degrees about the axis, then located by Brent's method
    // (`bracketedMinimum`) to the engine's angular resolution. The support's
    // outward normal (the box's +Y in the air) is turned onto it, so the hand
    // stays on the free side of what the box rests on.
    const hand: ReadonlySet<AutoMovieHumanoidBone> = new Set([
      `${props.side}Hand` as AutoMovieHumanoidBone,
      ...DIGITS.flatMap(
        (digit: IAutoMovieMotionHumanGrip.Digit): AutoMovieHumanoidBone[] =>
          humanGripBones(props.side, digit),
      ),
    ]);
    const placed: readonly IHumanColliderPlacementPlaced[] =
      prepareHumanCollidersPlaced(body, hand)(bones);
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      wrist.position,
      middle,
    );
    const u: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.addScaled(
        toward,
        axis,
        -AutoMovieEngineVector3.dot(toward, axis),
      ),
    );
    const v: IAutoMovieVector3 = AutoMovieEngineVector3.cross(axis, u);
    function direction(degrees: number): IAutoMovieVector3 {
      const radians: number = (degrees * Math.PI) / 180;
      return AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(u, Math.cos(radians)),
        AutoMovieEngineVector3.scale(v, Math.sin(radians)),
      );
    }
    function lowest(along: IAutoMovieVector3): number {
      let least: number = Infinity;
      for (const part of placed)
        for (const solid of part.shapes)
          least = Math.min(
            least,
            AutoMovieEnginePhysics.physicalShapeSpan(part.pose, solid, along)[0],
          );
      return least - AutoMovieEngineVector3.dot(middle, along);
    }
    let best: number = 0;
    for (let degrees: number = SCAN; degrees < 360; degrees += SCAN)
      if (lowest(direction(degrees)) > lowest(direction(best))) best = degrees;
    const turn: number = AutoMovieEngineMath.bracketedMinimum(
      (degrees: number): number => -lowest(direction(degrees)),
      best - SCAN,
      best + SCAN,
      AutoMovieEngineRomTolerance,
    ).at;
    const across: IAutoMovieVector3 = direction(turn);
    const rotation: IAutoMovieQuaternion = alignHumanHandSurface(
      { normal: X, forward: up },
      { normal: axis, forward: across },
    );

    // The least lowering of the box within the pinch that lifts every hand
    // collider `CONTACT` above the face it rests on: the plane moves with the
    // box, so the gap grows one for one.
    let lowered: number = 0;
    if (box.support !== undefined) {
      const plane: number = AutoMovieEngineVector3.dot(
        AutoMovieEngineQuaternion.rotateVector(rotation, box.support.point),
        across,
      );
      lowered = Math.max(0, CONTACT - (lowest(across) - plane));
      const room: number = extent(box.box, up);
      if (lowered > room)
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "support",
          value: lowered,
          feasible: { kind: "range", minimum: 0, maximum: room, unit: "m" },
          reason: `the ${props.side} hand clears the face the box rests on only with the pads ${(lowered * 1000).toFixed(1)} mm up a face ${(room * 1000).toFixed(1)} mm high`,
          fix: "pinch a taller item, or lift the item by another grip first",
        });
    }
    const shape: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.addScaled(middle, across, -lowered),
      rotation,
    };
    return {
      joints: solved.joints,
      contact: solved.contact,
      axis: solved.axis,
      item: AutoMovieEngineRigidTransform.relative(
        wrist,
        AutoMovieEngineRigidTransform.parent(shape, box.box.transform),
      ),
    };
  }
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
  const limit: number = Math.cos(Math.asin(HumanPinch.CONTACT / radius));
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(between);
  return (
    -AutoMovieEngineVector3.dot(at.thumb.normal, at.index.normal) >= limit &&
    AutoMovieEngineVector3.dot(at.index.normal, axis) >= limit &&
    -AutoMovieEngineVector3.dot(at.thumb.normal, axis) >= limit
  );
}

function pad(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  digit: "thumb" | "index",
): IAutoMovieHumanoidSurfaces.IFrame {
  return body.surfaces.regions[
    `${digit}Pad${side === "left" ? "Left" : "Right"}` as AutoMovieHumanoidRegion
  ];
}

function place(
  frame: IAutoMovieHumanoidSurfaces.IFrame,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
): IPlace {
  const placed: ReturnType<
    typeof AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace
  > = AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
    frame,
    bones.get(frame.bone)!,
  );
  return {
    point: placed.point,
    normal: AutoMovieEngineVector3.normalize(placed.normal),
  };
}

function posed(
  body: IAutoMovieMotionHumanBody,
  joints: IAutoMovieMotionHumanPosture["joints"],
): IAutoMoviePose {
  return {
    skeleton: body.skeleton.id,
    root: null,
    joints: (Object.keys(joints) as AutoMovieHumanoidBone[]).map(
      (bone: AutoMovieHumanoidBone): IAutoMovieJointPose => {
        const [flexion, abduction, twist] = joints[bone]!;
        return { bone, flexion, abduction, twist };
      },
    ),
  };
}

/* The box's half extent along a direction of its own frame. */
function extent(
  box: IAutoMoviePhysicalShapeBox,
  direction: IAutoMovieVector3,
): number {
  return (
    Math.abs(box.halfExtents.x * direction.x) +
    Math.abs(box.halfExtents.y * direction.y) +
    Math.abs(box.halfExtents.z * direction.z)
  );
}

const AXES: readonly ["flexion", "abduction", "twist"] = [
  "flexion",
  "abduction",
  "twist",
];
const DIGITS: readonly IAutoMovieMotionHumanGrip.Digit[] = [
  "Thumb",
  "Index",
  "Middle",
  "Ring",
  "Little",
];
const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
/* The step of the scan about the axis for the hand's clearest side, degrees. */
const SCAN: number = 10;
/* How far from square to the pinched axis a support normal may lie. */
const PARALLEL: number = 1e-6;
