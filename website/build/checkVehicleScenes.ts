import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidSocket,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanAuditTangle,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanRide,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFoot,
  type AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { preparePose as prepareTangle } from "../../packages/motions/src/internal/collider-audit/auto-movie-motion-human-audit-tangle/preparePose";
import { HUMAN_FOOT_BEARING } from "../../packages/motions/src/internal/foot-support/HUMAN_FOOT_BEARING";
import { PlaygroundPerformance } from "../src/playground/package/PlaygroundPerformance";
import type { IPlaygroundComposition } from "../src/playground/structures/IPlaygroundComposition";
import { SceneTake } from "../src/scenes/SceneTake";
import { SCENES_VEHICLES } from "../src/scenes/data/SCENES_VEHICLES";
import { SceneArchetype } from "../src/scenes/package/SceneArchetype";
import type { IScene } from "../src/scenes/structures/IScene";
import type { checkSceneTakes } from "./checkSceneTakes";
import { sceneAffordanceFrame } from "./sceneAffordanceFrame";
import { point as seatedPoint } from "../../packages/motions/src/internal/seated-placement/seated/point";

/** The ride's sampled shares, through its start, cruise and stop. */
const RIDE_SHARES: readonly number[] = [0.2, 0.43, 0.67, 0.88];

/** The push's sampled fractions of the left hand's grip window. */
const PUSH_FRACTIONS: readonly number[] = [0.1, 0.45, 0.8, 0.95];

/** The grip and rod-axis allowance in metres, the touch law's site bound. */
const GRIP: number = 0.01;

/** How far a vehicle must travel in its take, metres. */
const TRAVEL: number = 0.3;

/** How long before the end a vehicle must have stopped, seconds. */
const STOPPED: number = 0.3;

/** Which trolley handle each wrist socket holds. */
const PUSH_HANDLES: readonly (readonly [string, AutoMovieHumanoidSocket])[] = [
  ["leftHandle", "gripLeft"],
  ["rightHandle", "gripRight"],
];

/**
 * Check the published vehicle stages against the actual carried seats, grips,
 * treads and wheels on the displayed models.
 *
 * Scenarios, for every published take of every vehicle scene, since a seed,
 * body or skill take plans its ride differently:
 *
 * 1. Through the ride the seat bones sit at the seated height within the seat's
 *    depth, each authored foot rest bears the ball of its foot and each
 *    authored grip holds its hand.
 * 2. Through the trolley push both wrists stay on their handle rods.
 * 3. The vehicle travels and stands still for its last 0.3 s. The car's driver
 *    door is open at 4.6 s and shut at the end; the bicycle ride begins and
 *    ends with a stopped transfer. The rider's arms clear the legs through grip
 *    acquisition, pedalling and the stopped handover.
 * 4. A bicycle trajectory that starts during the transfer refuses.
 *
 * Scenarios 1 to 3 read each take as `scenes` already plays it, or as the
 * bake played its first take; the probe plays scenario 4.
 */
export namespace checkVehicleScenes {
  /** The played takes scenarios 1 to 3 read: every take of each scene. */
  export const READERS: readonly checkSceneTakes.IReader[] =
    SCENES_VEHICLES.map(
      ({ id, takes }: IScene): checkSceneTakes.IReader => ({
        scene: id,
        takes: takes.map((_: IScene.ITake, index: number): number => index),
        read,
      }),
    );

  /** Scenario 4. */
  export function probe(): void {
    const bicycle: IScene = SCENES_VEHICLES.find(
      ({ id }: IScene): boolean => id === "a-bicycle-ride",
    )!;
    const impossible: IPlaygroundComposition = SceneTake.apply(
      bicycle.composition!,
      bicycle.takes[0]!,
    );
    impossible.objects![0]!.trajectory!.at = 0.1;
    assert.throws(
      () => PlaygroundPerformance.build(impossible),
      /move during the stopped transfer/,
    );
  }
}

/**
 * Every rider's seat, grips and push, and the vehicle's travel, on one played
 * take.
 */
function read(played: checkSceneTakes.IPlayed): void {
  const id: string = played.scene.id;
  const object: IPlaygroundComposition.IObject =
    played.composition.objects![0]!;
  const model: SceneArchetype.Model = SceneArchetype.model(object);
  const performance: AutoMovieMotionHumanPerformance = played.performance;
  for (const actor of performance.performers) {
    const motion: readonly IAutoMovieMotionHumanSegment[] =
      performance.segments(actor.subject);
    const ride: IAutoMovieMotionHumanSegment | undefined = motion.find(
      ({ name }: IAutoMovieMotionHumanSegment): boolean => name === "ride",
    );
    const push: IAutoMovieMotionHumanSegment | undefined = motion.find(
      ({ name }: IAutoMovieMotionHumanSegment): boolean => name === "pushPull",
    );
    assert(ride !== undefined || push !== undefined, id);
    if (ride !== undefined) {
      checkRide(performance, model, object.subject, actor, ride, id);
      if (id === "a-bicycle-ride") {
        const dismount = motion.at(-1);
        assert(dismount?.name === "bikeTransfer", id + " stopped dismount");
        checkBicycleClearance(performance, actor, ride, dismount);
      }
    }
    if (push !== undefined)
      checkPush(performance, model, object.subject, actor, push);
  }
  checkTravel(performance, object.subject, id);
}

/** Observe both arm-to-leg directions as the rider takes and leaves the grips. */
function checkBicycleClearance(
  performance: IAutoMovieMotionHumanPerformance.IView,
  actor: IAutoMovieMotionHumanPerformer,
  ride: IAutoMovieMotionHumanSegment,
  dismount: IAutoMovieMotionHumanSegment,
): void {
  // The ride contract gives both hands 0.6 s to close on their grips.
  const acquisition = 0.6;
  const times: number[] = [
    ride.offset,
    ride.offset + acquisition / 2,
    ride.offset + acquisition,
    ...RIDE_SHARES.map((share) => ride.offset + share * ride.motion.end),
    dismount.entryTime,
  ];
  const arm = /UpperArm$|LowerArm$|Hand$/;
  const leg = /UpperLeg$|LowerLeg$|Foot$/;
  const bonesAt = performance.bones(actor.subject);
  const tangle = prepareTangle(actor.body);
  const read = (at: number): IAutoMovieMotionHumanAuditTangle.IPair[] =>
    tangle(bonesAt(at)).filter(
      ({ a, b }) =>
        (arm.test(a) && leg.test(b)) || (arm.test(b) && leg.test(a)),
    );
  const samples = times.map(read);
  for (const [index, pairs] of samples.entries()) {
    const overlap = pairs.find(({ depth }) => depth > AutoMovieEngineFilmTolerance.SELF);
    assert.equal(
      overlap,
      undefined,
      `${actor.subject} ${overlap?.a}/${overlap?.b} at ${times[index]} s`,
    );
  }
  for (let index = times.length - 1; index >= 0; index--)
    assert.deepEqual(read(times[index]!), samples[index]);
  assert.deepEqual(read(times[0]!), samples[0]);
}

/** Seat, foot rests and grips of one rider on the displayed vehicle. */
function checkRide(
  performance: IAutoMovieMotionHumanPerformance.IView,
  model: SceneArchetype.Model,
  subject: string,
  actor: IAutoMovieMotionHumanPerformer,
  ride: IAutoMovieMotionHumanSegment,
  label: string,
): void {
  const params: IAutoMovieMotionHumanRide.IParams =
    ride.params as IAutoMovieMotionHumanRide.IParams;
  const colliders = AutoMovieMotionHumanPosture.prepareColliderDistance(
    actor.body,
  );
  const sides = (["left", "right"] as const).map((side) => {
    const rest = params.feet?.[side];
    return {
      side,
      foot:
        rest === undefined
          ? undefined
          : {
              rest,
              sockets: AutoMovieMotionHumanFoot.prepareDisplayedSockets(
                actor.body,
                side,
              ),
            },
    };
  });
  const bonesAt = performance.bones(actor.subject);
  for (const share of RIDE_SHARES) {
    const at: number = ride.offset + share * ride.motion.end;
    const bones: IAutoMovieResolvedBones =
      bonesAt(at);
    const support: sceneAffordanceFrame.IPlaced = sceneAffordanceFrame(
      performance,
      model,
      subject,
      params.seat!,
      at,
    );
    const socket: IAutoMovieHumanoidSurfaces.IFrame =
      actor.body.surfaces.sockets.seat;
    const seatPoint: IAutoMovieVector3 =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(socket)(
        bones[AutoMovieEngineBoneIndex[socket.bone]]!,
      );
    const onSeat: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(support.pose.rotation),
      AutoMovieEngineVector3.subtract(seatPoint, support.pose.translation),
    );
    const lift: number = seatedPoint(actor.body, {
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      depth: support.site.depth,
    }).y;
    assert(
      Math.abs(onSeat.y - lift) <= HUMAN_FOOT_BEARING,
      label + " seat height",
    );
    assert(
      onSeat.z <= 0 && onSeat.z >= -support.site.depth!,
      label + " seat depth",
    );
    for (const { side, foot } of sides) {
      if (foot !== undefined) {
        const ball: IAutoMovieVector3 = foot.sockets(bones).find(
          ({ socket }: IAutoMovieMotionHumanFoot.ISocket): boolean =>
            socket === "ball",
        )!.point;
        const anchor: IAutoMovieVector3 = sceneAffordanceFrame(
          performance,
          model,
          subject,
          foot.rest,
          at,
        ).pose.translation;
        assert(
          AutoMovieEngineVector3.distance(ball, anchor) <= HUMAN_FOOT_BEARING,
          label + " " + foot.rest,
        );
      }
      const grip: string | undefined = params.hands?.[side];
      if (grip !== undefined) {
        const hand: AutoMovieHumanoidBone =
          side === "left" ? "leftHand" : "rightHand";
        const anchor: sceneAffordanceFrame.IPlaced = sceneAffordanceFrame(
          performance,
          model,
          subject,
          grip,
          at,
        );
        const index = AutoMovieEngineBoneIndex[hand];
        const selected: IAutoMovieResolvedBones = Object.assign([], {
          [index]: bones[index],
        });
        assert(
          colliders(selected)(anchor.pose.translation, anchor.pose.translation).distance <=
            (anchor.site.aperture ?? 0) / 2 + GRIP,
          label + " " + grip,
        );
      }
    }
  }
}

/** Both wrists stay on the trolley's two handle rods through the push. */
function checkPush(
  performance: IAutoMovieMotionHumanPerformance.IView,
  model: SceneArchetype.Model,
  subject: string,
  actor: IAutoMovieMotionHumanPerformer,
  push: IAutoMovieMotionHumanSegment,
): void {
  const window: IAutoMovieMotionHumanPreparedContact = push.motion.contacts.find(
    ({ part, kind }: IAutoMovieMotionHumanPreparedContact): boolean =>
      part === "leftHand" && kind === "grip",
  )!;
  const bonesAt = performance.bones(actor.subject);
  for (const fraction of PUSH_FRACTIONS) {
    const share: number = window.start + (window.end - window.start) * fraction;
    const at: number = push.offset + push.motion.end * share;
    const bones: IAutoMovieResolvedBones =
      bonesAt(at);
    for (const [id, key] of PUSH_HANDLES) {
      const hand: IAutoMovieHumanoidSurfaces.IFrame =
        actor.body.surfaces.sockets[key];
      const wrist: IAutoMovieVector3 =
        AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(hand)(
          bones[AutoMovieEngineBoneIndex[hand.bone]]!,
        );
      const handle: sceneAffordanceFrame.IPlaced = sceneAffordanceFrame(
        performance,
        model,
        subject,
        id,
        at,
      );
      const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(handle.pose.rotation),
        AutoMovieEngineVector3.subtract(wrist, handle.pose.translation),
      );
      assert(Math.hypot(local.y, local.z) <= GRIP, id + " rod axis");
      assert(
        Math.abs(local.x) <= handle.site.length! / 2 + GRIP,
        id + " material band",
      );
    }
  }
}

/**
 * The vehicle travels, stops, and the car's door and bicycle's transfers frame
 * the trip.
 */
function checkTravel(
  performance: IAutoMovieMotionHumanPerformance.IView,
  subject: string,
  label: string,
): void {
  const start: IAutoMovieRigidTransform = performance.prop(subject)(0);
  const stopped: IAutoMovieRigidTransform = performance.prop(subject)(
    performance.end,
  );
  assert(
    AutoMovieEngineVector3.distance(start.position, stopped.position) > TRAVEL,
    label,
  );
  assert.deepEqual(
    performance.prop(subject)(performance.end - STOPPED),
    stopped,
    label,
  );
  if (label === "car-trip") {
    assert.equal(performance.state(subject)(4.6).driverDoor, 45);
    assert.equal(performance.state(subject)(performance.end).driverDoor, 0);
  } else if (label === "a-bicycle-ride") {
    assert.equal(performance.segments("rider")[0]?.name, "bikeTransfer");
    assert.equal(performance.segments("rider").at(-1)?.name, "bikeTransfer");
  }
}
