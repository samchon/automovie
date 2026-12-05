import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRepeatMeeting,
  IAutoMovieMotionMeetingRole,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanMeeting,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanFrame } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRepeat } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanRepeat";
import { humanStrokeArm } from "../../../../../packages/motions/src/internal/repeat-placement/humanStrokeArm";
import { prepareHumanReachTrajectoryArm } from "../../../../../packages/motions/src/internal/reach-placement/prepareHumanReachTrajectoryArm";
import { prepareMotionMeeting } from "../../../../../packages/motions/src/internal/meeting-timing/prepareMotionMeeting";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";
import { resolve as humanSkillResolve } from "../../../../../packages/motions/src/internal/striking-timing/human-skill/resolve";

/**
 * A meeting stroke (a handshake's pump): each role's contact frame moved
 * along world up by the amplitude times the swing, on one clock every role
 * shares.
 *
 * Scenarios, over a reader that places the wrist on each goal's origin, for
 * two roles of one shared meeting:
 *
 * 1. The clock is shared: a novice's and an elite's acts, with different
 *    performers and seeds, lay the same equal cycles, read no draw, and lift
 *    their contacts by the same amount at every second, so the joined hands
 *    move as one.
 * 2. The lift is the amplitude times the minimum-jerk swing of equal cycles:
 *    0 at every bound, the amplitude at every turn, and only along world up.
 * 3. Events `pump<n>` lie at the turns of the equal cycles.
 * 4. `start` is the role's contact frame, and `length` paces the amplitude
 *    out and back per cycle.
 * 5. A performer the meeting places in no role is refused on
 *    `stroke.meeting` with `participant`, and a stroke with no point on
 *    `effector`.
 * 6. Standing partners 0.6 m apart share a 25 mm downward pump within both
 *    wrist spans. A shoulder gap between the reserved and unreserved limits
 *    is refused with the reserved limit reported.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the shared clock, the lift, the events, the start, the length and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares meeting strokes through the generator and the public Repeat members on two performers' contexts. Resolves the handshake through Meeting.share and reads both real wrist goals.
 * @evidence contracts/development/testing.md#independent-expectations Computes the minimum-jerk lifts, the reserved shoulder gap from the waist plane's intersection with each reach sphere, and the span of each two-link wrist chain.
 */
export async function test_motions_authoring_repeat_meeting(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const contextOf = (
    subject: string,
    level: "novice" | "elite",
  ): IAutoMovieMotionHumanActionContext<object> => ({
    ...motionActionContext(body, {}, { subject }),
    skill: humanSkillResolve({ type: "level", level }, subject),
  });
  const giver = contextOf("a", "novice");
  const taker = contextOf("b", "elite");
  const frame = (x: number): IAutoMovieRigidTransform => ({
    position: { x, y: 1.0, z: 0.3 },
    rotation: AutoMovieEngineQuaternion.identity(),
  });
  const shared: IAutoMovieMotionHumanMeeting.IShared = {
    meeting: {
      kind: "handshake",
      frame: { origin: { x: 0, y: 0, z: 0 }, yaw: 0 },
      contacts: {},
      instants: { ready: 0.8, stroke: 1, relax: 3 },
      roles: [
        { name: "giver", subject: "a" },
        { name: "taker", subject: "b" },
      ],
      solid: true,
    },
    frames: { giver: frame(0.02), taker: frame(-0.02) },
    time: AT,
  };
  const stroke: IAutoMovieMotionHumanRepeatMeeting = {
    type: "meeting",
    meeting: shared,
    amplitude: AMPLITUDE,
  };
  const reader =
    (context: IAutoMovieMotionHumanActionContext<object>) =>
    (goal: IAutoMovieMotionHumanEffectorGoal) =>
    (_posture: IAutoMovieMotionHumanPosture, seconds: number): IAutoMovieHumanLimbGoal => {
      const point: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, { target: goal.target })(
        seconds,
      ).position;
      return { point, bend: { x: point.x, y: point.y - 0.3, z: point.z } };
    };
  const prepare = (context: IAutoMovieMotionHumanActionContext<object>) =>
    humanStrokeArm(context, {
      stroke,
      effector: { type: "hand", side: "right" },
      count: COUNT,
      start: AT,
      end: UNTIL,
      events: "pump",
      reader: reader(context),
    });
  const a = prepare(giver);
  const b = prepare(taker);
  const lift = (
    stroked: typeof a,
    context: IAutoMovieMotionHumanActionContext<object>,
    origin: IAutoMovieVector3,
    t: number,
  ): IAutoMovieVector3 =>
    AutoMovieEngineVector3.subtract(
      stroked.hold.read(context.entry.posture, t).point,
      origin,
    );
  const jerk = (u: number): number => u * u * u * (10 - 15 * u + 6 * u * u);
  const swing = (t: number): number => {
    if (t <= AT || t >= UNTIL) return 0;
    const period: number = (UNTIL - AT) / COUNT;
    const share: number = ((t - AT) % period) / period;
    return share < 0.5 ? jerk(2 * share) : jerk(2 - 2 * share);
  };
  const times: number[] = [0.5, 1, 1.13, 1.25, 1.61, 2, 2.37, 2.75, 3, 3.4];

  // 1. One clock for both roles.
  TestValidator.predicate(
    "both roles lift their contacts alike on one clock, no draw read",
    times.every((t: number): boolean =>
      vclose(
        lift(a, giver, shared.frames.giver!.position, t),
        lift(b, taker, shared.frames.taker!.position, t),
        1e-12,
      ),
    ) &&
      a.variations.length === 0 &&
      b.variations.length === 0,
  );

  // 2. The lift.
  TestValidator.predicate(
    "the lift is the amplitude times the swing of equal cycles, along up",
    times.every((t: number): boolean =>
      vclose(
        lift(a, giver, shared.frames.giver!.position, t),
        { x: 0, y: AMPLITUDE * swing(t), z: 0 },
        1e-12,
      ),
    ) &&
      [1.25, 1.75, 2.25, 2.75].every((t: number): boolean =>
        nclose(lift(a, giver, shared.frames.giver!.position, t).y, AMPLITUDE, 1e-12),
      ),
  );

  // 3. Events at the turns.
  TestValidator.predicate(
    "events lie at the equal cycles' turns",
    a.events.length === COUNT &&
      a.events.every(
        (e, n: number): boolean =>
          e.name === `pump${n + 1}` &&
          nclose(e.time, AT + ((UNTIL - AT) / COUNT) * (n + 0.5), 1e-12),
      ),
  );

  // 4. Start and length.
  const speed: number = 0.5;
  TestValidator.predicate(
    "a meeting stroke starts at the role's contact and is paced by its amplitude",
    vclose(
      AutoMovieMotionHumanFrame.prepareAt(taker, { target: AutoMovieMotionHumanRepeat.start(taker, { stroke }) })(0).position,
      shared.frames.taker!.position,
      1e-12,
    ) &&
      nclose(
        AutoMovieMotionHumanRepeat.length(giver, {
          stroke,
          count: COUNT,
          speed,
        }),
        (COUNT * 2 * AMPLITUDE) / speed,
        1e-12,
      ),
  );

  // 5. Refusals.
  const stranger = contextOf("c", "elite");
  const outside = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    prepare(stranger),
  );
  TestValidator.predicate(
    "a performer in no role and a pointless stroke are refused",
    outside?.kind === "participant" &&
      outside.axis === "stroke.meeting" &&
      captureRefusal(AutoMovieMotionHumanRefusal, () =>
        humanStrokeArm(giver, {
          stroke,
          count: COUNT,
          start: AT,
          end: UNTIL,
          reader: reader(giver),
        }),
      )?.axis === "effector",
  );

  checkHandshakeReserve(body);
}
/** The window: four pumps from 1 s to 3 s. */
const AT: number = 1;
const UNTIL: number = 3;

const COUNT: number = 4;

/** The pump's travel along world up at each turn, metres. */
const AMPLITUDE: number = 0.04;

/** Check the standing handshake's placement and wrist goals. */
function checkHandshakeReserve(body: IAutoMovieMotionHumanBody): void {
  interface IHandshaker {
    context: IAutoMovieMotionHumanActionContext;
    role: IAutoMovieMotionMeetingRole;
    shoulder: IAutoMovieVector3;
  }
  function partner(name: string, z: number, yaw: number): IHandshaker {
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      { subject: name, at: { x: 0, y: 0, z }, yaw },
    );
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
      context.entry.pose,
    );
    return {
      context,
      role: { name, subject: name, body, posture: context.entry.posture, bones },
      shoulder: bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
    };
  }
  function share(
    own: IHandshaker,
    other: IHandshaker,
  ): IAutoMovieMotionHumanMeeting.IShared {
    return AutoMovieMotionHumanMeeting.share(
      {
        ...own.context,
        meeting: (kind) =>
          prepareMotionMeeting(kind)([own.role, other.role], { start: 0 }),
      },
      {
        kind: "handshake",
        roles: [own.role, other.role].map(({ name, subject }) => ({
          name,
          subject,
          side: "right" as const,
        })),
      },
    );
  }
  const amplitude: number = 0.025;
  const gap: number = 0.6;
  const a: IHandshaker = partner("initiator", 0, 0);
  const b: IHandshaker = partner("responder", gap, 180);
  const wristSpan: number = body.measure.upperArm + body.measure.forearm;
  const band: number =
    body.measure.waistHeight +
    (a.role.posture.root.y + b.role.posture.root.y) / 2;
  const span: number = wristSpan + body.measure.hand / 2;
  function floorSpan(radius: number): number {
    return [a, b].reduce(
      (sum, { shoulder }): number =>
        sum + Math.sqrt(radius ** 2 - (band - shoulder.y) ** 2),
      0,
    );
  }
  const maximum: number = floorSpan(span - amplitude);
  const excess: number = (maximum + floorSpan(span)) / 2;
  const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    b.shoulder,
    a.shoulder,
  );
  const far: IHandshaker = partner(
    "responder",
    gap + Math.sqrt(excess ** 2 - delta.x ** 2) - delta.z,
    180,
  );
  const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => share(a, far),
  );
  TestValidator.predicate(
    "a gap inside the unreserved span exceeds the handshake's reserved limit",
    refused?.kind === "reach" &&
      refused.axis === "roles" &&
      refused.feasible?.kind === "range" &&
      refused.feasible.maximum !== null &&
      nclose(refused.feasible.maximum, maximum, 1e-12),
  );

  const initiator: IAutoMovieMotionHumanMeeting.IShared = share(a, b);
  const responder: IAutoMovieMotionHumanMeeting.IShared = share(b, a);
  const point: IAutoMovieVector3 = initiator.frames.initiator!.position;
  for (const [own, meeting] of [
    [a, initiator],
    [b, responder],
  ] as const) {
    TestValidator.equals(
      "the meeting gives each role the 25 mm pump reserve",
      amplitude,
      meeting.amplitude,
    );
    const start: number = meeting.time;
    const end: number = meeting.meeting.instants.relax;
    const { hold } = humanStrokeArm(own.context, {
      stroke: { type: "meeting", meeting, amplitude: -meeting.amplitude! },
      effector: { type: "hand", side: "right" },
      count: 1,
      start,
      end,
      reader: (goal: IAutoMovieMotionHumanEffectorGoal) =>
        prepareHumanReachTrajectoryArm(own.context, {
          side: "right",
          goal,
          shape: "relaxed",
          opening: start,
          contact: start,
          back: 0,
          uses: [],
          variations: [],
        }),
    });
    // The wrist traverses a line segment between the base and turn goals.
    const keys: readonly (readonly [number, number])[] = [
      [start, point.y],
      [(start + end) / 2, point.y - amplitude],
      [end, point.y],
    ];
    for (const [time, y] of keys) {
      const wrist: IAutoMovieHumanLimbGoal = hold.read(
        own.context.entry.posture,
        time,
      );
      const palm: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        wrist.point,
        AutoMovieEngineQuaternion.rotateVector(
          wrist.rotation!,
          body.surfaces.sockets.palmRight.point,
        ),
      );
      TestValidator.predicate(
        `${own.role.name} can reach the shared pump at ${time} s`,
        vclose(palm, { ...point, y }, 1e-12) &&
          AutoMovieEngineVector3.distance(own.shoulder, wrist.point) <= wristSpan,
      );
    }
  }
}
