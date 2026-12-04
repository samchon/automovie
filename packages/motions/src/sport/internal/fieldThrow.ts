import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionKey,
  IAutoMovieAffordance,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanFieldThrow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropLaunch,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { humanBaseStill } from "../../compose/internal/humanBaseStill";
import { motionClock } from "../../internal/phase-clock/motionClock";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { placeHumanLeg } from "../../compose/internal/placeHumanLeg";
import { prepareExerciseKeyBlend } from "../../internal/exercise-keys/prepareExerciseKeyBlend";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHumanFootPivotPlacement } from "../../posture/internal/prepareHumanFootPivotPlacement";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import type { ITrackRunUp } from "../../internal/track-approach/ITrackRunUp";
import { readTrackRunUp } from "../../internal/track-approach/readTrackRunUp";
import { fieldThrowKeys } from "./fieldThrowKeys";

/*
 * A field event's throw. In a circle the feet stand in the power position
 * across it, their balls pivoting while the body turns over them by the event's
 * turn; the javelin is cut from a run at the block foot's footfall
 * (`AthleticsRunUp`) and turns no further. The body's joints go from the
 * event's wind key to its release key and back to standing (`fieldThrowKeys`).
 * The implement rides the throwing hand to the release and is launched there
 * (`launches`) from its held frame at the release angle `EVENTS[event].angle`,
 * with the drag-free speed `v^2 = g d^2 / (2 cos^2 a (h + d tan a))` that lands
 * it at the authored distance, measured from the circle's inside edge or the
 * arc (World Athletics TR 33.12, 34.5).
 *
 * Refused: an implement the hands do not hold, a foot touching outside the
 * circle or past the arc (a foul, TR 33.2 and TR 32.16), and a distance needing
 * more speed than `EVENTS[event].speed`.
 *
 * First pass: the turns pivot on both balls in the power position rather than
 * the single-support steps of the elite technique; the hand's own motion is
 * keyed, so its speed at the release is not the launch's.
 *
 * Events: `windup`, `release`, `recover`.
 */
export namespace fieldThrow {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionKey = "athleticThrow";

  /*
   * Cancel table: once recovered, into standing or walking.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    stand: [
      {
        window: { start: "recover", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: 0.25,
      },
    ],
    walk: [
      {
        window: { start: "recover", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: 0.25,
      },
    ],
  };

  /*
   * What may be cut into a throw: a run, for the javelin's approach.
   */
  export const accepts: IAutoMovieMotionHumanActionLaw["accepts"] = {
    run: [
      {
        window: { start: 0, end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: 0.1,
      },
    ],
  };

  /*
   * One event's figures.
   */
  export interface IEvent {
    /*
     * The body's turn over the feet before the release, degrees.
     */
    turn: number;

    /*
     * Seconds of that turn.
     */
    seconds: number;

    /*
     * The release angle above the horizontal, degrees.
     */
    angle: number;

    /*
     * The greatest release speed the event admits, m/s.
     */
    speed: number;
  }

  /*
   * The events: turns of half, one and a half and three and a half turns (the
   * shot's turn to the front, the discus' 1.5 turns, the hammer's three turns
   * and its turn into the release; provisional seconds), the optimum release
   * angles measured for each (shot 37, Linthorne 2001, J Sports Sci 19:359;
   * discus 35, Leigh, Gross, Li and Yu 2008, J Sports Sci 26:1021; hammer 40,
   * Dapena 1984, J Biomech 17:553; javelin 33, Morriss and Bartlett 1996,
   * Sports Med 21:438), and release speeds a little above the world-record
   * throws' (about 14, 25, 30 and 30 m/s).
   */
  export const EVENTS: Readonly<
    Record<IAutoMovieMotionHumanFieldThrow.Event, IEvent>
  > = {
    shot: { turn: 180, seconds: 0.5, angle: 37, speed: 14.5 },
    discus: { turn: 540, seconds: 1.2, angle: 35, speed: 26 },
    hammer: { turn: 1260, seconds: 2.4, angle: 40, speed: 30 },
    javelin: { turn: 0, seconds: 0, angle: 33, speed: 31 },
  };

  /*
   * Seconds from the end of the turn to the release (provisional, a delivery's
   * tenths of a second).
   */
  export const DELIVER: number = 0.25;

  /*
   * Seconds from the release back to standing (provisional).
   */
  export const RECOVER: number = 0.8;

  /*
   * Plan a throw.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When no hand holds the implement, the area lacks its
   * contact, a foot falls outside the circle or past the arc, the distance is
   * not positive, or the distance needs more than the event's release speed.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFieldThrow.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanFieldThrow.IParams = context.params;
    const body: IAutoMovieMotionHumanBody = context.body;
    const spec: IEvent = EVENTS[p.event];
    AutoMovieMotionHumanRefusal.Bound.above("distance", p.distance, 0, "m");
    const side: AutoMovieHumanSide | undefined =
      context.entry.holds.right === p.implement
        ? "right"
        : context.entry.holds.left === p.implement
          ? "left"
          : undefined;
    if (side === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "implement",
        value: p.implement,
        reason: `no hand holds ${p.implement}`,
        fix: "pick the implement up before the throw",
      });
    const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
    const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
      context,
      side,
      p.implement,
    );

    // The area: its contact, its centre and the throw's direction.
    const read: IAutoMovieMotionHumanPropReader = context.prop(p.area);
    const placed: IAutoMovieRigidTransform = read.frame(context.offset);
    const id: string = p.event === "javelin" ? "arc" : "circle";
    const contact: IAutoMovieAffordance | undefined = (
      read.prop.affordances ?? []
    ).find((a: IAutoMovieAffordance): boolean => a.id === id);
    if (contact === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "area",
        value: p.area,
        reason: `${p.area} declares no ${id}`,
        fix: "name a throwing circle or javelin runway, as AutoMovieArchetypeThrowingCircle.create builds",
      });
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      placed.position,
      AutoMovieEngineQuaternion.rotateVector(
        placed.rotation,
        contact.frame.translation,
      ),
    );
    const ahead: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      placed.rotation,
      {
        x: 0,
        y: 0,
        z: 1,
      },
    );
    const yaw: number = (Math.atan2(ahead.x, ahead.z) * 180) / Math.PI;

    // The javelin is cut from a run at the non-throwing foot's footfall.
    const leg: number = body.measure.thigh + body.measure.shank;
    const approach: ITrackRunUp | undefined =
      p.event === "javelin"
        ? readTrackRunUp(context, 0, "approach", other)
        : undefined;
    if (p.event === "javelin" && approach === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "approach",
        value: context.entry.from?.family ?? "none",
        feasible: { kind: "alternatives", values: ["run"] },
        reason: "a javelin is thrown out of a run",
        fix: `run, and cut the run at the ${other} foot's footfall`,
      });
    // Each foot pivots on the ball the entry planted it on: the thrower is
    // placed in the stance the throw turns over. A javelin's rear foot,
    // still in the air at the block, comes down on the ground beneath it.
    const ball: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
      left: {
        ...prepareHumanFootPoint(body, "left", "ball")()(
          context.entry.feet.left,
        ),
        y: centre.y,
      },
      right: {
        ...prepareHumanFootPoint(body, "right", "ball")()(
          context.entry.feet.right,
        ),
        y: centre.y,
      },
    };
    const middle: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      ball.left,
      ball.right,
    )(0.5);

    // Each foot keeps the turn it was entered with off the body's heading
    // (its toe-out) while it pivots, so the throw starts on the feet as
    // they stand.
    const facing: number = yaw - spec.turn;
    const out: Record<AutoMovieHumanSide, number> = {
      left: AutoMovieEngineMath.wrapDegrees(
        humanFootHeading(context.entry.feet.left.rotation) - facing,
      ),
      right: AutoMovieEngineMath.wrapDegrees(
        humanFootHeading(context.entry.feet.right.rotation) - facing,
      ),
    };
    function prepareFoot(
      s: AutoMovieHumanSide,
    ): (heading: number) => IAutoMovieMotionHumanFoot.IPlacement {
      const pivot = prepareHumanFootPivotPlacement(body, s, {
        type: "socket",
        socket: "ball",
      });
      const point: IAutoMovieVector3 = ball[s];
      const toeOut: number = out[s];
      return (heading) => pivot(point, heading + toeOut, 0);
    }
    const footAt = { left: prepareFoot("left"), right: prepareFoot("right") };

    // A foot touching outside the circle, or past the arc, is a foul.
    const radius: number =
      p.event === "javelin"
        ? (contact.depth ?? 8)
        : (contact.width ?? 2.135) / 2;
    const middleOfArc: IAutoMovieVector3 =
      p.event === "javelin"
        ? AutoMovieEngineVector3.subtract(
            centre,
            AutoMovieEngineVector3.scale(ahead, radius),
          )
        : centre;
    // Read on the feet as entered and as turned to the release.
    for (const s of ["left", "right"] as const) {
      const checks = {
        heel: prepareHumanFootPoint(body, s, "heel")(),
        toe: prepareHumanFootPoint(body, s, "toe")(),
      };
      for (const foot of [context.entry.feet[s], footAt[s](yaw)])
        for (const point of ["heel", "toe"] as const) {
          const at: IAutoMovieVector3 = checks[point](foot);
          const out: number =
            Math.hypot(at.x - middleOfArc.x, at.z - middleOfArc.z) - radius;
          const beyond: boolean =
            p.event === "javelin"
              ? out > 0 &&
                AutoMovieEngineVector3.dot(
                  AutoMovieEngineVector3.subtract(at, middleOfArc),
                  ahead,
                ) > 0
              : out > 0;
          if (beyond)
            throw new AutoMovieMotionHumanRefusal({
              kind: "parameter",
              axis: "area",
              value: out,
              feasible: { kind: "range", minimum: null, maximum: 0, unit: "m" },
              reason: `the ${s} ${point} lands ${(out * 1000).toFixed(0)} mm ${p.event === "javelin" ? "past the arc" : "outside the circle"}, a foul`,
              fix: "stand further inside the throwing area",
            });
        }
    }

    // The clock and the posture.
    const release: number = spec.seconds + DELIVER;
    const duration: number = release + RECOVER;
    const clock: IAutoMovieMotionClock = motionClock(duration, [
      { name: "windup", time: 0 },
      { name: "release", time: release },
      { name: "recover", time: duration },
    ]);
    const keys: fieldThrowKeys.IKeys = fieldThrowKeys(body, p.event, side);
    const enter = prepareExerciseKeyBlend(keys.wind, keys.release);
    const recover = prepareExerciseKeyBlend(keys.release, keys.stand);
    const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    function heading(t: number): number {
      return spec.seconds <= 0
        ? yaw
        : yaw -
            spec.turn * (1 - share(Math.min(1, Math.max(0, t / spec.seconds))));
    }
    function joints(t: number): IAutoMovieMotionHumanExerciseKey.IKey {
      return t <= spec.seconds
        ? keys.wind
        : t <= release
          ? enter(share((t - spec.seconds) / DELIVER))
          : recover(share(Math.min(1, (t - release) / RECOVER)));
    }
    const hipsRest: IAutoMovieVector3 =
      body.rest[AutoMovieEngineBoneIndex.hips]!;
    const hipsHeight: number =
      centre.y +
      Math.sqrt(
        Math.max(
          0,
          (0.95 * leg) ** 2 -
            (AutoMovieEngineVector3.distance(ball.left, ball.right) / 2) ** 2,
        ),
      ) +
      body.rest[AutoMovieEngineBoneIndex.leftFoot]!.y +
      (hipsRest.y - body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!.y);
    const hips: IAutoMovieVector3 = { ...middle, y: hipsHeight };
    function postureAt(
      base: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieMotionHumanPosture {
      const key: IAutoMovieMotionHumanExerciseKey.IKey = joints(t);
      const turned: IAutoMovieMotionHumanPosture = {
        ...base,
        yaw: heading(t),
        pitch: key.pitch,
        roll: 0,
        joints: { ...base.joints, ...key.joints },
      };
      return {
        ...turned,
        root: AutoMovieEngineVector3.subtract(
          hips,
          AutoMovieEngineQuaternion.rotateVector(
            humanPostureHeading(turned),
            hipsRest,
          ),
        ),
      };
    }
    const primitives: IAutoMovieMotionHumanPrimitive[] = [
      {
        channels: ["root", "trunk", "head", "leftArm", "rightArm"],
        reads: ["root", "trunk"],
        start: 0,
        end: duration,
        write: (
          posture: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanPosture => postureAt(posture, t),
      },
      ...(["left", "right"] as const).map(
        (s: AutoMovieHumanSide): IAutoMovieMotionHumanPrimitive => {
          const read = footAt[s];
          return placeHumanLeg({
            body,
            side: s,
            start: 0,
            end: duration,
            placement: (
              _: IAutoMovieMotionHumanPosture,
              t: number,
            ): IAutoMovieMotionHumanFoot.IPlacement => read(heading(t)),
            planted: (): boolean => true,
          });
        },
      ),
    ];

    // The release: the implement's frame on the released grip, launched at
    // the event's angle with the speed that lands it at the distance.
    const released: IAutoMovieMotionHumanPosture = postureAt(
      context.entry.posture,
      release,
    );
    const grip: IAutoMovieResolvedBones = preparePoseBones(
      body,
      HumanHand.frameBones(body, side, "grip"),
    )(prepareResolveHumanPosture(body)(released).pose);
    const hand: IAutoMovieResolvedBone =
      grip[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      HumanHand.prepareFrame(body, side, "grip")(grip).point,
      AutoMovieEngineQuaternion.rotateVector(
        hand.worldRotation,
        held.frame.position,
      ),
    );
    const landing: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      middleOfArc,
      AutoMovieEngineVector3.scale(ahead, radius + p.distance),
    );
    const flat: IAutoMovieVector3 = {
      x: landing.x - point.x,
      y: 0,
      z: landing.z - point.z,
    };
    const d: number = Math.hypot(flat.x, flat.z);
    const a: number = (spec.angle * Math.PI) / 180;
    const h: number = point.y - landing.y;
    const g: number = AutoMovieEngineGravity.STANDARD;
    const lift: number = h + d * Math.tan(a);
    const speed: number = Math.sqrt(
      (g * d * d) / (2 * Math.cos(a) ** 2 * Math.max(1e-9, lift)),
    );
    if (lift <= 0 || speed > spec.speed)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "distance",
        value: p.distance,
        reason: `the ${p.event} would leave the hand at ${speed.toFixed(1)} m/s for ${p.distance.toFixed(2)} m, past the event's ${spec.speed} m/s`,
        fix: "throw shorter",
      });
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(flat, 1 / d);
    const launch: IAutoMovieMotionPropLaunch = {
      prop: p.implement,
      time: release,
      point,
      velocity: {
        x: along.x * speed * Math.cos(a),
        y: speed * Math.sin(a),
        z: along.z * speed * Math.cos(a),
      },
      rotation: AutoMovieEngineQuaternion.multiply(
        hand.worldRotation,
        held.frame.rotation,
      ),
    };
    const plan: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
      base: humanBaseStill(duration, context.entry.posture, [
        ...(["left", "right"] as const).map(
          (s: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => ({
            part: `${s}Foot`,
            kind: "pivot",
            start: 0,
            end: 1,
            support: { kind: "ground" },
          }),
        ),
        {
          part: `${side}Hand`,
          kind: "grip",
          start: 0,
          end: release / duration,
          support: { kind: "prop", subject: p.implement },
        },
      ]),
      clock,
      primitives,
    });
    return { ...plan, launches: [launch] };
  }
}
