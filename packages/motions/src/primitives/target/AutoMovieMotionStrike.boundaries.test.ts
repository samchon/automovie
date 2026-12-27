import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingGroup,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import { AutoMovieKinematicsStagingReading } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { after } from "../../internal/statement/after";
import { at } from "../../internal/statement/at";
import { onPart } from "../../internal/statement/onPart";
import { sum } from "../../internal/statement/sum";
import { readStillRigs } from "../../internal/test/matrix/readStillRigs";
import { STAGE_GRAVITY } from "../../internal/test/staging/STAGE_GRAVITY";
import { assertNear } from "../../internal/test/staging/assertNear";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { AutoMovieMotionStrike } from "./AutoMovieMotionStrike";

const bodies: readonly IAutoMovieStagingBody[] = [
  placeReacher({ id: "arm", length: 0.5, at: ORIGIN }),
  placeBox({ id: "pad", at: { x: 0, y: 0.7, z: 0.9 }, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null }),
];
const time: number = 0.001;
let rigs: ReturnType<typeof readStillRigs>;
beforeAll((): void => {
  rigs = readStillRigs(bodies.map((body) => ({ body })));
});

function bind(statements: readonly IAutoMovieStagingStatement[]): IAutoMovieResolvedStaging {
  const result: ReturnType<typeof AutoMovieKinematicsStagingReading.read> = AutoMovieKinematicsStagingReading.read({
    rigs,
    staging: {
      type: "staging", id: "strikes", bodies, clearance: null, report: [],
      gravity: { x: 0, y: -STAGE_GRAVITY, z: 0 }, tolerance: { distance: 0.001, angle: 0.5, time },
      statements: [{ type: "instant", id: "begin", at: { type: "second", second: 0 } }, ...statements],
    },
  });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  assert.deepEqual(result.warnings ?? [], []);
  return result.value;
}

describe("strike boundaries", (): void => {
  test("only an explicit approach starts at the caller's turn", (): void => {
    const first: AutoMovieMotionStrike.IStrike = {
      ...UNSTATED, id: "first", from: at("begin"), end: onPart("arm", "tip"), target: onPart("pad", "middle"),
      between: { a: { bodies: ["arm"] }, b: { bodies: ["pad"] } }, law: { type: "pass" }, speed: null,
      windup: { type: "place", turn: { z: -0.2 } }, preparation: 0.5, delivery: 0.5, finish: 0.5,
    };
    const { durations, moments } = bind([
      { type: "instant", id: "turn", at: { type: "second", second: 2.25 } },
      AutoMovieMotionStrike.strike(first),
      AutoMovieMotionStrike.strike({ ...first, id: "second", from: at("first/end"), approach: { from: at("turn") } }),
    ]);
    const owner = (index: number): string | undefined => moments[index]?.statement?.path.join("/");
    assert.deepEqual(durations.flatMap(({ statement, from, to }) =>
      statement?.path[1] === "way" ? [[statement.path.join("/"), owner(from), owner(to)]] : [],
    ), [
      ["first/way/back", "first/begin", "first/turn"],
      ["first/way/arrives", "first/turn", "first/contact"],
      ["second/way/back", "second/begin", "second/turn"],
      ["second/way/arrives", "turn", "second/contact"],
    ]);
  });

  test("a shared answer uses the local met on contact and the caller's met on timeout", (): void => {
    let reads: number = 0;
    const done: IAutoMovieStagingStatement = after("done", at("met"), sum(0.125, {
      get value(): number { ++reads; return 0.125; },
    }));
    const hit: IAutoMovieStagingGroup = AutoMovieMotionStrike.outcomes({
      id: "hit", after: at("begin"), latest: at("met"),
      cases: [{
        id: "touch", a: { bodies: ["arm"] }, b: { bodies: ["pad"] },
        statements: [after("met", at("hit/met"), 0.1), done],
      }],
      otherwise: [done],
    });
    assert.equal(reads, 0);
    const { statements, choices } = bind([
      { type: "instant", id: "met", at: { type: "second", second: 1 } }, hit,
    ]);
    // At most one read per bound of each answer.
    assert.ok(reads > 0 && reads <= 4, `${reads} delay term reads`);
    const [start, deadline, begin, event, end] = statements;
    const [choice] = choices;
    assert.ok(start && deadline && begin && event && end && choice);
    assert.deepEqual(Array.from(begin.moments), [start.from]);
    assert.deepEqual(Array.from(event.moments), [deadline.from, begin.from]);
    assert.equal(choice.when[0]?.from, event.from);
    assert.deepEqual(Array.from(end.moments), [choice.end]);

    const [local, touched] = choice.groups[0]!;
    const [missed] = choice.groups[1]!;
    assert.ok(local && touched && missed);
    assert.deepEqual(Array.from(local.moments), [event.from]);
    assert.deepEqual(Array.from(touched.moments), [local.from]);
    assert.deepEqual(Array.from(missed.moments), [deadline.from]);
    for (const { statement } of [touched, missed]) {
      assert.ok(statement.type === "instant" && statement.id === "done");
      const bound = statement.bounds?.[0];
      assert.ok(bound?.least !== undefined && bound.most !== undefined);
      assertNear(bound.least, 0.25, "earliest answer", time);
      assertNear(bound.most, 0.25, "latest answer", time);
    }
  });
});
