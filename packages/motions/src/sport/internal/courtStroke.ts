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

import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { humanArmCarryCarried } from "../../compose/internal/humanArmCarryCarried";
import { humanBaseStill } from "../../compose/internal/humanBaseStill";
import { humanPlacedArm } from "../../compose/internal/humanPlacedArm";
import { motionClock } from "../../internal/phase-clock/motionClock";
import { motionManner } from "../../compose/internal/motionManner";
import { motionMannerTime } from "../../internal/phase-clock/motionMannerTime";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { prepareHumanPlacedJoint } from "../../compose/internal/prepareHumanPlacedJoint";
import { prepareHumanPlacedShoulders } from "../../compose/internal/prepareHumanPlacedShoulders";
import {
  prepareLiveHumanLegGoal as prepareHumanLegGoal,
} from "../../compose/internal/prepareLiveHumanLegGoal";
import { prepareMotionClock } from "../../compose/internal/prepareMotionClock";
import { prepareMotionClockThrough } from "../../compose/internal/prepareMotionClockThrough";
import { prepareHumanFrame } from "../../posture/internal/prepareHumanFrame";
import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import { StrikingBlade } from "../../striking/internal/StrikingBlade";
import { StrikingHeld } from "../../striking/internal/StrikingHeld";
import { CourtStrokeProfiles } from "./CourtStrokeProfiles";
import { courtRacketWrist } from "./courtRacketWrist";
import { courtStrokeFeet } from "./courtStrokeFeet";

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
      { name: "stepStart", time: ready * 0.18 },
      { name: "plant", time: ready * 0.86 },
      { name: "ready", time: ready },
      { name: "strokeStart", time: ready },
      { name: "stroke", time: impact },
      ...(halfFlight > 0
        ? [
            { name: "takeoff", time: impact - halfFlight },
            { name: "landing", time: impact + halfFlight },
          ]
        : []),
      { name: "strokeEnd", time: impact + recovery * 0.56 },
      { name: "relax", time: impact + recovery * 0.67 },
    ]),
    manner,
    { holds: [], fixed: halfFlight > 0 ? ["takeoff", "stroke"] : [] },
  );
  const duration: number = clock.end;
  const frame: ReturnType<typeof prepareHumanFrame> = prepareHumanFrame({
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
  const takeoff: number = halfFlight > 0 ? clock.time("takeoff") : 0;
  const landing: number = halfFlight > 0 ? clock.time("landing") : 0;
  function airborne(t: number): boolean {
    return t > takeoff && t < landing;
  }
  function lift(t: number): number {
    return airborne(t)
      ? AutoMovieEngineGravity.STANDARD * 0.5 * (t - takeoff) * (landing - t)
      : 0;
  }
  const extent: (s: number) => number = clock.envelope(
    ["start", "ready"],
    ["relax", "end"],
  );
  const transfer: (s: number) => number = clock.envelope(
    ["stepStart", "stroke"],
    ["relax", "end"],
  );
  const compression: (s: number) => number = clock.envelope(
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
      ? clock.envelope(["landing", "relax"], ["relax", "end"])
      : undefined;
  const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
    start: 0,
    ready: clock.time("ready"),
    relax: clock.time("relax"),
    end: duration,
  };
  const sink: number = size * profile.sink;
  const yaw: number = profile.chamber[0];
  const yawChange: number = profile.hit[0] - yaw;
  const pitch: number = profile.chamber[2];
  const pitchChange: number = profile.hit[2] - pitch;
  const chamber: number = profile.chamber[1];
  const turnChange: number = profile.hit[1] - chamber;
  const turned = StrikingBlade.prepareTurned(1);
  function nominalPosture(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture {
    const weight: number = extent(t);
    const u: number = turn(t);

    const horizontal: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      step,
      0.5 * transfer(t),
    );
    const absorb: number = absorbing === undefined ? 0 : absorbing(t) * 0.55;
    return turned(
      {
        ...posture,
        root: AutoMovieEngineVector3.add(posture.root, {
          ...horizontal,
          y: lift(t) - sink * (compression(t) + absorb),
        }),
        yaw: posture.yaw + handed * (weight * (yaw + yawChange * u)),
        pitch: posture.pitch + weight * (pitch + pitchChange * u),
      },
      handed * (weight * (chamber + turnChange * u)),
    );
  }
  const touchdown: IAutoMovieMotionHumanPosture | undefined =
    halfFlight > 0 ? nominalPosture(entry, landing) : undefined;
  const drop: number =
    touchdown !== undefined
      ? touchdown.root.y -
        prepareLowerHumanPosture(body)()({
          ...touchdown,
          limbs: {
            leftLeg: prepareHumanLegGoal(body, "left")(
              touchdown,
              landings.left,
              true,
            ),
            rightLeg: prepareHumanLegGoal(body, "right")(
              touchdown,
              landings.right,
              true,
            ),
          },
        }).root.y
      : 0;
  const settle: ((s: number) => number) | undefined =
    drop > 0
      ? clock.envelope(["stroke", "landing"], ["relax", "end"])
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
    { channels: ["root", "trunk"], start: 0, end: duration, write: postureAt },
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
  const strike: number = clock.time("stroke");
  const through = prepareMotionClockThrough(clock, [
    "ready",
    "stroke",
    "strokeEnd",
  ]);
  function straight(t: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.scale(drive, through(t) - 1);
  }
  const dominant: IAutoMovieVector3 = local(profile.reach, arm);
  const finish: IAutoMovieVector3 | undefined =
    profile.finish === undefined
      ? undefined
      : AutoMovieEngineVector3.subtract(
          local(profile.finish, arm),
          AutoMovieEngineVector3.add(
            dominant,
            straight(clock.time("strokeEnd")),
          ),
        );
  const recover: (t: number) => number =
    finish === undefined
      ? (): number => 0
      : prepareMotionClock(clock, "stroke", "strokeEnd").progress;
  const partner: IAutoMovieVector3 = local(profile.balance, arm);

  const centre = prepareHumanPlacedShoulders(body);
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
  const aim: (s: number) => number = clock.envelope(
    ["start", "stroke"],
    ["stroke", "relax"],
  );
  const stow: (s: number) => number = prepareMotionClock(
    clock,
    "stroke",
    "relax",
  ).progress;
  const correction: IAutoMovieVector3 =
    options.contact === undefined
      ? AutoMovieEngineVector3.create(0, 0, 0)
      : contactCorrection(options.contact);

  function contactCorrection(contact: IAutoMovieVector3): IAutoMovieVector3 {
    // Convert the wrist line to the actual racket face line using the same
    // offsets the arm solver inverts for the held implement.
    const reach: IAutoMovieVector3 =
      profile.paired === true
        ? AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.add(dominant, partner),
            0.5,
          )
        : racket === undefined
          ? dominant
          : AutoMovieEngineVector3.add(dominant, racket.faceOffset);
    const nominal: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      centre(postureAt(entry, strike)),
      reach,
    );
    return AutoMovieEngineVector3.subtract(contact, nominal);
  }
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
  const otherShoulder = prepareHumanPlacedJoint(body, `${other}UpperArm`);
  const [out, up, forward]: CourtStrokeProfiles.Offset = profile.balance;
  const balanceOut: number = handed * out * arm;
  const balanceUp: number = up * arm;
  const balanceForward: number = forward * arm;
  const balanceFacing: IAutoMovieVector3 = { x: -handed * 0.65, y: 0.76, z: 0 };
  function balanceHand(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> {

    const own: ReturnType<typeof prepareHumanFrame> = prepareHumanFrame({
      origin: otherShoulder(posture),
      yaw: posture.yaw,
    });
    const opened: number = turn(t);

    // The free hand opens on its own side of the rotating shoulder. A
    // reversed copy of the striking path would pull it across the chest.
    return {
      point: own.point({
        x: balanceOut * (0.72 + 0.28 * opened),
        y: balanceUp,
        z: balanceForward * (1 - 0.4 * opened),
      }),
      facing: own.direction(balanceFacing),
      forward: own.direction({ x: 0, y: 0.2, z: 1 }),
    };
  }

  for (const hand of [side, other]) {
    const rest: ReturnType<ReturnType<typeof prepareHumanArmAnglesAngles>> =
      prepareHumanArmAnglesAngles(hand)(context.entry.pose);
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
        { name: "contactStart", time: contactStart },
        { name: "contactEnd", time: contactEnd },
      ]);
      primitives.push(
        humanArmCarryCarried({
          body,
          side: hand,
          start: 0,
          end: duration,
          rest,
          weight: gripClock.envelope(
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
        ...humanPlacedArm({
          body,
          side: hand,
          start: 0,
          end: duration,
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
