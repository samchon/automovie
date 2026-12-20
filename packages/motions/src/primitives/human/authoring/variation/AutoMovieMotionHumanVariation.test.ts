import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanVariationProfile,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { readMotionFinding } from "../../../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanVariation,
  AutoMovieMotionVariationCompiler,
} from "../../../../index";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

function world(x: number, y: number, z: number): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position: { x, y, z }, rotation: IDENTITY } };
}

const SOURCE: IAutoMovieMotionHumanDefault.ISource = {
  type: "provisional",
  missing: "a measured test quantity",
};

function range(
  key: string = "test.quantity",
  novice: number = 2,
  elite: number = 4,
  unit: IAutoMovieMotionHumanDefault.Unit = "s",
  extra: Partial<IAutoMovieMotionHumanVariation.IRange> = {},
): IAutoMovieMotionHumanVariation.IRange {
  return { key, novice, elite, unit, source: SOURCE, ...extra };
}

function close(actual: number, expected: number, tolerance: number = 1e-9): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`);
}

let body: Awaited<ReturnType<typeof humanFixtureBody>>;
let base: IAutoMovieMotionHumanActionContext;

beforeAll(async (): Promise<void> => {
  body = await humanFixtureBody("m-average");
  base = motionActionContext(body, {});
});

/** A performer at skill `p` whose draws replay by `seed`. */
function contextAt(p: number, seed: string = "variation"): IAutoMovieMotionHumanActionContext {
  return { ...motionActionContext(body, {}, { seed }), skill: motionActionContext.skill(p, "skill") };
}

/** Compile a clock of one fixed phase as long as the declared length. */
function compile(
  length: IAutoMovieMotionHumanPhases.Length,
  context: IAutoMovieMotionHumanActionContext = base,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  return AutoMovieMotionCompiler.human<"act">({
    type: "human",
    timing: AutoMovieMotionHumanPhases.sequenceResult<"act">({ phases: [{ name: "act", length, fixed: true }] }),
    base: { type: "entered", props: {} },
    parts: [],
    policy: {},
  })(context);
}

/** The seconds the compiler settles a declared length at. */
function settle(length: IAutoMovieMotionHumanPhases.Length, context: IAutoMovieMotionHumanActionContext = base): number {
  return requireMotionValue(compile(length, context)).end;
}

/** The keys of the measured quantities a settled length reports. */
function reported(length: IAutoMovieMotionHumanPhases.Length, context: IAutoMovieMotionHumanActionContext): string[] {
  return requireMotionValue(compile(length, context)).variations.map(({ key }) => key);
}

/** The first finding of a refused compile. */
function refusal(result: IAutoMovieResult<unknown, IAutoMovieMotionError, unknown>): IAutoMovieMotionError {
  assert.ok(!result.success);
  const finding: IAutoMovieMotionError | undefined = result.errors[0];
  assert.ok(finding !== undefined);
  return finding;
}

/** Where a declared target is placed for this occurrence. */
function place(context: IAutoMovieMotionHumanActionContext, target: IAutoMovieMotionFrameTarget) {
  return AutoMovieMotionHumanFrame.prepareAt(context, { target })(0);
}

describe("AutoMovieMotionHumanVariation", () => {
  test("mechanisms returns an isolated copy of every generic mechanism range and reaction band", () => {
    const first = AutoMovieMotionHumanVariation.mechanisms();
    const second = AutoMovieMotionHumanVariation.mechanisms();
    assert.notStrictEqual(first, second);
    assert.deepEqual(first, second);
    for (const key of [
      "submovements", "freezing", "lag", "quietEye", "anticipation",
      "intercept", "slope", "undershoot", "coupling",
    ] as const)
      assert.ok(["derived", "cited", "provisional"].includes(first[key].source.type), key);
    for (const sense of ["seen", "heard", "touch"] as const) {
      const band = first.reaction[sense];
      assert.ok(band.novice > 0 && band.elite > 0, sense);
    }
    const original: number = first.submovements.novice;
    (first.submovements as { novice: number }).novice = original + 1;
    assert.equal(AutoMovieMotionHumanVariation.mechanisms().submovements.novice, original);
  });

  test("quantity declares a range the compiler settles at each skill, reports with its source and redraws by repeat", () => {
    const definition = range("variation.test", 2, 4);
    const declared = AutoMovieMotionHumanVariation.quantity({ range: definition });
    assert.deepEqual(declared, { type: "range", range: definition });
    assert.equal(settle(declared, contextAt(0)), 2);
    assert.equal(settle(declared, contextAt(1)), 4);
    assert.deepEqual(requireMotionValue(compile(declared, contextAt(0))).variations, [
      { key: "variation.test", value: 2, source: SOURCE },
    ]);
    const scattered = range("variation.scatter", 2, 4, "s", { scatter: [0.1, 0.1], style: 0 });
    const at = (repeat: number): number =>
      settle(AutoMovieMotionHumanVariation.quantity({ range: scattered, repeat }), contextAt(0, "seed-a"));
    assert.equal(at(0), at(0));
    assert.notEqual(at(0), at(1));
  });

  test("between declares bounds the compiler draws evenly within per seed, and an inverted pair is refused", () => {
    const definition = { key: "pause", minimum: 1.5, maximum: 2.1, source: SOURCE };
    const declared = AutoMovieMotionHumanVariation.between(definition);
    assert.deepEqual(declared, { type: "between", ...definition });
    const values: number[] = Array.from({ length: 12 }, (_, index) => {
      const value: number = settle(declared, contextAt(0.5, `between-${index}`));
      assert.ok(value >= definition.minimum && value <= definition.maximum, `${value}`);
      assert.equal(settle(declared, contextAt(0.5, `between-${index}`)), value);
      return value;
    });
    assert.ok(new Set(values).size > 1);
    assert.equal(settle(AutoMovieMotionHumanVariation.between({ ...definition, minimum: 1.25, maximum: 1.25 })), 1.25);
    const inverted = refusal(compile(AutoMovieMotionHumanVariation.between({ ...definition, minimum: 2, maximum: 1 })));
    assert.equal(inverted.kind, "parameter");
    assert.match(inverted.path, /maximum$/u);
  });

  test("choice declares weighted options of which the compiler draws one per seed", () => {
    const definition: IAutoMovieMotionHumanVariation.IChoice = {
      key: "nod",
      options: [{ value: 1, weight: 1 }, { value: 3, weight: 2 }],
      source: SOURCE,
    };
    const declared = AutoMovieMotionHumanVariation.choice(definition);
    assert.deepEqual(declared, { type: "choice", ...definition });
    const seen: number[] = Array.from({ length: 16 }, (_, index) => settle(declared, contextAt(0.5, `choice-${index}`)));
    assert.ok(seen.every((value) => value === 1 || value === 3));
    assert.ok(seen.includes(1) && seen.includes(3));
    assert.equal(settle(AutoMovieMotionHumanVariation.choice({ ...definition, options: [{ value: 7, weight: 1 }] })), 7);
  });

  test("accuracy declares an aimed movement the compiler times by Fitts's law at skill, a point timed at the smallest width", () => {
    const mechanisms = AutoMovieMotionHumanVariation.mechanisms();
    const declared = AutoMovieMotionHumanVariation.accuracy({ reach: 0.5, target: 0.1 });
    assert.deepEqual(declared, { type: "aimed", reach: 0.5, target: 0.1 });
    close(settle(declared, contextAt(0)), mechanisms.intercept.novice + mechanisms.slope.novice * Math.log2(0.5 / 0.1 + 1));
    close(settle(declared, contextAt(1)), mechanisms.intercept.elite + mechanisms.slope.elite * Math.log2(0.5 / 0.1 + 1));
    assert.ok(settle(declared, contextAt(1)) < settle(declared, contextAt(0)));
    const keys: string[] = reported(declared, contextAt(0));
    for (const key of [mechanisms.intercept.key, mechanisms.slope.key]) assert.ok(keys.includes(key), key);
    close(
      settle(AutoMovieMotionHumanVariation.accuracy({ reach: 0.5, target: 0 }), contextAt(0)),
      mechanisms.intercept.novice +
        mechanisms.slope.novice * Math.log2(0.5 / AutoMovieMotionHumanVariation.POINT + 1),
    );
  });

  test("transport declares a free movement the compiler times by Fitts's law to the free tolerance", () => {
    const mechanisms = AutoMovieMotionHumanVariation.mechanisms();
    const declared = AutoMovieMotionHumanVariation.transport({ reach: 0.5 });
    assert.deepEqual(declared, { type: "transport", reach: 0.5 });
    for (const p of [0, 1] as const) {
      const a: number = p === 0 ? mechanisms.intercept.novice : mechanisms.intercept.elite;
      const b: number = p === 0 ? mechanisms.slope.novice : mechanisms.slope.elite;
      close(settle(declared, contextAt(p)), a + b * Math.log2(0.5 / AutoMovieMotionHumanVariation.FREE + 1));
      assert.deepEqual(reported(declared, contextAt(p)), [mechanisms.intercept.key, mechanisms.slope.key]);
    }
    assert.ok(settle(declared, contextAt(1)) < settle(declared, contextAt(0)));
  });

  test("anticipation declares the posture or gaze lead the compiler reads at skill, a discipline's range replacing the generic one", () => {
    const mechanisms = AutoMovieMotionHumanVariation.mechanisms();
    const posture = AutoMovieMotionHumanVariation.anticipation({ of: "posture" });
    assert.deepEqual(posture, { type: "anticipation", of: "posture" });
    assert.equal(settle(posture, contextAt(0)), mechanisms.anticipation.novice);
    assert.equal(settle(posture, contextAt(1)), mechanisms.anticipation.elite);
    assert.equal(settle(AutoMovieMotionHumanVariation.anticipation({ of: "gaze" }), contextAt(0)), mechanisms.quietEye.novice);
    const discipline: IAutoMovieMotionHumanVariation.IDiscipline = {
      name: "custom",
      ranges: [],
      mechanisms: { anticipation: range("custom.anticipation", 0.2, 0.4) },
    };
    assert.equal(settle(AutoMovieMotionHumanVariation.anticipation({ of: "posture", discipline }), contextAt(0)), 0.2);
    // The discipline replaces only the mechanism it measured.
    assert.equal(
      settle(AutoMovieMotionHumanVariation.anticipation({ of: "gaze", discipline }), contextAt(0)),
      mechanisms.quietEye.novice,
    );
  });

  test("reaction declares a latency the compiler draws for its sense and stimulus, replayed by seed and redrawn by repeat", () => {
    const mechanisms = AutoMovieMotionHumanVariation.mechanisms();
    const clap = AutoMovieMotionHumanVariation.reaction({ sense: "heard", stimulus: "clap", repeat: 0 });
    assert.deepEqual(clap, { type: "latency", sense: "heard", stimulus: "clap", repeat: 0 });
    const delay: number = settle(clap, contextAt(0.5));
    assert.ok(delay > 0);
    assert.equal(settle(clap, contextAt(0.5)), delay);
    assert.deepEqual(reported(clap, contextAt(0.5)), [mechanisms.reaction.heard.key]);
    assert.notEqual(settle(AutoMovieMotionHumanVariation.reaction({ sense: "heard", stimulus: "bell", repeat: 0 }), contextAt(0.5)), delay);
    const discipline: IAutoMovieMotionHumanVariation.IDiscipline = {
      name: "custom",
      ranges: [],
      mechanisms: { reaction: { heard: range("custom.reaction", 0.3, 0.1, "s", { axis: "reaction" }) } },
    };
    const exact = AutoMovieMotionHumanVariation.reaction({ sense: "heard", stimulus: "clap", discipline });
    close(settle(exact, contextAt(0)), 0.3);
    close(settle(exact, contextAt(1)), 0.1);
    const scattered: IAutoMovieMotionHumanVariation.IDiscipline = {
      name: "scattered",
      ranges: [],
      mechanisms: {
        reaction: { heard: range("custom.scattered", 0.2, 0.2, "s", { axis: "reaction", scatter: [0.2, 0.2], style: 0 }) },
      },
    };
    const repeated = (repeat: number): number =>
      settle(AutoMovieMotionHumanVariation.reaction({ sense: "heard", stimulus: "clap", repeat, discipline: scattered }), contextAt(0, "repeat"));
    assert.notEqual(repeated(0), repeated(1));
  });

  test("strike declares a region aim the compiler places within its radius, at the centre without manner variation", () => {
    const centre = { x: 0, y: 1, z: 0.4 };
    const at = (props: IAutoMovieMotionHumanVariation.IStrikeDraw, seed: string = "strike") =>
      requireMotionValue(place(contextAt(0.5, seed), AutoMovieMotionHumanVariation.strike(world(centre.x, centre.y, centre.z), props))).position;
    const declared = AutoMovieMotionHumanVariation.strike(world(centre.x, centre.y, centre.z), { key: "hit", radius: 0.2, scatter: 0.05 });
    assert.deepEqual(declared, {
      type: "scattered",
      of: world(centre.x, centre.y, centre.z),
      scatter: { type: "region", key: "hit", radius: 0.2, scatter: 0.05 },
    });
    close(AutoMovieGeometryVector3.distance(at({ key: "hit", radius: 0.2, scatter: 0.05 }), centre), 0);
    close(AutoMovieGeometryVector3.distance(at({ key: "hit", radius: 0, scatter: 0.05, manner: { variation: 1 } }), centre), 0);
    const varied = { key: "hit", radius: 0.2, scatter: 0.05, manner: { variation: 1 } };
    const drawn = at(varied);
    assert.ok(AutoMovieGeometryVector3.distance(drawn, centre) <= 0.2 + 1e-9);
    assert.deepEqual(at(varied), drawn);
    assert.notDeepEqual(at(varied, "other"), drawn);
  });

  test("offset declares a miss the compiler places within its bound, none at zero deviation, refusing a negative deviation or bound", () => {
    const centre = { x: 0, y: 1, z: 0.4 };
    const target = (props: IAutoMovieMotionHumanVariation.IOffset) =>
      AutoMovieMotionHumanVariation.offset(world(centre.x, centre.y, centre.z), props);
    const miss: IAutoMovieMotionHumanVariation.IOffset = { key: "miss", deviation: 0.05, bound: 0.03, dimensions: 3 };
    assert.deepEqual(target(miss), {
      type: "scattered",
      of: world(centre.x, centre.y, centre.z),
      scatter: { type: "deviation", ...miss },
    });
    const drawn = requireMotionValue(place(contextAt(0.5), target(miss))).position;
    assert.ok(AutoMovieGeometryVector3.distance(drawn, centre) <= 0.03 + 1e-9);
    assert.deepEqual(requireMotionValue(place(contextAt(0.5), target(miss))).position, drawn);
    close(AutoMovieGeometryVector3.distance(requireMotionValue(place(contextAt(0.5), target({ ...miss, deviation: 0 }))).position, centre), 0);
    for (const [props, axis] of [
      [{ ...miss, deviation: -0.1 }, /deviation$/u],
      [{ ...miss, bound: -0.01 }, /bound$/u],
    ] as const)
      assert.match(refusal(place(contextAt(0.5), target(props))).path, axis);
  });

  test("fault declares a discipline's fault weight the compiler settles at skill, no length when it does not show, refusing an undeclared fault", () => {
    const definition = range("fault.weight", 0.8, 0.2, "", { axis: "path" });
    const discipline: IAutoMovieMotionHumanVariation.IDiscipline = {
      name: "discipline",
      ranges: [],
      faults: [{ key: "guard.drop", weight: definition }],
    };
    const declared = AutoMovieMotionHumanVariation.fault({ key: "guard.drop", discipline });
    assert.deepEqual(declared, { type: "fault", key: "guard.drop", discipline });
    close(settle(declared, { ...contextAt(0), discipline }), 0.8);
    close(settle(declared, { ...contextAt(1), discipline }), 0.2);
    const never: IAutoMovieMotionHumanVariation.IDiscipline = {
      ...discipline,
      faults: [{ key: "guard.drop", weight: definition, chance: range("fault.chance", 0, 0, "", { axis: "path" }) }],
    };
    const shown = requireMotionValue(AutoMovieMotionCompiler.human<"hold" | "fault">({
      type: "human",
      timing: AutoMovieMotionHumanPhases.sequenceResult<"hold" | "fault">({
        phases: [
          { name: "hold", length: 0.5, fixed: true },
          { name: "fault", length: AutoMovieMotionHumanVariation.fault({ key: "guard.drop", discipline: never }) },
        ],
      }),
      base: { type: "entered", props: {} },
      parts: [],
      policy: {},
    })({ ...contextAt(0), discipline }));
    assert.equal(shown.end, 0.5);
    const unknown = refusal(compile(AutoMovieMotionHumanVariation.fault({ key: "missing", discipline }), { ...contextAt(0), discipline }));
    assert.match(unknown.path, /\.key$/u);
    assert.ok(!compile(AutoMovieMotionHumanVariation.fault({ key: "guard.drop" }), contextAt(0)).success);
  });

  test("profile binds a measured cohort through the variation compiler and refuses a cohort no study measured", () => {
    const profile: IAutoMovieMotionHumanVariationProfile = { kind: "child", age: 8 };
    const query = AutoMovieMotionHumanVariation.profile(profile);
    assert.deepEqual(query, { type: "profile", props: profile });
    const bound = requireMotionValue(AutoMovieMotionHumanVariation.profile(base, profile));
    assert.ok(bound.speed > 0 && bound.width > 0);
    assert.ok(bound.gait.step(0.1) > 0);
    for (const value of Object.values(bound.proportions)) assert.ok(value > 0);
    assert.ok(bound.uses.length >= 2 && bound.uses.every(({ source }) => source.type === "cited"));
    const compiled = requireMotionValue(AutoMovieMotionVariationCompiler.compile(query)(base));
    assert.deepEqual(
      [compiled.speed, compiled.stoop, compiled.width, compiled.proportions, compiled.uses, compiled.gait.step(0.1)],
      [bound.speed, bound.stoop, bound.width, bound.proportions, bound.uses, bound.gait.step(0.1)],
    );
    for (const [input, path] of [
      [{ kind: "elderly", age: 100 }, "age"],
      [{ kind: "pregnant", week: 20 }, "week"],
      [{ kind: "obese", bmi: 20 }, "bmi"],
    ] as const) {
      const refused = AutoMovieMotionHumanVariation.profile(base, input as IAutoMovieMotionHumanVariationProfile);
      assert.ok(!refused.success);
      assert.equal(readMotionFinding(refused).path, path);
      assert.equal(refused.value, null);
    }
  });

  test("coordination binds a chain's gains, delays and coupling at skill through the variation compiler, a discipline replacing the mechanisms", () => {
    const mechanisms = AutoMovieMotionHumanVariation.mechanisms();
    for (const p of [0, 1] as const) {
      const freezing: number = p === 0 ? mechanisms.freezing.novice : mechanisms.freezing.elite;
      const lag: number = p === 0 ? mechanisms.lag.novice : mechanisms.lag.elite;
      const coupling: number = p === 0 ? mechanisms.coupling.novice : mechanisms.coupling.elite;
      const read = requireMotionValue(AutoMovieMotionHumanVariation.coordination(contextAt(p), { segments: 3, duration: 2 }));
      // The proximal segment is released in full and starts at once; each distal one freezes and lags in proportion.
      close(read.gains[0]!, 1);
      close(read.gains[1]!, 1 - freezing / 2);
      close(read.gains[2]!, 1 - freezing);
      close(read.delays[0]!, 0);
      close(read.delays[1]!, lag * 2);
      close(read.delays[2]!, lag * 4);
      close(read.coupling, coupling);
      assert.deepEqual(read.uses.map(({ key }) => key), [mechanisms.freezing.key, mechanisms.lag.key, mechanisms.coupling.key]);
    }
    const query = AutoMovieMotionHumanVariation.coordination({ segments: 2, duration: 1, skill: motionActionContext.skill(0, "skill") });
    assert.equal(query.type, "coordination");
    assert.deepEqual(
      requireMotionValue(AutoMovieMotionVariationCompiler.compile(query)(contextAt(0))),
      requireMotionValue(AutoMovieMotionHumanVariation.coordination(contextAt(0), { segments: 2, duration: 1 })),
    );
    const discipline: IAutoMovieMotionHumanVariation.IDiscipline = {
      name: "custom",
      ranges: [],
      mechanisms: {
        freezing: range("custom.freezing", 0.2, 0.1, "", { axis: "sequencing" }),
        lag: range("custom.lag", 0.1, 0.2, "", { axis: "sequencing" }),
        coupling: range("custom.coupling", 0.5, 0.4, "", { axis: "sequencing" }),
      },
    };
    const custom = requireMotionValue(AutoMovieMotionHumanVariation.coordination(contextAt(0), { segments: 4, duration: 1, discipline }));
    close(custom.gains[1]!, 1 - 0.2 / 3);
    close(custom.gains[3]!, 0.8);
    close(custom.delays[1]!, 0.1);
    close(custom.delays[3]!, 0.3);
    close(custom.coupling, 0.5);
  });
});
