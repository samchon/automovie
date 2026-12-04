import {
  AutoMovieEngineRigidTransform, AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanVehicleHit,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { LIE_DOWN_POSES } from "../../internal/floor-support/recovery/LIE_DOWN_POSES";
import { createHumanPostureRotation } from "../../posture/internal/createHumanPostureRotation";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHumanShapeBlend } from "../../posture/internal/prepareHumanShapeBlend";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { GymnasticsFlight } from "../../sport/internal/GymnasticsFlight";
import {
  prepareStuntFallOffset,
} from "../../internal/human-reaction/fall/stunt-fall-pose/prepareStuntFallOffset";
import {
  prepareStuntFallLowest,
} from "../../internal/human-reaction/fall/stunt-fall-pose/prepareStuntFallLowest";
import {
  VEHICLE_FRONT_CONTACT_STEP,
} from "../../internal/human-reaction/vehicle-contact/vehicle-front/VEHICLE_FRONT_CONTACT_STEP";
import {
  VEHICLE_FRONT_VELOCITY_STEP,
} from "../../internal/human-reaction/vehicle-contact/vehicle-front/VEHICLE_FRONT_VELOCITY_STEP";
import type {
  IVehicleFront,
} from "../../internal/human-reaction/vehicle-contact/vehicle-front/IVehicleFront";
import {
  readVehicleFront,
} from "../../internal/human-reaction/vehicle-contact/vehicle-front/readVehicleFront";
import {
  readVehicleFrontWorldPoint,
} from "../../internal/human-reaction/vehicle-contact/vehicle-front/readVehicleFrontWorldPoint";
import {
  prepareVehicleFrontVelocity,
} from "../../internal/human-reaction/vehicle-contact/vehicle-front/prepareVehicleFrontVelocity";
import {
  readVehicleFrontContact,
} from "../../internal/human-reaction/vehicle-contact/vehicle-front/readVehicleFrontContact";
import {
  refuseVehicleFrontContact,
} from "../../internal/human-reaction/vehicle-contact/vehicle-front/refuseVehicleFrontContact";

/*
 * Plan a pedestrian struck by a moving car. The pedestrian stands until the
 * car's leading face reaches the legs on its own trajectory
 * (`vehicleFront.contact`); the trajectory class follows Ravani, Brougham and
 * Mason (SAE 811024): a centre of mass no higher than the leading edge gives a
 * forward projection, the body launched at the car's speed `PROJECTION` above
 * the road; one above it a wrap, the legs swept at the car's speed while the
 * body turns about the edge onto the bonnet at the rate the bumper gives it,
 * the head travelling the arc from its height to the bonnet at the car's speed;
 * an off-centre contact, within a hip's width of the car's side, a fender
 * vault, and a wrap at or above `ROOF` a roof vault. A wrapped body rides the
 * bonnet in the car's frame until the car brakes harder than `BONNET` holds it,
 * then leaves at the car's speed; a vaulting body leaves at once with `VAULT`
 * of it, a roof vault rising to clear the roof. It flies a projectile under
 * gravity to the road, turning onto its back with its head against its travel,
 * slides to rest under `SLIDE` (Searle's throw model) and lies.
 * Parameter context: The action's context, standing in the car's trajectory.
 * Returns: The plan.
 * When the car has no colliders or trajectory, its trajectory
 * never meets the legs within the horizon, or a wrapped body is never braked
 * off the bonnet.
 */
export function planVehicleHit(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanVehicleHit.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanVehicleHit.IParams = context.params;
  const body: IAutoMovieMotionHumanBody = context.body;
  const g: number = AutoMovieEngineGravity.STANDARD;
  const reader: IAutoMovieMotionHumanPropReader = context.prop(p.vehicle);
  const front: IVehicleFront = readVehicleFront(
    reader,
    p.vehicle,
    p.edge,
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const ground: number = entry.root.y;
  const resting: IAutoMovieResolvedBones = preparePoseBones(body)(
    context.entry.pose,
  );
  const hips0: IAutoMovieVector3 =
    resting[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const contact: number | undefined = readVehicleFrontContact(
    reader,
    front,
    {
      hips: hips0,
      depth: body.measure.thighRadius,
      spread: body.measure.hipHalfWidth,
    },
    context.offset,
    context.offset + (p.horizon ?? 6),
  );
  if (contact === undefined)
    throw refuseVehicleFrontContact(
      p.vehicle,
      `${p.vehicle}'s trajectory does not reach the pedestrian within the horizon`,
    );
  // Bound after narrowing: the hoisted `wrapped` below reads it.
  const tc: number = contact;
  const impact: number = tc - context.offset;
  const struck: IAutoMovieRigidTransform = reader.frame(tc);
  const local: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.prepareLocalPoint(struck);
  const velocity: (t: number) => IAutoMovieVector3 =
    prepareVehicleFrontVelocity(reader);
  const at: IAutoMovieVector3 = local(hips0);
  const v0: IAutoMovieVector3 = velocity(tc);
  const speed: number = AutoMovieEngineVector3.length(v0);
  // The class reads the body's centre of mass against the leading edge.
  const centre: IAutoMovieVector3 = local(
    AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(
      body.massModel,
    )(resting),
  );
  const trajectory: IAutoMovieMotionHumanVehicleHit.Trajectory =
    centre.y <= front.top
      ? "forwardProjection"
      : Math.abs(at.x) > front.half - body.measure.hipHalfWidth
        ? "fenderVault"
        : speed >= ROOF
          ? "roofVault"
          : "wrap";

  // The body as it stood, its legs' solved joints kept, every orientation
  // carried by the posture's turn about its hips.
  const joints: IAutoMovieMotionHumanPosture["joints"] =
    GymnasticsFlight.prepareFrozen(body)(entry).joints;
  const q0: IAutoMovieQuaternion = humanPostureHeading(entry);
  function shaped(
    hips: IAutoMovieVector3,
    turn: IAutoMovieQuaternion,
    shape: IAutoMovieMotionHumanPosture["joints"],
    offset: IAutoMovieVector3,
  ): IAutoMovieMotionHumanPosture {
    return {
      root: AutoMovieEngineVector3.subtract(hips, offset),
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: shape,
      limbs: {},
      rotation: createHumanPostureRotation(hips, turn),
    };
  }
  function bare(
    shape: IAutoMovieMotionHumanPosture["joints"],
  ): IAutoMovieMotionHumanPosture {
    return {
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: shape,
      limbs: {},
    };
  }
  const offsetOf: ReturnType<typeof prepareStuntFallOffset> =
    prepareStuntFallOffset(body);
  const lowest: ReturnType<typeof prepareStuntFallLowest> =
    prepareStuntFallLowest(body);
  const stoodOffset: IAutoMovieVector3 = offsetOf(bare(joints));

  // How far a shape turned so lies below its hips.
  function lowAt(
    turn: IAutoMovieQuaternion,
    shape: IAutoMovieMotionHumanPosture["joints"],
    offset: IAutoMovieVector3,
  ): number {
    return (
      lowest({
        ...bare(shape),
        rotation: createHumanPostureRotation(offset, turn),
      }) - offset.y
    );
  }

  // The wrap: a quarter turn about the leading edge, at the body's near side
  // a leg's half depth above the bonnet so the body comes to lie on it.
  const wraps: boolean = trajectory !== "forwardProjection";
  const pivot: IAutoMovieVector3 = {
    x: at.x,
    y: front.top + body.measure.thighRadius,
    z: front.front + body.measure.thighRadius,
  };
  const wrapSeconds: number = wraps
    ? ((body.measure.stature - front.top) * (Math.PI / 2)) /
      Math.max(speed, VEHICLE_FRONT_CONTACT_STEP)
    : 0;
  const faced: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.inverse(struck.rotation),
    q0,
  );
  const fromPivot: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    at,
    pivot,
  );
  const turnAboutEdge: ReturnType<
    typeof AutoMovieEngineQuaternion.prepareAxisAngle
  > = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  // Where the full turn alone would leave the hips in the car's frame, and
  // where they lie on the bonnet: over the leading edge, the turned body's
  // lowest point on the bonnet's top.
  const quarter: IAutoMovieQuaternion = turnAboutEdge(-90);
  const turned: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    pivot,
    AutoMovieEngineQuaternion.rotateVector(quarter, fromPivot),
  );
  const settle: IAutoMovieVector3 = wraps
    ? AutoMovieEngineVector3.subtract(
        {
          x: at.x,
          y:
            front.top -
            lowAt(
              AutoMovieEngineQuaternion.multiply(
                struck.rotation,
                AutoMovieEngineQuaternion.multiply(quarter, faced),
              ),
              joints,
              stoodOffset,
            ),
          z: front.front,
        },
        turned,
      )
    : { x: 0, y: 0, z: 0 };
  function wrapped(t: number): IAutoMovieMotionHumanPosture {
    const frame: IAutoMovieRigidTransform = reader.frame(t);
    // The bumper sweeps the legs at once, so the turn starts at its full rate
    // and the feet leave the road at the contact (degrees, as the engine's
    // axis-angle reads them).
    const theta: number =
      90 * Math.min(1, Math.max(0, (t - tc) / wrapSeconds));
    const turn: IAutoMovieQuaternion = turnAboutEdge(-theta);
    // The body slides back over the edge as it turns, so the hips come to
    // rest over the leading edge with the body's underside on the bonnet.
    const hips: IAutoMovieVector3 = readVehicleFrontWorldPoint(
      frame,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          pivot,
          AutoMovieEngineQuaternion.rotateVector(turn, fromPivot),
        ),
        AutoMovieEngineVector3.scale(settle, theta / 90),
      ),
    );
    return shaped(
      hips,
      AutoMovieEngineQuaternion.multiply(
        frame.rotation,
        AutoMovieEngineQuaternion.multiply(turn, faced),
      ),
      joints,
      stoodOffset,
    );
  }

  // Separation: a wrap rides until the car brakes off the bonnet's hold.
  const hold: number = BONNET * g;
  function braked(t: number): boolean {
    const before: IAutoMovieVector3 = velocity(t - VEHICLE_FRONT_VELOCITY_STEP);
    const after: IAutoMovieVector3 = velocity(t + VEHICLE_FRONT_VELOCITY_STEP);
    const along: number = AutoMovieEngineVector3.length(before);
    if (along <= 0) return false;
    const slowing: number =
      -AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(after, before),
        before,
      ) /
      (along * 2 * VEHICLE_FRONT_VELOCITY_STEP);
    return slowing > hold;
  }
  const ridden: number = tc + wrapSeconds;
  let separate: number = ridden;
  if (trajectory === "wrap") {
    const last: number = context.offset + (p.horizon ?? 6);
    let found: number | undefined;
    for (let t: number = ridden; t <= last; t += VEHICLE_FRONT_CONTACT_STEP)
      if (braked(t)) {
        found = t;
        break;
      }
    if (found === undefined)
      throw refuseVehicleFrontContact(
        p.vehicle,
        `${p.vehicle} never brakes hard enough within the horizon to throw the body off its bonnet`,
      );
    separate = found;
  }

  // The launch.
  const launched: IAutoMovieMotionHumanPosture = wraps
    ? wrapped(separate)
    : shaped(hips0, q0, joints, stoodOffset);
  const hipsS: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    launched.root,
    stoodOffset,
  );
  const qS: IAutoMovieQuaternion = launched.rotation!.turn;
  const carS: IAutoMovieVector3 = velocity(separate);
  const vS: IAutoMovieVector3 =
    trajectory === "wrap"
      ? carS
      : AutoMovieEngineVector3.scale(
          carS,
          trajectory === "forwardProjection" ? 1 : VAULT,
        );
  if (trajectory === "forwardProjection")
    // A projected body leaves the road at a shallow angle, its feet off it.
    vS.y = Math.hypot(vS.x, vS.z) * Math.tan((PROJECTION * Math.PI) / 180);
  if (trajectory === "roofVault") {
    // Rise until the lowest point clears the roof.
    const rise: number =
      front.roof - (hipsS.y - ground + lowAt(qS, joints, stoodOffset));
    vS.y = rise > 0 ? Math.sqrt(2 * g * rise) : 0;
  }

  // The lie: on the back, the head against the travel.
  const supine: IAutoMovieMotionHumanLieDown.IPose =
    LIE_DOWN_POSES.supine;
  const heading: number =
    Math.hypot(vS.x, vS.z) > 0
      ? (Math.atan2(vS.x, vS.z) * 180) / Math.PI
      : entry.yaw;
  const qLie: IAutoMovieQuaternion = humanPostureHeading({
    yaw: heading,
    pitch: supine.pitch,
    roll: supine.roll,
  });
  const lieOffset: IAutoMovieVector3 = offsetOf(bare(supine.joints));
  const lieHips: number = ground - lowAt(qLie, supine.joints, lieOffset);
  const flight: number =
    (vS.y + Math.sqrt(Math.max(0, vS.y * vS.y + 2 * g * (hipsS.y - lieHips)))) /
    g;
  const across: IAutoMovieVector3 = { x: vS.x, y: 0, z: vS.z };
  const slideSpeed: number = AutoMovieEngineVector3.length(across);
  const slide: number = slideSpeed / (SLIDE * g);
  const landing: IAutoMovieVector3 = {
    x: hipsS.x + vS.x * flight,
    y: lieHips,
    z: hipsS.z + vS.z * flight,
  };
  const direction: IAutoMovieVector3 =
    slideSpeed > 0
      ? AutoMovieEngineVector3.scale(across, 1 / slideSpeed)
      : across;
  const leave: number = separate - context.offset;
  const land: number = leave + flight;
  const rest: number = land + slide;
  const duration: number = rest + (p.hold ?? 1);

  const blend: ReturnType<typeof prepareHumanShapeBlend> =
    prepareHumanShapeBlend(joints, supine.joints);
  const turnOf: ReturnType<typeof AutoMovieEngineQuaternion.prepareSlerp> =
    AutoMovieEngineQuaternion.prepareSlerp(qS, qLie);
  const { share: flightShare }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const stopped: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    landing,
    AutoMovieEngineVector3.scale(direction, (slideSpeed * slide) / 2),
  );
  const restPose: IAutoMovieMotionHumanPosture = shaped(
    { ...stopped, y: lieHips },
    qLie,
    supine.joints,
    lieOffset,
  );

  const posture: IAutoMovieMotionHumanActionPlan["posture"] = (
    t: number,
  ): IAutoMovieMotionHumanPosture => {
    const held: number = Math.max(0, Math.min(duration, t));
    if (held < impact) return entry;
    if (held < leave) return wrapped(context.offset + held);
    if (held >= rest) return restPose;
    // In the air the body turns onto its back by the landing; on the road it
    // slides to rest on it.
    if (held < land) {
      const tau: number = held - leave;
      const w: number = flightShare(flight > 0 ? tau / flight : 1);
      const shape: IAutoMovieMotionHumanPosture["joints"] = blend(w);
      const turn: IAutoMovieQuaternion = turnOf(w);
      const offset: IAutoMovieVector3 = offsetOf(bare(shape));
      const ballistic: IAutoMovieVector3 = {
        x: hipsS.x + vS.x * tau,
        y: hipsS.y + vS.y * tau - 0.5 * g * tau * tau,
        z: hipsS.z + vS.z * tau,
      };
      // Nothing passes under the road while the body turns.
      const floor: number = ground - lowAt(turn, shape, offset);
      return shaped(
        { ...ballistic, y: Math.max(ballistic.y, floor) },
        turn,
        shape,
        offset,
      );
    }
    const sigma: number = held - land;
    const slid: number = slideSpeed * sigma - 0.5 * SLIDE * g * sigma * sigma;
    return shaped(
      {
        ...AutoMovieEngineVector3.add(
          landing,
          AutoMovieEngineVector3.scale(direction, slid),
        ),
        y: lieHips,
      },
      qLie,
      supine.joints,
      lieOffset,
    );
  };

  function share(t: number): number {
    return t / duration;
  }
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    ...(["leftFoot", "rightFoot"] as const).map(
      (
        part: PlanVehicleHitContactsPart,
      ): IAutoMovieMotionHumanContactWindow => ({
        part,
        kind: "plant",
        support: { kind: "ground" },
        start: 0,
        end: share(impact),
      }),
    ),
    ...(trajectory === "wrap" && separate > ridden
      ? [
          {
            part: "back" as const,
            kind: "lie" as const,
            support: { kind: "prop" as const, subject: p.vehicle },
            start: share(ridden - context.offset),
            end: share(leave),
          },
        ]
      : []),
    {
      part: "back",
      kind: "lie",
      support: { kind: "ground" },
      start: share(land),
      end: 1,
    },
  ];
  return {
    end: duration,
    events: [
      { name: "impact", time: impact },
      { name: trajectory, time: impact },
      { name: "separate", time: leave },
      { name: "land", time: land },
      { name: "rest", time: rest },
    ],
    contacts,
    base: { kind: "lying" },
    posture,
    yields: [],
  };
}

/*
 * The impact speed from which a wrap turns into a roof vault, metres per second
 * (provisional: 50 km/h; Ravani et al. 1981 report roof vaults at the higher
 * impact speeds).
 */
const ROOF: number = 50 / 3.6;

/*
 * Friction holding a body on a bonnet, dimensionless (provisional: clothing on
 * painted steel); a car braking harder throws the body off.
 */
const BONNET: number = 0.3;

/*
 * Friction of a body sliding to rest on the road, dimensionless: the upper end
 * of the 0.5 to 0.66 range Searle's throw model takes (provisional).
 */
const SLIDE: number = 0.66;

/*
 * The share of the car's speed a vaulting body keeps as it leaves over the wing
 * or the roof (provisional).
 */
const VAULT: number = 0.5;
/*
 * The angle above the road a forward-projected body leaves at, degrees
 * (provisional: a shallow launch inside the small angles Searle's throw model
 * admits).
 */
const PROJECTION: number = 10;

/*
 * The alternatives of `PlanVehicleHitContactsPart`'s site.
 */
type PlanVehicleHitContactsPart = "leftFoot" | "rightFoot";
