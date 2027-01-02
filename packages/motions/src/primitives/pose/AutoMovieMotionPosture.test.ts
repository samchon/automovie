import type {
  IAutoMovieEnvironmentCoupling,
  IAutoMovieInstantEdge,
  IAutoMovieInstantNamed,
  IAutoMovieStagingGroup,
  IAutoMovieStagingKeys,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/staging/assertNear";
import { findStatement } from "../../internal/test/staging/findStatement";
import { secondsOf } from "../../internal/test/staging/secondsOf";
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
  assert.deepEqual(way.until, { type: "edge", statement: "way", side: "end" });
  return way;
}

test("a finite hold starts at arrival while a machine can hold an eased bend to the end", (): void => {
  const shown = AutoMovieMotionPosture.show({
    id: "held", from, arrives: 0.8, lasts: 0.7,
    bends: [{ coordinate: { body: "arm", of: "lift" }, value: 70 }, { coordinate: { body: "arm", of: "bend" }, value: -30, spread: 0.2 }],
  });
  const bend = findStatement(shown, "way/shows1", "goal");
  assert.ok(bend.when.type === "interval" && bend.when.to !== null && bend.aim.type === "measure");
  const at = secondsOf(shown, "way");
  assertNear(at(bend.when.from), 0.8, "begin of the hold", 1e-12);
  assertNear(at(bend.when.to), 1.5, "end of the hold", 1e-12);
  assert.ok(typeof bend.aim.tolerance === "number");
  assertNear(bend.aim.tolerance, 0.2, "spread in degrees", 1e-12);
  const machine = AutoMovieMotionPosture.show({
    id: "holds", from, arrives: 2.5, lasts: null, approach: { pace: { type: "eased" } },
    bends: [{ coordinate: { body: "machine", of: "stick" }, value: -68 }],
  });
  const held = findStatement(machine, "way/shows0", "goal");
  assert.ok(held.when.type === "interval" && held.aim.type === "measure");
  assertNear(secondsOf(machine, "way")(held.when.from), 2.5, "machine arrival", 1e-12);
  assert.equal(held.when.to, null);
  assert.deepEqual(held.aim.measure, { type: "coordinate", coordinate: { body: "machine", of: "stick" } });
  assert.deepEqual(held.approach?.pace, { type: "eased" });
});

test("a missing bend introduces no key, and each duration begins at the preceding posture", (): void => {
  const played = AutoMovieMotionPosture.play({
    id: "sequence", body: "arm", from, pace: { type: "keyed" },
    keys: [
      { when: 0.5, values: [{ of: "lift", value: 50 }, { of: "bend", value: -60 }] },
      { when: 0.4, values: [{ of: "lift", value: 20 }] },
      { when: 0.6, values: [{ of: "lift", value: 60 }, { of: "bend", value: -120 }] },
    ],
  });
  const at = secondsOf(played, "way");
  const keys = findStatement(played, "way/plays", "keys").keys;
  assert.deepEqual(keys.map(({ values }) => values.map(({ of }) => of)), [["lift", "bend"], ["lift"], ["lift", "bend"]]);
  for (const [i, second] of [0.5, 0.9, 1.5].entries()) assertNear(at(keys[i]!.at), second, `key ${i}`, 1e-12);
  assertNear(secondsOf(played)("end"), 1.5, "last key ends the sequence", 1e-12);
});

test("the last voice determines the end of the groove and an open seam remains visible", (): void => {
  const rhythm = (phased: boolean) => {
    const voice: AutoMovieMotionPosture.IGroove.IVoice = {
      phase: 0, body: "arm", pace: { type: "keyed" },
      keys: [
        { share: 0, values: [{ of: "lift", value: 40 }] },
        { share: 0.5, values: [{ of: "lift", value: 60 }] },
        { share: 1, values: [{ of: "lift", value: 40 }] },
      ],
    };
    return AutoMovieMotionPosture.groove({
      id: "sways", from, period: { least: 0.8, most: 0.8 }, count: 3,
      voices: phased ? [voice, { ...voice, phase: 0.5, keys: [voice.keys[0], { ...voice.keys[1], share: 1 }] }] : [voice],
    });
  };
  assertNear(secondsOf(rhythm(false))("end"), 2.4, "three passes", 1e-12);
  const phased = rhythm(true);
  assertNear(secondsOf(phased)("end"), 2.8, "the last voice", 1e-12);
  const cycle = findStatement(phased, "way/pass", "cycle");
  const last = cycle.members[1]!.statements[0]!;
  assert.ok(last.type === "base");
  assert.deepEqual(last.keys.map(({ values }) => values[0]!.value), [40, 60]);
  assert.equal(last.ramp, undefined);
});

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
  assert.deepEqual(pulse.when, { type: "moment", at: { type: "instant", id: "@Posture/arrival" } });
  assert.deepEqual(held.when, { type: "interval", from: { type: "instant", id: "@Posture/arrival" }, to: null });
});

test("a shown bend keeps its spread and its approach, and its wish ends with the act", (): void => {
  const held: IAutoMovieStagingStatement = limited(AutoMovieMotionPosture.show({
    id: "bow", from, until, arrives: 0.5, lasts: 2, approach: { pace: { type: "eased" } },
    bends: [{ coordinate: { body: "gate", of: "slide" }, value: 1, spread: 0.25 }],
  })).statements[0]!;
  assert.ok(held.type === "goal" && held.aim.type === "measure");
  assert.deepEqual(held.when, { type: "interval", from: { type: "instant", id: "@Posture/arrival" }, to: { type: "instant", id: "@Posture/end" } });
  assert.deepEqual(held.approach, { from: { type: "instant", id: "@Posture/begin" }, pace: { type: "eased" } });
  assert.deepEqual([held.aim.within, held.aim.tolerance], [{ least: 1, most: 1 }, 0.25]);
});

test("a run of postures passes its symmetry, tolerance and rank on, and leaves out what is not stated", (): void => {
  function played(given: Pick<AutoMovieMotionPosture.IPlay, "symmetry" | "tolerance" | "rank">): IAutoMovieStagingStatement {
    return limited(AutoMovieMotionPosture.play({
      id: "turn", from, until, body: "panel", pace: { type: "keyed" }, ...given,
      keys: [{ when: 1, values: [{ of: "x", value: 1 }] }],
    })).statements[0]!;
  }
  const given = { symmetry: "mirror", tolerance: { angle: 1 }, rank: 1200 } as const;
  const { symmetry, tolerance, rank } = played(given) as IAutoMovieStagingKeys;
  assert.deepEqual({ symmetry, tolerance, rank }, given);
  assert.deepEqual(Object.keys(given).filter((member: string): boolean => member in played({})), []);
});

test("voices of one rhythm keep their own share of the pass, mirror and ramp", (): void => {
  const symmetries: AutoMovieMotionPosture.IGroove.IVoice["symmetries"] = [{ body: "panel", symmetry: "mirror" }];
  const keys: AutoMovieMotionPosture.IGroove.IVoice["keys"] = [
    { share: 0, values: [{ of: "x", value: 1 }] }, { share: 1, values: [{ of: "x", value: 1 }] },
  ];
  const cycle: IAutoMovieStagingStatement = limited(AutoMovieMotionPosture.groove({
    id: "wave", from, until, period: { least: 1, most: 1 }, count: 2,
    voices: [
      { phase: 0, body: "panel", pace: { type: "keyed" }, keys },
      { phase: 0.5, symmetries, body: "panel", pace: { type: "keyed" }, ramp: 0.25, keys },
    ],
  })).statements[0]!;
  assert.ok(cycle.type === "cycle");
  assert.deepEqual(cycle.members.map((member: typeof cycle.members[number]): unknown[] => {
    const voice: IAutoMovieStagingStatement = member.statements[0]!;
    assert.ok(voice.type === "base");
    return [voice.id, member.phase, member.symmetries, voice.ramp];
  }), [["voice0", 0, undefined, undefined], ["voice1", 0.5, symmetries, 0.25]]);
});

test("a wave over a frame keeps its ramp and the measure that scales it, and ends with the act", (): void => {
  const given: Pick<AutoMovieMotionPosture.ILayOver, "on" | "law" | "ramp" | "follows"> = {
    on: [{ type: "frame", frame: { type: "body", body: "panel", frame: "tip" }, in: { type: "world" }, move: { x: 0, y: 0.5, z: 0 } }],
    law: { type: "wave", period: 1, sines: [{ amplitude: 1, phase: 0 }] },
    ramp: 0.5,
    follows: { measure: { type: "coordinate", coordinate: { body: "panel", of: "x" } }, factors: [{ at: 0, factor: 0 }, { at: 2, factor: 1 }] },
  };
  const layer: IAutoMovieStagingStatement = limited(AutoMovieMotionPosture.layOver({ id: "shake", from, until, lasts: 2, ...given })).statements[0]!;
  assert.ok(layer.type === "addition");
  assert.deepEqual({ on: layer.on, law: layer.law, ramp: layer.ramp, follows: layer.follows }, given);
  assert.deepEqual(layer.during, { type: "interval", from: { type: "instant", id: "@Posture/begin" }, to: { type: "instant", id: "@Posture/end" } });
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
    { after: { type: "instant", id: "@Posture/key0" }, least: 0 },
    { after: { type: "instant", id: "key0" }, least: 0, most: 0 },
  ]);
  const keys: IAutoMovieStagingStatement = limited(act).statements[0]!;
  assert.ok(keys.type === "keys");
  assert.deepEqual(keys.keys[1]!.at, { type: "instant", id: "@Posture/key1" });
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
  assert.deepEqual(end.bounds?.[0]?.after, { type: "edge", statement: "@Posture/way/pass", side: "end" });
  assert.deepEqual(voice.during.to, { type: "edge", statement: "@Posture/pass", side: "end" });
});

test("a keyed overlay distinguishes the caller's begin from the action's begin", (): void => {
  const layer: IAutoMovieStagingStatement = limited(AutoMovieMotionPosture.layOver({
    id: "shake", from, until, lasts: null, ramp: 0,
    on: [{ type: "coordinate", coordinate: { body: "panel", of: "x" }, factor: 1 }],
    law: { type: "keys", curve: { keys: [{ at: from, value: 1 }] } },
  })).statements[0]!;
  assert.ok(layer.type === "addition" && layer.law.type === "keys");
  assert.deepEqual(layer.during.from, { type: "instant", id: "@Posture/begin" });
  assert.deepEqual(layer.law.curve.keys[0]!.at, { type: "instant", id: "begin" });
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
  assert.deepEqual(way.bindings?.members[0]!.as, { type: "direction", relation: "way", direction: "y" });
  assert.deepEqual(way.bindings?.couplings.map((tie: IAutoMovieEnvironmentCoupling): readonly string[] => {
    assert.ok(tie.type === "sum");
    return tie.terms.map((term: typeof tie.terms[number]): string => term.coordinate.joint);
  }), [["missing"], ["motor", "lift"]]);
});

test("phase declares a pure phasePose group with cuttable way and omits unstated optional fields", (): void => {
  const beat = {
    weight: 1,
    advance: 1,
    keys: [
      { name: "mid", phase: 0.5, root: { progress: 0.5 } },
      { name: "done", phase: 1, root: { progress: 1 } },
    ],
  } as const;
  const minimal: IAutoMovieStagingGroup = AutoMovieMotionPosture.phase({
    id: "step",
    from,
    until,
    body: "walker",
    duration: 1.2,
    repeat: { count: 2, cycle: [beat] },
  });
  const way: IAutoMovieStagingGroup = limited(minimal);
  assert.deepEqual(way.statements, []);
  assert.deepEqual(minimal.phasePose, {
    body: "walker",
    from: "begin",
    end: "end",
    into: "way",
    duration: 1.2,
    repeat: { count: 2, cycle: [beat] },
  });
  assert.equal("support" in minimal.phasePose!, false);
  assert.equal("travel" in minimal.phasePose!, false);
  assert.equal("chains" in minimal.phasePose!, false);
  assert.equal("settle" in minimal.phasePose!, false);

  const support = { type: "body" as const, body: "deck", frame: "top" };
  const chains = [{ upper: "thigh", bend: "shank", end: "foot", pole: { x: 0, y: 0, z: 1 }, sites: ["sole"] as const }] as const;
  const settle = { weight: 0.25, advance: 0, keys: [{ name: "settled", phase: 1 }] } as const;
  const full: IAutoMovieStagingGroup = AutoMovieMotionPosture.phase({
    id: "deckStep",
    from,
    body: "walker",
    support,
    duration: 2.0,
    travel: 1.5,
    chains,
    repeat: { count: 3, cycle: [beat] },
    settle,
  });
  assert.deepEqual(full.phasePose, {
    body: "walker",
    from: "begin",
    end: "end",
    into: "way",
    support,
    duration: 2.0,
    travel: 1.5,
    chains,
    repeat: { count: 3, cycle: [beat] },
    settle,
  });
});
