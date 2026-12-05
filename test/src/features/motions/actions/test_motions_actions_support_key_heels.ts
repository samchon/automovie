import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import {
  prepareStandPosture,
} from "../../../../../packages/motions/src/internal/locomotion/prepareStandPosture";
import {
  prepareSupportKeyHeels,
} from "../../../../../packages/motions/src/internal/body-kinematics/prepareSupportKeyHeels";
import { prepareResolveHumanPosture } from "../../../../../packages/motions/src/internal/body-kinematics/prepareResolveHumanPosture";
import { motionHumanBody } from "../../internal/motionHumanBody";
import { nclose } from "../../internal/nclose";

/**
 * A foot set down anew under a stated stance posture holds that posture's
 * heading, which carries the stance's turn. A planted foot, or a step under a
 * stance without a stated posture, keeps the key before's heading.
 *
 * The defect: a stepped foot's heel target always kept the heel-to-toe offset
 * of the swing key, so a turning aided walk set its feet down unturned (the
 * stock cane walk's feet stayed within 6 degrees of straight ahead while its
 * stations turned the body 16 and 25 degrees).
 *
 * Scenarios:
 *
 * 1. The key before stands turned 40 degrees from the preferred quiet stance. A
 *    left-foot target 0.3 m from its toes is a new placement under a stated
 *    posture, and its heel goal lies off the target by the preferred stance's
 *    heel-to-toe offset.
 * 2. The same new placement without a stated posture keeps the turned key's
 *    offset.
 * 3. A target under the turned key's own left toes is planted. Its heel goal keeps
 *    that key's offset even under a stated posture, and that offset is the
 *    preferred one turned by the same 40 degrees.
 */
export function test_motions_actions_support_key_heels(): void {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const preferred: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    origin,
    0,
  );
  const turned: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    origin,
    40,
  );
  const ahead: IAutoMovieVector3 = offset(body, preferred);
  const kept: IAutoMovieVector3 = offset(body, turned);
  const toes: IAutoMovieVector3 = body.poseResolution.resolveMap(
    prepareResolveHumanPosture(body)(turned).pose,
  )[AutoMovieEngineBoneIndex.leftToes]!.worldPosition;

  const stepped: IAutoMovieVector3 = { x: toes.x + 0.3, y: 0, z: toes.z };
  const landed: IAutoMovieVector3 = goal(
    body,
    turned,
    preferred,
    stepped,
    true,
  );
  TestValidator.predicate(
    "a new placement under a stated posture takes its heading",
    nclose(landed.x - stepped.x, ahead.x) &&
      nclose(landed.z - stepped.z, ahead.z),
  );

  const carried: IAutoMovieVector3 = goal(
    body,
    turned,
    preferred,
    stepped,
    false,
  );
  TestValidator.predicate(
    "a new placement without a stated posture keeps the swing's heading",
    nclose(carried.x - stepped.x, kept.x) &&
      nclose(carried.z - stepped.z, kept.z),
  );

  const planted: IAutoMovieVector3 = { x: toes.x, y: 0, z: toes.z };
  const held: IAutoMovieVector3 = goal(body, turned, preferred, planted, true);
  TestValidator.predicate(
    "a planted foot keeps its own heading, the preferred one turned 40 degrees",
    nclose(held.x - planted.x, kept.x) &&
      nclose(held.z - planted.z, kept.z) &&
      nclose(Math.hypot(kept.x, kept.z), Math.hypot(ahead.x, ahead.z)) &&
      nclose(
        Math.abs(
          Math.atan2(
            ahead.z * kept.x - ahead.x * kept.z,
            ahead.x * kept.x + ahead.z * kept.z,
          ),
        ) *
          (180 / Math.PI),
        40,
      ),
  );
}

/** The left heel target's goal for one floor target and posture statement. */
function goal(
  body: IAutoMovieMotionHumanBody,
  from: IAutoMovieMotionHumanPosture,
  preferred: IAutoMovieMotionHumanPosture,
  target: IAutoMovieVector3,
  stated: boolean,
): IAutoMovieVector3 {
  const contact: IAutoMovieMotionHumanSupport.IContact = {
    part: "leftFoot",
    kind: "bear",
    target: { kind: "point", frame: "world", at: target },
  };
  const heels: IAutoMovieMotionHumanBodyFitTypes.ITarget[] =
    prepareSupportKeyHeels(body, 10)(
      from,
      preferred,
      [{ contact, point: target }],
      stated,
    );
  return heels[0]!.goal;
}

/** A posture's left heel socket relative to its left toes, world metres. */
function offset(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieVector3 {
  const bones = body.poseResolution.resolveMap(
    prepareResolveHumanPosture(body)(posture).pose,
  );
  const socket: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.sockets.heelLeft;
  const heel: IAutoMovieVector3 =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      socket,
    )(bones[AutoMovieEngineBoneIndex[socket.bone]]!);
  const toes: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.leftToes]!.worldPosition;
  return { x: heel.x - toes.x, y: heel.y - toes.y, z: heel.z - toes.z };
}
