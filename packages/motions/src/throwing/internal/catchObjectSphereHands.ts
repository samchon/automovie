import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_TOUCH } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_TOUCH";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";
import { poseBones } from "../../posture/internal/poseBones";
import { humanColliderBones } from "../../posture/internal/HumanColliderPlacement";
import { humanCollidersDistance } from "../../posture/internal/humanCollidersDistance";
import { humanCollidersReading } from "../../posture/internal/HumanColliders";

/*
 * The palms of a two-handed catch that take a sphere flat on its surface: the
 * hand parts they are read by, the palm solid's measured support and half
 * breadth, and the capture's own reading of a palm on the sphere (`inspect`).
 * Where the palms go is the catch's goal family (`catchObject`), which the
 * arm planner admits or refuses; nothing here judges it.
 */
export namespace catchObjectSphereHands {
  /*
   * How far a flat palm's surface stands off a sphere it lies on, metres: the
   * palm solid's own calibrated tangent along its normal (`palmOffset`). None
   * for a palm with no measured tangent.
   * Parameter body: The body.
   * Parameter side: The hand.
   * Parameter radius: The sphere's radius, metres.
   * Returns: The support, metres.
   */
  export function support(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    radius: number,
  ): number | undefined {
    return palmOffset(body, side, radius);
  }

  /*
   * How far a hand held in a shape stands off a sphere its palm faces,
   * metres: the sphere's centre along the palm socket's normal, at its radius
   * plus this support, first meets the hand's solids with the digits posed in
   * that shape (a relaxed thumb stands proud of the palm toward the ball),
   * by forward kinematics of that hand alone, bisected to ten nanometres as
   * `support` is. None for a hand with no solids.
   * Parameter body: The body.
   * Parameter side: The hand.
   * Parameter radius: The sphere's radius, metres.
   * Parameter shape: The hand's shape.
   * Returns: The support, metres.
   */
  export function supportIn(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    radius: number,
    shape: IAutoMovieMotionHumanHand.Shape,
  ): number | undefined {
    const socket: ReturnType<typeof palm> = palm(body, side);
    if (!humanColliderBones(body).has(socket.bone)) return undefined;
    const joints: IAutoMovieJointPose[] = Object.entries(
      HumanHandShape(side, shape),
    ).map(
      ([bone, a]): IAutoMovieJointPose => ({
        bone: bone as AutoMovieHumanoidBone,
        flexion: a![0],
        abduction: a![1],
        twist: a![2],
      }),
    );
    const posed: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
      body,
      { skeleton: body.skeleton.id, root: null, joints },
    );
    const hand: IAutoMovieResolvedBone | undefined = posed.get(socket.bone);
    if (hand === undefined) return undefined;
    const held: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      new Map(
        [...posed].filter(([name]: [AutoMovieHumanoidBone, unknown]): boolean =>
          part(name, side),
        ),
      );
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      hand.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(hand.worldRotation, socket.point),
    );
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(hand.worldRotation, socket.normal),
    );
    function signed(offset: number): number {
      return gap(
        body,
        held,
        AutoMovieEngineVector3.add(
          point,
          AutoMovieEngineVector3.scale(normal, radius + offset),
        ),
        radius,
      );
    }
    // Within, the sphere holds the palm's point; past a hand's length off it,
    // no part of the hand reaches it.
    let inside: number = -radius;
    let outside: number = body.measure.hand;
    if (signed(inside) >= 0 || signed(outside) < 0) return undefined;
    while (outside - inside > 1e-8) {
      const middle: number = (inside + outside) / 2;
      if (middle === inside || middle === outside) break;
      if (signed(middle) < 0) inside = middle;
      else outside = middle;
    }
    return outside;
  }

  export function part(
    name: AutoMovieHumanoidBone,
    side: AutoMovieHumanSide,
  ): boolean {
    return (
      name.startsWith(side) &&
      (name === `${side}Hand` || /Thumb|Index|Middle|Ring|Little/.test(name))
    );
  }

  export function parts(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): ReadonlySet<AutoMovieHumanoidBone> {
    return new Set(
      [...humanColliderBones(body)].filter(
        (name: AutoMovieHumanoidBone): boolean => part(name, side),
      ),
    );
  }

  /*
   * Both conditions matter. A facing socket can miss the ball, and an
   * embedded hand can pass an unsigned distance test.
   */
  export function inspect(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    centre: IAutoMovieVector3,
    radius: number,
    bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  ): number | undefined {
    const socket: ReturnType<typeof palm> = palm(body, side);
    const hand: IAutoMovieResolvedBone | undefined = bones.get(socket.bone);
    if (hand === undefined || !humanColliderBones(body).has(socket.bone))
      return undefined;
    const pad: ReturnType<
      typeof AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace
    > = AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
      socket,
      hand,
    );
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      centre,
      pad.point,
    );
    const length: number = AutoMovieEngineVector3.length(toward);
    if (length === 0) return undefined;
    const facing: number =
      AutoMovieEngineVector3.dot(toward, pad.normal) / length;
    const palmGap: number = gap(
      body,
      new Map([[socket.bone, hand]]),
      centre,
      radius,
    );
    if (
      facing <= 0 ||
      Math.abs(palmGap) > CONTACT_PRECISION ||
      gap(body, bones, centre, radius) < -CONTACT_PRECISION
    )
      return undefined;
    return facing;
  }
}

/*
 * Calibrate the point from the actual local palm solid. A transformed palm
 * with the chosen orientation keeps the same signed clearance.
 */
function palmOffset(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  radius: number,
): number | undefined {
  const socket: ReturnType<typeof palm> = palm(body, side);
  if (!humanColliderBones(body).has(socket.bone)) return undefined;
  const identity: ReturnType<typeof AutoMovieEngineQuaternion.identity> =
    AutoMovieEngineQuaternion.identity();
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    new Map([
      [
        socket.bone,
        {
          bone: socket.bone,
          localRotation: identity,
          worldPosition: zero,
          worldRotation: identity,
        },
      ],
    ]);
  const sample: ReturnType<typeof humanCollidersReading> =
    humanCollidersReading(body, bones);
  let inside: number = -radius;
  let outside: number = radius;
  if (signed(inside) >= 0 || signed(outside) < 0) return undefined;
  while (outside - inside > 1e-8) {
    const middle: number = (inside + outside) / 2;
    if (middle === inside || middle === outside) break;
    if (signed(middle) < 0) inside = middle;
    else outside = middle;
  }
  return outside;

  function signed(offset: number): number {
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      socket.point,
      AutoMovieEngineVector3.scale(socket.normal, radius + offset),
    );
    return sample.segment(point, point).distance - radius;
  }
}

function palm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanBody["surfaces"]["sockets"]["palmLeft"] {
  return body.surfaces.sockets[side === "left" ? "palmLeft" : "palmRight"];
}

function gap(
  body: IAutoMovieMotionHumanBody,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  centre: IAutoMovieVector3,
  radius: number,
): number {
  return humanCollidersDistance(body, bones, centre).distance - radius;
}


const CONTACT_PRECISION: number = HUMAN_ARM_TRAJECTORY_TOUCH / 1000;
