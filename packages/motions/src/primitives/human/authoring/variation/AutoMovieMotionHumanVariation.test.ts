import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanVariationProfile,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { readMotionFinding } from "../../../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import {
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanVariation,
  AutoMovieMotionVariationCompiler,
} from "../../../../index";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

function world(x: number, y: number, z: number): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: {
      position: { x, y, z },
      rotation: IDENTITY,
    },
  };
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
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${actual} is not within ${tolerance} of ${expected}`,
  );
}

let body: Awaited<ReturnType<typeof humanFixtureBody>>;
let base: IAutoMovieMotionHumanActionContext;

beforeAll(async (): Promise<void> => {
  body = await humanFixtureBody("m-average");
  base = motionActionContext(body, {});
});

function contextAt(p: number, seed: string = "variation"): IAutoMovieMotionHumanActionContext {
  return {
    ...motionActionContext(body, {}, { seed }),
    skill: motionActionContext.skill(p, "skill"),
  };
}

function settledDuration(
  length: IAutoMovieMotionHumanPhases.Length,
  context: IAutoMovieMotionHumanActionContext = base,
): number {
  return requireMotionValue(
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [{ name: "act", length, fixed: true }],
    }),
  ).end;
}

describe("AutoMovieMotionHumanVariation", () => {
  test("returns isolated copies of every generic mechanism range and reaction band", () => {
    const first = AutoMovieMotionHumanVariation.mechanisms();
    const second = AutoMovieMotionHumanVariation.mechanisms();
    assert.notStrictEqual(first, second);
    assert.deepEqual(first, second);
    for (const key of [
      "submovements", "freezing", "lag", "quietEye", "anticipation",
      "intercept", "slope", "undershoot", "coupling",
    ] as const) {
      const entry = first[key];
      assert.ok(Number.isFinite(entry.novice) && Number.isFinite(entry.elite));
      assert.equal(typeof entry.key, "string");
      assert.equal(typeof entry.unit, "string");
      assert.ok(["derived", "cited", "provisional"].includes(entry.source.type));
      assert.equal(typeof entry.axis, "string");
    }
    for (const sense of ["seen", "heard", "touch"] as const) {
      const band = first.reaction[sense];
      assert.ok(band.novice > 0 && band.elite > 0);
      assert.equal(typeof band.key, "string");
    }
    const original: number = first.submovements.novice;
    (first.submovements as { novice: number }).novice = original + 1;
    assert.equal(AutoMovieMotionHumanVariation.mechanisms().submovements.novice, original);
    assert.notStrictEqual(first.submovements.source, second.submovements.source);
  });

  test("reads a ranged quantity at each skill, reproducibly and with its report entry", () => {
    const novice = contextAt(0);
    const elite = contextAt(1);
    const definition = range("variation.test", 2, 4);
    assert.equal(AutoMovieMotionHumanVariation.quantity(novice, { range: definition }).value, 2);
    assert.equal(AutoMovieMotionHumanVariation.quantity(elite, { range: definition }).value, 4);
    const read = AutoMovieMotionHumanVariation.quantity(novice, { range: definition });
    assert.deepEqual(read.use, {
      key: "variation.test",
      value: 2,
      source: SOURCE,
    });
    assert.deepEqual(
      AutoMovieMotionHumanVariation.quantity(novice, { range: definition }),
      read,
    );
    assert.equal(settledDuration(AutoMovieMotionHumanVariation.quantity({ range: definition }), novice), 2);
    assert.equal(settledDuration(AutoMovieMotionHumanVariation.quantity({ range: definition }), elite), 4);
    const scattered = range("variation.scatter", 2, 4, "s", { scatter: [0.1, 0.1], style: 0 });
    const first = AutoMovieMotionHumanVariation.quantity(contextAt(0, "seed-a"), {
      range: scattered,
      repeat: 0,
    });
    const again = AutoMovieMotionHumanVariation.quantity(contextAt(0, "seed-a"), {
      range: scattered,
      repeat: 0,
    });
    const otherRepeat = AutoMovieMotionHumanVariation.quantity(contextAt(0, "seed-a"), {
      range: scattered,
      repeat: 1,
    });
    assert.deepEqual(first, again);
    assert.notEqual(first.value, otherRepeat.value);
    assert.ok(Number.isFinite(first.value));
  });

  test("draws a bounded quantity evenly between its bounds and refuses inverted bounds", () => {
    const definition = { key: "pause", minimum: 1.5, maximum: 2.1, source: SOURCE };
    const values = Array.from({ length: 12 }, (_, index) => {
      const read = requireMotionValue(
        AutoMovieMotionHumanVariation.between(contextAt(0.5, `between-${index}`), definition),
      );
      assert.ok(read.value >= definition.minimum && read.value <= definition.maximum);
      assert.equal(read.use.key, definition.key);
      assert.equal(read.use.value, read.value);
      assert.deepEqual(read.use.source, SOURCE);
      assert.deepEqual(
        requireMotionValue(AutoMovieMotionHumanVariation.between(contextAt(0.5, `between-${index}`), definition)),
        read,
      );
      return read.value;
    });
    assert.ok(new Set(values).size > 1);
    assert.equal(
      requireMotionValue(AutoMovieMotionHumanVariation.between(contextAt(0.5, "equal"), {
        ...definition,
        minimum: 1.25,
        maximum: 1.25,
      })).value,
      1.25,
    );
    const inverted = AutoMovieMotionHumanVariation.between(contextAt(0.5), {
      ...definition,
      minimum: 2,
      maximum: 1,
    });
    assert.ok(!inverted.success);
    assert.equal(readMotionFinding(inverted).path, "maximum");
    assert.equal(inverted.value, null);
    const declaration = AutoMovieMotionHumanVariation.between(definition);
    for (let index = 0; index < 6; ++index) {
      const duration = settledDuration(declaration, contextAt(0.5, `declared-${index}`));
      assert.ok(duration >= definition.minimum && duration <= definition.maximum);
    }
  });

  test("draws one positive-weight option and refuses empty or nonpositive options", () => {
    const definition: IAutoMovieMotionHumanVariation.IChoice = {
      key: "nod",
      options: [{ value: 1, weight: 1 }, { value: 3, weight: 2 }],
      source: SOURCE,
    };
    const seen: number[] = [];
    for (let index = 0; index < 16; ++index) {
      const read = requireMotionValue(
        AutoMovieMotionHumanVariation.choice(contextAt(0.5, `choice-${index}`), definition),
      );
      assert.ok(read.value === 1 || read.value === 3);
      assert.equal(read.use.key, definition.key);
      assert.equal(read.use.value, read.value);
      assert.deepEqual(read.use.source, SOURCE);
      seen.push(read.value);
    }
    assert(seen.includes(1) && seen.includes(3));
    for (const options of [[], [{ value: 1, weight: 0 }], [{ value: 1, weight: -1 }]] as const) {
      const refused = AutoMovieMotionHumanVariation.choice(contextAt(0.5), {
        ...definition,
        options,
      });
      assert.ok(!refused.success);
      assert.equal(readMotionFinding(refused).path, "options");
      assert.equal(refused.value, null);
    }
    assert.equal(
      settledDuration(AutoMovieMotionHumanVariation.choice({
        ...definition,
        options: [{ value: 7, weight: 1 }],
      })),
      7,
    );
  });

  test("settles an aimed movement by Fitts's law and refuses negative distance or target", () => {
    const mechanisms = AutoMovieMotionHumanVariation.mechanisms();
    for (const p of [0, 1] as const) {
      const context = contextAt(p);
      const read = requireMotionValue(
        AutoMovieMotionHumanVariation.accuracy(context, { distance: 0.5, target: 0.1 }),
      );
      const a = p === 0 ? mechanisms.intercept.novice : mechanisms.intercept.elite;
      const b = p === 0 ? mechanisms.slope.novice : mechanisms.slope.elite;
      close(read.duration, a + b * Math.log2(0.5 / 0.1 + 1));
      assert.ok(read.scatter > 0 && Number.isFinite(read.scatter));
      assert.deepEqual(
        read.uses.map(({ key }) => key),
        [mechanisms.submovements.key, mechanisms.intercept.key, mechanisms.slope.key],
      );
      close(
        read.uses[0]!.value,
        p === 0 ? mechanisms.submovements.novice : mechanisms.submovements.elite,
      );
    }
    const novice = requireMotionValue(
      AutoMovieMotionHumanVariation.accuracy(contextAt(0), { distance: 0.5, target: 0.1 }),
    );
    const elite = requireMotionValue(
      AutoMovieMotionHumanVariation.accuracy(contextAt(1), { distance: 0.5, target: 0.1 }),
    );
    assert.ok(elite.duration < novice.duration && elite.scatter < novice.scatter);
    const pointWidth = requireMotionValue(
      AutoMovieMotionHumanVariation.accuracy(contextAt(0), { distance: 0.5, target: 0 }),
    );
    close(
      pointWidth.duration,
      mechanisms.intercept.novice +
        mechanisms.slope.novice * Math.log2(0.5 / AutoMovieMotionHumanVariation.POINT + 1),
    );
    assert.deepEqual(
      AutoMovieMotionHumanVariation.accuracy(contextAt(0), { distance: 0.5, target: 0.1 }),
      { success: true, value: novice },
    );
    for (const [input, path] of [
      [{ distance: -0.1, target: 0.1 }, "distance"],
      [{ distance: 0.5, target: -0.1 }, "target"],
    ] as const) {
      const refused = AutoMovieMotionHumanVariation.accuracy(contextAt(0), input);
      assert.ok(!refused.success);
      assert.equal(readMotionFinding(refused).path, path);
      assert.equal(refused.value, null);
    }
    close(
      settledDuration(AutoMovieMotionHumanVariation.accuracy({ reach: 0.5, target: 0.1 }), contextAt(0)),
      novice.duration,
    );
  });

  test("times a free movement by Fitts's law to the free tolerance with no scatter", () => {
    const mechanisms = AutoMovieMotionHumanVariation.mechanisms();
    for (const p of [0, 1] as const) {
      const read = requireMotionValue(
        AutoMovieMotionHumanVariation.transport(contextAt(p), { distance: 0.5, target: 0 }),
      );
      const a = p === 0 ? mechanisms.intercept.novice : mechanisms.intercept.elite;
      const b = p === 0 ? mechanisms.slope.novice : mechanisms.slope.elite;
      close(
        read.duration,
        a + b * Math.log2(0.5 / AutoMovieMotionHumanVariation.FREE + 1),
      );
      assert.equal(read.scatter, 0);
      assert.deepEqual(
        read.uses.map(({ key }) => key),
        [mechanisms.intercept.key, mechanisms.slope.key],
      );
    }
    assert.ok(
      requireMotionValue(AutoMovieMotionHumanVariation.transport(contextAt(1), { distance: 0.5, target: 0 })).duration <
      requireMotionValue(AutoMovieMotionHumanVariation.transport(contextAt(0), { distance: 0.5, target: 0 })).duration,
    );
    const refused = AutoMovieMotionHumanVariation.transport(contextAt(0), { distance: -0.1, target: 0 });
    assert.ok(!refused.success);
    assert.equal(readMotionFinding(refused).path, "distance");
    assert.equal(refused.value, null);
    close(
      settledDuration(
        AutoMovieMotionHumanVariation.transport({ reach: 0.5 }),
        contextAt(0),
      ),
      requireMotionValue(AutoMovieMotionHumanVariation.transport(contextAt(0), { distance: 0.5, target: 0 })).duration,
    );
  });

  test("reads anticipation posture and gaze at skill, including a discipline override and declared selection", () => {
    const mechanisms = AutoMovieMotionHumanVariation.mechanisms();
    const novice = AutoMovieMotionHumanVariation.anticipation(contextAt(0), {});
    const elite = AutoMovieMotionHumanVariation.anticipation(contextAt(1), {});
    assert.deepEqual(
      [novice.posture, novice.gaze, elite.posture, elite.gaze],
      [mechanisms.anticipation.novice, mechanisms.quietEye.novice,
        mechanisms.anticipation.elite, mechanisms.quietEye.elite],
    );
    assert.deepEqual(
      novice.uses.map(({ key }) => key),
      [mechanisms.anticipation.key, mechanisms.quietEye.key],
    );
    const custom = range("custom.anticipation", 0.2, 0.4);
    const discipline: IAutoMovieMotionHumanVariation.IDiscipline = {
      name: "custom",
      ranges: [],
      mechanisms: { anticipation: custom },
    };
    const overridden = AutoMovieMotionHumanVariation.anticipation(contextAt(0), { discipline });
    assert.equal(overridden.posture, 0.2);
    assert.equal(overridden.gaze, mechanisms.quietEye.novice);
    assert.equal(
      settledDuration(
        AutoMovieMotionHumanVariation.anticipation({ of: "posture" }),
        contextAt(0),
      ),
      mechanisms.anticipation.novice,
    );
    assert.equal(
      settledDuration(
        AutoMovieMotionHumanVariation.anticipation({ of: "gaze" }),
        contextAt(0),
      ),
      mechanisms.quietEye.novice,
    );
  });

  test("reads a seeded reaction for its sense and stimulus and reports the selected mechanism", () => {
    const mechanisms = AutoMovieMotionHumanVariation.mechanisms();
    const context = contextAt(0.5);
    const read = AutoMovieMotionHumanVariation.reaction(context, {
      sense: "heard",
      stimulus: "clap",
      repeat: 0,
    });
    assert.ok(Number.isFinite(read.delay) && read.delay > 0);
    assert.equal(read.uses.length, 1);
    assert.equal(read.uses[0]!.key, mechanisms.reaction.heard.key);
    assert.equal(read.uses[0]!.value, read.delay);
    assert.deepEqual(
      AutoMovieMotionHumanVariation.reaction(context, {
        sense: "heard",
        stimulus: "clap",
        repeat: 0,
      }),
      read,
    );
    assert.notEqual(
      AutoMovieMotionHumanVariation.reaction(context, {
        sense: "heard",
        stimulus: "bell",
        repeat: 0,
      }).delay,
      read.delay,
    );
    const exact = range("custom.reaction", 0.3, 0.1, "s", { axis: "reaction" });
    const discipline: IAutoMovieMotionHumanVariation.IDiscipline = {
      name: "custom",
      ranges: [],
      mechanisms: { reaction: { heard: exact } },
    };
    assert.equal(
      AutoMovieMotionHumanVariation.reaction(contextAt(0), {
        sense: "heard",
        stimulus: "clap",
        discipline,
      }).delay,
      0.3,
    );
    assert.equal(
      AutoMovieMotionHumanVariation.reaction(contextAt(1), {
        sense: "heard",
        stimulus: "clap",
        discipline,
      }).delay,
      0.1,
    );
    close(
      settledDuration(
        AutoMovieMotionHumanVariation.reaction({
          sense: "heard",
          stimulus: "clap",
          discipline,
        }),
        contextAt(0),
      ),
      0.3,
    );
    const scatteredDiscipline: IAutoMovieMotionHumanVariation.IDiscipline = {
      name: "scattered",
      ranges: [],
      mechanisms: {
        reaction: {
          heard: range("custom.scattered", 0.2, 0.2, "s", {
            axis: "reaction",
            scatter: [0.2, 0.2],
            style: 0,
          }),
        },
      },
    };
    assert.notEqual(
      AutoMovieMotionHumanVariation.reaction(contextAt(0, "repeat"), {
        sense: "heard",
        stimulus: "clap",
        repeat: 0,
        discipline: scatteredDiscipline,
      }).delay,
      AutoMovieMotionHumanVariation.reaction(contextAt(0, "repeat"), {
        sense: "heard",
        stimulus: "clap",
        repeat: 1,
        discipline: scatteredDiscipline,
      }).delay,
    );
  });

  test("draws a strike tangent within the region radius, at the centre without variation and refusing bad manner", () => {
    const context = contextAt(0.5);
    const centred = requireMotionValue(
      AutoMovieMotionHumanVariation.strike(context, {
        key: "hit",
        radius: 0.2,
        scatter: 0.05,
      }),
    );
    assert.deepEqual(centred, { up: 0, out: 0 });
    const zeroRadius = requireMotionValue(
      AutoMovieMotionHumanVariation.strike(context, {
        key: "hit",
        radius: 0,
        scatter: 0.05,
        manner: { variation: 1 },
      }),
    );
    assert.deepEqual(zeroRadius, { up: 0, out: 0 });
    const draw = requireMotionValue(
      AutoMovieMotionHumanVariation.strike(context, {
        key: "hit",
        radius: 0.2,
        scatter: 0.05,
        manner: { variation: 1 },
      }),
    );
    assert.ok(Number.isFinite(draw.up) && Number.isFinite(draw.out));
    assert.ok(Math.hypot(draw.up, draw.out) <= 0.2 + 1e-9);
    assert.deepEqual(
      requireMotionValue(
        AutoMovieMotionHumanVariation.strike(context, {
          key: "hit",
          radius: 0.2,
          scatter: 0.05,
          manner: { variation: 1 },
        }),
      ),
      draw,
    );
    assert.notDeepEqual(
      requireMotionValue(
        AutoMovieMotionHumanVariation.strike(contextAt(0.5, "other"), {
          key: "hit",
          radius: 0.2,
          scatter: 0.05,
          manner: { variation: 1 },
        }),
      ),
      draw,
    );
    const badManner = AutoMovieMotionHumanVariation.strike(context, {
      key: "hit",
      radius: 0.2,
      scatter: 0.05,
      manner: { variation: 1.5 },
    });
    assert.ok(!badManner.success);
    assert.equal(readMotionFinding(badManner).path, "manner.variation");
    const target = world(0, 1, 0.4);
    const scattered = AutoMovieMotionHumanVariation.strike(target, {
      key: "hit",
      radius: 0.1,
      scatter: 0.02,
      manner: { variation: 0.5 },
    });
    assert.equal(scattered.type, "scattered");
    const travel = AutoMovieMotionHumanReach.travel({
      limb: "rightArm",
      side: "right",
      target: scattered,
    });
    const duration = settledDuration(
      { type: "aimed", reach: travel, target: 0 },
      contextAt(0.5, "target"),
    );
    assert.ok(Number.isFinite(duration) && duration > 0);
    assert.equal(
      settledDuration(
        { type: "aimed", reach: travel, target: 0 },
        contextAt(0.5, "target"),
      ),
      duration,
    );
  });

  test("draws a seeded offset within its bound, at zero deviation and refusing invalid scales", () => {
    const context = contextAt(0.5);
    const read = requireMotionValue(
      AutoMovieMotionHumanVariation.offset(context, {
        key: "miss",
        deviation: 0.05,
        bound: 0.03,
        dimensions: 3,
      }),
    );
    assert.equal(read.offset.length, 3);
    assert.ok(Math.hypot(...read.offset) <= 0.03 + 1e-9);
    assert.equal(read.use.key, "miss");
    close(read.use.value, Math.hypot(...read.offset));
    assert.deepEqual(
      requireMotionValue(
        AutoMovieMotionHumanVariation.offset(context, {
          key: "miss",
          deviation: 0.05,
          bound: 0.03,
          dimensions: 3,
        }),
      ),
      read,
    );
    const planar = requireMotionValue(
      AutoMovieMotionHumanVariation.offset(context, {
        key: "miss",
        deviation: 0.05,
        bound: 0.03,
        dimensions: 2,
      }),
    );
    assert.equal(planar.offset.length, 2);
    assert.deepEqual(
      requireMotionValue(
        AutoMovieMotionHumanVariation.offset(context, {
          key: "miss",
          deviation: 0,
          bound: 0.03,
          dimensions: 1,
        }),
      ).offset,
      [0],
    );
    for (const [input, path] of [
      [{ key: "miss", deviation: -0.1, bound: 0.03, dimensions: 3 }, "deviation"],
      [{ key: "miss", deviation: 0.05, bound: -0.01, dimensions: 3 }, "bound"],
    ] as const) {
      const refused = AutoMovieMotionHumanVariation.offset(context, input);
      assert.ok(!refused.success);
      assert.equal(readMotionFinding(refused).path, path);
      assert.equal(refused.value, null);
    }
    const target = world(0, 1, 0.4);
    const scattered = AutoMovieMotionHumanVariation.offset(target, {
      key: "miss",
      deviation: 0.02,
      bound: 0.03,
      dimensions: 3,
    });
    const travel = AutoMovieMotionHumanReach.travel({
      limb: "rightArm",
      side: "right",
      target: scattered,
    });
    assert.ok(Number.isFinite(settledDuration(
      { type: "aimed", reach: travel, target: 0 },
      contextAt(0.5, "offset-target"),
    )));
  });

  test("declares a fault quantity settled by the discipline and refuses an undeclared fault", () => {
    const definition = range("fault.weight", 0.8, 0.2, "", { axis: "path" });
    const discipline: IAutoMovieMotionHumanVariation.IDiscipline = {
      name: "discipline",
      ranges: [],
      faults: [{ key: "guard.drop", weight: definition }],
    };
    const context = { ...contextAt(0), discipline };
    const quantity = AutoMovieMotionHumanVariation.fault({ key: "guard.drop", discipline });
    assert.equal(quantity.type, "fault");
    close(settledDuration(quantity, context), 0.8);
    close(settledDuration(quantity, { ...contextAt(1), discipline }), 0.2);
    const chanceZero: IAutoMovieMotionHumanVariation.IDiscipline = {
      ...discipline,
      faults: [{
        key: "guard.drop",
        weight: definition,
        chance: range("fault.chance", 0, 0, "", { axis: "path" }),
      }],
    };
    const noFault = requireMotionValue(
      AutoMovieMotionHumanPhases.sequenceResult(context, {
        phases: [
          { name: "hold", length: 0.5, fixed: true },
          {
            name: "fault",
            length: AutoMovieMotionHumanVariation.fault({ key: "guard.drop", discipline: chanceZero }),
          },
        ],
      }),
    );
    assert.equal(noFault.end, 0.5);
    assert.equal(noFault.time("fault"), 0.5);
    const unknown = AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [{
        name: "fault",
        length: AutoMovieMotionHumanVariation.fault({ key: "missing", discipline }),
      }],
    });
    assert.ok(!unknown.success);
    assert.ok(readMotionFinding(unknown).path.endsWith(".key"));
    assert.equal(unknown.value, null);
    const noDiscipline = AutoMovieMotionHumanPhases.sequenceResult(contextAt(0), {
      phases: [{
        name: "fault",
        length: AutoMovieMotionHumanVariation.fault({ key: "guard.drop" }),
      }],
    });
    assert.ok(!noDiscipline.success);
  });

  test("splits an aimed movement into ordered submovements that start at zero, end at one and refuse invalid inputs", () => {
    const mechanisms = AutoMovieMotionHumanVariation.mechanisms();
    const context = contextAt(0.5, "submovement");
    const read = requireMotionValue(
      AutoMovieMotionHumanVariation.submovements(context, {
        key: "reach",
        distance: 0.4,
        target: 0.05,
        duration: 1,
      }),
    );
    assert.ok(read.strokes.length > 0);
    read.strokes.forEach((stroke, index) => {
      assert.ok(stroke.start >= 0 && stroke.end > stroke.start && stroke.end <= 1 + 1e-12);
      if (index > 0) close(stroke.start, read.strokes[index - 1]!.end);
    });
    close(read.strokes.reduce((sum, stroke) => sum + stroke.amplitude, 0), 1, 1e-9);
    assert.equal(read.ratio(0), 0);
    close(read.ratio(1), 1, 1e-9);
    assert.deepEqual(
      read.uses.map(({ key }) => key),
      [mechanisms.submovements.key, mechanisms.undershoot.key, mechanisms.intercept.key, mechanisms.slope.key],
    );
    const again = requireMotionValue(
      AutoMovieMotionHumanVariation.submovements(context, {
        key: "reach",
        distance: 0.4,
        target: 0.05,
        duration: 1,
      }),
    );
    assert.deepEqual(again.strokes, read.strokes);
    assert.deepEqual(again.uses, read.uses);
    assert.equal(again.ratio(0.5), read.ratio(0.5));
    const zero = requireMotionValue(
      AutoMovieMotionHumanVariation.submovements(context, {
        key: "reach",
        distance: 0,
        target: 0.05,
        duration: 1,
      }),
    );
    assert.equal(zero.strokes.length, 1);
    assert.equal(zero.strokes[0]!.amplitude, 0);
    assert.ok(Number.isFinite(zero.ratio(1)));
    for (const [input, path] of [
      [{ key: "reach", distance: -0.1, target: 0.05, duration: 1 }, "distance"],
      [{ key: "reach", distance: 0.4, target: -0.05, duration: 1 }, "target"],
      [{ key: "reach", distance: 0.4, target: 0.05, duration: 0 }, "duration"],
    ] as const) {
      const refused = AutoMovieMotionHumanVariation.submovements(context, input);
      assert.ok(!refused.success);
      assert.equal(readMotionFinding(refused).path, path);
      assert.equal(refused.value, null);
    }
  });

  test("binds and declares a cohort profile, including its gait and refusal of unmeasured cohorts", () => {
    const profile: IAutoMovieMotionHumanVariationProfile = { kind: "child", age: 8 };
    const bound = requireMotionValue(
      AutoMovieMotionHumanVariation.profile(base, profile),
    );
    assert.ok(bound.speed > 0 && Number.isFinite(bound.speed));
    assert.ok(bound.width > 0 && Number.isFinite(bound.width));
    assert.ok(Number.isFinite(bound.stoop));
    assert.ok(bound.gait.step(0.1) > 0);
    for (const value of Object.values(bound.proportions)) {
      assert.ok(Number.isFinite(value) && value > 0);
    }
    assert.ok(bound.uses.length >= 2);
    assert.ok(bound.uses.every(({ source }) => source.type === "cited"));
    const query = AutoMovieMotionHumanVariation.profile(profile);
    const compiled = requireMotionValue(AutoMovieMotionVariationCompiler.compile(query)(base));
    assert.deepEqual(
      {
        speed: compiled.speed,
        stoop: compiled.stoop,
        width: compiled.width,
        proportions: compiled.proportions,
        uses: compiled.uses,
        step: compiled.gait.step(0.1),
        swing: compiled.gait.swing,
        lean: compiled.gait.lean,
      },
      {
        speed: bound.speed,
        stoop: bound.stoop,
        width: bound.width,
        proportions: bound.proportions,
        uses: bound.uses,
        step: bound.gait.step(0.1),
        swing: bound.gait.swing,
        lean: bound.gait.lean,
      },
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

  test("binds and declares chain coordination from skill and discipline mechanisms, refusing invalid chains", () => {
    const mechanisms = AutoMovieMotionHumanVariation.mechanisms();
    for (const p of [0, 1] as const) {
      const freezing = p === 0 ? mechanisms.freezing.novice : mechanisms.freezing.elite;
      const lag = p === 0 ? mechanisms.lag.novice : mechanisms.lag.elite;
      const coupling = p === 0 ? mechanisms.coupling.novice : mechanisms.coupling.elite;
      const read = requireMotionValue(
        AutoMovieMotionHumanVariation.coordination(contextAt(p), { segments: 3, duration: 2 }),
      );
      close(read.gains[0]!, 1);
      close(read.gains[1]!, 1 - freezing / 2);
      close(read.gains[2]!, 1 - freezing);
      close(read.delays[0]!, 0);
      close(read.delays[1]!, lag * 2);
      close(read.delays[2]!, lag * 4);
      close(read.coupling, coupling);
      assert.deepEqual(
        read.uses.map(({ key }) => key),
        [mechanisms.freezing.key, mechanisms.lag.key, mechanisms.coupling.key],
      );
    }
    const query = AutoMovieMotionHumanVariation.coordination({
      segments: 2,
      duration: 1,
      skill: motionActionContext.skill(0, "skill"),
    });
    assert.deepEqual(
      requireMotionValue(AutoMovieMotionVariationCompiler.compile(query)(contextAt(0))),
      requireMotionValue(
        AutoMovieMotionHumanVariation.coordination(contextAt(0), { segments: 2, duration: 1 }),
      ),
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
    const custom = requireMotionValue(
      AutoMovieMotionHumanVariation.coordination(contextAt(0), {
        segments: 4,
        duration: 1,
        discipline,
      }),
    );
    close(custom.gains[0]!, 1);
    close(custom.gains[1]!, 1 - 0.2 / 3);
    close(custom.gains[2]!, 1 - 0.4 / 3);
    close(custom.gains[3]!, 0.8);
    close(custom.delays[1]!, 0.1);
    close(custom.delays[3]!, 0.3);
    close(custom.coupling, 0.5);
    for (const [input, path] of [
      [{ segments: 0, duration: 1 }, "segments"],
      [{ segments: 1.5, duration: 1 }, "segments"],
      [{ segments: 2, duration: 0 }, "duration"],
    ] as const) {
      const refused = AutoMovieMotionHumanVariation.coordination(contextAt(0), input);
      assert.ok(!refused.success);
      assert.equal(readMotionFinding(refused).path, path);
      assert.equal(refused.value, null);
    }
  });
});
