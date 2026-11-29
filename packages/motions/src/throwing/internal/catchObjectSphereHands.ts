import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanArmTarget } from "../../compose/internal/AutoMovieMotionHumanArmTarget";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanArmTrajectoryTerms } from "../../posture/internal/HumanArmTrajectoryTerms";
import { HumanColliders } from "../../posture/internal/HumanColliders";
import { HumanHand } from "../../posture/internal/HumanHand";
import { HumanHandTarget } from "../../posture/internal/HumanHandTarget";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";

/*
 * A constrained wrist can keep the palm point while losing its orientation.
 * Admit the fitted frame before choosing the receiving roll.
 */
export function catchObjectSphereHands(
  input: catchObjectSphereHands.IInput,
): catchObjectSphereHands.ISelection {
  const {
    body,
    standing,
    side,
    outward,
    meet,
    radius,
    forward,
    rolls,
  }: catchObjectSphereHands.IInput = input;
  const support: number | undefined = palmOffset(body, side, radius);
  if (support === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "ball",
      value: input.ball,
      reason: "the palm material has no measured tangent along its normal",
      fix: "use a catcher with an exterior palm surface for this ball",
    });
  const tangent: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    meet,
    AutoMovieEngineVector3.scale(outward, radius + support),
  );
  const members: ReadonlySet<AutoMovieHumanoidBone> =
    catchObjectSphereHands.parts(body, side);
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...standing.joints,
    ...HumanHand.shape(side, "flat"),
  };
  const original: ICandidate | undefined = tryRoll(forward);
  if (original !== undefined) return { make: original.make, support };

  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  let best: ICandidate | undefined;
  for (const roll of rolls) {
    const direction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.fromAxisAngle(
        outward,
        side === "left" ? -roll : roll,
      ),
      up,
    );
    const candidate: ICandidate | undefined = tryRoll(direction);
    if (candidate !== undefined && candidate.facing > (best?.facing ?? 0)) {
      best = candidate;
      if (candidate.facing > 0.999) break;
    }
  }
  if (best === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "ball",
      value: input.ball,
      reason: `the ${side} palm cannot reach the sphere with its fingers outside`,
      fix: "bring the interception closer to the catcher's midline",
    });
  return { make: best.make, support };

  function tryRoll(direction: IAutoMovieVector3): ICandidate | undefined {
    const make: ReturnType<typeof HumanHandTarget.prepare> =
      HumanHandTarget.prepare(body, side, outward, {
        surface: "palm",
        shape: "flat",
        forward: direction,
        bend: "hang",
      });
    const goal: ReturnType<typeof AutoMovieMotionHumanArmTarget.goal> =
      AutoMovieMotionHumanArmTarget.goal(body, side, make(standing, tangent));
    const placed: ReturnType<typeof poseBones> = poseBones(
      body,
      resolveHumanPosture(body, {
        ...standing,
        joints,
        limbs: { ...standing.limbs, [`${side}Arm`]: goal },
      }),
      undefined,
      members,
    );
    const facing: number | undefined = catchObjectSphereHands.inspect(
      body,
      side,
      meet,
      radius,
      placed,
    );
    return facing === undefined ? undefined : { make, facing };
  }
}

export namespace catchObjectSphereHands {
  export interface IInput {
    body: IAutoMovieMotionHumanBody;
    standing: IAutoMovieMotionHumanPosture;
    side: AutoMovieHumanSide;
    ball: string;
    meet: IAutoMovieVector3;
    outward: IAutoMovieVector3;
    radius: number;
    forward: IAutoMovieVector3;
    rolls: readonly number[];
  }

  export interface ISelection {
    make: ReturnType<typeof HumanHandTarget.prepare>;
    support: number;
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
      [...HumanColliders.bones(body)].filter(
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
    if (hand === undefined || !HumanColliders.bones(body).has(socket.bone))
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
  if (!HumanColliders.bones(body).has(socket.bone)) return undefined;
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
  const sample: ReturnType<typeof HumanColliders.reading> =
    HumanColliders.reading(body, bones);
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
  return HumanColliders.distance(body, bones, centre).distance - radius;
}

interface ICandidate {
  make: ReturnType<typeof HumanHandTarget.prepare>;
  facing: number;
}

const CONTACT_PRECISION: number = HumanArmTrajectoryTerms.TOUCH / 1000;
