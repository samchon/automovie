import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import type {
  IWalkHeadingSeparated,
} from "../../../../../packages/motions/src/internal/walk-footprints/IWalkHeadingSeparated";
import type {
  IWalkStationPlan,
} from "../../../../../packages/motions/src/internal/walk-tempo/IWalkStationPlan";
import type {
  IWalkTempoClock,
} from "../../../../../packages/motions/src/internal/walk-tempo/IWalkTempoClock";
import { WalkTurn } from "../../../../../packages/motions/src/internal/walk-footprints/WalkTurn";
import {
  prepareWalkHeadingAbout,
} from "../../../../../packages/motions/src/internal/walk-footprints/prepareWalkHeadingAbout";
import {
  prepareWalkHeadingAround,
} from "../../../../../packages/motions/src/internal/walk-footprints/prepareWalkHeadingAround";
import {
  prepareWalkHeadingLeaned,
} from "../../../../../packages/motions/src/internal/walk-footprints/prepareWalkHeadingLeaned";
import {
  prepareWalkHeadingOpening,
} from "../../../../../packages/motions/src/internal/walk-footprints/prepareWalkHeadingOpening";
import {
  prepareWalkHeadingSeparated,
} from "../../../../../packages/motions/src/internal/walk-footprints/prepareWalkHeadingSeparated";
import {
  prepareWalkHeadingUncrossed,
} from "../../../../../packages/motions/src/internal/walk-footprints/prepareWalkHeadingUncrossed";
import {
  walkTempo,
} from "../../../../../packages/motions/src/internal/walk-tempo/walkTempo";
import {
  walkTempoEntrainment,
} from "../../../../../packages/motions/src/internal/walk-tempo/walkTempoEntrainment";
import {
  walkTempoStrikes,
} from "../../../../../packages/motions/src/internal/walk-tempo/walkTempoStrikes";
import { prepareReadPreparedVector } from "../../../../../packages/motions/src/internal/prepared-track-sampling/prepareReadPreparedVector";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

namespace part_walk_turn {
  /** Rounding of a few cubic products, degrees. */
  const ROUNDING: number = 1e-9;

  /**
   * `WalkTurn` is a walk's heading through its knots as a monotone cubic
   * Hermite curve (Fritsch and Butland 1984): the heading rests at both ends
   * and at any knot where it reverses or stops, an inner knot otherwise taking
   * the weighted harmonic mean of its two slopes, and it holds the end headings
   * outside.
   *
   * Scenarios:
   *
   * 1. Turning 90 degrees over the first second and then holding, the knot at 1 s
   *    rests: a quarter second in reads 90 (3/16 - 2/64) = 14.0625, half way
   *    45.
   * 2. Turning 90 degrees over 1 s and then 180 more over 2 s, both slopes 90
   *    degrees a second, the knot at 1 s takes rate 90: at 1.5 s, u = 1/4 of a
   *    2 s span ending at rest, the heading is `0.84375 * 90 + 0.140625 * 2 *
   *    90 + 0.15625 * 270 = 143.4375`.
   * 3. Before the first knot and after the last the end headings hold, and two
   *    knots at one second step the heading there: the earlier just before
   *    the second, the later at and after it.
   */
  export function verify(): void {
    const held: WalkTurn = new WalkTurn([
      { time: 0, yaw: 0 },
      { time: 1, yaw: 90 },
      { time: 2, yaw: 90 },
    ]);
    TestValidator.predicate(
      "a resting knot",
      nclose(held.at(0.25), 14.0625, ROUNDING) &&
        nclose(held.at(0.5), 45, ROUNDING) &&
        nclose(held.at(1.5), 90, ROUNDING),
    );
    const onward: WalkTurn = new WalkTurn([
      { time: 0, yaw: 0 },
      { time: 1, yaw: 90 },
      { time: 3, yaw: 270 },
    ]);
    TestValidator.predicate(
      "a passing knot",
      nclose(onward.at(1.5), 143.4375, ROUNDING),
    );
    const stepped: WalkTurn = new WalkTurn([
      { time: 0, yaw: 0 },
      { time: 1, yaw: 0 },
      { time: 1, yaw: 30 },
      { time: 2, yaw: 30 },
    ]);
    TestValidator.equals(
      "the ends",
      [
        onward.at(-1),
        onward.at(5),
        stepped.at(1 - ROUNDING),
        stepped.at(1),
        stepped.at(1.5),
      ],
      [0, 270, 0, 30, 30],
    );
  }
}

namespace part_walk_tempo {
  /** Rounding of a few sums and the inverse's 40 halvings, seconds. */
  const ROUNDING: number = 1e-9;

  /**
   * `walkTempo` takes a stepping plan's steps unevenly in time: each step
   * between two heel strikes lasts its planned time stretched by its own share,
   * held within `HOLD`, a limp cutting the spared leg's steps short and drawing
   * the other's out, the plan's clock running at `1 + k sin^2(pi u)` of the
   * film's within a step; `strikes` names a plan's heel strikes and
   * `entrainment` sends them to given seconds.
   *
   * Scenarios, a 4 s plan striking left at 1 s, right at 2 s and left at 3 s,
   * its root `x` the plan's second:
   *
   * 1. The strikes are left 1, right 2 and left 3 s.
   * 2. Stretching the first step by a tenth and shrinking the second by a tenth
   *    keeps 4 s; the second strike falls at 2.1 s and the third at 3 s; the
   *    middle of the first step, 1.55 s, reads the plan at 1.5 s, since the
   *    rate's sine integrates to a half there; before the first strike and
   *    after the last the clocks run alike.
   * 3. A half stretch is held at a fifth: the first step lasts 1.2 s.
   * 4. A 5 % limp spared on the left shortens the left-struck first step to 0.95 s
   *    and lengthens the second to 1.05 s.
   * 5. Entraining the strikes to 1, 2.2 and 3.1 s maps plan 2 s to 2.2 s and film
   *    3.1 s to plan 3 s; a step longer than twice its planned time is refused,
   *    and a plan with one strike is returned as it is.
   */
  export function verify(): void {
    function event(name: string, time: number): IAutoMovieMotionEvent {
      return { name, time };
    }
    const plan: IWalkStationPlan = {
      end: 4,
      events: [
        event("leftHeelStrike1", 1),
        event("ready", 1.2),
        event("rightHeelStrike1", 2),
        event("leftHeelStrike2", 3),
      ],
      contacts: [],
      posture: (seconds: number): IAutoMovieMotionHumanPosture => ({
        root: { x: seconds, y: 0, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        joints: {},
        limbs: {},
      }),
    };
    TestValidator.equals("the strikes", walkTempoStrikes(plan), [
      { time: 1, side: "left" },
      { time: 2, side: "right" },
      { time: 3, side: "left" },
    ]);
    function strike(p: IWalkStationPlan, name: string): number {
      return (
        p.events.find((e: IAutoMovieMotionEvent): boolean => e.name === name)!
          .time
      );
    }
    const uneven: IWalkStationPlan = walkTempo(plan, (index: number): number =>
      index === 0 ? 0.1 : -0.1,
    );
    TestValidator.predicate(
      "an uneven step",
      nclose(uneven.end, 4, ROUNDING) &&
        nclose(strike(uneven, "rightHeelStrike1"), 2.1, ROUNDING) &&
        nclose(strike(uneven, "leftHeelStrike2"), 3, ROUNDING) &&
        nclose(uneven.posture(1.55).root.x, 1.5, ROUNDING) &&
        nclose(uneven.posture(0.5).root.x, 0.5, ROUNDING) &&
        nclose(uneven.posture(3.5).root.x, 3.5, ROUNDING),
    );
    TestValidator.predicate(
      "held at a fifth",
      nclose(
        strike(
          walkTempo(plan, (): number => 0.5),
          "rightHeelStrike1",
        ),
        2.2,
        ROUNDING,
      ),
    );
    TestValidator.predicate(
      "a limp",
      nclose(
        strike(
          walkTempo(plan, (): number => 0, { side: "left", share: 0.05 }),
          "rightHeelStrike1",
        ),
        1.95,
        ROUNDING,
      ),
    );
    const clock: IWalkTempoClock = walkTempoEntrainment(
      walkTempoStrikes(plan),
      [1, 2.2, 3.1],
    )!;
    TestValidator.predicate(
      "entrained",
      nclose(clock.toFilm(2), 2.2, ROUNDING) &&
        nclose(clock.toPlan(3.1), 3, ROUNDING),
    );
    TestValidator.error("a step past twice its time", (): void => {
      walkTempoEntrainment(walkTempoStrikes(plan), [1, 3.5]);
    });
    const single: IWalkStationPlan = {
      ...plan,
      events: [event("leftHeelStrike1", 2)],
    };
    TestValidator.predicate(
      "one strike",
      walkTempo(single, (): number => 0.1) === single &&
        walkTempoEntrainment(walkTempoStrikes(single), [2]) === undefined,
    );
  }
}

namespace part_walk_heading_footfalls {
  /** Rounding of a few trigonometric products, degrees and metres. */
  const ROUNDING: number = 1e-9;

  /** A 90-degree turn's step turn, degrees (`walkHeading.step`). */
  const STEP: number = 73.54;

  /**
   * `walkHeading`'s footfall rules: `opening` counts the in-place turns before
   * a walk sets off, each foot turning at most `step` of the turn until both
   * face within the twist of the way; `about` turns each footfall at most that
   * far from its foot's last; `uncrossed` picks the leading foot so its first
   * footprint never lands across the standing foot; `separated` keeps a
   * footprint its offset to its side of the other foot's; `around` steps the
   * turning foot round the standing foot's footprint; `leaned` keeps a heading
   * within the ankle's sideways lean of the line to the hip.
   *
   * Scenarios, the feet facing 0 from a heading of 0 and a 10-degree twist:
   *
   * 1. Setting off at 90 degrees takes four in-place turns, 73.54 and then 16.46
   *    each foot; at 30 none, and two when the walk opens with a step turn.
   * 2. Footfalls asked at 30, 60, 90, 90 with the last two kept stay as asked; two
   *    at 90 from rest turn 73.54 each.
   * 3. With the left foot behind, a walk ahead keeps it leading; one turning hard
   *    right toward the standing right foot would land the left across it, so
   *    the right leads.
   * 4. A left footprint 5 cm left of the right one's, both 10 cm off the way, is
   *    moved out to 20 cm; one already 30 cm out is kept; with no other
   *    footprint it is kept.
   * 5. Facing +X, the right foot steps round to 20 cm behind its standing
   *    partner's footprint.
   * 6. A hip 0.5 m to the side with 0.1 m of leeway turns a heading of 0 to 90 -
   *    asin(0.2); a hip within the leeway leaves it.
   */
  export function verify(): void {
    const still: Record<"left" | "right", number> = { left: 0, right: 0 };
    TestValidator.equals(
      "the opening",
      [
        prepareWalkHeadingOpening(10)(90, "right", still, 0),
        prepareWalkHeadingOpening(10)(30, "right", still, 0),
        prepareWalkHeadingOpening(10)(30, "right", still, 0, true),
      ],
      [4, 0, 2],
    );
    TestValidator.predicate(
      "the footfalls",
      prepareWalkHeadingAbout(2)([30, 60, 90, 90], "left", still, 0).every(
        (y: number, i: number): boolean =>
          nclose(y, [30, 60, 90, 90][i]!, ROUNDING),
      ) &&
        prepareWalkHeadingAbout(0)([90, 90], "left", still, 0).every(
          (y: number): boolean => nclose(y, STEP, ROUNDING),
        ),
    );
    const ankles: Record<
      "left" | "right",
      { x: number; y: number; z: number }
    > = { left: { x: 0.1, y: 0, z: 0 }, right: { x: -0.1, y: 0, z: 0 } };
    TestValidator.equals(
      "the lead",
      [
        prepareWalkHeadingUncrossed(0.1)(
          "left",
          ankles,
          still,
          { x: 0, y: 0, z: 0.3 },
          0,
        ),
        prepareWalkHeadingUncrossed(0.1)(
          "left",
          ankles,
          still,
          { x: -0.3, y: 0, z: 0 },
          -90,
        ),
      ],
      ["left", "right"],
    );
    const other: IWalkHeadingSeparated = {
      point: { x: 0, y: 0, z: 1 },
      lateral: 0.1,
    };
    TestValidator.predicate(
      "separated",
      vclose(
        prepareWalkHeadingSeparated("left", 0.1)(
          { x: 0.05, y: 0, z: 1 },
          other,
          0,
        ),
        { x: 0.2, y: 0, z: 1 },
        ROUNDING,
      ) &&
        vclose(
          prepareWalkHeadingSeparated("left", 0.1)(
            { x: 0.3, y: 0, z: 1 },
            other,
            0,
          ),
          { x: 0.3, y: 0, z: 1 },
          ROUNDING,
        ) &&
        vclose(
          prepareWalkHeadingSeparated("left", 0.1)(
            { x: 0.05, y: 0, z: 1 },
            undefined,
            0,
          ),
          { x: 0.05, y: 0, z: 1 },
          ROUNDING,
        ),
    );
    TestValidator.predicate(
      "around",
      vclose(
        prepareWalkHeadingAround("right", 0.1)(other, 90, 0.08),
        { x: 0, y: 0.08, z: 1.2 },
        ROUNDING,
      ),
    );
    TestValidator.predicate(
      "leaned",
      nclose(
        prepareWalkHeadingLeaned(0.1)(
          0,
          { x: 0, y: 0, z: 0 },
          { x: 0.5, y: 0.9, z: 0 },
          false,
        ),
        90 - (Math.asin(0.2) * 180) / Math.PI,
        ROUNDING,
      ) &&
        prepareWalkHeadingLeaned(0.1)(
          0,
          { x: 0, y: 0, z: 0 },
          { x: 0.05, y: 0.9, z: 0 },
          false,
        ) === 0,
    );
  }
}

/**
 * `walk`'s unit contract: its turns, tempo, path, footfalls and lowered stance
 * trajectory.
 *
 * Its parts, each documented with its own scenarios:
 *
 * - `walk_turn`: `WalkTurn` is a walk's heading through its knots as a monotone
 *   cubic Hermite curve (Fritsch and Butland 1984):
 * - `walk_tempo`: `walkTempo` takes a stepping plan's steps unevenly in time:
 * - `walk_heading_footfalls`: `walkHeading`'s footfall rules:
 * - `arrivalTurn`: Displayed foot and pelvis placement through an arrival turn.
 * - `shortWalkRockers`: Displayed toe and heel contacts through a short walk.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Walk turns, step timing, footfalls and the displayed arrival turn follow their prepared controls.
 * @evidence contracts/development/testing.md#behavioral-verification Calls heading and tempo helpers on fixed knots and steps, then evaluates the stock walk through an arrival turn and a short walk cut in from standing.
 * @evidence contracts/development/testing.md#independent-expectations Known knot derivatives, strike order and uneven intervals check each helper. The displayed arrival compares the pelvis with the destination plus the rig's rest offset at the requested yaw, within 2 cm and 3 degrees. Each rocker must hold its displayed world-space socket at the floor, and the forefoot rocker must lift the heel.
 */
export async function test_motions_actions_walk(): Promise<void> {
  part_walk_turn.verify();
  part_walk_tempo.verify();
  part_walk_heading_footfalls.verify();
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  arrivalTurn(body);
  shortWalkRockers(body);
}

/**
 * Displayed ankles remain reachable during a curved approach and turn.
 *
 * Scenarios:
 *
 * 1. A 90° arrival after passing a via point keeps ankle errors below 2 mm
 *    immediately before toe-offs and heel strikes.
 * 2. The pelvis finishes over the requested floor destination with its rig
 *    offset turned to face +X.
 */
function arrivalTurn(body: IAutoMovieMotionHumanBody): void {
  const to: IAutoMovieVector3 = { x: 1.5, y: 0, z: 4 };
  const performance: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "walk",
      performers: [
        {
          subject: "w0",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("w0").play({
        name: "walk",
        template: AutoMovieMotionHumanGait.walk,
        params: {
          to,
          via: [{ x: 1.5, y: 0, z: 1.5 }],
          face: 90,
          stride: 0.9,
          armSwing: 1.5,
          elbows: 10,
        },
      }).node,
    });
  const segment: IAutoMovieMotionHumanSegment = performance.segments("w0")[0]!;
  const readBones: ReturnType<typeof performance.bones> = performance.bones(
    "w0",
  );
  const ankles: Record<"left" | "right", (t: number) => IAutoMovieVector3> = {
    left: ankle("leftLeg"),
    right: ankle("rightLeg"),
  };
  function ankle(
    limb: IAutoMovieMotionHumanPreparedLimb["limb"],
  ): (t: number) => IAutoMovieVector3 {
    const track: IAutoMovieMotionHumanPreparedLimb | undefined =
      segment.motion.tracks.find(
        (track: IAutoMovieMotionHumanPreparedTrack): track is IAutoMovieMotionHumanPreparedLimb =>
          track.type === "limb" && track.limb === limb,
      );
    TestValidator.predicate(
      `the walk publishes the ${limb} ankle target`,
      track !== undefined,
    );
    return prepareReadPreparedVector(track!.position);
  }
  for (const kind of ["ToeOff", "HeelStrike"] as const)
    TestValidator.predicate(
      `the walk publishes ${kind} boundaries`,
      segment.motion.events.some((event: IAutoMovieMotionEvent): boolean =>
        event.name.includes(kind),
      ),
    );
  for (const e of segment.motion.events) {
    if (!/HeelStrike|ToeOff/.test(e.name)) continue;
    const local: number = e.time - 0.002;
    const seconds: number = segment.offset + local;
    if (seconds < segment.entryTime) continue;
    const bones = readBones(seconds);
    for (const side of ["left", "right"] as const) {
      const goal: IAutoMovieVector3 = ankles[side](local);
      const shown: IAutoMovieVector3 =
        bones[AutoMovieEngineBoneIndex[`${side}Foot`]]!.worldPosition;
      const miss: number = AutoMovieEngineVector3.distance(goal, shown);
      const hip = bones[AutoMovieEngineBoneIndex[`${side}UpperLeg`]]!.worldPosition;
      const knee = bones[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!.worldPosition;
      const length: number =
        AutoMovieEngineVector3.distance(hip, knee) +
        AutoMovieEngineVector3.distance(knee, shown);
      const joint = miss > 0.002
        ? performance.pose("w0")(seconds).joints.find(
            ({ bone }) => bone === `${side}UpperLeg`,
          )
        : undefined;
      TestValidator.predicate(
        `${e.name} keeps the ${side} ankle within 2 mm (miss ${miss} m at local ${local} s, target ${JSON.stringify(goal)}, shown ${JSON.stringify(shown)}, hip reach ${AutoMovieEngineVector3.distance(hip, goal)} of ${length} m, upper leg ${JSON.stringify(joint)})`,
        miss <= 0.002,
      );
    }
  }
  const hips: IAutoMovieResolvedBone = readBones(performance.end)[
    AutoMovieEngineBoneIndex.hips
  ]!;
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    hips.worldRotation,
    { x: 0, y: 0, z: 1 },
  );
  // The destination places the rig origin. At the requested +90° yaw, a
  // pelvis rest offset of (x, y, z) becomes (z, y, -x).
  const rest: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const miss: number = Math.hypot(
    hips.worldPosition.x - (to.x + rest.z),
    hips.worldPosition.z - (to.z - rest.x),
  );
  const angle: number = Math.atan2(Math.abs(forward.z), forward.x);
  TestValidator.predicate(
    `the pelvis stands within 2 cm of its goal and faces +X within 3° (miss ${miss} m, heading error ${(angle * 180) / Math.PI}°)`,
    miss <= 0.02 && angle <= Math.PI / 60,
  );
}

/**
 * A short walk cut in from standing holds the material point of each rocker.
 *
 * Scenarios:
 *
 * 1. During the opening push, the displayed toe stays on its floor point
 *    as the heel lifts.
 * 2. During loading, the newly landed heel stays on its strike point.
 */
function shortWalkRockers(body: IAutoMovieMotionHumanBody): void {
  const take: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "walk-contact",
      performers: [
        {
          subject: "walker",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("walker")
        .play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 1 },
        })
        .until({ type: "share", ratio: 0.5 })
        .play({
          name: "walk",
          template: AutoMovieMotionHumanGait.walk,
          params: { to: { x: 0, y: 0, z: 0.5 } },
        }).node,
    });
  const walk: IAutoMovieMotionHumanSegment = take.segments("walker")[1]!;
  const bones: ReturnType<typeof take.bones> = take.bones("walker");
  const contacts: readonly IAutoMovieMotionHumanPreparedContact[] =
    walk.motion.contacts;
  const toe: IAutoMovieMotionHumanPreparedContact | undefined = contacts.find(
    (c: IAutoMovieMotionHumanPreparedContact): boolean => c.socket === "toe",
  );
  const strike: IAutoMovieMotionEvent = walk.motion.events.find(
    (e: IAutoMovieMotionEvent): boolean => e.name.endsWith("HeelStrike1"),
  )!;
  const heel: IAutoMovieMotionHumanPreparedContact | undefined = contacts.find(
    (c: IAutoMovieMotionHumanPreparedContact): boolean =>
      c.socket === "heel" &&
      nclose(c.start * walk.motion.end, strike.time, 1e-9),
  );
  TestValidator.predicate(
    "both rockers declare their actual sole socket",
    toe !== undefined && heel !== undefined,
  );
  if (toe === undefined || heel === undefined) return;
  function socket(
    contact: IAutoMovieMotionHumanPreparedContact,
    kind: "toe" | "heel",
    u: number,
  ): IAutoMovieVector3 {
    const side: "Left" | "Right" = contact.part === "leftFoot"
      ? "Left"
      : "Right";
    const frame: IAutoMovieMotionHumanBody["surfaces"]["sockets"]["toeLeft"] =
      body.surfaces.sockets[`${kind}${side}`];
    const time: number = walk.offset +
      walk.motion.end * (contact.start + u * (contact.end - contact.start));
    const bone: IAutoMovieResolvedBone =
      bones(time)[AutoMovieEngineBoneIndex[frame.bone]]!;
    return AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, frame.point),
    );
  }
  for (const [kind, contact] of [
    ["toe", toe],
    ["heel", heel],
  ] as const) {
    const anchor: IAutoMovieVector3 = socket(contact, kind, 0);
    for (const u of [0.25, 0.5, 0.75, 0.99]) {
      const point: IAutoMovieVector3 = socket(contact, kind, u);
      TestValidator.predicate(
        `the displayed ${kind} keeps its floor point at stance share ${u}`,
        Math.abs(point.y) <= AutoMovieEngineFilmTolerance.SLIP &&
          vclose(point, anchor, AutoMovieEngineFilmTolerance.SLIP),
      );
    }
  }
  TestValidator.predicate(
    "rocking from the planted toe visibly lifts the heel",
    socket(toe, "heel", 0.75).y - socket(toe, "heel", 0).y >
      AutoMovieEngineFilmTolerance.SITE,
  );
}
