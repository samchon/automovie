import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { RADIANS } from "../../angle-units/RADIANS";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { SIDES } from "../../reference-frames/SIDES";
import { HUMAN_MOUNT_RIDER_ARM } from "../mount-transfers/HUMAN_MOUNT_RIDER_ARM";
import type { FixedSeatJoints } from "./FixedSeatJoints";
import type { IClavicle } from "./prepareFixedSeatGripPosture-operations/IClavicle";
import type { ITarget } from "./prepareFixedSeatGripPosture-operations/ITarget";
import type { OptionalClavicle } from "./prepareFixedSeatGripPosture-operations/OptionalClavicle";
import type { OptionalWorking } from "./prepareFixedSeatGripPosture-operations/OptionalWorking";
import type { Points } from "./prepareFixedSeatGripPosture-operations/Points";
import { clavicle } from "./prepareFixedSeatGripPosture-operations/clavicle";
import { maximum } from "./prepareFixedSeatGripPosture-operations/maximum";
import { tip } from "./prepareFixedSeatGripPosture-operations/tip";

/**
 * Choose a common bearing station from both wrist spheres on the actual seat,
 * then assist a wrist only when its unassisted shoulder cannot reach.
 * Parameter body: The rig supplying the scapular orientation and the arm lengths.
 * Parameter seated: The original sitting posture and hand joints.
 * Parameter bearing: The actual seat socket of that posture.
 * Parameter seat: The front edge of the working seat in the original world.
 * Parameter degrees: The pelvic swing when the grip is first fully taken.
 * Parameter wrists: The two requested wrist positions at that instant.
 * Returns: One supported shift and the local joint reader, when both arm
 * spheres admit the station.
 */
export function prepareFixedSeatGripPosture(
  body: IAutoMovieMotionHumanBody,
  seated: IAutoMovieMotionHumanPosture,
  bearing: IAutoMovieVector3,
  seat: IAutoMovieRigidTransform,
  degrees: number,
  wrists: Points,
): OptionalWorking {
  if (!wrists.left || !wrists.right) return undefined;
  const clean: IAutoMovieMotionHumanPosture = {
    ...seated,
    limbs: {},
    joints: {
      ...seated.joints,
      leftShoulder: [0, 0, 0],
      rightShoulder: [0, 0, 0],
    },
  };
  const bones: IAutoMovieResolvedBones = preparePoseBones(body, [
    "leftShoulder",
    "rightShoulder",
  ])(prepareResolveHumanPosture(body)(clean).pose);
  const arms: IClavicle[] = [];
  for (const side of SIDES) {
    const arm: OptionalClavicle = clavicle(
      body,
      side,
      bones,
      seated.joints,
      bearing,
    );
    if (arm === undefined) return undefined;
    arms.push(arm);
  }
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    seat.rotation,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  const available: number = Math.max(
    0,
    AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(seat.position, bearing),
      forward,
    ),
  );
  const axis: IAutoMovieVector3 = {
    x: Math.cos(seated.yaw * RADIANS),
    y: 0,
    z: -Math.sin(seated.yaw * RADIANS),
  };
  const turning: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  function targets(angle: number, shift: number, points: Points): ITarget[] {
    const q: IAutoMovieQuaternion = turning(angle),
      pivot: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        bearing,
        AutoMovieEngineVector3.scale(forward, shift),
      );
    return arms.map((arm: IClavicle): ITarget => {
      const parent: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        pivot,
        AutoMovieEngineQuaternion.rotateVector(
          q,
          arm.rel,
        ),
      );
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          q,
          arm.placed.worldRotation,
        ),
        target: IAutoMovieVector3 = points[arm.side]!;
      const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(rotation),
        AutoMovieEngineVector3.subtract(target, parent),
      );
      const a: number = maximum(
          arm.sign * local.x,
          arm.sign * local.y,
          arm.abduct,
        ),
        k: number = local.x * Math.cos(a) + local.y * Math.sin(a);
      const f: number = maximum(
        k * arm.tip.x + local.z * arm.tip.z,
        k * arm.tip.z - local.z * arm.tip.x,
        arm.flex,
      );
      return { arm, parent, rotation, target, local, best: [f, a] };
    });
  }
  let lower: number = 0,
    upper: number = available,
    preferred: number = 0;
  for (const t of targets(degrees, available, wrists)) {
    const best: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      t.parent,
      AutoMovieEngineQuaternion.rotateVector(t.rotation, tip(t.arm, ...t.best)),
    );
    const off: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      t.target,
      AutoMovieEngineVector3.subtract(
        best,
        AutoMovieEngineVector3.scale(forward, available),
      ),
    );
    const along: number = AutoMovieEngineVector3.dot(off, forward),
      across: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          off,
          AutoMovieEngineVector3.scale(forward, along),
        ),
      );
    if (across > t.arm.arm) return undefined;
    const radius: number = Math.sqrt(
      Math.max(0, (t.arm.arm - across) * (t.arm.arm + across)),
    );
    lower = Math.max(lower, along - radius);
    upper = Math.min(upper, along + radius);
    const working: number = t.arm.arm * HUMAN_MOUNT_RIDER_ARM;
    preferred = Math.max(
      preferred,
      along - Math.sqrt(Math.max(0, (working - across) * (working + across))),
    );
  }
  if (lower > upper) return undefined;
  const station: number = Math.max(lower, Math.min(upper, preferred));
  return {
    shift: AutoMovieEngineVector3.scale(forward, station),
    joints: (angle: number, ratio: number, points: Points): FixedSeatJoints => {
      const joints: FixedSeatJoints = {};
      for (const t of targets(angle, station * ratio, points)) {
        const arm: IClavicle = t.arm,
          f: number = arm.start[0],
          a: number = arm.start[1];
        const demand: number =
          (AutoMovieEngineVector3.dot(t.local, t.local) +
            arm.length * arm.length -
            arm.arm * arm.arm) /
          2;
        function score(s: number): number {
          return AutoMovieEngineVector3.dot(
            t.local,
            tip(arm, f + (t.best[0] - f) * s, a + (t.best[1] - a) * s),
          );
        }
        if (score(0) >= demand) continue;
        let high: number = 1;
        if (score(high) > demand) {
          let low: number = 0;
          for (;;) {
            const mid: number = (low + high) / 2;
            if (mid === low || mid === high) break;
            if (score(mid) >= demand) high = mid;
            else low = mid;
          }
        }
        joints[arm.bone] = [
          arm.flexionClinical(
            (f + (t.best[0] - f) * high * ratio) / RADIANS,
          ) ?? 0,
          arm.abductionClinical(
            (a + (t.best[1] - a) * high * ratio) / RADIANS,
          ) ?? 0,
          arm.entry[2],
        ];
      }
      return joints;
    },
  };
}
