import type { IAutoMovieStagingBody } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkManner } from "../../internal/test/staging/checkManner";
import { drawActs } from "../../internal/test/staging/drawActs";
import { listMissed } from "../../internal/test/staging/listMissed";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { playActs } from "../../internal/test/staging/playActs";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionPosture } from "./AutoMovieMotionPosture";

useStageCompiler();

/** Degrees by which a joint may lie from what is stated: the tolerance of the staging. */
const ANGLE = 0.501;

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

  test("a posture beyond the range of a joint is named, and the joint goes to its limit", (): void => {
    const { played } = drawActs({
      seconds: 2, bodies: [arm("arm")],
      statements: [AutoMovieMotionPosture.show({
        id: "salutes", from: STAGE_START, arrives: 1, lasts: null,
        bends: [{ coordinate: { body: "arm", of: "turn" }, value: 30 }, { coordinate: { body: "arm", of: "lift" }, value: 130 }],
      })],
    });
    assert.deepEqual(listMissed(played), ["salutes/way/shows1"]);
    assertNear(played.value("arm", "lift", 1.5), 100, "the nearest lift", ANGLE);
    assertNear(played.value("arm", "turn", 1.5), 30, "the other joint", ANGLE);
  });

  test("a manner draws the value and the arrival of the posture that it names", (): void => {
    checkManner({
      seconds: 2, body: arm,
      act: (who, { value, arrives }) => [AutoMovieMotionPosture.show({
        id: `${who} salutes`, from: STAGE_START, arrives, lasts: null, bends: [{ coordinate: { body: who, of: "lift" }, value }],
      })],
      drawn: { value: { mean: 70, spread: 15, error: ANGLE }, arrives: { mean: 0.8, spread: 0.2, error: 0.001001 } },
      read: (played, who) => ({ value: played.value(who, "lift", 1.5), arrives: played.second(`${who} salutes/arrival`) }),
      holds: (played, who) => {
        const arrival = played.second(`${who} salutes/arrival`);
        assertNear(played.value(who, "lift", arrival), played.value(who, "lift", 1.5), `${who} is there at its arrival`, 2 * ANGLE);
      },
    });
  });

  test("a manner draws the values and the moments of the run that it names", (): void => {
    checkManner({
      seconds: 2.5, body: arm,
      act: (who, { value, when }) => [AutoMovieMotionPosture.play({
        id: `${who} signs`, from: STAGE_START, body: who, pace: { type: "eased" },
        keys: [
          { when: 0, values: [{ of: "lift", value: 40 }] },
          { when, values: [{ of: "lift", value }] },
          { when: 0.6, values: [{ of: "lift", value: 50 }] },
        ],
      })],
      drawn: { value: { mean: 75, spread: 15, error: ANGLE }, when: { mean: 0.8, spread: 0.2, error: 0.001001 } },
      read: (played, who) => {
        const when = played.second(`${who} signs/key1`);
        return { value: played.value(who, "lift", when), when };
      },
      holds: (played, who) => {
        assertNear(played.second(`${who} signs/end`) - played.second(`${who} signs/key1`), 0.6, `${who} keeps the later step`);
        assertNear(played.value(who, "lift", played.second(`${who} signs/end`)), 50, `${who} meets the last posture`, ANGLE);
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
    checkManner({
      seconds: 2.5, body: arm,
      act: (who, { size, period }) => [AutoMovieMotionPosture.groove({
        id: `${who} bobs`, from: STAGE_START, period: { least: period, most: period }, count: 1,
        voices: [{
          phase: 0, body: who, pace: { type: "eased" },
          keys: [{ share: 0, values: [{ of: "lift", value: 40 }] }, { share: 0.5, values: [{ of: "lift", value: size }] }, { share: 1, values: [{ of: "lift", value: 40 }] }],
        }],
      })],
      drawn: { size: { mean: 70, spread: 15, error: ANGLE }, period: { mean: 1.2, spread: 0.2, error: 0.001001 } },
      read: (played, who) => {
        const period = played.second(`${who} bobs/end`);
        return { size: played.value(who, "lift", period / 2), period };
      },
      holds: (played, who) => assertNear(played.value(who, "lift", played.second(`${who} bobs/end`)), 40, `${who} comes back`, ANGLE),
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
    assert.ok([...errors, ...warnings].some(({ reason }) => reason.includes("lift")), JSON.stringify([...errors, ...warnings].map(({ reason }) => reason)));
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
    checkManner({
      seconds: 3, body: arm,
      act: (who, { size, lasts }) => [AutoMovieMotionPosture.layOver({ ...swings(`${who} sways`, who), size, lasts })],
      drawn: { size: { mean: 20, spread: 8, error: ANGLE }, lasts: { mean: 2.2, spread: 0.2, error: 0.001001 } },
      read: (played, who) => ({ size: played.value(who, "turn", 1.25), lasts: played.second(`${who} sways/end`) }),
      holds: (played, who) => {
        for (const second of [0, 2.6]) assertNear(played.value(who, "turn", second), 0, `${who} is still at ${second}`, ANGLE);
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
    assert.ok(errors.length + warnings.length > 0 || listMissed(played).length > 0 || (removed !== null && removed !== undefined && removed > 0), "nothing is told of what was taken away");
    assertNear(played.value("arm", "lift", 2.5), 100, "the nearest lift", ANGLE);
  });

  test("a manner draws how long a coupled follower tracks its leader", (): void => {
    const PAIR = ["named", "beside"] as const;
    const xOf = (who: checkManner.Who): number => (who === "named" ? 0 : 4);
    checkManner({
      seconds: 2,
      props: PAIR.map((who) => placeReacher({ id: `driver of ${who}`, length: 0.4, at: { x: xOf(who), y: 0, z: 0 } })),
      body: (id) => placeReacher({ id, length: 0.4, at: { x: xOf(id) + 1.5, y: 0, z: 0 } }),
      drawn: { lasts: { mean: 1, spread: 0.2, error: 0.001001 } },
      act: (who, { lasts }) => {
        const leader = { thing: [`${who}West`], joint: "lift" };
        const follower = { thing: [`${who}East`], joint: "lift" };
        return [
          AutoMovieMotionPosture.follow({
            id: `${who} follows`,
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
      read: (played, who) => ({ lasts: played.second(`${who} follows/end`) }),
      holds: (played, who) => {
        const end = played.second(`${who} follows/end`);
        for (const second of [0.5, end])
          assertNear(played.value(who, "lift", second, undefined, "left"), played.value(`driver of ${who}`, "lift", second, undefined, "left"), `${who} tracks driver at ${second}`, ANGLE);
      },
    });
  });
});
