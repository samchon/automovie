import type { IAutoMovieRig, IAutoMovieStagingBody } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { at } from "../../internal/statement/at";
import { onPart } from "../../internal/statement/onPart";
import { after } from "../../internal/statement/after";
import { sum } from "../../internal/statement/sum";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertCoordinateGap } from "../../internal/test/staging/assertCoordinateGap";
import { assertJoined } from "../../internal/test/staging/assertJoined";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkVaried } from "../../internal/test/staging/checkVaried";
import { compileActs } from "../../internal/test/staging/compileActs";
import { drawActs } from "../../internal/test/staging/drawActs";
import { listMissed } from "../../internal/test/staging/listMissed";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { playActs } from "../../internal/test/staging/playActs";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionContact } from "../contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "./AutoMovieMotionPosture";

useStageCompiler();

const { actOf, placed, secondOf, span } = checkVaried;

/** Degrees by which a joint may lie from what is stated: the tolerance of the staging. */
const ANGLE = 0.501;

/** The arm keeps its pose and its rates on both sides of the moments of its act. */
const joins = (played: Required<IPlayedActs>, who: checkVaried.Who, ...moments: readonly string[]): void =>
  assertJoined(played, who, ["tip"], moments.map((moment) => `${actOf(who)}/${moment}`));

/** An arm of a machine on its post, at rest with `turn` 0, `lift` 40 and `bend` -80. */
const arm = (id: string): IAutoMovieStagingBody =>
  placeReacher({ id, length: 0.4, at: { x: id === "beside" ? 3 : 0, y: 0, z: 0 } });

/** `turn` swings about 0 by the size, once in a second. */
const swings = (id: string, body: string): AutoMovieMotionPosture.ILayOver => ({
  id, from: STAGE_START, lasts: 2, ramp: 0.25,
  on: [{ type: "coordinate", coordinate: { body, of: "turn" }, factor: 1 }],
  law: { type: "wave", period: 1, sines: [{ amplitude: 1, phase: 0 }] },
});

describe("AutoMovieMotionPosture in play", (): void => {
  test("show reaches its joints on time and keeps them until its end", (): void => {
    const played = playActs({
      seconds: 2.5, bodies: [arm("arm")],
      statements: [AutoMovieMotionPosture.show({
        id: "salutes", from: STAGE_START, arrives: 0.8, lasts: 1, approach: { pace: { type: "eased" } },
        bends: [{ coordinate: { body: "arm", of: "lift" }, value: 80 }, { coordinate: { body: "arm", of: "bend" }, value: -30, spread: 0.2 }],
      })],
    });
    assertNear(played.second("salutes/arrival"), 0.8, "arrival");
    assertNear(played.second("salutes/end"), 1.8, "end");
    assert.ok(played.value("arm", "lift", 0.4) > 45 && played.value("arm", "lift", 0.4) < 75, "it is on its way before");
    for (const second of [0.8, 1.3, 1.8]) {
      assertNear(played.value("arm", "lift", second), 80, `lift at ${second}`, ANGLE);
      assertNear(played.value("arm", "bend", second), -30, `bend at ${second} within its own spread`, 0.201);
      assertNear(played.value("arm", "turn", second), 0, `a joint that is not named at ${second}`, ANGLE);
    }
  });

  test.each([
    ["a duration that comes to zero", sum(0.25, -0.25)],
    ["the moment of its own arrival", at("salutes/arrival")],
  ] as const)("show still reaches its joints where %s ends it", (_, lasts): void => {
    const played = playActs({
      seconds: 1.5, bodies: [arm("arm")],
      statements: [AutoMovieMotionPosture.show({
        id: "salutes", from: STAGE_START, arrives: at("start", 0.8), lasts,
        bends: [{ coordinate: { body: "arm", of: "lift" }, value: 80 }, { coordinate: { body: "arm", of: "bend" }, value: -30, spread: 0.2 }],
      })],
    });
    for (const moment of ["arrival", "end"]) assertNear(played.second(`salutes/${moment}`), 0.8, moment, 1e-9);
    assertNear(played.value("arm", "lift", 0.8), 80, "lift at the arrival", ANGLE);
    assertNear(played.value("arm", "bend", 0.8), -30, "bend within its own spread", 0.201);
    for (const id of ["shows0", "shows1"]) {
      const wish = played.report.statements.find(({ statement }) => statement.path.join("/") === `salutes/way/${id}`);
      assert.ok(wish && wish.answers.length > 0, id);
      for (const { interval, outcome } of wish.answers) {
        assertNear(interval.start, 0.8, `${id} from its arrival`, 1e-9);
        assertNear(interval.end, 0.8, `${id} at its arrival alone`, 1e-9);
        assert.equal(outcome.type, "met", id);
      }
    }
  });

  test("a posture beyond the range of a joint is named, and the joint goes to its limit", (): void => {
    const { played } = drawActs({
      seconds: 2, bodies: [arm("arm")],
      statements: [AutoMovieMotionPosture.show({
        id: "salutes", from: STAGE_START, arrives: 1, lasts: null,
        bends: [{ coordinate: { body: "arm", of: "turn" }, value: 30 }, { coordinate: { body: "arm", of: "lift" }, value: 130 }],
      })],
    });
    assert.deepEqual(listMissed(played), ["salutes/way/shows1"]);
    assertCoordinateGap(played, "salutes/way/shows1", { body: "arm", of: "lift" }, () => 130);
    assertNear(played.value("arm", "lift", 1.5), 100, "the nearest lift", ANGLE);
    assertNear(played.value("arm", "turn", 1.5), 30, "the other joint", ANGLE);
  });

  test("a manner draws the value and the arrival of the posture that it names", (): void => {
    checkVaried({
      seconds: 2.4, body: arm,
      act: (who, { value, arrives, lasts }) => [AutoMovieMotionPosture.show({
        id: actOf(who), from: { ...STAGE_START, offset: 0.2 }, arrives, lasts, bends: [{ coordinate: { body: who, of: "lift" }, value }],
      })],
      numbers: {
        value: { mean: 70, spread: 15, error: ANGLE, read: (played, who) => played.value(who, "lift", secondOf(played, who, "arrival")) },
        arrives: span(0.8, "begin", "arrival"), lasts: span(0.6, "arrival", "end"),
      },
      holds: (played, who) => {
        const [arrival, end] = [secondOf(played, who, "arrival"), secondOf(played, who, "end")];
        assertNear(played.value(who, "lift", end), played.value(who, "lift", arrival), `${who} keeps it until its end`, 2 * ANGLE);
        joins(played, who, "begin", "arrival", "end");
      },
    });
  });

  test("a manner draws the values and the moments of the run that it names", (): void => {
    checkVaried({
      seconds: 2.5, body: arm,
      act: (who, { value, when }) => [AutoMovieMotionPosture.play({
        id: actOf(who), from: STAGE_START, body: who, pace: { type: "eased" },
        keys: [
          { when: 0, values: [{ of: "lift", value: 40 }, { of: "turn", value: 0 }] },
          // The turn is joined across the posture that leaves it out.
          { when, values: [{ of: "lift", value }] },
          { when: 0.6, values: [{ of: "lift", value: 50 }, { of: "turn", value: 30 }] },
        ],
      })],
      numbers: {
        value: { mean: 75, spread: 15, error: ANGLE, read: (played, who) => played.value(who, "lift", secondOf(played, who, "key1")) },
        when: span(0.8, "key0", "key1"),
      },
      holds: (played, who) => {
        const [key, end] = [secondOf(played, who, "key1"), secondOf(played, who, "end")];
        assertNear(end - key, 0.6, `${who} keeps the later step`);
        assertNear(played.value(who, "lift", end), 50, `${who} meets the last posture`, ANGLE);
        assertNear(played.value(who, "turn", end), 30, `${who} meets the last turn`, ANGLE);
        assertNear(played.value(who, "turn", end / 2), 15, `${who} is half way with a turn that no middle posture names`, ANGLE);
        joins(played, who, "key0", "key1", "end");
      },
    });
  });

  test("a run beyond the range of a joint is named, and its other postures are met", (): void => {
    const { played, errors } = drawActs({
      seconds: 2.5, bodies: [arm("arm")],
      statements: [AutoMovieMotionPosture.play({
        id: "signs", from: STAGE_START, body: "arm", pace: { type: "eased" },
        keys: [
          { when: 0, values: [{ of: "lift", value: 40 }] },
          { when: 1, values: [{ of: "lift", value: 130 }] },
          { when: 1, values: [{ of: "lift", value: 60 }] },
        ],
      })],
    });
    assert.ok(errors.length > 0);
    assert.deepEqual(listMissed(played), ["signs/way/plays"]);
    assertCoordinateGap(played, "signs/way/plays", { body: "arm", of: "lift" }, () => 130);
    assertNear(played.value("arm", "lift", 1), 100, "the nearest lift", ANGLE);
    assertNear(played.value("arm", "lift", 2), 60, "the last posture", ANGLE);
  });

  test("the voices of a groove repeat their values at their own shares of every pass", (): void => {
    const played = playActs({
      seconds: 4, bodies: [arm("arm")],
      statements: [AutoMovieMotionPosture.groove({
        id: "bobs", from: STAGE_START, period: { least: 1, most: 1 }, count: 3,
        voices: [
          {
            phase: 0, body: "arm", pace: { type: "eased" },
            keys: [{ share: 0, values: [{ of: "lift", value: 40 }] }, { share: 0.5, values: [{ of: "lift", value: 60 }] }, { share: 1, values: [{ of: "lift", value: 40 }] }],
          },
          {
            phase: 0.5, body: "arm", pace: { type: "eased" }, ramp: 0.2,
            keys: [{ share: 0, of: 2, values: [{ of: "turn", value: 0 }] }, { share: 1, of: 2, values: [{ of: "turn", value: 25 }] }, { share: 2, of: 2, values: [{ of: "turn", value: 0 }] }],
          },
        ],
      })],
    });
    assertNear(played.second("bobs/end"), 3.5, "the last voice ends it");
    for (const pass of [0, 1, 2]) {
      assertNear(played.value("arm", "lift", pass), 40, `lift at the begin of pass ${pass}`, ANGLE);
      assertNear(played.value("arm", "lift", pass + 0.5), 60, `lift in the middle of pass ${pass}`, ANGLE);
      assertNear(played.value("arm", "turn", pass + 0.5), 0, `turn at its own begin of pass ${pass}`, ANGLE);
      assertNear(played.value("arm", "turn", pass + 1), 25, `turn in its own middle of pass ${pass}`, ANGLE);
    }
  });

  test.each([
    ["states no total", undefined, null], ["counts in a stated total", 2, null],
    ["has a total of zero", 0, 0], ["has a total that comes to zero", sum(1, -1), 0], ["has a negative total", -1, -1],
  ] as const)("a first key at a share of zero that %s is accepted only where that total is positive", (_, of, refused): void => {
    const lift = (share: number, value: number) => ({ share, values: [{ of: "lift", value }] as const });
    const result = compileActs({
      seconds: 1, bodies: [arm("arm")],
      statements: [AutoMovieMotionPosture.groove({
        id: "bobs", from: STAGE_START, period: { least: 1, most: 1 }, count: 1,
        voices: [{
          phase: 0, body: "arm", pace: { type: "eased" },
          keys: [{ ...lift(0, 40), ...(of === undefined ? {} : { of }) }, lift(0.5, 60), lift(1, 40)],
        }],
      })],
    });
    if (refused === null) {
      assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
      return;
    }
    // Zero of any total is the begin of the pass, so only the total itself tells the fault.
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ kind, value, segments }) =>
      kind === "range" && value === refused && segments.join("/").includes("keys/0/at/of")), JSON.stringify(result.errors));
  });

  test("a target wins over a groove, and the joints that it leaves free go on", (): void => {
    const played = playActs({
      seconds: 2, bodies: [arm("arm")],
      statements: [
        AutoMovieMotionPosture.groove({
          id: "bobs", from: STAGE_START, period: { least: 1, most: 1 }, count: 2,
          voices: [{
            phase: 0, body: "arm", pace: { type: "eased" },
            keys: [
              { share: 0, values: [{ of: "lift", value: 40 }, { of: "turn", value: 0 }] },
              { share: 0.5, values: [{ of: "lift", value: 60 }, { of: "turn", value: 25 }] },
              { share: 1, values: [{ of: "lift", value: 40 }, { of: "turn", value: 0 }] },
            ],
          }],
        }),
        AutoMovieMotionPosture.show({ id: "stays", from: STAGE_START, arrives: 0, lasts: null, bends: [{ coordinate: { body: "arm", of: "lift" }, value: 40 }] }),
      ],
    });
    for (const second of [0.25, 0.5, 1.5]) assertNear(played.value("arm", "lift", second), 40, `the target at ${second}`, ANGLE);
    for (const second of [0.5, 1.5]) assertNear(played.value("arm", "turn", second), 25, `the free joint at ${second}`, ANGLE);
  });

  test("a manner draws the size and the period of the groove that it names", (): void => {
    checkVaried({
      seconds: 2.6, body: arm,
      act: (who, { size, period }) => [{
        type: "group", id: actOf(who),
        statements: [
          AutoMovieMotionPosture.groove({
            id: "bobs", from: STAGE_START, period: { least: period, most: period }, count: 2,
            voices: [{
              phase: 0, body: who, pace: { type: "eased" },
              keys: [{ share: 0, values: [{ of: "lift", value: 40 }] }, { share: 0.5, values: [{ of: "lift", value: size }] }, { share: 1, values: [{ of: "lift", value: 40 }] }],
            }],
          }),
          after("border", STAGE_START, period),
        ],
      }],
      numbers: {
        size: { mean: 70, spread: 15, error: ANGLE, read: (played, who) => played.value(who, "lift", secondOf(played, who, "border") / 2) },
        // One draw for the body, so the border lies where the first pass ends.
        period: { ...span(1, "bobs/begin", "bobs/end", 2), per: "body" },
      },
      holds: (played, who) => {
        assertNear(secondOf(played, who, "border"), secondOf(played, who, "bobs/end") / 2, `${who} border of the passes`);
        assertNear(played.value(who, "lift", secondOf(played, who, "bobs/end")), 40, `${who} comes back`, ANGLE);
        joins(played, who, "border", "bobs/end");
      },
    });
  });

  test("a groove beyond the range of a joint is named, and the joint stops at its limit", (): void => {
    const { played, errors, warnings } = drawActs({
      seconds: 1, bodies: [arm("arm")],
      statements: [AutoMovieMotionPosture.groove({
        id: "bobs", from: STAGE_START, period: { least: 1, most: 1 }, count: 1,
        voices: [{
          phase: 0, body: "arm", pace: { type: "eased" },
          keys: [{ share: 0, values: [{ of: "lift", value: 40 }] }, { share: 0.5, values: [{ of: "lift", value: 130 }] }, { share: 1, values: [{ of: "lift", value: 40 }] }],
        }],
      })],
    });
    // The finding stands at the key of the voice with the value that it asks and the range that is played.
    assert.deepEqual(errors, []);
    assert.deepEqual(warnings.map(({ kind, value, expected, segments }) => ({ kind, value, expected, at: segments.slice(-5) })), [{
      kind: "range", value: 130, expected: "A value from -60 to 100", at: ["keys", 1, "values", 0, "value"],
    }]);
    assertNear(played.value("arm", "lift", 0.5), 100, "the nearest lift", ANGLE);
  });

  test("a movement lies over a posture for its time and leaves the other joints alone", (): void => {
    const played = playActs({
      seconds: 3, bodies: [arm("arm")],
      statements: [
        AutoMovieMotionPosture.play({ id: "stands", from: STAGE_START, body: "arm", pace: { type: "eased" }, keys: [{ when: 0, values: [{ of: "lift", value: 40 }] }, { when: 3, values: [{ of: "lift", value: 40 }] }] }),
        AutoMovieMotionPosture.layOver({ ...swings("sways", "arm"), size: 12 }),
      ],
    });
    assertNear(played.second("sways/end"), 2, "end");
    for (const [second, turn] of [[0, 0], [0.75, -12], [1, 0], [1.25, 12], [2, 0], [2.5, 0]] as const) {
      assertNear(played.value("arm", "turn", second), turn, `turn at ${second}`, ANGLE);
      assertNear(played.value("arm", "lift", second), 40, `lift at ${second}`, ANGLE);
    }
  });

  test("a movement that follows a measure grows with it", (): void => {
    const played = playActs({
      seconds: 3, bodies: [arm("arm")],
      statements: [
        AutoMovieMotionPosture.show({ id: "rises", from: STAGE_START, arrives: 1, lasts: null, bends: [{ coordinate: { body: "arm", of: "lift" }, value: 80 }] }),
        AutoMovieMotionPosture.layOver({
          ...swings("sways", "arm"), lasts: null, size: 12,
          follows: { measure: { type: "coordinate", coordinate: { body: "arm", of: "lift" } }, factors: [{ at: 40, factor: 0 }, { at: 80, factor: 1 }, { at: 100, factor: 2 }] },
        }),
      ],
    });
    assertNear(played.value("arm", "turn", 0), 0, "nothing at the lower end", ANGLE);
    assertNear(played.value("arm", "turn", 1.25), 12, "all of it at the upper end", ANGLE);
    assertNear(played.value("arm", "turn", 1.75), -12, "and to the other side", ANGLE);
  });

  test("a manner draws the size and the length of the movement that it names", (): void => {
    checkVaried({
      seconds: 3, body: arm,
      act: (who, { size, lasts }) => [AutoMovieMotionPosture.layOver({ ...swings(actOf(who), who), size, lasts })],
      numbers: {
        size: { mean: 20, spread: 8, error: ANGLE, read: (played, who) => played.value(who, "turn", 1.25) },
        lasts: { ...span(2.2, "begin", "end"), spread: 0.2 },
      },
      holds: (played, who) => {
        for (const second of [0, 2.6]) assertNear(played.value(who, "turn", second), 0, `${who} is still at ${second}`, ANGLE);
        // The ramp leads the movement in and out, so neither end changes the speed at once.
        joins(played, who, "begin", "end");
      },
    });
  });

  test("a movement beyond the range of a joint is named, and the joint stops at its limit", (): void => {
    const { played, errors, warnings } = drawActs({
      seconds: 4, report: ["removed"], bodies: [arm("arm")],
      statements: [AutoMovieMotionPosture.layOver({
        id: "sways", from: STAGE_START, lasts: 4, ramp: 0.25,
        on: [{ type: "coordinate", coordinate: { body: "arm", of: "lift" }, factor: 1 }],
        law: { type: "wave", period: 2, sines: [{ amplitude: 1, phase: 0 }] },
        size: 80,
      })],
    });
    const removed = played.report.statements.find(({ statement }) => statement.path.join("/") === "sways/way/lies")?.removed;
    // The lift rests at 40 and stops at 100 degrees, so 20 of the 80 degrees upward are taken away.
    assert.ok(removed !== null && removed !== undefined, JSON.stringify({ errors, warnings, missed: listMissed(played) }));
    assertNear(removed, 0.25, "share of the movement beyond the joint", 0.01);
    assertNear(played.value("arm", "lift", 2.5), 100, "the nearest lift", ANGLE);
  });

  test("a manner draws how long a coupled follower tracks its leader", (): void => {
    checkVaried({
      seconds: 2,
      props: (["named", "beside"] as const).map((who) => placeReacher({ id: `driver of ${who}`, length: 0.4, at: placed(who, ORIGIN) })),
      body: (id) => placeReacher({ id, length: 0.4, at: placed(id, { ...ORIGIN, x: 1.5 }) }),
      // The leader rests from 0.5 s to 1.3 s, so the follower is let go at rest.
      numbers: { lasts: span(1, "begin", "end") },
      act: (who, { lasts }) => {
        const leader = { thing: [`${who}West`], joint: "lift" };
        const follower = { thing: [`${who}East`], joint: "lift" };
        return [
          AutoMovieMotionPosture.follow({
            id: actOf(who),
            from: STAGE_START,
            lasts,
            members: [
              { joint: leader, as: { type: "coordinate", coordinate: { body: `driver of ${who}`, of: "lift" } } },
              { joint: follower, as: { type: "coordinate", coordinate: { body: who, of: "lift" } } },
            ],
            couplings: [{ type: "table", leader, follower, rows: [{ leader: 0, follower: 0 }, { leader: 90, follower: 90 }] }],
          }),
          AutoMovieMotionPosture.play({
            id: `${who} drives`,
            from: STAGE_START,
            body: `driver of ${who}`,
            pace: { type: "eased" },
            keys: [
              { when: 0.5, values: [{ of: "lift", value: 65 }] },
              { when: 0.8, values: [{ of: "lift", value: 65 }] },
              { when: 0.5, values: [{ of: "lift", value: 30 }] },
            ],
          }),
        ];
      },
      holds: (played, who) => {
        const end = secondOf(played, who, "end");
        for (const second of [0.25, 0.5, end])
          assertNear(played.value(who, "lift", second, undefined, "left"), played.value(`driver of ${who}`, "lift", second, undefined, "left"), `${who} tracks driver at ${second}`, ANGLE);
        joins(played, who, "end");
      },
    });
  });
});

const STILL = { ...ORIGIN, w: 1 };
const twinRig: IAutoMovieRig = {
  type: "rig", id: "twinTurn",
  links: [
    { id: "base", mass: null, solids: [] },
    { id: "leftBar", mass: { mass: 0.2, centre: ORIGIN, moments: { x: 1e-4, y: 1e-4, z: 1e-4 }, products: ORIGIN }, solids: [] },
    { id: "rightBar", mass: { mass: 0.2, centre: ORIGIN, moments: { x: 1e-4, y: 1e-4, z: 1e-4 }, products: ORIGIN }, solids: [] },
  ],
  joints: [
    { id: "left", parent: "base", child: "leftBar", frame: { position: ORIGIN, rotation: STILL }, motion: { type: "axes", axes: [{ id: "a", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }] } },
    { id: "right", parent: "base", child: "rightBar", frame: { position: ORIGIN, rotation: STILL }, motion: { type: "axes", axes: [{ id: "a", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -90, most: 90 }, rest: 0 }] } },
  ],
  symmetries: [{
    id: "mirror",
    map: { type: "mirror", point: ORIGIN, normal: { x: 1, y: 0, z: 0 } },
    parts: [{ from: "leftBar", to: "rightBar" }, { from: "rightBar", to: "leftBar" }, { from: "left", to: "right" }, { from: "right", to: "left" }],
    values: [{ coordinate: { of: "left" }, factor: -1, offset: 0 }, { coordinate: { of: "right" }, factor: -1, offset: 0 }],
  }],
};
const twin: IAutoMovieStagingBody = {
  id: "twin", rig: twinRig, fixed: true, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: STILL } },
};

test.each([0.1, 0.5])("a hinge 0.25 degrees beyond its stop is judged with spread %d", (spread) => {
  const { played } = drawActs({
    seconds: 2, bodies: [twin],
    statements: [AutoMovieMotionPosture.show({
      id: "raise", from: STAGE_START, arrives: 1, lasts: 0.5,
      bends: [{ coordinate: { body: "twin", of: "left" }, value: 90.25, spread }],
    })],
  });
  assert.deepEqual(listMissed(played), spread < 0.25 ? ["raise/way/shows0"] : []);
  for (const second of [1, 1.25, 1.5]) {
    assertNear(played.value("twin", "left", second), 90, "hinge limit", 0.001);
    assertNear(played.value("twin", "right", second), 0, "independent hinge", 0.001);
  }
});

test("a mirrored run joins an omitted joint across the middle key", () => {
  const played = playActs({
    seconds: 2, bodies: [twin],
    statements: [AutoMovieMotionPosture.play({
      id: "mirrorRun", from: STAGE_START, body: "twin", symmetry: "mirror", pace: { type: "eased" },
      keys: [
        { when: 0, values: [{ of: "left", value: 0 }, { of: "right", value: 0 }] },
        { when: 1, values: [{ of: "right", value: -20 }] },
        { when: 1, values: [{ of: "left", value: 40 }, { of: "right", value: 0 }] },
      ],
    })],
  });
  for (const side of ["left", "right"] as const) {
    assertNear(played.value("twin", "left", 1, undefined, side), 20, "mirrored key", ANGLE);
    assertNear(played.value("twin", "right", 1, undefined, side), -20, "joined across key", ANGLE);
    const state = played.reader.read({ second: 1, side, rates: true }).bodies[0];
    assert.ok(state?.type === "present" && state.rates);
    assert.ok(state.rates[1]! < -10);
    assertNear(state.rates[0]!, 0, "turnaround", 0.01);
  }
  assertNear(played.value("twin", "right", 2), -40, "mirrored last key", ANGLE);
});

test.each([0.1, 0.5])("a run judges the joint limit against an angular tolerance of %d", (angle) => {
  const { played } = drawActs({
    seconds: 2, bodies: [twin],
    statements: [AutoMovieMotionPosture.play({
      id: "limit", from: STAGE_START, body: "twin", pace: { type: "eased" }, tolerance: { angle },
      keys: [{ when: 0, values: [{ of: "left", value: 0 }] }, { when: 1, values: [{ of: "left", value: 90.25 }] }],
    })],
  });
  assert.deepEqual(listMissed(played), angle < 0.25 ? ["limit/way/plays"] : []);
  assertNear(played.value("twin", "left", 1), 90, "joint stop", 0.001);
});

test.each([true, false])("rank resolves competing runs when the first one wins = %s", (first) => {
  const { played } = drawActs({
    seconds: 2, bodies: [twin],
    statements: ["a", "b"].map((id, i) => AutoMovieMotionPosture.play({
      id, from: STAGE_START, body: "twin", pace: { type: "eased" }, rank: (i === 0) === first ? 900 : 1200,
      keys: [{ when: 0, values: [{ of: "left", value: 0 }] }, { when: 1, values: [{ of: "left", value: i === 0 ? 25 : -25 }] }],
    })),
  });
  assertNear(played.value("twin", "left", 1), first ? 25 : -25, "stronger key", ANGLE);
  assert.deepEqual(listMissed(played), [(first ? "b" : "a") + "/way/plays"]);
});

test("a mirrored voice turns the opposite hinge on each pass", () => {
  const played = playActs({
    seconds: 2, bodies: [twin],
    statements: [AutoMovieMotionPosture.groove({
      id: "beat", from: STAGE_START, period: { least: 1, most: 1 }, count: 2,
      voices: [{
        phase: 0, body: "twin", symmetries: [{ body: "twin", symmetry: "mirror" }], pace: { type: "eased" },
        keys: [{ share: 0, values: [{ of: "left", value: 0 }] }, { share: 0.5, values: [{ of: "left", value: 25 }] }, { share: 1, values: [{ of: "left", value: 0 }] }],
      }],
    })],
  });
  for (const second of [0, 0.5, 1, 1.5, 2]) {
    assertNear(played.value("twin", "left", second), 0, "original hinge", ANGLE);
    assertNear(played.value("twin", "right", second), Number.isInteger(second) ? 0 : -25, "mirrored hinge", ANGLE);
  }
});

test.each([0.25, 10])("a groove joins or reports an open seam of %d degrees", (difference) => {
  const { played, errors, warnings } = drawActs({
    seconds: 2, bodies: [arm("arm")],
    statements: [AutoMovieMotionPosture.groove({
      id: "swing", from: STAGE_START, period: { least: 1, most: 1 }, count: 2,
      voices: [{
        phase: 0, body: "arm", pace: { type: "eased" },
        keys: [{ share: 0, values: [{ of: "turn", value: 0 }] }, { share: 0.5, values: [{ of: "turn", value: 25 }] }, { share: 1, values: [{ of: "turn", value: difference }] }],
      }],
    })],
  });
  if (difference > 0.5) {
    assert.ok(errors.some(({ kind, reason }) => kind === "conflict" && reason.includes("swing/way/pass/voice0") && reason.includes("turn") && reason.includes("1 s")));
    assert.ok(errors.some(({ kind, value }) => kind === "conflict" && Array.isArray(value) && value[0] === 1 && value[1] === difference && value[2] === 0));
    assertNear(played.value("arm", "turn", 1, undefined, "left"), difference, "end of the first pass", 0.001);
    assertNear(played.value("arm", "turn", 1, undefined, "right"), 0, "rejected seam", 0.001);
    return;
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(warnings, []);
  for (const side of ["left", "right"] as const) {
    assertNear(played.value("arm", "turn", 1, undefined, side), difference, "seam", 0.001);
    const state = played.reader.read({ second: 1, side, rates: true }).bodies[0];
    assert.ok(state?.type === "present" && state.rates);
    assertNear(state.rates[0]!, 0, "still at seam", 0.01);
  }
  assertNear(played.value("arm", "turn", 1.5), 25, "next peak", 0.001);
});

test.each([0, 0.1])("a held tip rejects a frame addition with ramp %d", (ramp) => {
  const run = (held: boolean) => drawActs({
    seconds: 2, gravity: 0, report: ["removed"],
    bodies: [arm("arm"), placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { x: 0, y: 0.3, z: 0.6 } })],
    statements: [
      ...(held ? [AutoMovieMotionContact.rest({
        id: "holds", from: STAGE_START, arrives: 0.4, lasts: null, stance: UNSTATED,
        a: onPart("table", "top"), b: onPart("arm", "tip"),
        hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
      })] : []),
      AutoMovieMotionPosture.layOver({
        id: "aside", from: at("start", 0.5), lasts: 1, ramp,
        on: [{ type: "frame", frame: onPart("arm", "tip"), in: { type: "world" }, move: { ...ORIGIN, x: 0.04 } }],
        law: { type: "keys", curve: { keys: [{ at: at("start", 0.5), value: 0 }, { at: at("start", 1), value: 1 }, { at: at("start", 1.5), value: 0 }] } },
      }),
    ],
  });
  const free = run(false);
  const kept = run(true);
  assert.deepEqual(free.errors, []);
  assert.deepEqual(kept.errors, []);
  assertNear(free.played.frame("arm", "tip", 1).position.x, 0.04, "free frame", 0.001);
  for (const second of [0.5, 0.75, 1, 1.25, 1.5])
    assertNear(distanceOf(kept.played.frame("arm", "tip", second).position, { x: 0, y: 0.6, z: 0.6 }), 0, "kept tip", 0.001);
  const removed = kept.played.report.statements.find(({ statement }) => statement.path.join("/") === "aside/way/lies")?.removed;
  assert.ok(removed !== undefined && removed !== null);
  assertNear(removed, 1, "whole displacement removed", 0.025);
  assertJoined(kept.played, "arm", ["tip"], ["aside/begin", "aside/end"]);
});
