import {
  AutoMovieEngineGravity,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanGymnasticsTakeoff,
  IAutoMovieMotionHumanHighJump,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieVector3,
} from "@automovie/interface";

import { LIE_DOWN_POSES } from "../floor-support/recovery/LIE_DOWN_POSES";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFloorRestHeight } from "../floor-support/prepareHumanFloorRestHeight";
import type { ITrackRunUp } from "../track-approach/ITrackRunUp";
import { readTrackRunUp } from "../track-approach/readTrackRunUp";
import { planTakeoff } from "../gymnastics-support/planTakeoff";
import { prepareGymnasticsFrame } from "../gymnastics-support/prepareGymnasticsFrame";
import { prepareHighJumpArch } from "./prepareHighJumpArch";
import { prepareHighJumpPike } from "./prepareHighJumpPike";
import { highJumpBar } from "./highJumpBar";
import type { IHighJumpBar } from "./IHighJumpBar";
import { admitHighJumpApproach } from "./admitHighJumpApproach";
import { highJumpFlight } from "./highJumpFlight";
import { model as gymnasticsFlightModel } from "../airborne-motion/gymnastics-flight/model";
import { prepareCentre as gymnasticsFlightPrepareCentre } from "../airborne-motion/gymnastics-flight/prepareCentre";
import { fall as gymnasticsFlightFall } from "../airborne-motion/gymnastics-flight/fall";
import { prepareFreeze as gymnasticsFlightPrepareFreeze } from "../airborne-motion/gymnastics-flight/prepareFreeze";
import { mass as prepareGymnasticsFrameMass } from "../gymnastics-support/prepare-gymnastics-frame/mass";
import { lie as gymnasticsMatLie } from "../gymnastics-support/gymnastics-mat/lie";
import { SETTLE as GYMNASTICS_MAT_SETTLE } from "../gymnastics-support/gymnastics-mat/SETTLE";
import { HOLD as GYMNASTICS_MAT_HOLD } from "../gymnastics-support/gymnastics-mat/HOLD";
import { contacts as gymnasticsTakeoffContacts } from "../gymnastics-support/gymnastics-takeoff/contacts";

/**
 * A high jump in the Fosbury flop: a one-foot take-off, a half turn that puts
 * the back to the bar, a backward lay-out over it with the back arched, the
 * legs lifted after the hips pass, and a landing on the back. The author may
 * name the final support foot of an incoming approach (World Athletics TR27).
 * The foot must already be planted.
 *
 * The take-off is the jump's push-off (`GymnasticsTakeoff`), aimed so the
 * centre of mass peaks at the bar axis plus the authored reserve. It comes down
 * at the landing place at the height it has lying on its back there. The flight
 * is ballistic in the centre of mass (`GymnasticsFlight`), and its rotation
 * runs through the whole flight from the take-off, as the angular momentum a
 * flop builds during the take-off (Dapena 1980, "Mechanics of rotation in the
 * Fosbury-flop", Med Sci Sports Exerc 12:45-53: most of the somersault's
 * angular momentum is made on the ground) is kept in the air: the half turn
 * about the vertical eased over the whole rise, so the back is to the bar at
 * the apex, and the backward somersault about the body's left axis eased in
 * over the first half of the rise and then at a constant rate, level at the
 * apex and kept to the touchdown. The two overlap from the take-off on; turning
 * them one after the other, each in a fraction of the rise, spun the body
 * upright to inverted in a frame or two. The arch is keyed: the joints go from
 * the take-off's to `arched` at the apex and to `piked`, the legs lifted, after
 * it. The body comes down when the lowest of its shapes reaches the landing
 * surface, and lies on its back there (`GymnasticsMat`).
 *
 * The bar is the scene's high jump, a prop whose `bar` affordance is the
 * crossbar (`createHighJump`'s). Its axis is read where the prop stands at the
 * action's start. The requested apex must exceed the take-off centre and fit
 * within the vertical take-off speed bound `RISE`. The horizontal take-off
 * speed is not stated: it follows from the landing place the author gives,
 * which world-class finalists reach leaving the floor at 4.14 ± 0.37 m/s (the
 * same table of Nicholson et al. 2022).
 *
 * A run-up is a `run`, curved by its `via` points, cut at the take-off foot's
 * footfall (`accepts`). The take-off foot is then the one the run has planted,
 * it must be the foot farther from the bar (`admitHighJumpApproach`), and the
 * landing place may ask for no more horizontal take-off speed than the run-up
 * brings: a plant trades run-up speed for lift.
 *
 * First pass: no lean into the curve or the take-off; the arms do not lead; the
 * angular momentum appears at the take-off instead of being built over the
 * push; the apex falls where the landing place puts it, the crossbar's plane
 * can be reached before or after that apex. The `barCrossing` event records the
 * centre's passage within the physical span, when present. The push-off's own
 * flight, which aims the take-off, leaves 20 to 24 mm from its take-off pose,
 * so the flight starts from that pose's centre with the vertical speed for the
 * requested apex, and the body does not step at the take-off.
 *
 * Events: `takeoff`, `apex`, optional `barCrossing`, `touchdown`, `settled`,
 * `relax`.
 */
export function planHighJump(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHighJump.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const model: IAutoMovieResolveCenterOfMass.IModel =
    gymnasticsFlightModel(body);
  const prepareFrame: ReturnType<typeof prepareGymnasticsFrame> =
    prepareGymnasticsFrame(body, model);
  const p: IAutoMovieMotionHumanHighJump.IParams = context.params;
  const surface: number = p.to.y;
  const cross: IHighJumpBar = highJumpBar(context, p.bar);
  const bar: number = cross.point.y;
  const reserve: number = AutoMovieMotionHumanRefusal.Bound.least(
    "apexReserve",
    p.apexReserve ?? 0,
    0,
    "m",
  );
  const apex: number = bar + reserve;

  // A jump cut from a run (`AthleticsRunUp`) takes off from the foot
  // farther from the bar (`highJumpBar.admit`).
  const approach: ITrackRunUp | undefined = readTrackRunUp(
    context,
    0,
    "takeoffFoot",
    p.takeoffFoot,
  );
  if (approach !== undefined) admitHighJumpApproach(cross, approach);
  /**
   * Bound the requested apex against the observed takeoff centre.
   */
  function riseFrom(height: number): number {
    AutoMovieMotionHumanRefusal.Bound.above(
      "bar",
      bar,
      height - reserve,
      "m",
    );
    const speed: number = Math.sqrt(
      2 * AutoMovieEngineGravity.STANDARD * (apex - height),
    );
    if (speed > RISE) {
      const ceiling: number =
        height + (RISE * RISE) / (2 * AutoMovieEngineGravity.STANDARD);
      if (reserve > 0 && ceiling >= bar)
        AutoMovieMotionHumanRefusal.Bound.within(
          "apexReserve",
          reserve,
          0,
          ceiling - bar,
          "m",
        );
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "bar",
        value: bar,
        feasible: {
          kind: "range",
          minimum: height - reserve,
          maximum: ceiling - reserve,
          unit: "m",
          open: "minimum",
        },
        reason: `the requested apex at ${apex.toFixed(2)} m needs a vertical take-off speed of ${speed.toFixed(2)} m/s, past ${RISE}`,
        fix: "lower the bar or reduce the apex reserve",
      });
    }
    return speed;
  }

  // The centre's height lying on the back on the surface.
  const supine: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: context.entry.posture.yaw,
    pitch: LIE_DOWN_POSES.supine.pitch,
    roll: 0,
    joints: LIE_DOWN_POSES.supine.joints,
    limbs: {},
  };
  const lying: number =
    surface +
    ((): number => {
      const projection: IAutoMovieMotionHumanPosture.Projection =
        body.projection;
      return gymnasticsFlightPrepareCentre(
        body,
        model,
      )({
        ...supine,
        root: {
          x: 0,
          y: prepareHumanFloorRestHeight(body)(supine, projection),
          z: 0,
        },
      }).y;
    })();

  // The take-off: the centre reaches the requested apex and comes down at the
  // landing place at its lying height.
  const takeoff: IAutoMovieMotionHumanGymnasticsTakeoff.ITakeoff =
    planTakeoff(
      context,
      (centre: IAutoMovieVector3): IAutoMovieVector3 => {
        const vy: number = riseFrom(centre.y);
        const time: number = gymnasticsFlightFall(centre.y, vy, lying)!;
        return {
          x: (p.to.x - centre.x) / time,
          y: vy,
          z: (p.to.z - centre.z) / time,
        };
      },
      p.takeoffFoot ?? approach?.foot,
    );
  const off: number = takeoff.end;
  // The flight leaves from the take-off posture's own centre, so the body
  // does not step at the take-off where the push-off's flight, which the
  // launch is read from, does not meet its take-off pose. Its vertical
  // speed takes that centre to the requested apex.
  const launchFrame: IPlanLaunchFrameResult = ((): IPlanLaunchFrameResult => {
    const projection: IAutoMovieMotionHumanPosture.Projection =
      body.projection;
    const frozen: ReturnType<
      ReturnType<typeof gymnasticsFlightPrepareFreeze>
    > = gymnasticsFlightPrepareFreeze(body)(
      takeoff.plan.posture(off, projection),
    );
    const centreOf: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace
    > = AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(
      model,
    );
    return {
      posture: frozen.posture,
      centre: centreOf(body.colliderBones.map(frozen.pose)),
    };
  })();
  const from: IAutoMovieMotionHumanPosture = launchFrame.posture;
  const c0: IAutoMovieVector3 = launchFrame.centre;
  const v: IAutoMovieVector3 = {
    ...takeoff.velocity,
    y: riseFrom(c0.y),
  };
  const rising: number = v.y / AutoMovieEngineGravity.STANDARD;

  // A plant converts run-up speed into lift and loses horizontal speed
  // (world-class finalists leave at 4.14 m/s from faster approaches,
  // Nicholson et al. 2022, Table 3), so the landing place may not ask for
  // more horizontal speed than the approach brings.
  const across: number = Math.hypot(v.x, v.z);
  if (approach !== undefined && across > approach.speed)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "to",
      value: across,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: approach.speed,
        unit: "m/s",
      },
      reason: `the landing place asks for ${across.toFixed(2)} m/s across the floor at the take-off, more than the ${approach.speed.toFixed(2)} m/s the approach brings`,
      fix: "land nearer the take-off, or run the approach faster",
    });

  const { flying, down }: ReturnType<typeof highJumpFlight> = highJumpFlight({
    body,
    from,
    arch: prepareHighJumpArch(body),
    pike: prepareHighJumpPike(body),
    prepareFrame,
    placeMass: prepareGymnasticsFrameMass(body, model),
    c0,
    v,
    rising,
    surface,
    bar,
  });
  const landing: ReturnType<typeof gymnasticsMatLie> = gymnasticsMatLie({
    body,
    model,
    from: flying(down),
    velocity: {
      x: v.x,
      y: v.y - AutoMovieEngineGravity.STANDARD * down,
      z: v.z,
    },
    height: surface,
  });

  const touchdown: number = off + down;
  const settled: number = touchdown + GYMNASTICS_MAT_SETTLE;
  const duration: number = settled + GYMNASTICS_MAT_HOLD;
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    ...gymnasticsTakeoffContacts(takeoff, duration),
    {
      part: "back",
      kind: "lie",
      start: touchdown / duration,
      end: 1,
      support:
        p.on === undefined
          ? { kind: "ground" }
          : { kind: "prop", subject: p.on },
    },
  ];
  const events: IAutoMovieMotionEvent[] = [
    { name: "takeoff", time: off },
    { name: "apex", time: (off + rising) },
    { name: "touchdown", time: touchdown },
    { name: "settled", time: settled },
    { name: "relax", time: settled },
  ];
  // A ballistic flight has constant horizontal velocity, so the plane
  // time is exact even when the authored apex falls before or after it.
  const normal: IAutoMovieVector3 = {
    x: -cross.axis.z,
    y: 0,
    z: cross.axis.x,
  };
  const speed: number = AutoMovieEngineVector3.dot(v, normal);
  if (cross.length !== undefined && Math.abs(speed) > 1e-6) {
    const away: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      cross.point,
      c0,
    );
    const seconds: number = AutoMovieEngineVector3.dot(away, normal) / speed;
    const axis: IAutoMovieVector3 = { ...cross.axis, y: 0 };
    const along: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.scale(v, seconds),
        away,
      ),
      axis,
    );
    if (
      seconds > 0 &&
      off + seconds < touchdown &&
      Math.abs(along) <=
        (cross.length * AutoMovieEngineVector3.dot(axis, axis)) / 2
    ) {
      events.push({ name: "barCrossing", time: (off + seconds) });
      events.sort(
        (a: IAutoMovieMotionEvent, b: IAutoMovieMotionEvent): number =>
          a.time - b.time,
      );
    }
  }
  function preparePosture(
    channels?: readonly AutoMovieMotionHumanChannel[],
  ): IAutoMovieMotionHumanActionPlan.Read {
    const readTakeoff: IAutoMovieMotionHumanActionPlan.Read =
      channels === undefined
        ? takeoff.plan.posture
        : (takeoff.plan.preparePosture?.(channels) ?? takeoff.plan.posture);
    return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
      t = Math.min(duration, Math.max(0, t));
      if (t <= off) return readTakeoff(t, projection, evaluation);
      if (t < touchdown) return flying(t - off, projection);
      return landing(t - touchdown, projection);
    };
  }
  return {
    end: duration,
    events,
    contacts,
    contact: "apex",
    base: { kind: "lying" },
    posture: preparePosture(),
    ...(takeoff.plan.preparePosture === undefined ? {} : { preparePosture }),
  };
}

/**
 * The record of `IPlanLaunchFrameResult`'s site.
 */
type IPlanLaunchFrameResult = {
  posture: IAutoMovieMotionHumanPosture;
  centre: IAutoMovieVector3;
};

/**
 * The greatest vertical take-off speed, m/s: the world-class men's mean plus
 * two standard deviations, 4.65 + 2 × 0.20 (Nicholson, Jongerius, Tucker,
 * Thomas, Merlino and Bissas 2022, "The Association Between Hip-Shoulder
 * Separation Angles and Technique Characteristics in World-Class High
 * Jumpers", Front. Sports Act. Living 4:873526, Table 3: the 29 finalists of
 * the 2017 and 2018 World Championships, vertical centre-of-mass velocity at
 * take-off 4.65 ± 0.20 m/s for the men and 3.96 ± 0.17 for the women). The
 * two deviations are this law's choice, so a bar the best measured jumpers
 * clear is never refused.
 */
const RISE: number = 5.05;
