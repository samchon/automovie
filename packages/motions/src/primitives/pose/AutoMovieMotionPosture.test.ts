import type {
  IAutoMovieEnvironmentCoupling,
  IAutoMovieInstantEdge,
  IAutoMovieInstantNamed,
  IAutoMovieStagingGroup,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionPosture } from "./AutoMovieMotionPosture";

const from: IAutoMovieInstantNamed = { type: "instant", id: "begin" };
const until: IAutoMovieInstantEdge = { type: "edge", statement: "way", side: "end" };

/** Only the inner group may be cut. The outer clock keeps its planned moments. */
function limited(act: IAutoMovieStagingGroup): IAutoMovieStagingGroup {
  const way: IAutoMovieStagingStatement | undefined = act.statements.find(
    (one: IAutoMovieStagingStatement): boolean => one.id === "way",
  );
  assert.ok(way?.type === "group");
  assert.equal(act.until, undefined);
  assert.deepEqual(way.until, { type: "edge", statement: "../../way", side: "end" });
  return way;
}

test("a zero hold asks for a moment and an open hold starts an interval there", (): void => {
  function showing(lasts: number | null): IAutoMovieStagingStatement {
    return limited(AutoMovieMotionPosture.show({
      id: "pulse", from, until, arrives: from, lasts,
      bends: [{ coordinate: { body: "gate", of: "slide" }, value: 1 }],
    })).statements[0]!;
  }
  const pulse: IAutoMovieStagingStatement = showing(0);
  const held: IAutoMovieStagingStatement = showing(null);
  assert.ok(pulse.type === "goal" && held.type === "goal");
  assert.deepEqual(pulse.when, { type: "moment", at: { type: "instant", id: "../arrival" } });
  assert.deepEqual(held.when, { type: "interval", from: { type: "instant", id: "../arrival" }, to: null });
});

test("an external cue named like the previous key does not replace the local ordering constraint", (): void => {
  const act: IAutoMovieStagingGroup = AutoMovieMotionPosture.play({
    id: "turn", from, until, body: "panel", pace: { type: "keyed" },
    keys: [
      { when: { type: "instant", id: "key1" }, values: [{ of: "x", value: 0 }] },
      { when: { type: "instant", id: "key0" }, values: [{ of: "y", value: 1 }] },
    ],
  });
  const next: IAutoMovieStagingStatement | undefined = act.statements.find(
    (one: IAutoMovieStagingStatement): boolean => one.id === "key1",
  );
  assert.ok(next?.type === "instant");
  assert.deepEqual(next.bounds, [
    { after: { type: "instant", id: "key0" }, least: 0 },
    { after: { type: "instant", id: "../key0" }, least: 0, most: 0 },
  ]);
  const keys: IAutoMovieStagingStatement = limited(act).statements[0]!;
  assert.ok(keys.type === "keys");
  assert.deepEqual(keys.keys[1]!.at, { type: "instant", id: "../key1" });
});

test("each voice uses its pass while the end of the act follows the whole cycle", (): void => {
  const act: IAutoMovieStagingGroup = AutoMovieMotionPosture.groove({
    id: "wave", from, until, period: { least: 1, most: 1 }, count: 3,
    voices: [{
      phase: 0.5, pace: { type: "keyed" }, body: "panel",
      keys: [{ share: 0, values: [{ of: "x", value: 1 }] }, { share: 1, values: [{ of: "x", value: 1 }] }],
    }],
  });
  const end: IAutoMovieStagingStatement | undefined = act.statements.find(
    (one: IAutoMovieStagingStatement): boolean => one.id === "end",
  );
  const cycle: IAutoMovieStagingStatement = limited(act).statements[0]!;
  assert.ok(end?.type === "instant" && cycle.type === "cycle");
  const voice: IAutoMovieStagingStatement = cycle.members[0]!.statements[0]!;
  assert.ok(voice.type === "base");
  assert.deepEqual(end.bounds?.[0]?.after, { type: "edge", statement: "way/pass", side: "end" });
  assert.deepEqual(voice.during.to, { type: "edge", statement: "pass", side: "end" });
});

test("a keyed overlay distinguishes the caller's begin from the action's begin", (): void => {
  const layer: IAutoMovieStagingStatement = limited(AutoMovieMotionPosture.layOver({
    id: "shake", from, until, lasts: null, ramp: 0,
    on: [{ type: "coordinate", coordinate: { body: "panel", of: "x" }, factor: 1 }],
    law: { type: "keys", curve: { keys: [{ at: from, value: 1 }] } },
  })).statements[0]!;
  assert.ok(layer.type === "addition" && layer.law.type === "keys");
  assert.deepEqual(layer.during.from, { type: "instant", id: "../begin" });
  assert.deepEqual(layer.law.curve.keys[0]!.at, { type: "instant", id: "../../begin" });
});

test("an unbound joint leaves the next coupling and its outer relation available to the compiler", (): void => {
  const motor: IAutoMovieEnvironmentCoupling.IJoint = { thing: ["panel"], joint: "motor" };
  const lift: IAutoMovieEnvironmentCoupling.IJoint = { thing: ["plate"], joint: "lift" };
  const absent: IAutoMovieEnvironmentCoupling.IJoint = { thing: ["remote"], joint: "missing" };
  const way: IAutoMovieStagingGroup = limited(AutoMovieMotionPosture.follow({
    id: "drive", from, until, lasts: null,
    members: [
      { joint: motor, as: { type: "direction", relation: "way", direction: "y" } },
      { joint: lift, as: { type: "coordinate", coordinate: { body: "gate", of: "slide" } } },
    ],
    couplings: [
      { type: "sum", range: { least: 0, most: 0 }, terms: [{ coordinate: absent, factor: 1 }] },
      { type: "sum", range: { least: 0, most: 0 }, terms: [{ coordinate: motor, factor: 1 }, { coordinate: lift, factor: -1 }] },
    ],
  }));
  assert.deepEqual(way.statements, []);
  assert.deepEqual(way.bindings?.members[0]!.as, { type: "direction", relation: "../../way", direction: "y" });
  assert.deepEqual(way.bindings?.couplings.map((tie: IAutoMovieEnvironmentCoupling): readonly string[] => {
    assert.ok(tie.type === "sum");
    return tie.terms.map((term: typeof tie.terms[number]): string => term.coordinate.joint);
  }), [["missing"], ["motor", "lift"]]);
});
