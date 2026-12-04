import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanHandshake,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPrehension,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IHandshakeMeetingRead } from "./IHandshakeMeetingRead";
import { AutoMovieMotionHumanMeeting } from "../../authoring/AutoMovieMotionHumanMeeting";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { prepareHumanGraspReachStanding } from "../../compose/internal/prepareHumanGraspReachStanding";
import { prepareHumanGripFingers } from "../../compose/internal/prepareHumanGripFingers";
import { prepareHumanTimingAimed } from "../../compose/internal/prepareHumanTimingAimed";
import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import { planStand } from "../../compose/locomotion/planStand";
import { preparePrehensionShape } from "../prehension/preparePrehensionShape";
import { preparePrehensionTransport } from "../prehension/preparePrehensionTransport";
import { readPrehensionPeak } from "../prehension/readPrehensionPeak";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { HANDSHAKE_AMPLITUDE } from "./HANDSHAKE_AMPLITUDE";
import { HANDSHAKE_FREQUENCY } from "./HANDSHAKE_FREQUENCY";
import { handshakePlayback } from "./handshakePlayback";
import { prepareHandshakeArm } from "./prepareHandshakeArm";
import { prepareHandshakeLean } from "./prepareHandshakeLean";
import { readHandshakeMeeting } from "./readHandshakeMeeting";

/*
 * Shaking hands with a partner: both bring the same hand's palm to one shared
 * point, clasp, pump together and let go.
 *
 * The goal is the meeting, not the arm: each palm socket is brought to the
 * point fitted between the two offering elbows, where
 * both forearms reach it with the upper arms as they offer (the taller of two
 * unequal partners extends the elbow and reaches down, lowering the upper arm
 * toward hanging before the arm straightens, the shorter flexes the elbow and
 * raises the forearm, and neither raises the upper arm), with the palm facing
 * the partner's palm across the line between the two people and the fingers
 * pointing at the partner along the line that halves the angle between the two
 * forearms, so two right hands meet web to web with their thumbs up; the two
 * hands then turn in their palms' planes together, the palms' contact
 * unchanged, to the pair of turns whose open hands keep every phalanx off the
 * other's forearm and which both arms reach best at the clasp and at the pump's
 * top and bottom alike (`AutoMovieMotionHumanMeeting.clasp`), so each hand's
 * fingers close round the other's hand. Inverse kinematics
 * solves each arm (`HumanHand.place`, the Final IK and Unreal Control Rig
 * practice of an effector socket on a world target), and through the clasp and
 * the pump the arm keeps the configuration it clasped in
 * (`HumanPosture.IGoal.reference`); the feet stay planted as the stand law
 * places them. Both partners read the point from one meeting record
 * (`handshakeMeeting`), computed once from the two shoulders, so the palms meet
 * without either reading the other's moving hand. A seated pair whose arms
 * alone fall short leans its trunks forward over the seat, the hand's target
 * first (`HumanSeatedReach`, Chan and Dubey 1995), the lean coming in over the
 * reach and going over the return. The comfortable reach is the
 * shoulder-to-palm distance of an arm offering a hand: the upper arm 30 degrees
 * forward of hanging and the elbow flexed 45 degrees, which slopes the forearm
 * 15 degrees down to the hand, both provisional, as no measurement of the
 * offering arm was located. The slope is what lets two hands clasp with both
 * elbows low: each hand's fingers clear the partner's forearm only when they
 * point about 65 degrees off it (measured on the sweep's bodies between two
 * turns of 30 and two of 37.5 degrees), the wrist deviates 30 degrees less the
 * 5.5 the pump takes, and two level forearms leave the rest to a raised elbow;
 * two forearms each sloping 15 degrees down supply it. `gap` is the chest gap
 * at which both such arms meet, the distance partners stand at to shake hands.
 * The limit is the straight arm less the pump's amplitude, so the pump stays
 * within reach above and below the meeting point.
 *
 * Phases, the handshake's reach, grasp, shake and release (Jindai et al.,
 * reviewed by Prasad et al. 2022, Human-Robot Handshaking: A Review, Int. J.
 * Soc. Robot.): the reach is a minimum-jerk transport whose time is the
 * reach-to-grasp movement time over the comfortable reach (`HumanPrehension`),
 * the longer of the two partners' so both palms arrive together; the hand opens
 * during the reach to the open hand supplied by `AutoMovieMotionHumanMeeting.clasp`.
 * Its digits close from there on the partner's hand (`HumanGrip`); the shake
 * moves the shared point up and down at 2.43 Hz for two cycles, the greeting
 * handshake of Tagne et al. 2016 (0.90 s of main shaking at 2.43 Hz, as
 * tabulated by Prasad et al.), with a vertical amplitude of 25 mm about the
 * point that is provisional (no study located reports the amplitude; the robot
 * reference of Wang et al. used 10 cm peak to peak) and a `sin^2` envelope so
 * the pump starts and stops at rest; then the fingers open and the hand returns
 * to where it hung over another reach time.
 *
 * Outcomes (`outcome`, stated for both partners): `shake` as above; `offer`,
 * the hand reaches the point open and waits there unpumped through the shake's
 * time before it returns, while the partner `refuse`s: it does not reach, and
 * stands, or holds its seat, over the same clock.
 *
 * Events: `ready` when the hands meet, or would, and `relax` as they start
 * back, from every outcome; a shake adds `clasp` and `gripClosed` at `ready`,
 * as the palms meet and the fingers close, and `shakeEnd` and `release` at
 * `relax`, as the pump ends and the hand opens. Only a shake grips the
 * partner's palm region, from `clasp` to `release`, so a declined handshake
 * signals no clasp. A handshake cut into a stand before `ready` is a withdrawn
 * reach: the hand returns under the transition's inertialization, continuous
 * in velocity, with no offset left once the blend ends.
 *
 * Both partners must stand, or sit leaning, within reach when the handshake
 * starts; the mutual goal refuses a gap neither arm can close. The partner's
 * shoulder is read at the start, so the partner's earlier actions must be
 * placed first, which `AutoMovieMotionHumanChain.pair` arranges.
 *
 * Pace and skill. The clasp, the pump and the release are shared instants of
 * both partners' hands on one palm, so neither partner's pace or skill may
 * retime them alone: a faster or a more practiced hand would leave the
 * other's grip. The meeting's timing is the pair's, and a skill difference
 * between the two partners changes neither.
 */
/*
 * Plan a handshake.
 * Parameter context: The action's context.
 * Returns: The plan.
 * When the partners stand beyond reach of each other,
 * or the pump count is not a positive integer.
 */
export function planHandshake(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHandshake.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const side: AutoMovieHumanSide = context.params.hand ?? "right";
  const pumps: number = AutoMovieMotionHumanRefusal.Bound.whole(
    "count",
    context.params.count ?? 2,
  );
  const outcome: IAutoMovieMotionHumanHandshake.Outcome =
    context.params.outcome ?? "shake";
  const body: IAutoMovieMotionHumanBody = context.body;
  const other: IAutoMovieMotionHumanPerformerReader = context.performer(
    context.params.partner,
  );
  const partner: IAutoMovieMotionHumanBody = other.body;

  // The meeting point from both acting shoulders at the start, read from
  // the one record both partners share (`handshakeMeeting`).
  const observed: readonly AutoMovieHumanoidBone[] = [
    "hips",
    "leftFoot",
    "rightFoot",
    `${side}UpperArm`,
    `${side}Hand`,
  ];
  const upperArm: number = AutoMovieEngineBoneIndex[`${side}UpperArm`];
  const handBone: number = AutoMovieEngineBoneIndex[`${side}Hand`];
  const entered: IAutoMovieResolvedBones = preparePoseBones(
    body,
    observed,
  )(context.entry.pose);
  const mine: IAutoMovieVector3 = entered[upperArm]!.worldPosition;
  const otherBones = other.prepareBones(observed)(context.offset);
  const theirs: IAutoMovieVector3 = otherBones[upperArm]!.worldPosition;
  const shake: number = pumps / HANDSHAKE_FREQUENCY;
  const { meeting, lean }: IHandshakeMeetingRead = readHandshakeMeeting(
    context,
    side,
    { pump: HANDSHAKE_AMPLITUDE, shake },
    (
      b: IAutoMovieMotionHumanBody,
    ): ReturnType<typeof prepareHandshakeArm> => prepareHandshakeArm(b, side),
  );
  const meet: IAutoMovieVector3 = meeting.point;

  // Shared timing: the slower partner's reach, then the pump, then the return.
  const aimed: ReturnType<typeof prepareHumanTimingAimed> =
    prepareHumanTimingAimed(0);
  const reach: number = Math.max(
    aimed(prepareHandshakeArm(body, side)(mine).reach),
    aimed(prepareHandshakeArm(partner, side)(theirs).reach),
  );
  const back: number = reach;
  const duration: number = reach + shake + back;
  // Standing, the body stands under the handshake, its sway signed in the
  // shaking hand's frame, so a left handshake mirrors a right one
  // (`stand.plan`); seated, it holds the seat it was entered on.
  const seated: boolean = context.entry.supports.some(
    (s: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
      s.kind === "seat",
  );
  const standing: IAutoMovieMotionHumanActionPlan = seated
    ? humanBaseUnder(context, duration)
    : planStand({ ...context, params: { hold: duration } }, side);
  // The pair's one clock, published by every outcome: the hands meet, or
  // would, at `ready`, and start back at `relax`.
  const clock: IAutoMovieMotionHumanActionPlan["events"] = [
    { name: "ready", time: reach },
    { name: "relax", time: (reach + shake) },
  ];
  // A refusing partner does not reach: it stands, or holds its seat, over
  // the pair's clock, its trunk unleaned, and signals no clasp.
  if (outcome === "refuse")
    return {
      ...standing,
      end: duration,
      events: [...standing.events, ...clock],
    };
  const base: IAutoMovieMotionHumanActionPlan = prepareHandshakeLean(
    body,
    standing,
    lean,
    { reach, shake, back },
  );

  // The palm faces the other palm. The fingers start along the bisector of
  // the two forearms. The clasp fits both turns from the standing postures.
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    x: theirs.x - mine.x,
    y: 0,
    z: theirs.z - mine.z,
  });
  const left: IAutoMovieVector3 = { x: across.z, y: 0, z: -across.x };
  const palm: IAutoMovieVector3 =
    side === "right" ? left : AutoMovieEngineVector3.scale(left, -1);
  const shakes: boolean = outcome === "shake";
  const {
    wrist: clasp,
    reference,
    offered,
    fingers,
  }: IAutoMovieMotionHumanMeeting.IClasped = AutoMovieMotionHumanMeeting.clasp(
    {
      side,
      point: meet,
      amplitude: HANDSHAKE_AMPLITUDE,
      close: shakes,
      hands: [
        {
          subject: context.subject,
          body,
          posture: prepareHumanGraspReachStanding(body)(entered),
          palm,
          fingers: meeting.fingers,
        },
        {
          subject: context.params.partner,
          body: partner,
          posture: prepareHumanGraspReachStanding(partner)(otherBones),
          palm: AutoMovieEngineVector3.scale(palm, -1),
          fingers: AutoMovieEngineVector3.scale(meeting.fingers, -1),
        },
      ],
    },
  );
  const turn: IAutoMovieQuaternion = clasp.rotation;

  // Where the hand starts and where it returns to.
  const entry: IAutoMovieResolvedBone = entered[handBone]!;
  const rest: IAutoMovieResolvedBone = preparePoseBones(body, [
    `${side}Hand`,
  ])(prepareResolveHumanPosture(body)(base.posture(duration)).pose)[
    handBone
  ]!;
  const out: IAutoMovieMotionHumanPrehension.ITransport =
    preparePrehensionTransport(
      entry.worldPosition,
      clasp.point,
      palm,
      0,
      { from: entry.worldRotation, to: turn },
      reach,
    );
  const home: IAutoMovieMotionHumanPrehension.ITransport =
    preparePrehensionTransport(
      clasp.point,
      rest.worldPosition,
      AutoMovieEngineVector3.scale(palm, -1),
      0,
      { from: turn, to: rest.worldRotation },
      back,
    );
  const peak: number = readPrehensionPeak(context.random("peak"));

  const shapes: Parameters<typeof preparePrehensionShape>[0] = {
    entry: prepareHumanGripFingers(side)(context.entry.pose),
    open: offered,
    closed: fingers,
  };
  const open: Parameters<typeof preparePrehensionShape>[0] = {
    entry: fingers,
    open: offered,
    closed: HumanHandShape(side, "relaxed"),
  };
  const shapeAt: ReturnType<typeof preparePrehensionShape> =
    preparePrehensionShape(shapes, peak);
  const returnShape: ReturnType<typeof preparePrehensionShape> =
    preparePrehensionShape(open, 0.5);
  const release: number = reach + shake;
  const playback: ReturnType<typeof handshakePlayback> = handshakePlayback({
    body,
    side,
    base,
    reach,
    shake,
    back,
    duration,
    release,
    clasp,
    fingers,
    reference,
    out,
    home,
    shapeAt,
    returnShape,
    // An offered hand waits at the point, unpumped.
    amplitude: shakes ? HANDSHAKE_AMPLITUDE : 0,
    frequency: HANDSHAKE_FREQUENCY,
  });
  // Custody of the partner's palm, its grip and its signals agree: only a
  // shake clasps, so a refused offer publishes no clasp, no closure and no
  // grip, as a handover's withdrawn offer signals no transfer.
  const gripped: IAutoMovieMotionHumanContactWindow = {
    part: side === "left" ? "leftHand" : "rightHand",
    kind: "grip",
    start: reach / duration,
    end: release / duration,
    support: {
      kind: "person",
      subject: context.params.partner,
      region: side === "left" ? "palmLeft" : "palmRight",
    },
  };
  const goals: IAutoMovieMotionHumanActionPlan = {
    end: duration,
    events: [
      ...clock,
      ...(shakes
        ? [
            { name: "clasp", time: reach },
            { name: "gripClosed", time: reach },
            { name: "shakeEnd", time: release },
            { name: "release", time: release },
          ]
        : []),
    ],
    contacts: [...base.contacts, ...(shakes ? [gripped] : [])],
    contact: shakes ? "gripClosed" : "ready",
    posture: playback.posture,
  };

  // The hand's goal moves through the reach, the pump and the return, so
  // the arm is planned as one admitted trajectory (`trajectoryArmGoal`) instead of
  // fitted afresh at each second, where two nearly tied arm solutions let
  // one instant take the other branch.
  return trajectoryArmGoal({
    context,
    plan: goals,
    side,
    span: { start: 0, ready: reach, relax: release, end: duration },
  });
}
