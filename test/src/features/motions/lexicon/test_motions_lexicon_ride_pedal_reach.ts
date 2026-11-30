import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanRide,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { stand } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { HumanMountRider } from "../../../../../packages/motions/src/lexicon/internal/HumanMountRider";
import { ankleRidePedalFoot } from "../../../../../packages/motions/src/lexicon/internal/ankleRidePedalFoot";
import { placeRideFeet } from "../../../../../packages/motions/src/lexicon/internal/placeRideFeet";
import { HumanFoot } from "../../../../../packages/motions/src/posture/internal/HumanFoot";
import { hipJoints } from "../../../../../packages/motions/src/posture/internal/hipJoints";
import { humanPostureHeading } from "../../../../../packages/motions/src/posture/internal/humanPostureHeading";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A pedalling foot points down about its ball in closed form, and a ride whose
 * pedal passes beyond the leg, or whose foot enters off its pedal, is refused,
 * never stretched or kept off.
 *
 * An average man stands at the origin facing +Z; his right hip is the pivot,
 * and the right foot's goal is level with its ball under the hip. Its leg is
 * the thigh and shank laid straight, `L`; the bent reach keeps the knee at
 * `HumanMountRider.KNEE`, `L cos(KNEE / 2)`.
 *
 * Scenarios:
 *
 * 1. A ball whose level ankle lies within the bent reach keeps the goal as it is.
 * 2. A ball whose level ankle lies just beyond the bent reach turns toes-down by
 *    the least angle that brings the ankle to the bent reach: the ball stays,
 *    the ankle lies at the bent reach, and a dense scan of the turn finds no
 *    smaller angle within it (to 0.01 deg).
 * 3. A ball beyond even the fully pointed foot turns the whole `ANKLING` and
 *    reports the straight leg's shortfall, its distance less `L`.
 * 4. A crank carries the ball 0.17 m about a centre placed so that bottom dead
 *    centre leaves the ankle 20 mm beyond the leg at 0.53 s, between the ride's
 *    1/24 s grid points: `placeRideFeet.reach` refuses it as `reach` on `feet`,
 *    its value the ankle's distance there (to 0.1 mm) and its reason the second
 *    and the shortfall.
 * 5. The same crank raised 40 mm is admitted.
 * 6. A ride entered with the right ball 11 mm off its pedal is refused as `reach`
 *    on `feet`, its value the gap, since the ride would keep the foot there.
 * 7. A ball 4 mm off, within the bearing tolerance, rests on its pedal.
 */
export async function test_motions_lexicon_ride_pedal_reach(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const side: AutoMovieHumanSide = "right";
  const posture: IAutoMovieMotionHumanPosture = stand.posture(
    body,
    { x: 0, y: 0, z: 0 },
    0,
  );
  const level: IAutoMovieQuaternion = humanPostureHeading(posture);
  const hip: IAutoMovieVector3 = hipJoints(
    body,
    posture.root,
    level,
    posture.joints.hips,
  )[side];
  const length: number = body.measure.thigh + body.measure.shank;
  const bent: number =
    length * Math.cos((HumanMountRider.KNEE * Math.PI) / 360);
  const contact: IAutoMovieVector3 = HumanFoot.offset(body, side, "ball");
  const toBall: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    level,
    contact,
  );

  // A level foot goal with its ball at a point, and one with its ankle there.
  function goal(ball: IAutoMovieVector3): IAutoMovieHumanLimbGoal {
    return {
      point: AutoMovieEngineVector3.subtract(ball, toBall),
      rotation: level,
      contact,
      bend: AutoMovieEngineVector3.add(hip, { x: 0, y: 0, z: 0.4 }),
    };
  }
  function ankle(depth: number): IAutoMovieHumanLimbGoal {
    return goal(
      AutoMovieEngineVector3.add(
        { x: hip.x, y: hip.y - depth, z: hip.z },
        toBall,
      ),
    );
  }
  function ball(depth: number, ahead: number): IAutoMovieVector3 {
    return { x: hip.x, y: hip.y - depth, z: hip.z + ahead };
  }
  function turn(g: IAutoMovieHumanLimbGoal): ankleRidePedalFoot.ITurn {
    return ankleRidePedalFoot.turn(
      body,
      side,
      g,
      hip,
      level,
      HumanMountRider.KNEE,
      HumanMountRider.ANKLING,
    );
  }
  function ankleAt(g: IAutoMovieHumanLimbGoal, degrees: number): number {
    const across: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      level,
      { x: 1, y: 0, z: 0 },
    );
    const turned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.fromAxisAngle(across, degrees),
      level,
    );
    const b: IAutoMovieVector3 = AutoMovieEngineVector3.add(g.point, toBall);
    return AutoMovieEngineVector3.distance(
      AutoMovieEngineVector3.subtract(
        b,
        AutoMovieEngineQuaternion.rotateVector(turned, contact),
      ),
      hip,
    );
  }

  // 1. Within the bent reach.
  const near: IAutoMovieHumanLimbGoal = ankle(bent - 0.02);
  TestValidator.predicate(
    "a goal within the bent reach is kept",
    turn(near).degrees === 0 &&
      ankleRidePedalFoot(
        body,
        side,
        near,
        hip,
        level,
        HumanMountRider.KNEE,
        HumanMountRider.ANKLING,
      ) === near,
  );

  // 2. Just beyond the bent reach.
  const beyond: IAutoMovieHumanLimbGoal = ankle(bent + 0.01);
  const turned: ankleRidePedalFoot.ITurn = turn(beyond);
  let scanned: number | undefined;
  for (let i: number = 1; i <= 35 * 100; ++i) {
    const degrees: number = (Math.sign(turned.degrees) * i) / 100;
    if (ankleAt(beyond, degrees) <= bent) {
      scanned = degrees;
      break;
    }
  }
  TestValidator.predicate(
    "the least toes-down turn brings the ankle to the bent reach about the ball",
    turned.degrees !== 0 &&
      Math.abs(turned.degrees) < HumanMountRider.ANKLING &&
      scanned !== undefined &&
      Math.abs(scanned - turned.degrees) <= 0.01 + 1e-9 &&
      nclose(turned.distance, bent, 1e-9) &&
      nclose(
        AutoMovieEngineVector3.distance(turned.placement.point, hip),
        bent,
        1e-9,
      ) &&
      vclose(
        AutoMovieEngineVector3.add(
          turned.placement.point,
          AutoMovieEngineQuaternion.rotateVector(
            turned.placement.rotation,
            contact,
          ),
        ),
        AutoMovieEngineVector3.add(beyond.point, toBall),
        1e-12,
      ) &&
      turned.shortfall === 0,
  );

  // 3. Beyond the fully pointed foot.
  const far: IAutoMovieHumanLimbGoal = ankle(length + 0.1);
  const pointed: ankleRidePedalFoot.ITurn = turn(far);
  TestValidator.predicate(
    "a foot that cannot reach turns the whole ankling and reports the shortfall",
    nclose(Math.abs(pointed.degrees), HumanMountRider.ANKLING, 1e-12) &&
      nclose(pointed.distance, ankleAt(far, pointed.degrees), 1e-9) &&
      nclose(pointed.shortfall, pointed.distance - length, 1e-12) &&
      pointed.shortfall > 0,
  );

  // 4-5. A crank carrying the ball through bottom dead centre at 0.53 s.
  const duration: number = 1;
  const bottom: number = 0.53;
  const radius: number = 0.17;
  const omega: number = 2 * Math.PI * 0.7;
  function crank(raise: number): ICrank {
    // The bottom dead centre depth whose pointed foot falls 20 mm short.
    const reachDepth: number = depthFor(length + 0.02);
    const centre: IAutoMovieVector3 = ball(reachDepth - radius - raise, 0);
    function at(t: number): IAutoMovieVector3 {
      const phase: number = omega * (t - bottom);
      return {
        x: centre.x,
        y: centre.y - radius * Math.cos(phase),
        z: centre.z + radius * Math.sin(phase),
      };
    }
    const pedal: placeRideFeet.IRidePedal = {
      side,
      id: "rightPedal",
      began: at(0),
    };
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams> =
      motionActionContext(body, { on: "bicycle", duration });
    function model(t: number): ankleRidePedalFoot.ITurn {
      return turn(goal(at(t)));
    }
    return {
      model,
      run(): undefined {
        placeRideFeet.reach({
          context,
          pedals: [pedal],
          turns: (t: number): ankleRidePedalFoot.ITurn[] => [model(t)],
          posture: (t: number): IAutoMovieMotionHumanPosture => ({
            ...posture,
            limbs: {
              ...posture.limbs,
              rightLeg: { ...goal(at(t)), ...model(t).placement },
            },
          }),
        });
        return undefined;
      },
    };
  }
  // The ball depth below the hip at which the fully pointed foot's ankle lies
  // `target` from the hip.
  function depthFor(target: number): number {
    let low: number = 0.5;
    let high: number = 1.2;
    for (let i: number = 0; i < 80; ++i) {
      const middle: number = (low + high) / 2;
      const d: number = turn(goal(ball(middle, 0))).distance;
      if (d < target) low = middle;
      else high = middle;
    }
    return (low + high) / 2;
  }
  const short: ICrank = crank(0);
  // The farthest the pointed ankle goes, by a dense scan of the ride.
  let peak: { at: number; distance: number } = { at: 0, distance: 0 };
  for (let i: number = 0; i <= 100_000; ++i) {
    const t: number = (duration * i) / 100_000;
    const distance: number = short.model(t).distance;
    if (distance > peak.distance) peak = { at: t, distance };
  }
  let refusal: AutoMovieMotionHumanRefusal | undefined;
  try {
    short.run();
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal) refusal = error;
    else throw error;
  }
  const stated: RegExpExecArray | null =
    refusal === undefined
      ? null
      : /rightPedal at ([\d.]+) s .* ([\d.]+) mm short/.exec(refusal.reason);
  TestValidator.predicate(
    "a pedal beyond the leg near bottom dead centre is refused with its shortfall",
    refusal !== undefined &&
      refusal.kind === "reach" &&
      refusal.axis === "feet" &&
      typeof refusal.value === "number" &&
      Math.abs(peak.at - bottom) < 0.1 &&
      Math.abs(refusal.value - peak.distance) <= 1e-6 &&
      stated !== null &&
      Math.abs(Number(stated[1]) - peak.at) <= 0.005 + 1e-9 &&
      Math.abs(Number(stated[2]) - 1000 * (peak.distance - length)) <= 0.05 &&
      peak.distance - length > 0.015,
  );
  TestValidator.predicate(
    "the same crank raised 40 mm is admitted",
    crank(0.04).run() === undefined,
  );

  // 6-7. A ride entered with the ball off its pedal.
  const entered: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams> =
    motionActionContext(body, {
      on: "bicycle",
      duration,
      feet: { right: "rightPedal" },
    });
  const socket: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.sockets.ballRight;
  const footBone: IAutoMovieResolvedBone = poseBones(
    body,
    entered.entry.pose,
  ).get(socket.bone)!;
  const shown: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    footBone.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(
      footBone.worldRotation,
      socket.point,
    ),
  );
  function rests(offset: number): unknown {
    const point: IAutoMovieVector3 = { ...shown, z: shown.z + offset };
    const support: IAutoMovieMotionHumanPropReader = {
      prop: {
        subject: "bicycle",
        points: { rightPedal: { point, normal: { x: 0, y: 1, z: 0 } } },
        point: () => ({ point, normal: { x: 0, y: 1, z: 0 } }),
      },
    } as unknown as IAutoMovieMotionHumanPropReader;
    try {
      return placeRideFeet.supports(entered, support).pedals;
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) return error;
      throw error;
    }
  }
  const off: unknown = rests(0.011);
  TestValidator.predicate(
    "a ball 11 mm off its pedal when the ride begins is refused with the gap",
    off instanceof AutoMovieMotionHumanRefusal &&
      off.kind === "reach" &&
      off.axis === "feet" &&
      typeof off.value === "number" &&
      nclose(off.value, 0.011, 1e-9) &&
      off.reason.includes("11.0 mm off rightPedal"),
  );
  const on: unknown = rests(0.004);
  TestValidator.predicate(
    "a ball 4 mm off its pedal rests on it",
    Array.isArray(on) &&
      on.length === 1 &&
      (on[0] as placeRideFeet.IRidePedal).id === "rightPedal",
  );
}

/** A crank carrying the right ball, its cheap turn and its ride's admission. */
interface ICrank {
  /** The right foot's turn at a ride second. */
  model(t: number): ankleRidePedalFoot.ITurn;

  /** Admit the ride's pedal, or throw its refusal. */
  run(): undefined;
}
