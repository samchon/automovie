import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { shifted } from "../../../internal/statement/shifted";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertCutParity } from "../../../internal/test/staging/assertCutParity";
import { assertEventOrder } from "../../../internal/test/staging/assertEventOrder";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { assertMovingCut } from "../../../internal/test/staging/assertMovingCut";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertOutlastingBearing } from "../../../internal/test/staging/assertOutlastingBearing";
import { assertRootBearing } from "../../../internal/test/staging/assertRootBearing";
import { assertTipAim } from "../../../internal/test/staging/assertTipAim";
import { deliveryStand } from "../../../internal/test/staging/deliveryStand";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawnAbout } from "../../../internal/test/staging/drawnAbout";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { reacherTip } from "../../../internal/test/staging/reacherTip";
import { sharedDraws } from "../../../internal/test/staging/sharedDraws";
import { velocityAt } from "../../../internal/test/staging/velocityAt";
import { withStageCompiler } from "../../../internal/test/staging/withStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionStriking } from "./AutoMovieMotionStriking";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

const ASIDE: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const SMALL: IAutoMovieVector3 = { x: 0.03, y: 0.03, z: 0.03 };
const TARGET: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.7 };
const BACK: IAutoMovieVector3 = { x: 0.1, y: 0.95, z: 0.5 };
const UP: IAutoMovieVector3 = { x: 1, y: 0.95, z: 0.5 };
const START: IAutoMovieVector3 = reacherTip(0.5, { turn: 0, lift: 40, bend: -80 });
const BODIES = [
  placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), placeReacher({ id: "other", length: 0.5, at: ASIDE }),
  placeBox({ id: "pad", half: SMALL, mass: null, at: { x: 5, y: 1, z: 5 } }),
];
const BLOW = {
  id: "hits", from: STAGE_START, end: onPart("arm", "tip"), target: worldAt(TARGET), speed: { along: { x: 0, y: 0, z: 1 }, value: 1, tolerance: 0.05 },
  windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } }, between: { a: { bodies: ["arm"], only: [{ body: "arm", part: "far" }] }, b: { bodies: ["pad"] } },
  law: { type: "pass" }, preparation: 0.6, delivery: 0.4, finish: 0.3, grips: [], holds: null, goes: null, raises: [], returns: [],
  bearings: [], balanced: [], root: null, named: [], free: [],
} as const;

/** A tip that passes a moment with one velocity, and does not rest there. */
const assertKeepsSpeed = (played: Required<IPlayedActs>, body: string, moment: string): void => {
  const [before, after] = (["left", "right"] as const).map((side) => velocityAt(played, body, "tip", played.second(moment), side)) as [IAutoMovieVector3, IAutoMovieVector3];
  assert.ok(distanceOf(before, ORIGIN) > 0.1, `${body} moves at ${moment}`);
  assertNear(distanceOf(before, after), 0, `${body} keeps its velocity at ${moment}`);
};

describe("Bodies that fight", (): void => {
  test("the same blow turns a swivel head either way only when held at that angle", () => {
    // The centre follows the two slides. Turning the head leaves that centre
    // in place, so only a hold can choose its angle at contact.
    const box = placeBox({ id: "head", half: SMALL, mass: 1, at: START });
    assert.ok(box.rig.type === "rig");
    const head: IAutoMovieStagingBody = {
      ...box, fixed: true,
      rig: {
        ...box.rig,
        links: [{ id: "stand", mass: null, solids: [] }, ...box.rig.links],
        joints: [{
          id: "drive", parent: "stand", child: "box", frame: { position: ORIGIN, rotation: LEVEL },
          motion: { type: "axes", axes: [
            { id: "lift", motion: "slide", direction: { x: 0, y: 1, z: 0 }, rest: 0, range: null },
            { id: "reach", motion: "slide", direction: { x: 0, y: 0, z: 1 }, rest: 0, range: null },
            { id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, rest: 0, range: { least: -90, most: 90 } },
          ] },
        }],
      },
    };
    for (const yaw of [undefined, -25, 25]) {
      const played = playActs({
        seconds: 1.8, gravity: 0, bodies: [head, BODIES[2]!],
        statements: [AutoMovieMotionStriking.blow({
          ...BLOW, end: onPart("head", "middle"), speed: null,
          between: { a: { bodies: ["head"] }, b: BLOW.between.b },
          ...(yaw === undefined ? {} : { hold: { turnY: { type: "held", value: yaw } } }),
        })],
      });
      const { position, rotation } = played.frame("head", "middle", played.second("hits/contact"));
      assertNear(distanceOf(position, TARGET), 0, "same point of contact");
      const half = (yaw ?? 0) * Math.PI / 360;
      const cosine = rotation.y * AutoMovieGeometryMath.sin(half) + rotation.w * AutoMovieGeometryMath.cos(half);
      const error = 2 * AutoMovieGeometryMath.acos(Math.min(1, Math.abs(cosine))) * 180 / Math.PI;
      assertNear(error, 0, "held orientation " + (yaw ?? "free"), 0.5);
    }
  });

  test("a balanced blow follows its approach and holds the tip in the plane of the post", () => {
    const [early, late] = [0.35, 0.65].map((peak) => {
      const stand = deliveryStand("hits/hits", "hits/contact");
      const played = playActs({
        seconds: 1.8, bodies: [...stand.bodies, BODIES[2]!],
        statements: [AutoMovieMotionStriking.blow({
          ...BLOW, ...stand.stance, speed: null,
          hold: { turnY: { type: "held", value: 0 } }, approach: { pace: { type: "eased", peak } },
        })],
      });
      stand.check(played);
      assertNear(played.value("arm", "turn", 1), 0, "in plane", 0.5);
      assertNear(distanceOf(played.frame("arm", "tip", 1).position, TARGET), 0, "contact");
      return played.frame("arm", "tip", 0.8).position.z;
    });
    assert.ok(early! > late! + 0.01, "the earlier peak gets further halfway through delivery");
  });

  test.each([false, true])("a blow meets its target with its speed while another end is held up, and comes back, bearing %s", (bearing): void => {
    const played = playActs({
      seconds: 2, bodies: BODIES,
      statements: [AutoMovieMotionStriking.blow({
        ...BLOW, bearings: bearing ? [{ type: "stays", end: onPart("arm"), on: worldAt(ORIGIN) }] : [], raises: [{ end: onPart("other", "tip"), target: worldAt(UP), arrives: 0.5, stance: UNSTATED }],
        returns: [{ end: onPart("arm", "tip"), target: worldAt(BACK), arrives: 0.5, stance: UNSTATED }],
      })],
    });
    if (bearing) assertRootBearing(played, "hits/hits", "arm", 0);
    for (const [name, second] of [["turn", 0.6], ["contact", 1], ["finish", 1.3], ["end", 1.8]] as const) assertNear(played.second(`hits/${name}`), second, name);
    assertNear(distanceOf(played.frame("arm", "tip", 1).position, TARGET), 0, "target");
    assertNear((played.frame("arm", "tip", 1.0005).position.z - played.frame("arm", "tip", 0.9995).position.z) / 0.001, 1, "speed", 0.06);
    for (const second of [0.5, 1, 1.4, 1.79]) assertNear(distanceOf(played.frame("other", "tip", second).position, UP), 0, `held up at ${second}`);
    assertNear(distanceOf(played.frame("arm", "tip", 1.8).position, BACK), 0, "back");
    // It passes through its target, so nothing changes its speed there.
    for (const side of ["left", "right"] as const) assertNear(velocityAt(played, "arm", "tip", played.second("hits/contact"), side).z, 1, `speed from the ${side}`, 0.05);
    assertKeepsSpeed(played, "arm", "hits/contact");
    for (const body of ["arm", "other"]) assertActJoins(played, body, [null, "tip"], ["hits/turn", "hits/contact", "hits/finish", "hits/end"]);
  });

  test("a blow wound up in its joints comes back through each of them and runs on past its target", (): void => {
    const pose = { turn: 0, lift: 10, bend: -70 };
    const joint = (of: "lift" | "bend", begins: number, turn: number, share: number) => ({ coordinate: { body: "arm", of }, begins, turn, at: pose[of], share });
    const played = playActs({
      seconds: 2, bodies: BODIES,
      statements: [AutoMovieMotionStriking.blow({
        ...BLOW, target: worldAt(reacherTip(0.5, pose)), speed: null, windup: { type: "joints", joints: [joint("lift", 0.3, 45, 0.7), joint("bend", 0.2, -130, 0.6)] },
        returns: [{ end: onPart("arm", "tip"), target: worldAt(BACK), arrives: 0.5, stance: UNSTATED }],
      })],
    });
    for (const [name, second] of [["turn", 0.6], ["contact", 1], ["finish", 1.3], ["end", 1.8]] as const) assertNear(played.second(`hits/${name}`), second, name);
    // Each joint turns at its own second before the contact.
    for (const [of, second, value] of [["lift", 0.7, 45], ["bend", 0.8, -130], ["lift", 1, pose.lift], ["bend", 1, pose.bend]] as const)
      assertNear(played.value("arm", of, second), value, `${of} at ${second}`, 0.5);
    // Both joints still move at the contact, the first downward and the second open.
    for (const second of [0.999, 1]) {
      assert.ok(played.value("arm", "lift", second + 0.001) < played.value("arm", "lift", second), `the lift goes on at ${second}`);
      assert.ok(played.value("arm", "bend", second + 0.001) > played.value("arm", "bend", second), `the bend goes on at ${second}`);
    }
    assertKeepsSpeed(played, "arm", "hits/contact");
    assertNear(distanceOf(played.frame("arm", "tip", 1.8).position, BACK), 0, "back");
    assertActJoins(played, "arm", [null, "tip"], ["hits/turn", "hits/contact", "hits/finish", "hits/end"]);
  });

  test("on a guard with no dwell only the earlier hand stays up until the beat", () => {
    const guard = AutoMovieMotionStriking.guard({
      id: "guards", from: STAGE_START, goes: null, arrives: at("ready"), lasts: 0, sways: [], stance: UNSTATED,
      raises: [
        { end: onPart("arm", "tip"), target: worldAt(TARGET), arrives: at("ready", -0.1), stance: UNSTATED },
        { end: onPart("other", "tip"), target: worldAt(UP), arrives: "guard", stance: UNSTATED },
      ],
      looks: [{ frame: onPart("watcher", "tip"), axis: { x: 0, y: 0, z: 1 }, toward: onPart("foe", "middle"), within: 2 }],
    });
    const point = { type: "moment", at: at("@Reach/arrival") };
    assert.deepEqual(findStatement(guard, "arrival", "instant").bounds?.at(-1), { after: at("ready"), least: 0, most: 0 });
    assert.deepEqual(findStatement(guard, "way/raises0/arrival", "instant").bounds?.at(-1),
      { after: at("ready", -0.1), least: 0, most: 0 });
    assert.deepEqual(findStatement(guard, "way/raises1/arrival", "instant").bounds?.at(-1),
      { after: at("@Striking/arrival"), least: 0, most: 0 });
    assert.deepEqual(findStatement(guard, "way/raises1/way/arrives", "goal").when, point);
    assert.deepEqual(findStatement(guard, "way/looks0/way/points", "goal").when, point);
    assert.deepEqual(findStatement(guard, "way/raises0/way/arrives", "goal").when,
      { type: "interval", from: at("@Reach/arrival"), to: at("@Reach/end"), atCoincidence: "moment" });
    assert.deepEqual(findStatement(guard, "way/raises0/end", "instant").bounds?.at(-1),
      { after: at("@Striking/end"), least: 0, most: 0 });
  });

  test.each([["blow", 0], ["chain1", 0], ["chain1", 0.25]] as const)(
    "hand and gaze meet goes/guard and leave at %s/begin after %s seconds",
    (id, delay) => {
      const mark = { x: 0, y: 0.8, z: 0.6 };
      const goes = AutoMovieMotionPassage.course({
        id: "goes", from: STAGE_START, contacts: [], balanced: [],
        beats: [{ name: "guard", arrives: 0.6, sets: null, turns: null, root: null, named: [], joints: [], free: [] }],
      });
      const guard = AutoMovieMotionStriking.guard({
        id: "guards", from: STAGE_START, goes: null, arrives: at("goes/guard"), lasts: at(id + "/begin"),
        raises: [{ end: onPart("arm", "tip"), target: worldAt(mark), arrives: "guard", stance: UNSTATED }],
        looks: [{ frame: onPart("watcher", "tip"), axis: { x: 0, y: 0, z: 1 }, toward: onPart("foe", "middle"), within: 1.5 }],
        sways: [], stance: UNSTATED,
      });
      const blow = AutoMovieMotionStriking.blow({
        ...BLOW, id, from: delay === 0 ? at("goes/guard") : at("goes/guard", delay), speed: null,
      });
      const stage = {
        seconds: 2.5, statements: [goes, guard, blow],
        bodies: [
          ...BODIES,
          placeReacher({ id: "watcher", length: 0.4, at: { x: 1.5, y: 0, z: 0 } }),
          placeBox({ id: "foe", half: SMALL, mass: null, at: { x: 1.5, y: 0.8, z: 1.2 } }),
        ],
      };
      const played = playActs(stage);
      const arrival = played.second("goes/guard");
      const release = played.second(id + "/begin");
      assertNear(arrival, 0.6, "guard beat", 0.001);
      assert.equal(release, arrival + delay);
      assert.equal(played.second("guards/arrival"), arrival);
      assert.equal(played.second("guards/end"), release);
      for (const [act, goal] of [["raises0", "arrives"], ["looks0", "points"]] as const) {
        const prefix = "guards/way/" + act;
        assert.equal(played.second(prefix + "/arrival"), arrival);
        assert.equal(played.second(prefix + "/end"), release);
        const path = prefix + "/way/" + goal;
        const row = played.report.statements.find(({ statement }) => statement.path.join("/") === path);
        assert.ok(row && row.answers.length > 0, path);
        assert.equal(row.answers[0]!.interval.start, arrival, path);
        assert.equal(row.answers.at(-1)!.interval.end, release, path);
        for (const answer of row.answers) assert.equal(answer.outcome.type, "met", path);
      }
      const samples = delay === 0 ? [arrival] : [arrival, (arrival + release) / 2, release];
      assertTipAim(played, "watcher", "foe", samples, "guards/way/looks0/way/points", 1.5);
      for (const second of samples) for (const side of ["left", "right"] as const)
        assertNear(distanceOf(played.frame("arm", "tip", second, side).position, mark), 0, "hand at guard from " + side);
      for (const body of ["arm", "watcher"])
        assertActJoins(played, body, ["tip"], ["guards/arrival", "guards/end"]);
      assertNear(distanceOf(played.frame("arm", "tip", played.second(id + "/contact")).position, TARGET), 0, "hand leaves for the blow");
      withStageCompiler.fresh(() => assertJoined.replay(played, playActs(stage)));
    },
  );

  test("a guard draws its beat once and keeps an independent raise with identical settings separate", () => {
    const arrives = { type: "drawn", law: "even", mean: 0.5, deviation: 0.05, per: "occurrence", key: "raise" } as const;
    const independent = { ...arrives };
    const guard = AutoMovieMotionStriking.guard({
      id: "guards", from: STAGE_START, goes: null, arrives, lasts: 0.2, sways: [], looks: [], stance: UNSTATED,
      raises: [
        { end: onPart("arm", "tip"), target: worldAt(TARGET), arrives: "guard", stance: UNSTATED },
        { end: onPart("other", "tip"), target: worldAt(UP), arrives: independent, stance: UNSTATED },
      ],
    });
    assert.equal(findStatement(guard, "arrival", "instant").bounds?.[0]?.prefers, arrives);
    assert.deepEqual(findStatement(guard, "way/raises0/arrival", "instant").bounds,
      [{ after: at("@Reach/begin"), least: 0 }, { after: at("@Striking/arrival"), least: 0, most: 0 }]);
    assert.equal(findStatement(guard, "way/raises1/arrival", "instant").bounds?.[0]?.prefers, independent);
  });

  test("a guard is taken with a beat of the way and follows an opponent that moves", (): void => {
    const place = shifted(onPart("opponent", "middle"), { x: 0, y: 0, z: -0.2 });
    const played = playActs({
      seconds: 0.4,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), placeBox({ id: "opponent", half: SMALL, mass: 1, at: { x: 0, y: 0.9, z: 0.7 }, velocity: { x: 0.3, y: 1, z: 0 } })],
      statements: [AutoMovieMotionStriking.guard({
        id: "guards", from: STAGE_START, arrives: { type: "instant", id: "guards/goes/set" }, lasts: 0.15, sways: [], looks: [], stance: UNSTATED,
        goes: { beats: [{ name: "set", arrives: 0.25, sets: null, turns: null, root: null, named: [], joints: [], free: [] }], contacts: [], balanced: [] },
        raises: [{ end: onPart("arm", "tip"), target: place, arrives: "guard", stance: UNSTATED }],
      })],
    });
    for (const [name, second] of [["goes/set", 0.25], ["arrival", 0.25], ["end", 0.4]] as const) assertNear(played.second(`guards/${name}`), second, name);
    assert.equal(played.second("guards/way/raises0/arrival"), played.second("guards/goes/set"));
    assertActJoins(played, "arm", ["tip"], ["guards/arrival"]);
    for (const second of [0.25, 0.32, 0.39]) {
      const { x, y, z } = played.frame("opponent", "middle", second).position;
      assertNear(distanceOf(played.frame("arm", "tip", second).position, { x, y, z: z - 0.2 }), 0, `at ${second}`, 0.002001);
    }
  });

  test("a guard stays between an opponent that moves and what it guards", (): void => {
    const half = { x: 0.05, y: 0.05, z: 0.05 };
    const goal = { x: 0, y: 0.6, z: 0.5 };
    const played = playActs({
      seconds: 0.45,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), placeBox({ id: "goal", half, mass: null, at: goal }),
        placeBox({ id: "opponent", half, mass: 1, at: { x: -0.2, y: 1.6, z: 0.9 }, velocity: { x: 0.5, y: 0, z: 0 } }),
      ],
      statements: [AutoMovieMotionStriking.guard({
        // To be there with the speed of the place takes the arm 11,004 deg/s2 in 0.2 s and 6,208 in 0.25 s. It has 7,200.
        id: "guards", from: STAGE_START, goes: null, arrives: 0.25, lasts: 0.2, sways: [], looks: [], stance: UNSTATED,
        raises: [{
          end: onPart("arm", "tip"), arrives: "guard", stance: UNSTATED,
          target: { type: "between", members: [{ frame: onPart("opponent", "middle"), weight: 2 }, { frame: onPart("goal", "middle"), weight: 1 }] },
        }],
      })],
    });
    for (const [name, second] of [["arrival", 0.25], ["end", 0.45]] as const) assertNear(played.second(`guards/${name}`), second, name);
    for (const second of [0.25, 0.35, 0.44]) {
      const { x, y, z } = played.frame("opponent", "middle", second).position;
      const place = { x: (2 * x + goal.x) / 3, y: (2 * y + goal.y) / 3, z: (2 * z + goal.z) / 3 };
      assertNear(distanceOf(played.frame("arm", "tip", second).position, place), 0, `at ${second}`, 0.002001);
    }
  });

  test("a defence sets out after it has read the attack, is there when it comes, and goes back", (): void => {
    const start: IAutoMovieVector3 = { ...START, x: START.x + ASIDE.x };
    const played = playActs({
      seconds: 2, bodies: BODIES,
      statements: [
        AutoMovieMotionStriking.blow(BLOW),
        AutoMovieMotionStriking.defend({
          id: "defends", from: STAGE_START, reads: 0.3, goes: null, arrives: 0.4, contact: { type: "instant", id: "hits/contact" }, lasts: 0.2, stance: UNSTATED,
          answers: [{ end: onPart("other", "tip"), target: worldAt(UP), stance: UNSTATED }],
          returns: [{ end: onPart("other", "tip"), target: worldAt(start), arrives: 0.5, stance: UNSTATED }],
        }),
      ],
    });
    for (const [name, second] of [["read", 0.3], ["arrival", 0.7], ["contact", 1], ["leaves", 1.2], ["end", 1.7]] as const) assertNear(played.second(`defends/${name}`), second, name);
    for (const second of [0, 0.15, 0.3]) assertNear(distanceOf(played.frame("other", "tip", second).position, start), 0, `not yet at ${second}`);
    for (const second of [0.7, 1, 1.19]) assertNear(distanceOf(played.frame("other", "tip", second).position, UP), 0, `there at ${second}`);
    assertNear(distanceOf(played.frame("other", "tip", 1.7).position, start), 0, "back");
    assertEventOrder(played, [
      "defends/read", "hits/turn", "defends/arrival", "defends/contact", "hits/contact", "defends/leaves", "hits/finish", "defends/end",
    ]);
    // The answer rests at both its ends, and the attack goes on through its target.
    for (const name of ["read", "arrival", "leaves", "end"]) for (const side of ["left", "right"] as const)
      assertNear(distanceOf(velocityAt(played, "other", "tip", played.second(`defends/${name}`), side), ORIGIN), 0, `the answer rests at ${name} from the ${side}`);
    assertKeepsSpeed(played, "arm", "hits/contact");
    assertActJoins(played, "other", [null, "tip"], ["defends/read", "defends/arrival", "defends/leaves", "defends/end"]);
  });

  test.each([false, true])("blows of an exchange follow the contact before, and each answer reads its own blow, bearing %s", (bearing): void => {
    const { id: _, from: __, ...blow } = BLOW;
    const start: IAutoMovieVector3 = { ...START, x: START.x + ASIDE.x };
    const played = playActs({
      seconds: 3.4, bodies: BODIES,
      statements: [AutoMovieMotionStriking.exchange({
        id: "trade", from: STAGE_START, blows: [
          { when: 0.1, blow, answers: [] },
          {
            when: 0.5, blow, answers: [{
              reads: 0.3, goes: null, arrives: 0.4, lasts: 0.2, stance: bearing ? { ...UNSTATED, bearings: [{ type: "stays", end: onPart("other"), on: worldAt(ASIDE) }] } : UNSTATED, answers: [{ end: onPart("other", "tip"), target: worldAt(UP), stance: UNSTATED }],
              returns: [{ end: onPart("other", "tip"), target: worldAt(start), arrives: 0.5, stance: UNSTATED }],
            }],
          },
        ],
      })],
    });
    if (bearing) assertRootBearing(played, "trade/answer1x0", "other", ASIDE.x);
    for (const [name, second] of [["set0", 0.1], ["contact0", 1.1], ["set1", 1.6], ["contact1", 2.6], ["end", 2.9], ["answer1x0/arrival", 2.3], ["answer1x0/leaves", 2.8]] as const) assertNear(played.second(`trade/${name}`), second, name);
    for (const second of [1.1, 2.6]) assertNear(distanceOf(played.frame("arm", "tip", second).position, TARGET), 0, `target at ${second}`);
    for (const second of [1.1, 1.9]) assertNear(distanceOf(played.frame("other", "tip", second).position, start), 0, `no answer at ${second}`);
    for (const second of [2.3, 2.6]) assertNear(distanceOf(played.frame("other", "tip", second).position, UP), 0, `there at ${second}`);
    assertEventOrder(played, [
      "trade/set0", "trade/contact0", "trade/set1", "trade/answer1x0/read", "trade/answer1x0/arrival",
      "trade/contact1", "trade/answer1x0/leaves", "trade/end",
    ]);
    for (const contact of ["trade/contact0", "trade/contact1"]) assertKeepsSpeed(played, "arm", contact);
    assertActJoins(played, "arm", [null, "tip"], ["trade/set0", "trade/contact0", "trade/set1", "trade/contact1", "trade/end"]);
    assertActJoins(played, "other", [null, "tip"], ["trade/answer1x0/read", "trade/answer1x0/arrival", "trade/answer1x0/leaves"]);
  });

  test("a cut calls off a blow and its answer, and both bearings hold to their planned ends", (): void => {
    const { id: _, from: __, ...given } = BLOW;
    const stays = (body: string, place: IAutoMovieVector3) => [{ type: "stays" as const, end: onPart(body), on: worldAt(place) }];
    const start: IAutoMovieVector3 = { ...START, x: START.x + ASIDE.x };
    const played = playActs({
      seconds: 1.9, bodies: BODIES,
      statements: [
        { type: "instant", id: "cut", at: { type: "second", second: 1.25 } },
        AutoMovieMotionStriking.exchange({
          id: "trade", from: STAGE_START, until: { type: "instant", id: "cut" }, blows: [{
            when: 0, blow: { ...given, bearings: stays("arm", ORIGIN) }, answers: [{
              reads: 0.3, goes: null, arrives: 0.4, lasts: 0.2, stance: { ...UNSTATED, bearings: stays("other", ASIDE) },
              answers: [{ end: onPart("other", "tip"), target: worldAt(UP), stance: UNSTATED }],
              returns: [{ end: onPart("other", "tip"), target: worldAt(start), arrives: 0.5, stance: UNSTATED }],
            }],
          }],
        }),
      ],
    });
    for (const [name, second] of [["contact0", 1], ["end", 1.3], ["answer0x0/leaves", 1.2], ["answer0x0/end", 1.7]] as const)
      assertNear(played.second(`trade/${name}`), second, name);
    for (const body of ["arm", "other"]) assertMovingCut(played, body, "tip", 1.25);
    assertOutlastingBearing(played, "trade/blow0/hits", "arm", 0);
    assertOutlastingBearing(played, "trade/answer0x0", "other", ASIDE.x);
    assert.ok(distanceOf(played.frame("other", "tip", 1.7).position, start) > 0.001, "the answer does not go back");
  });

  test("a drawn end calls off every blow and answer at one moment, and the steps and the grips go on", (): void => {
    const until = { ...STAGE_START, offset: drawnAbout(0.7) };
    const { id: _, from: __, ...given } = BLOW;
    const goes = { beats: [{ name: "step", arrives: 0.6, sets: null, turns: null, root: null, named: [], joints: [], free: [] }], contacts: [], balanced: [] } as const;
    const armed = { ...given, grips: [{ a: onPart("other", "tip"), b: onPart("arm", "tip") }], goes } as const;
    const answer = {
      reads: 0.3, goes, arrives: 0.4, lasts: 0.2, stance: UNSTATED, returns: [],
      answers: [{ end: onPart("other", "tip"), target: worldAt(UP), stance: UNSTATED }],
    } as const;
    const blow = AutoMovieMotionStriking.blow({ ...armed, id: "hits", from: STAGE_START, until });
    const trade = AutoMovieMotionStriking.exchange({
      id: "trade", from: STAGE_START, until, blows: [{ when: 0.1, blow: given, answers: [] }, { when: 0.5, blow: armed, answers: [answer] }],
    });
    for (const [act, name, cut, kept, grip] of [
      [blow, "@Striking/cut.offset", ["way", "hits/way"], ["goes/way"], "hits/grip0"],
      [trade, "@StrikingExchange/cut.offset", ["blow0/way", "blow0/hits/way", "blow1/way", "blow1/hits/way", "answer1x0/way"], ["blow1/goes/way", "answer1x0/goes/way"], "blow1/hits/grip0"],
    ] as const) {
      assert.deepEqual(sharedDraws(act), new Map([[0.7, name]]));
      for (const part of cut)
        assert.deepEqual(findStatement(act, part, "group").until, { ...STAGE_START, offset: { type: "shared", id: name, number: until.offset } }, part);
      for (const part of kept) assert.equal(findStatement(act, part, "group").until, undefined, part);
      assert.equal(findStatement(act, grip, "relation").during.to, null);
    }
  });

  test("blow covers held implement grips/holds and body goes course", (): void => {
    const rad: number = (40 * Math.PI) / 180;
    const clubAt: IAutoMovieVector3 = { x: START.x, y: START.y - 0.06 * AutoMovieGeometryMath.sin(rad), z: START.z + 0.06 * AutoMovieGeometryMath.cos(rad) };
    const club = placeBox({ id: "club", half: SMALL, mass: 0.3, at: clubAt });
    const tipClear = shifted(onPart("arm", "tip"), { y: 0.06 });
    const beat = (name: string, arrives: number) => ({ name, arrives, sets: null, turns: null, root: null, named: [], joints: [], free: [] });
    const played = playActs({
      seconds: 2,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), placeBox({ id: "pad", half: SMALL, mass: null, at: { x: 5, y: 1, z: 5 } }), club],
      statements: [AutoMovieMotionStriking.blow({
        ...BLOW,
        end: onPart("club", "middle"),
        between: { a: { bodies: ["club"] }, b: { bodies: ["pad"] } },
        grips: [{
          a: tipClear, b: onPart("club", "middle"),
          hold: { turnX: { type: "kept", at: STAGE_START }, turnY: { type: "kept", at: STAGE_START }, turnZ: { type: "kept", at: STAGE_START } },
        }],
        holds: { type: "instant", id: "hits/finish" },
        goes: { beats: [beat("step", 0.6), beat("plant", 0.4)], contacts: [], balanced: [] },
        delivery: { type: "instant", id: "hits/goes/plant" },
      })],
    });
    assertNear(played.second("hits/goes/plant"), 1, "goes beat");
    assertNear(played.second("hits/contact"), 1, "contact driven by goes");
    assertNear(distanceOf(played.frame("arm", "tip", 1).position, played.frame("club", "middle", 1).position), 0.06, "club held in grip at contact", 0.002);
    assertNear(distanceOf(played.frame("club", "middle", 1).position, TARGET), 0, "club meets target");
  });

  // Reserve compileActs' half-degree allowance inside the measured two-degree cone.
  test.each([1.5, 1])("guard covers sways, looks, stated stance, and lasts: null, within %s degrees", (within): void => {
    const stage = {
      seconds: 1.6,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN }),
        placeReacher({ id: "swayer", length: 0.4, at: { x: -1.5, y: 0, z: 0 } }),
        placeReacher({ id: "watcher", length: 0.4, at: { x: 1.5, y: 0, z: 0 } }),
        placeBox({ id: "foe", half: SMALL, mass: null, at: { x: 1.5, y: 0.8, z: 1.2 } }),
      ],
    };
    const guard: AutoMovieMotionStriking.IGuard = {
      id: "guards", from: STAGE_START, goes: null, arrives: 0.4, lasts: null,
      raises: [{ end: onPart("arm", "tip"), target: worldAt({ x: 0, y: 0.8, z: 0.6 }), arrives: "guard", stance: UNSTATED }],
      sways: [{ ramp: 0.1, on: [{ type: "coordinate", coordinate: { body: "swayer", of: "turn" }, factor: 5 }], law: { type: "wave", period: 0.8, sines: [{ amplitude: 1, phase: 0 }] } }],
      looks: [{ frame: onPart("watcher", "tip"), axis: { x: 0, y: 0, z: 1 }, toward: onPart("foe", "middle"), within }],
      stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("arm"), on: worldAt(ORIGIN) }] },
    };
    const raised = AutoMovieMotionStriking.guard(guard);
    for (const path of ["way/raises0/way/arrives", "way/looks0/way/points"])
      assert.deepEqual(findStatement(raised, path, "goal").when, { type: "interval", from: at("@Reach/arrival"), to: null });
    const played = playActs({ ...stage, statements: [raised] });
    assertRootBearing(played, "guards", "arm", 0);
    assertTipAim(played, "watcher", "foe", [0.4, 1, 1.6], "guards/way/looks0/way/points", within);
    assertNear(played.second("guards/arrival"), 0.4, "arrival");
    assertNear(played.second("guards/way/looks0/begin"), 0, "looks from the start");
    assertNear(played.second("guards/way/looks0/arrival"), 0.4, "looks meet the guard");
    assertNear(played.second("guards/way/sways0/begin"), 0.4, "sway begins with the guard");
    assertEventOrder(played, ["guards/way/looks0/begin", "guards/arrival", "guards/way/looks0/arrival", "guards/way/sways0/begin"]);
    assertNear(distanceOf(played.frame("arm", "tip", 1.4).position, { x: 0, y: 0.8, z: 0.6 }), 0, "lasts: null holds guard to end");
    assertNear(played.value("swayer", "turn", 0.6), 5, "sway peak at quarter period after arrival", 0.501);
    assertNear(played.value("swayer", "turn", 1), -5, "sway trough at three-quarter period after arrival", 0.501);
    // The same 0.8 s sine that starts at 0.4 s, sampled on opposite sides at 0.7 s and 1.1 s.
    const sway = 5 / Math.sqrt(2);
    assertNear(played.value("swayer", "turn", 0.7), sway, "sway at 0.7 s", 0.5);
    assertNear(played.value("swayer", "turn", 1.1), -sway, "sway at 1.1 s", 0.5);
    // The guard comes to rest, and the sway grows out of that rest.
    for (const body of ["arm", "swayer"]) for (const side of ["left", "right"] as const)
      assertNear(distanceOf(velocityAt(played, body, "tip", played.second("guards/arrival"), side), ORIGIN), 0, `${body} rests at the arrival from the ${side}`);
    for (const body of ["arm", "swayer", "watcher"]) assertActJoins(played, body, [null, "tip"], ["guards/arrival"]);

    const interrupted = assertCutParity.replayCut(() => playActs({
      ...stage, statements: [
        AutoMovieMotionStriking.guard({ ...guard, until: at("cut") }),
        { type: "instant", id: "cut", at: { type: "second", second: 0.2 } },
      ],
    }));
    assertCutParity.movingAct(played, interrupted, "guards", "arm", "tip", "arrival");
    assertActJoins(interrupted, "watcher", ["tip"], ["cut"]);
    assertRootBearing(interrupted, "guards", "arm", 0);
    for (const play of [played, interrupted])
      assert.equal(play.motion.instants.some(({ statement }) => statement.path.join("/") === "guards/end"), false);
    for (const second of [0.6, 1])
      assertNear(interrupted.value("swayer", "turn", second), 0, "no sway starts after the guard is called off", 0.5);
  });

  test("defend covers goes course and stated stance", (): void => {
    const start: IAutoMovieVector3 = { ...START, x: START.x + ASIDE.x };
    const beat = (name: string, arrives: number) => ({ name, arrives, sets: null, turns: null, root: null, named: [], joints: [], free: [] });
    const played = playActs({
      seconds: 2, bodies: BODIES,
      statements: [
        AutoMovieMotionStriking.blow(BLOW),
        AutoMovieMotionStriking.defend({
          id: "defends", from: STAGE_START, reads: 0.3,
          goes: { beats: [beat("shifts", 0.4)], contacts: [], balanced: [] },
          arrives: { type: "instant", id: "defends/goes/shifts" }, contact: { type: "instant", id: "hits/contact" }, lasts: 0.2,
          stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("other"), on: worldAt(ASIDE) }] },
          answers: [{ end: onPart("other", "tip"), target: worldAt(UP), stance: UNSTATED }],
          returns: [{ end: onPart("other", "tip"), target: worldAt(start), arrives: 0.5, stance: UNSTATED }],
        }),
      ],
    });
    assertRootBearing(played, "defends", "other", 1);
    assertNear(played.second("defends/goes/shifts"), 0.7, "goes beat");
    assertNear(played.second("defends/arrival"), 0.7, "arrival from goes");
    assertNear(distanceOf(played.frame("other", "tip", 1).position, UP), 0, "defence holds at contact");
  });
});
