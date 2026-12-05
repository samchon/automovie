import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionPlantedSpring,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropDrive,
  IAutoMovieMotionPropLaunch,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalkPoleFrameHand } from "./IWalkPoleFrameHand";
import { readWorkoutSupportPoint } from "../workout-planning/prop-support/readWorkoutSupportPoint";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "../material-contact/geometry/HUMAN_MATERIAL_CONTACT_NORMAL";
import type { IHumanMaterialContactFace } from "../material-contact/geometry/IHumanMaterialContactFace";
import type { IHumanMaterialContactSite } from "../material-contact/geometry/IHumanMaterialContactSite";
import { prepareHumanMaterialContact } from "../material-contact/site/prepareHumanMaterialContact";
import { prepareHumanMaterialContactArrival } from "../material-contact/timing/prepareHumanMaterialContactArrival";
import { prepareHumanMaterialContactPosture } from "../material-contact/posture/prepareHumanMaterialContactPosture";
import { prepareHumanMaterialContactStill } from "../material-contact/site/prepareHumanMaterialContactStill";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareGymnasticsPlacement } from "../gymnastics-support/prepareGymnasticsPlacement";
import type { IPoleVaultFinishProps } from "./IPoleVaultFinishProps";
import { prepareCentre as gymnasticsFlightPrepareCentre } from "../airborne-motion/gymnastics-flight/prepareCentre";
import { prepareAt as gymnasticsFlightPrepareAt } from "../airborne-motion/gymnastics-flight/prepareAt";
import { fall as gymnasticsFlightFall } from "../airborne-motion/gymnastics-flight/fall";
import { HOLD as GYMNASTICS_MAT_HOLD } from "../gymnastics-support/gymnastics-mat/HOLD";
import { prepareLowest as gymnasticsFlightPrepareLowest } from "../airborne-motion/gymnastics-flight/prepareLowest";
import { touchdown as gymnasticsFlightTouchdown } from "../airborne-motion/gymnastics-flight/touchdown";
import { lie as gymnasticsMatLie } from "../gymnastics-support/gymnastics-mat/lie";
import { SETTLE as GYMNASTICS_MAT_SETTLE } from "../gymnastics-support/gymnastics-mat/SETTLE";
import { contacts as gymnasticsTakeoffContacts } from "../gymnastics-support/gymnastics-takeoff/contacts";
import { prepareFrame as humanHandPrepareFrame } from "../hand-placement/human-hand/prepareFrame";

/** Prepare the vault's release, transfer over the bar and landing. */
export function poleVaultFinish(
  prepared: IPoleVaultFinishProps,
): IAutoMovieMotionHumanActionPlan {
  const {
    context,
    body,
    p,
    model,
    held,
    pole,
    side,
    tipAt,
    ahead,
    off,
    takeoff,
    readGrip,
    swing,
    bend,
    bow,
    swinging,
    prepareSwingGripOffset,
    pushing,
  }: IPoleVaultFinishProps = prepared;
  const degrees: number = 180 / Math.PI;

  // The release: the grip's state where the pole has recoiled, the centre
  // carried with it at the chord's rate.
  const last: AutoMovieEngineMotionPlantedSpring.ISample = swing.samples[swing.samples.length - 1]!;
  const omega: number =
    (last.position.up * last.velocity.forward -
      last.position.forward * last.velocity.up) /
    (last.position.forward ** 2 + last.position.up ** 2);
  const released: IAutoMovieMotionHumanPosture = swinging(swing.end);
  const cr: IAutoMovieVector3 = gymnasticsFlightPrepareCentre(
    body,
    model,
  )(released);
  const out: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    cr,
    AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        tipAt,
        AutoMovieEngineVector3.scale(ahead, last.position.forward),
      ),
      {
        x: 0,
        y: last.position.up,
        z: 0,
      },
    ),
  );
  const forth: number = AutoMovieEngineVector3.dot(out, ahead);
  const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.scale(ahead, last.velocity.forward + omega * out.y),
    { x: 0, y: last.velocity.up - omega * forth, z: 0 },
  );
  // The flight keeps the articulation the swing reached at the release: the
  // hands' goals on the pole are let go, their solved angles kept.
  const releasedPose: IAutoMoviePose =
    prepareResolveHumanPosture(body)(released).pose;
  const articulation: IAutoMovieMotionHumanPosture = {
    root: released.root,
    yaw: released.yaw,
    pitch: released.pitch,
    roll: released.roll,
    joints: {},
    limbs: {},
  };
  for (const joint of releasedPose.joints)
    articulation.joints[joint.bone] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  const placeFlight: ReturnType<typeof prepareGymnasticsPlacement> =
    prepareGymnasticsPlacement(body, model, articulation);
  const centreAt: ReturnType<typeof gymnasticsFlightPrepareAt> =
    gymnasticsFlightPrepareAt(cr, velocity);
  function flying(t: number): IAutoMovieMotionHumanPosture {
    return placeFlight(
      {
        yaw: released.yaw,
        pitch: released.pitch + omega * degrees * t,
        roll: 0,
      },
      centreAt(t),
    );
  }

  // The touchdown on the landing surface, and the landing.
  const release: number = off + swing.end;
  const reader: IAutoMovieMotionHumanPropReader | undefined =
    p.on === undefined ? undefined : context.prop(p.on);
  const pad: IHumanMaterialContactSite | undefined =
    reader === undefined
      ? undefined
      : prepareHumanMaterialContact(
          reader,
          "surface",
        )(context.offset + release);
  const surface: number =
    pad?.at(context.offset + release).frame.position.y ??
    (p.on === undefined
      ? 0
      : readWorkoutSupportPoint(context, { prop: p.on, affordance: "surface" }).y);
  const fallen: number = gymnasticsFlightFall(cr.y, velocity.y, surface) ?? 0;
  const exterior:
    | ReturnType<typeof prepareHumanMaterialContactPosture>
    | undefined =
    pad === undefined
      ? undefined
      : prepareHumanMaterialContactPosture(body, pad);
  // A mat proven at rest through the hold is read once during the descent.
  const descent: IHumanMaterialContactSite | undefined =
    pad === undefined
      ? undefined
      : prepareHumanMaterialContactStill(reader!, pad)(
          context.offset + release,
          context.offset + release + fallen + GYMNASTICS_MAT_HOLD,
        );
  const material: ReturnType<
    ReturnType<typeof prepareHumanMaterialContactArrival>
  > =
    descent === undefined || exterior === undefined
      ? undefined
      : prepareHumanMaterialContactArrival(fallen + GYMNASTICS_MAT_HOLD)(
          (
            t: number,
          ): IAutoMovieMotionHumanContactWindow.IMaterial | undefined =>
            exterior(flying(t), descent.at(context.offset + release + t).frame),
        );
  if (pad !== undefined && material === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "on",
      value: p.on,
      reason: "the released body misses the landing surface",
      fix: "move the mat under the vaulter's flight",
    });
  const down: number =
    material?.time ??
    ((): number => {
      const floorProjection: IAutoMovieMotionHumanPosture.Projection =
        body.projection;
      const readLowest: ReturnType<typeof gymnasticsFlightPrepareLowest> =
        gymnasticsFlightPrepareLowest(body);
      function lowest(t: number): number {
        return readLowest(flying(t), floorProjection);
      }
      const releaseLowest: number = lowest(0);
      if (releaseLowest <= surface)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "on",
          value: surface,
          reason: `at the release the body's lowest point is at ${releaseLowest.toFixed(2)} m, no higher than the landing surface at ${surface.toFixed(2)} m`,
          fix: "land on a lower surface, or run faster",
        });
      return gymnasticsFlightTouchdown(0, fallen, lowest, surface);
    })();
  const landing: ReturnType<typeof gymnasticsMatLie> = gymnasticsMatLie({
    body,
    model,
    from: flying(down),
    velocity: {
      ...velocity,
      y: velocity.y - AutoMovieEngineGravity.STANDARD * down,
    },
    height: surface,
    ...(pad === undefined || exterior === undefined
      ? {}
      : {
          support: (
            posture: IAutoMovieMotionHumanPosture,
            t: number,
          ): number => {
            const face: IHumanMaterialContactFace = pad.at(
              context.offset + release + down + t,
            );
            const bearing:
              | IAutoMovieMotionHumanContactWindow.IMaterial
              | undefined = exterior(posture, face.frame);
            const up: number = AutoMovieEngineQuaternion.rotateVectorY(
              face.frame.rotation,
              HUMAN_MATERIAL_CONTACT_NORMAL,
            );
            if (bearing === undefined || up <= 0)
              throw new AutoMovieMotionHumanRefusal({
                kind: "reach",
                axis: "on",
                value: p.on,
                reason: "the settling body leaves the landing surface",
                fix: "use a landing mat that covers the settling path",
              });
            if (up < 1 - 1e-12)
              throw new AutoMovieMotionHumanRefusal({
                kind: "affordance",
                axis: "on",
                value: p.on,
                reason: "the landing settle requires a level receiving mat",
                fix: "place the landing mat level",
              });
            return posture.root.y - bearing.clearance;
          },
        }),
  });

  const touchdown: number = release + down;
  const settled: number = touchdown + GYMNASTICS_MAT_SETTLE;
  const end: number = settled + GYMNASTICS_MAT_HOLD;
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    ...gymnasticsTakeoffContacts(takeoff, end),
    // Every holding hand grips the pole to the release, the top hand
    // first so it carries and the lower steadies (`HumanPerformanceHold`).
    ...pole.hands.map(
      (hand: IWalkPoleFrameHand): IAutoMovieMotionHumanContactWindow => {
        const gripOffset: ReturnType<typeof prepareSwingGripOffset> =
          prepareSwingGripOffset(hand.side);
        return {
          part: hand.side === "left" ? "leftHand" : "rightHand",
          kind: "grip",
          start: 0,
          end: release / end,
          support: { kind: "prop", subject: p.pole },
          inHand: (ratio: number): IAutoMovieRigidTransform =>
            ratio * release < off
              ? {
                  position: { x: 0, y: 0, z: 0 },
                  rotation: AutoMovieEngineQuaternion.identity(),
                }
              : gripOffset(ratio * release - off),
        };
      },
    ),
    {
      part: "back",
      kind: "lie",
      start: touchdown / end,
      end: 1,
      support:
        pad?.support ??
        (p.on === undefined
          ? { kind: "ground" }
          : { kind: "prop", subject: p.on }),
      ...(material === undefined ? {} : { material: material.material }),
    },
  ];
  const events: IAutoMovieMotionEvent[] = [
    { name: "takeoff", time: off },
    { name: "release", time: release },
    { name: "touchdown", time: touchdown },
    { name: "settled", time: settled },
    { name: "relax", time: settled },
  ];

  // The released pole leaves its held frame on the grip with the velocity
  // the rigid swing about the planted end gives its origin.
  const releasedGrip: IAutoMovieResolvedBones = readGrip(releasedPose);
  const hand: IAutoMovieResolvedBone =
    releasedGrip[
      AutoMovieEngineBoneIndex[side === "left" ? "leftHand" : "rightHand"]
    ]!;
  const poleFrame: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareCompose({
      position: humanHandPrepareFrame(body, side, "grip")(releasedGrip).point,
      rotation: hand.worldRotation,
    })(
      AutoMovieEngineRigidTransform.prepareCompose(
        prepareSwingGripOffset(side)(swing.end),
      )(held.frame),
    );
  const arm: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    poleFrame.position,
    tipAt,
  );
  const launch: IAutoMovieMotionPropLaunch = {
    prop: p.pole,
    time: release,
    point: poleFrame.position,
    velocity: AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(ahead, omega * arm.y),
      {
        x: 0,
        y: -omega * AutoMovieEngineVector3.dot(arm, ahead),
        z: 0,
      },
    ),
    rotation: poleFrame.rotation,
  };

  // The pole's hinges, driven by the bend through the swing and turned the
  // way that bows it away from the vaulter (`bow`); straight again at the
  // release, where the last travel holds.
  const drives: IAutoMovieMotionPropDrive[] = bend.hinges.map(
    (articulation: string, k: number): IAutoMovieMotionPropDrive => ({
      prop: p.pole,
      articulation,
      start: off / end,
      end: release / end,
      travel: (t: number): number =>
        bow * bend.turn(k, Math.min(swing.end, Math.max(0, t - off))),
    }),
  );
  return {
    end,
    events,
    contacts,
    launches: [launch],
    drives,
    contact: "takeoff",
    base: { kind: "lying" },
    posture: (
      t: number,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture => {
      const clamped: number = Math.min(end, Math.max(0, t));
      if (clamped < off) return pushing(clamped, projection);
      if (clamped < release) return swinging(clamped - off);
      if (clamped < touchdown) return flying(clamped - release);
      return landing(clamped - touchdown, projection);
    },
  };
}
