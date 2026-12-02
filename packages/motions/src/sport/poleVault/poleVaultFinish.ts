import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanGymnasticsTakeoff,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPoleVault,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropDrive,
  IAutoMovieMotionPropLaunch,
  IAutoMoviePose,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { WorkoutSupport } from "../../exercise/workout/WorkoutSupport";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { GymnasticsFlight } from "../internal/GymnasticsFlight";
import { GymnasticsMat } from "../internal/GymnasticsMat";
import { GymnasticsTakeoff } from "../internal/GymnasticsTakeoff";
import { prepareGymnasticsPlacement } from "../internal/prepareGymnasticsPlacement";
import type { poleVaultBend } from "./poleVaultBend";
import type { poleVaultSwing } from "./poleVaultSwing";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import type { IWalkPoleFrameHand } from "../../compose/locomotion/walkPoleFrame";
import type { IWalkPoleFramePole } from "../../compose/locomotion/walkPoleFrame";
import type { IHumanMaterialContactFace } from "../../posture/internal/IHumanMaterialContactFace";
import type { IHumanMaterialContactSite } from "../../posture/internal/IHumanMaterialContactSite";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "../../posture/internal/HUMAN_MATERIAL_CONTACT_NORMAL";
import { humanMaterialContactPrepare } from "../../posture/internal/humanMaterialContactPrepare";
import { prepareHumanMaterialContactStill } from "../../posture/internal/humanMaterialContactStill";
import { humanMaterialContactPreparePosture } from "../../posture/internal/humanMaterialContactPreparePosture";
import { prepareHumanMaterialContactArrival } from "../../posture/internal/humanMaterialContactArrival";

/*
 * A vault from its release on (`poleVault.plan`): the grip's state where the
 * pole has recoiled, the centre carried with it at the chord's rate; the flight
 * on the parabola of its velocity at the release, the body keeping the chord's
 * rate, until its lowest shape meets the landing surface; the landing lying
 * there (`GymnasticsMat`); the contacts, events, the released pole's launch and
 * the pole's hinge drives; and the plan over all four phases.
 * Parameter prepared: The vault's prepared values.
 * Returns: The vault's plan.
 * When the body is not above the landing surface at the
 * release.
 */
export function poleVaultFinish(
  prepared: poleVaultFinish.IPrepared,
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
  }: poleVaultFinish.IPrepared = prepared;
  const degrees: number = 180 / Math.PI;

  // The release: the grip's state where the pole has recoiled, the centre
  // carried with it at the chord's rate.
  const last: poleVaultSwing.ISample = swing.samples[swing.samples.length - 1]!;
  const omega: number =
    (last.position.up * last.velocity.forward -
      last.position.forward * last.velocity.up) /
    (last.position.forward ** 2 + last.position.up ** 2);
  const released: IAutoMovieMotionHumanPosture = swinging(swing.end);
  const cr: IAutoMovieVector3 = GymnasticsFlight.prepareCentre(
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
  const releasedPose: IAutoMoviePose = prepareResolveHumanPosture(body)(
    released,
  ).pose;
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
  const centreAt: ReturnType<typeof GymnasticsFlight.prepareAt> =
    GymnasticsFlight.prepareAt(cr, velocity);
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
      : humanMaterialContactPrepare(reader, "surface")(context.offset + release);
  const surface: number =
    pad?.at(context.offset + release).frame.position.y ??
    (p.on === undefined
      ? 0
      : WorkoutSupport.at(context, { prop: p.on, affordance: "surface" }).y);
  const fallen: number = GymnasticsFlight.fall(cr.y, velocity.y, surface) ?? 0;
  const exterior:
    | ReturnType<typeof humanMaterialContactPreparePosture>
    | undefined =
    pad === undefined ? undefined : humanMaterialContactPreparePosture(body);
  // A mat proven at rest through the hold is read once during the descent.
  const descent: IHumanMaterialContactSite | undefined =
    pad === undefined
      ? undefined
      : prepareHumanMaterialContactStill(
          reader!,
          pad,
        )(
          context.offset + release,
          context.offset + release + fallen + GymnasticsMat.HOLD,
        );
  const material: ReturnType<
    ReturnType<typeof prepareHumanMaterialContactArrival>
  > =
    descent === undefined || exterior === undefined
      ? undefined
      : prepareHumanMaterialContactArrival(fallen + GymnasticsMat.HOLD)(
          (
            t: number,
          ): IAutoMovieMotionHumanContactWindow.IMaterial | undefined =>
            exterior(flying(t), descent.at(context.offset + release + t)),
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
      const readLowest: ReturnType<typeof GymnasticsFlight.prepareLowest> =
        GymnasticsFlight.prepareLowest(body);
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
      return GymnasticsFlight.touchdown(0, fallen, lowest, surface);
    })();
  const landing: ReturnType<typeof GymnasticsMat.lie> = GymnasticsMat.lie({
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
              | undefined = exterior(posture, face);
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
  const settled: number = touchdown + GymnasticsMat.SETTLE;
  const end: number = settled + GymnasticsMat.HOLD;
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    ...GymnasticsTakeoff.contacts(takeoff, end),
    // Every holding hand grips the pole to the release, the top hand
    // first so it carries and the lower steadies (`HumanPerformanceHold`).
    ...pole.hands.map((hand: IWalkPoleFrameHand): IAutoMovieMotionHumanContactWindow => {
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
    }),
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
    { name: "takeoff", ratio: off / end },
    { name: "release", ratio: release / end },
    { name: "touchdown", ratio: touchdown / end },
    { name: "settled", ratio: settled / end },
    { name: "relax", ratio: settled / end },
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
      position: HumanHand.prepareFrame(body, side, "grip")(releasedGrip).point,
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
      _channels?: readonly AutoMovieMotionHumanChannel[],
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

/*
 * Companion types of poleVaultFinish.
 */
export namespace poleVaultFinish {
  /*
   * What `poleVault.plan` prepared before its release.
   */
  export interface IPrepared {
    /*
     * The vault's context, whose landing prop is read.
     */
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPoleVault.IParams>;

    /*
     * The vaulter's body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The vault's parameters.
     */
    p: IAutoMovieMotionHumanPoleVault.IParams;

    /*
     * The body's centre-of-mass model.
     */
    model: IAutoMovieResolveCenterOfMass.IModel;

    /*
     * The pole as the top hand holds it.
     */
    held: IAutoMovieMotionHumanHeld.IHeld;

    /*
     * The pole in the hands that hold it.
     */
    pole: IWalkPoleFramePole;

    /*
     * The top hand.
     */
    side: AutoMovieHumanSide;

    /*
     * The planted end, world metres.
     */
    tipAt: IAutoMovieVector3;

    /*
     * The run's unit heading, world.
     */
    ahead: IAutoMovieVector3;

    /*
     * The take-off's instant, seconds.
     */
    off: number;

    /*
     * The vault's take-off.
     */
    takeoff: IAutoMovieMotionHumanGymnasticsTakeoff.ITakeoff;

    /*
     * The reader of the top hand's grip bones.
     */
    readGrip: IHumanPoseBones;

    /*
     * The point-mass swing on the flexible pole.
     */
    swing: poleVaultSwing.ISwing;

    /*
     * The pole's elastica on its hinged chain.
     */
    bend: poleVaultBend.IBend;

    /*
     * The way the pole's hinges turn, 1 or -1.
     */
    bow: number;

    /*
     * The vaulter's posture at seconds since the take-off.
     */
    swinging: (t: number) => IAutoMovieMotionHumanPosture;

    /*
     * The articulated material displacement in each hand's grip frame.
     */
    prepareSwingGripOffset: (
      side: AutoMovieHumanSide,
    ) => (t: number) => IAutoMovieRigidTransform;

    /*
     * The push-off's posture at a second, before the take-off.
     */
    pushing: (
      t: number,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ) => IAutoMovieMotionHumanPosture;
  }
}
