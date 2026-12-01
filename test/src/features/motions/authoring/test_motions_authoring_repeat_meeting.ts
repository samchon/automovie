import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRepeatMeeting,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanFrame } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRepeat } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanRepeat";
import { motionHumanStroke } from "../../../../../packages/motions/src/compose/internal/motionHumanStroke";
import { HumanSkill } from "../../../../../packages/motions/src/skill/internal/HumanSkill";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/** The window: four pumps from 1 s to 3 s. */
const AT: number = 1;
const UNTIL: number = 3;
const COUNT: number = 4;

/** The pump's travel along world up at each turn, metres. */
const AMPLITUDE: number = 0.04;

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
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the shared clock, the lift, the events, the start, the length and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares meeting strokes through the generator and the public Repeat members on two performers' contexts.
 * @evidence contracts/development/testing.md#independent-expectations Expected lifts are the minimum-jerk polynomial on equal cycles computed by hand; the expected start is the hand-built role frame.
 */
export async function test_motions_authoring_repeat_meeting(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const contextOf = (
    subject: string,
    level: "novice" | "elite",
  ): IAutoMovieMotionHumanActionContext<object> => ({
    ...motionActionContext(body, {}, { subject }),
    skill: HumanSkill.resolve({ type: "level", level }, subject),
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
    at: AT,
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
      const point: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
        target: goal.target,
        seconds,
      }).position;
      return { point, bend: { x: point.x, y: point.y - 0.3, z: point.z } };
    };
  const prepare = (context: IAutoMovieMotionHumanActionContext<object>) =>
    motionHumanStroke.arm(context, {
      stroke,
      effector: { type: "hand", side: "right" },
      count: COUNT,
      at: AT,
      until: UNTIL,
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
          nclose(e.seconds, AT + ((UNTIL - AT) / COUNT) * (n + 0.5), 1e-12),
      ),
  );

  // 4. Start and length.
  const speed: number = 0.5;
  TestValidator.predicate(
    "a meeting stroke starts at the role's contact and is paced by its amplitude",
    vclose(
      AutoMovieMotionHumanFrame.at(taker, {
        target: AutoMovieMotionHumanRepeat.start(taker, { stroke }),
        seconds: 0,
      }).position,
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
        motionHumanStroke.arm(giver, {
          stroke,
          count: COUNT,
          at: AT,
          until: UNTIL,
          reader: reader(giver),
        }),
      )?.axis === "effector",
  );
}
