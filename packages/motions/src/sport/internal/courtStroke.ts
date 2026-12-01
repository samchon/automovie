import {
  AutoMovieEngineGravity,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionManner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { humanArmCarryCarried } from "../../compose/internal/humanArmCarryCarried";
import { humanBaseStill } from "../../compose/internal/humanBaseStill";
import { humanLegGoal } from "../../compose/internal/humanLegGoal";
import { humanPlacedJoint } from "../../compose/internal/humanPlacedJoint";
import { humanPlacedShoulders } from "../../compose/internal/humanPlacedShoulders";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { motionClock } from "../../compose/internal/motionClock";
import { motionManner } from "../../compose/internal/motionManner";
import { lowerHumanPosture } from "../../posture/internal/lowerHumanPosture";
import { StrikingBlade } from "../../striking/internal/StrikingBlade";
import { StrikingHeld } from "../../striking/internal/StrikingHeld";
import { CourtStrokeProfiles } from "./CourtStrokeProfiles";
import { courtRacketWrist } from "./courtRacketWrist";
import { courtStrokeFeet } from "./courtStrokeFeet";
import { motionClockThrough } from "../../compose/internal/motionClockThrough";
import { prepareMotionClock } from "../../compose/internal/prepareMotionClock";
import { prepareMotionClockEnvelope } from "../../compose/internal/prepareMotionClockEnvelope";
import { motionMannerTime } from "../../compose/internal/motionMannerTime";
import { humanFramePrepare } from "../../posture/internal/humanFramePrepare";

/*
 * Plan the court athlete from entry stance through support, load, strike and
 * recovery. The planted foot targets stay fixed. A jump carries the feet on a
 * ballistic arc while the pelvis bends into landing over the new support. A
 * named held racket uses its actual face and longitudinal axis in the fitted
 * hand frame; one ball trajectory can use the exposed `stroke` event.
 * Parameter context: The body, actual entry stance, handedness and manner.
 * Parameter kind: The sport-specific support and stroke profile.
 * Parameter options: The optional explicit contact and held implement.
 * Returns: The motion, support windows and retained racket grip.
 * When a named implement is unavailable to the hand or a
 * constrained arm path cannot be fitted.
 */
export function courtStroke(
  context: Context,
  kind: CourtStrokeProfiles.Kind,
  options: IOptions,
): IAutoMovieMotionHumanActionPlan {
  const body: Context["body"] = context.body;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const profile: CourtStrokeProfiles.IProfile =
    CourtStrokeProfiles.VALUES[kind];
  const side: AutoMovieHumanSide = context.params.side ?? "right";
  const other: AutoMovieHumanSide = side === "right" ? "left" : "right";
  const handed: number = side === "left" ? 1 : -1;
  const size: number = body.measure.stature;
  const arm: number = body.measure.upperArm + body.measure.forearm;
  const scale: number = Math.sqrt(size / REFERENCE_STATURE);
  const manner: IAutoMovieMotionManner.IModifiers = motionManner(
    context,
    context.params.manner,
  );
  const ready: number = profile.beats[0] * scale;
  const impact: number = ready + profile.beats[1] * scale;
  const recovery: number = profile.beats[2] * scale;
  const end: number = impact + recovery;
  const halfFlight: number = (profile.air * scale) / 2;
  const clock: IAutoMovieMotionClock = motionMannerTime(
    motionClock(end, [
      { name: "stepStart", seconds: ready * 0.18 },
      { name: "plant", seconds: ready * 0.86 },
      { name: "ready", seconds: ready },
      { name: "strokeStart", seconds: ready },
      { name: "stroke", seconds: impact },
      ...(halfFlight > 0
        ? [
            { name: "takeoff", seconds: impact - halfFlight },
            { name: "landing", seconds: impact + halfFlight },
          ]
        : []),
      { name: "strokeEnd", seconds: impact + recovery * 0.56 },
      { name: "relax", seconds: impact + recovery * 0.67 },
    ]),
    manner,
    { holds: [], fixed: halfFlight > 0 ? ["takeoff", "stroke"] : [] },
  );
  const duration: number = clock.duration;
  const frame: ReturnType<typeof humanFramePrepare> = humanFramePrepare({
    origin: entry.root,
    yaw: entry.yaw,
  });
  function local(
    [x, y, z]: CourtStrokeProfiles.Offset,
    metre: number,
  ): IAutoMovieVector3 {
    return frame.direction({
      x: handed * x * metre,
      y: y * metre,
      z: z * metre,
    });
  }
  const step: IAutoMovieVector3 = local(
    [profile.step[0], 0, profile.step[1]],
    size * manner.extent,
  );
  const moves: boolean = AutoMovieEngineVector3.length(step) > 0;
  const lead: AutoMovieHumanSide = profile.sameFoot ? side : other;
  function footprint(
    foot: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanFoot.IPlacement {
    const from: IAutoMovieMotionHumanFoot.IPlacement = context.entry.feet[foot];
    return moves && foot === lead
      ? { ...from, ankle: AutoMovieEngineVector3.add(from.ankle, step) }
      : from;
  }
  const landings: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>
  > = {
    left: footprint("left"),
    right: footprint("right"),
  };
  const takeoff: number = halfFlight > 0 ? clock.at("takeoff") : 0;
  const landing: number = halfFlight > 0 ? clock.at("landing") : 0;
  function airborne(t: number): boolean {
    return t > takeoff && t < landing;
  }
  function lift(t: number): number {
    return airborne(t)
      ? AutoMovieEngineGravity.STANDARD * 0.5 * (t - takeoff) * (landing - t)
      : 0;
  }
  const extent: (s: number) => number = prepareMotionClockEnvelope(
    clock,
    ["start", "ready"],
    ["relax", "end"],
  );
  const transfer: (s: number) => number = prepareMotionClockEnvelope(
    clock,
    ["stepStart", "stroke"],
    ["relax", "end"],
  );
  const compression: (s: number) => number = prepareMotionClockEnvelope(
    clock,
    ["start", "ready"],
    [
      halfFlight > 0 ? "ready" : "strokeStart",
      halfFlight > 0 ? "takeoff" : "strokeEnd",
    ],
  );
  const turn: (t: number) => number = prepareMotionClock(
    clock,
    "ready",
    "stroke",
  ).progress;
  const absorbing: ((t: number) => number) | undefined =
    halfFlight > 0
      ? prepareMotionClockEnvelope(
          clock,
          ["landing", "relax"],
          ["relax", "end"],
        )
      : undefined;
  const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
    start: 0,
    ready: clock.at("ready"),
    relax: clock.at("relax"),
    end: duration,
  };
  function nominalPosture(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture {
    const weight: number = extent(t);
    const u: number = turn(t);
    function phaseAngle(axis: NominalPosturePhaseAngleAxis): number {
      return (
        weight *
        (profile.chamber[axis] +
          (profile.hit[axis] - profile.chamber[axis]) * u)
      );
    }
    const horizontal: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      step,
      0.5 * transfer(t),
    );
    const absorb: number =
      absorbing === undefined ? 0 : absorbing(t) * 0.55;
    return StrikingBlade.turned(
      {
        ...posture,
        root: AutoMovieEngineVector3.add(posture.root, {
          ...horizontal,
          y: lift(t) - size * profile.sink * (compression(t) + absorb),
        }),
        yaw: posture.yaw + handed * phaseAngle(0),
        pitch: posture.pitch + phaseAngle(2),
      },
      handed * phaseAngle(1),
    );
  }
  const touchdown: IAutoMovieMotionHumanPosture | undefined =
    halfFlight > 0 ? nominalPosture(entry, landing) : undefined;
  const drop: number =
    touchdown !== undefined
      ? touchdown.root.y -
        lowerHumanPosture(body, {
          ...touchdown,
          limbs: {
            leftLeg: humanLegGoal(
              body,
              touchdown,
              "left",
              landings.left,
              true,
            ),
            rightLeg: humanLegGoal(
              body,
              touchdown,
              "right",
              landings.right,
              true,
            ),
          },
        }).root.y
      : 0;
  const settle: ((s: number) => number) | undefined =
    drop > 0
      ? prepareMotionClockEnvelope(
          clock,
          ["stroke", "landing"],
          ["relax", "end"],
        )
      : undefined;
  function postureAt(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture {
    const nominal: IAutoMovieMotionHumanPosture = nominalPosture(posture, t);
    if (settle === undefined) return nominal;

    // Bring the hips to a reachable height by touchdown. Both sole paths
    // retain their original anchors and meet them at the landing event.
    return {
      ...nominal,
      root: { ...nominal.root, y: nominal.root.y - drop * settle(t) },
    };
  }
  const { primitives: feet, contacts }: ReturnType<typeof courtStrokeFeet> =
    courtStrokeFeet({
      body,
      stance: context.entry.feet,
      landings,
      stepFoot: moves ? lead : undefined,
      clock,
      clearance: 0.035 * size,
      flight: { enabled: halfFlight > 0, takeoff, landing, airborne, lift },
    });
  const primitives: IAutoMovieMotionHumanPrimitive[] = [
    { channels: ["root", "trunk"], from: 0, to: duration, write: postureAt },
    ...feet,
  ];

  const face: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    local(profile.face, 1),
  );
  const rawAxis: IAutoMovieVector3 = local(profile.axis, 1);
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      rawAxis,
      AutoMovieEngineVector3.scale(
        face,
        AutoMovieEngineVector3.dot(rawAxis, face),
      ),
    ),
  );
  const drive: IAutoMovieVector3 = local(profile.drive, arm * manner.extent);
  const strike: number = clock.at("stroke");
  function straight(t: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.scale(
      drive,
      motionClockThrough(clock, ["ready", "stroke", "strokeEnd"], t) - 1,
    );
  }
  const dominant: IAutoMovieVector3 = local(profile.reach, arm);
  const finish: IAutoMovieVector3 | undefined =
    profile.finish === undefined
      ? undefined
      : AutoMovieEngineVector3.subtract(
          local(profile.finish, arm),
          AutoMovieEngineVector3.add(dominant, straight(clock.at("strokeEnd"))),
        );
  const recover: (t: number) => number =
    finish === undefined
      ? (): number => 0
      : prepareMotionClock(clock, "stroke", "strokeEnd").progress;
  const partner: IAutoMovieVector3 = local(profile.balance, arm);
  const middle: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(dominant, partner),
    0.5,
  );
  function centre(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    return humanPlacedShoulders(body, posture);
  }
  const tool: IAutoMovieMotionHumanStrikingHeld.ITool | undefined =
    options.implement === undefined
      ? undefined
      : courtRacketWrist.read(context, side, options.implement);
  const racket: ReturnType<typeof courtRacketWrist> | undefined =
    tool === undefined
      ? undefined
      : courtRacketWrist(
          context,
          tool,
          axis,
          face,
          local([0.4, -0.5, -0.2], 1),
        );
  const aim: (s: number) => number = prepareMotionClockEnvelope(
    clock,
    ["start", "stroke"],
    ["stroke", "relax"],
  );
  const stow: (s: number) => number = prepareMotionClock(
    clock,
    "stroke",
    "relax",
  ).progress;
  const zero: IAutoMovieVector3 = AutoMovieEngineVector3.create(0, 0, 0);

  // Convert the proposed wrist line to the actual racket face line using
  // the same rigid offsets the arm solver inverts for the held implement.
  const reach: IAutoMovieVector3 =
    racket === undefined
      ? dominant
      : AutoMovieEngineVector3.add(dominant, racket.faceOffset);
  const nominal: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    centre(postureAt(entry, strike)),
    profile.paired === true ? middle : reach,
  );
  const correction: IAutoMovieVector3 =
    options.contact === undefined
      ? zero
      : AutoMovieEngineVector3.subtract(options.contact, nominal);
  function handPoint(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    place: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    const through: IAutoMovieVector3 = straight(t);
    const eased: number = recover(t);

    // The strike keeps its carried speed at contact. The free follow-through
    // curves towards a shoulder-relative finish as the world mark fades.
    const path: IAutoMovieVector3 =
      finish === undefined
        ? through
        : AutoMovieEngineVector3.add(
            through,
            AutoMovieEngineVector3.scale(finish, eased),
          );
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(centre(posture), place),
      AutoMovieEngineVector3.add(
        path,
        AutoMovieEngineVector3.scale(correction, extent(t) * (1 - eased)),
      ),
    );
  }
  function balanceHand(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> {
    const shoulder: IAutoMovieVector3 = humanPlacedJoint(
      body,
      posture,
      `${other}UpperArm`,
    );
    const own: ReturnType<typeof humanFramePrepare> = humanFramePrepare({
      origin: shoulder,
      yaw: posture.yaw,
    });
    const [out, up, forward]: CourtStrokeProfiles.Offset = profile.balance;
    const opened: number = turn(t);

    // The free hand opens on its own side of the rotating shoulder. A
    // reversed copy of the striking path would pull it across the chest.
    return {
      point: own.point({
        x: handed * out * arm * (0.72 + 0.28 * opened),
        y: up * arm,
        z: forward * arm * (1 - 0.4 * opened),
      }),
      facing: own.direction({ x: -handed * 0.65, y: 0.76, z: 0 }),
      forward: own.direction({ x: 0, y: 0.2, z: 1 }),
    };
  }

  for (const hand of [side, other]) {
    const rest: ReturnType<typeof humanArmAnglesAngles> =
      humanArmAnglesAngles(context.entry.pose, hand);
    const strikes: boolean = hand === side || profile.paired === true;
    const place: IAutoMovieVector3 = hand === side ? dominant : partner;
    if (hand === side && racket !== undefined) {
      // The tool stays in the hand throughout. Only the face needs a
      // precise world site at impact. The arm planner connects that narrow
      // window to the available entry and recovery configurations.
      const half: number = Math.min(
        RACKET_CONTACT_HALF,
        (strike - span.ready) / 2,
        (span.relax - strike) / 2,
      );
      const contactStart: number = strike - half;
      const contactEnd: number = strike + half;
      const gripClock: IAutoMovieMotionClock = motionClock(duration, [
        { name: "contactStart", seconds: contactStart },
        { name: "contactEnd", seconds: contactEnd },
      ]);
      primitives.push(
        humanArmCarryCarried({
          body,
          side: hand,
          from: 0,
          to: duration,
          rest,
          weight: prepareMotionClockEnvelope(
            gripClock,
            ["start", "contactStart"],
            ["contactEnd", "end"],
          ),
          span: { ...span, ready: contactStart, relax: contactEnd },
          goal: (
            posture: IAutoMovieMotionHumanPosture,
            t: number,
          ): IAutoMovieHumanLimbGoal =>
            racket.goal(posture, handPoint(posture, t, place), aim(t), stow(t)),
        }),
      );
    } else
      primitives.push(
        ...AutoMovieMotionHumanPlaced.arm({
          body,
          side: hand,
          from: 0,
          to: duration,
          rest,
          weight: extent,
          span,
          place: strikes
            ? (
                posture: IAutoMovieMotionHumanPosture,
                t: number,
              ): ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> => ({
                point: handPoint(posture, t, place),
                facing: face,
                forward: axis,
              })
            : balanceHand,
        }),
      );
  }

  const plan: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base: humanBaseStill(duration, entry, contacts),
    clock,
    primitives,
    contact: "stroke",
  });
  return tool === undefined
    ? plan
    : {
        ...plan,
        contacts: [...plan.contacts, ...StrikingHeld.grips(tool)],
        holds: StrikingHeld.holds(context, tool),
      };
}

/*
 * The record of `IContext`'s site.
 */
type IContext = {
  side?: AutoMovieHumanSide;
  manner?: IAutoMovieMotionManner;
};

/*
 * Which registered action inputs the court stroke reads.
 */
type Context = IAutoMovieMotionHumanActionContext<IContext>;

/*
 * Optional elected working point and held racket for a stroke.
 */
interface IOptions {
  /*
   * Centre of the intended hand contact or racket face, world metres.
   */
  readonly contact?: IAutoMovieVector3;
  /*
   * Subject held in the hitting hand from a previous pickup.
   */
  readonly implement?: string;
}

/*
 * Reference stature for the profile's film-time values, metres.
 */
const REFERENCE_STATURE: number = 1.75;
/*
 * Half of the provisional racket contact window, in film seconds.
 */
const RACKET_CONTACT_HALF: number = 0.018;

/*
 * The alternatives of `NominalPosturePhaseAngleAxis`'s site.
 */
type NominalPosturePhaseAngleAxis = 0 | 1 | 2;
