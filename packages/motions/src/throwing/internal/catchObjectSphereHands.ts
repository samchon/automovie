import { listResolvedBones } from "../../posture/internal/listResolvedBones";
import {
  AutoMovieEngineBoneIndex,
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
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_TOUCH } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_TOUCH";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { humanColliderBones } from "../../posture/internal/humanColliderBones";
import { humanCollidersDistance } from "../../posture/internal/humanCollidersDistance";
import { prepareHumanCollidersReading } from "../../posture/internal/HumanColliders";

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
   * Returns: The reader of the support, metres, from the sphere's radius,
   * metres.
   */
  export function prepareSupport(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (radius: number) => number | undefined {
    const socket: ReturnType<typeof palm> = palm(body, side);
    if (!collides(body, socket)) return (): undefined => undefined;
    const identity: ReturnType<typeof AutoMovieEngineQuaternion.identity> =
      AutoMovieEngineQuaternion.identity();
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    // A transformed palm with the chosen orientation keeps the same signed
    // clearance, so the point is calibrated from the actual local palm solid.
    const { segment } = prepareHumanCollidersReading(body)(
      listResolvedBones([
        {
          bone: socket.bone,
          localRotation: identity,
          worldPosition: zero,
          worldRotation: identity,
        },
      ]),
    );
    return (radius: number): number | undefined =>
      bisected(
        (offset: number): number => {
          const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            socket.point,
            AutoMovieEngineVector3.scale(socket.normal, radius + offset),
          );
          return segment(point, point).distance - radius;
        },
        -radius,
        radius,
      );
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
   * Parameter shape: The hand's shape.
   * Returns: The reader of the support, metres, from the sphere's radius,
   * metres.
   */
  export function prepareSupportIn(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    shape: IAutoMovieMotionHumanHand.Shape,
  ): (radius: number) => number | undefined {
    const socket: ReturnType<typeof palm> = palm(body, side);
    if (!collides(body, socket)) return (): undefined => undefined;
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
    const posed: IAutoMovieResolvedBones = preparePoseBones(body)({
      skeleton: body.skeleton.id,
      root: null,
      joints,
    });
    const hand: IAutoMovieResolvedBone | undefined =
      posed[AutoMovieEngineBoneIndex[socket.bone]];
    if (hand === undefined) return (): undefined => undefined;
    const held: IAutoMovieResolvedBones = posed.map(
      (
        bone: IAutoMovieResolvedBone | undefined,
      ): IAutoMovieResolvedBone | undefined =>
        bone !== undefined && part(bone.bone, side) ? bone : undefined,
    );
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      hand.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(hand.worldRotation, socket.point),
    );
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(hand.worldRotation, socket.normal),
    );
    const gap = prepareGap(body);
    const reach: number = body.measure.hand;
    // Within, the sphere holds the palm's point; past a hand's length off it,
    // no part of the hand reaches it.
    return (radius: number): number | undefined =>
      bisected(
        (offset: number): number =>
          gap(
            held,
            AutoMovieEngineVector3.add(
              point,
              AutoMovieEngineVector3.scale(normal, radius + offset),
            ),
            radius,
          ),
        -radius,
        reach,
      );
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
  ): readonly AutoMovieHumanoidBone[] {
    return [...humanColliderBones(body)].filter(
      (name: AutoMovieHumanoidBone): boolean => part(name, side),
    );
  }

  /*
   * Both conditions matter. A facing socket can miss the ball, and an
   * embedded hand can pass an unsigned distance test.
   */
  export function prepareInspect(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (
    centre: IAutoMovieVector3,
    radius: number,
    bones: IAutoMovieResolvedBones,
  ) => number | undefined {
    const socket: ReturnType<typeof palm> = palm(body, side);
    if (!collides(body, socket)) return (): undefined => undefined;
    const index: number = AutoMovieEngineBoneIndex[socket.bone];
    const place =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
        socket,
      );
    const gap = prepareGap(body);
    return (
      centre: IAutoMovieVector3,
      radius: number,
      bones: IAutoMovieResolvedBones,
    ): number | undefined => {
      const hand: IAutoMovieResolvedBone | undefined = bones[index];
      if (hand === undefined) return undefined;
      const pad: ReturnType<typeof place> = place(hand);
      const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        centre,
        pad.point,
      );
      const length: number = AutoMovieEngineVector3.length(toward);
      if (length === 0) return undefined;
      const facing: number =
        AutoMovieEngineVector3.dot(toward, pad.normal) / length;
      const palmGap: number = gap(listResolvedBones([hand]), centre, radius);
      if (
        facing <= 0 ||
        Math.abs(palmGap) > CONTACT_PRECISION ||
        gap(bones, centre, radius) < -CONTACT_PRECISION
      )
        return undefined;
      return facing;
    };
  }
}

/*
 * The least offset that clears, bisected between one that does not and one
 * that does; none where the two do not stand so.
 */
function bisected(
  signed: (offset: number) => number,
  within: number,
  beyond: number,
): number | undefined {
  let inside: number = within;
  let outside: number = beyond;
  if (signed(inside) >= 0 || signed(outside) < 0) return undefined;
  while (outside - inside > 1e-8) {
    const middle: number = (inside + outside) / 2;
    if (middle === inside || middle === outside) break;
    if (signed(middle) < 0) inside = middle;
    else outside = middle;
  }
  return outside;
}

/*
 * Whether the palm's bone carries a collider.
 */
function collides(
  body: IAutoMovieMotionHumanBody,
  socket: ReturnType<typeof palm>,
): boolean {
  return humanColliderBones(body).some(
    (bone: AutoMovieHumanoidBone): boolean => bone === socket.bone,
  );
}

function palm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanBody["surfaces"]["sockets"]["palmLeft"] {
  return body.surfaces.sockets[side === "left" ? "palmLeft" : "palmRight"];
}

function prepareGap(
  body: IAutoMovieMotionHumanBody,
): (
  bones: IAutoMovieResolvedBones,
  centre: IAutoMovieVector3,
  radius: number,
) => number {
  return (
    bones: IAutoMovieResolvedBones,
    centre: IAutoMovieVector3,
    radius: number,
  ): number => humanCollidersDistance(body, bones, centre).distance - radius;
}

const CONTACT_PRECISION: number = HUMAN_ARM_TRAJECTORY_TOUCH / 1000;
