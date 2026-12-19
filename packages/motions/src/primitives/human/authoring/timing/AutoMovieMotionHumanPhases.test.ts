import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSequenceTiming,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import { readMotionFinding } from "../../../../internal/test/motions/readMotionFinding";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanPhases,
} from "../../../../index";

let context: IAutoMovieMotionHumanActionContext;

beforeAll(async (): Promise<void> => {
  context = motionActionContext(await humanFixtureBody("m-average"), {});
});

function prepareTiming<Phase extends string, Alias extends string>(
  timing: IAutoMovieMotionHumanSequenceTiming<Phase, Alias>,
  entered: IAutoMovieMotionHumanActionContext = context,
): ReturnType<ReturnType<typeof AutoMovieMotionCompiler.human<Phase, Alias>>> {
  return AutoMovieMotionCompiler.human<Phase, Alias>({
    type: "human",
    timing,
    base: { type: "entered", props: {} },
    parts: [],
    policy: {},
  })(entered);
}

function failurePath(error: IAutoMovieMotionError): string {
  return error.path;
}

function eventTime(motion: IAutoMovieMotionHumanPrepared, name: string): number {
  const event = motion.events.find((candidate) => candidate.name === name);
  assert.ok(event !== undefined, `missing event ${name} among ${motion.events.map(({ name }) => name).join(", ")}`);
  return event.time;
}

describe("AutoMovieMotionHumanPhases", () => {
  test("declares and prepares one reach with delay, hold and release on one clock", () => {
    const spec: IAutoMovieMotionHumanPhases.ISpec<"offered"> = {
      delay: 0.2,
      approach: 0.4,
      hold: 0.3,
      release: 0.25,
      names: { contact: "offered" },
    };
    const declared = AutoMovieMotionHumanPhases.of(spec);
    const prepared = requireMotionValue(prepareTiming(declared));
    for (const [name, time] of [["approach", 0.2], ["contact", 0.6], ["offered", 0.6], ["release", 0.9]] as const) {
      assert.ok(Math.abs(eventTime(prepared, name) - time) < 1e-12, `${name} at ${eventTime(prepared, name)}`);
    }
    assert.ok(Math.abs(prepared.end - 1.15) < 1e-12);
    const now = requireMotionValue(AutoMovieMotionHumanPhases.of(context, spec));
    assert.ok(Math.abs(now.end - 1.15) < 1e-12);
    assert.ok(Math.abs(now.time("offered") - 0.6) < 1e-12);
    const negative = AutoMovieMotionHumanPhases.of(context, { approach: -0.1 });
    assert.ok(!negative.success);
    assert.equal(failurePath(readMotionFinding(negative)), "spec.approach");
    assert.equal(negative.value, null);
    const empty = AutoMovieMotionHumanPhases.of(context, { approach: 0 });
    assert.ok(!empty.success);
    assert.equal(readMotionFinding(empty).axis, "spec");
    const repeatedName = AutoMovieMotionHumanPhases.of(context, {
      approach: 0.4,
      names: { contact: "approach" },
    });
    assert.ok(!repeatedName.success);
  });

  test("declares and prepares named phases with aliases and manner scaling", () => {
    const sequence: IAutoMovieMotionHumanPhases.ISequence<"raise" | "hold" | "lower", "peak"> = {
      phases: [
        { name: "raise", length: 0.5, fixed: true },
        { name: "hold", length: AutoMovieMotionHumanPhases.pause("beat"), still: true },
        { name: "lower", length: 0.25 },
      ],
      names: { hold: "peak" },
      manner: { pace: 2 },
    };
    const declared = AutoMovieMotionHumanPhases.sequenceResult(sequence);
    const prepared = requireMotionValue(prepareTiming(declared));
    // The moving raise is fixed, while the pace halves both the still hold and the moving lower.
    assert.ok(Math.abs(eventTime(prepared, "raise")) < 1e-12);
    assert.ok(Math.abs(eventTime(prepared, "hold") - 0.5) < 1e-12);
    assert.ok(Math.abs(eventTime(prepared, "lower") - 0.7) < 1e-12);
    assert.ok(Math.abs(eventTime(prepared, "peak") - 0.5) < 1e-12);
    assert.ok(Math.abs(prepared.end - 0.825) < 1e-12);
    const now = requireMotionValue(AutoMovieMotionHumanPhases.sequenceResult(context, sequence));
    assert.ok(Math.abs(now.end - prepared.end) < 1e-12);
    assert.ok(Math.abs(now.time("lower") - 0.7) < 1e-12);
    const reserved = AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [{ name: "start", length: 0.5 }],
    });
    assert.ok(!reserved.success);
    assert.equal(failurePath(readMotionFinding(reserved)), "phases[0].name");
    const repeated = AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [{ name: "once", length: 0.5 }, { name: "once", length: 0.5 }],
    });
    assert.ok(!repeated.success);
    assert.equal(failurePath(readMotionFinding(repeated)), "phases[1].name");
    const empty = AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [{ name: "hold", length: 0 }],
    });
    assert.ok(!empty.success);
    assert.equal(readMotionFinding(empty).axis, "phases");
  });

  test("partitions a measured duration by independent shares without mutating them", () => {
    const shares = [0.25, 0.5, 1.5] as const;
    const parts = AutoMovieMotionHumanPhases.partition(2.4, shares);
    assert.deepEqual(shares, [0.25, 0.5, 1.5]);
    parts.forEach((value, index) =>
      assert.ok(Math.abs(value - 2.4 * shares[index]!) < 1e-12),
    );
    assert.ok(parts[2]! > 2.4);
    assert.deepEqual(AutoMovieMotionHumanPhases.partition(2.4, shares), parts);
    assert.deepEqual(AutoMovieMotionHumanPhases.partition(2.4, []), []);
  });

  test("fits an opening inside the total and keeps at least the minimum tail", () => {
    assert.deepEqual(AutoMovieMotionHumanPhases.fit(2, 0.5), { opening: 0.5, remaining: 1.5 });
    assert.deepEqual(AutoMovieMotionHumanPhases.fit(2, 3), { opening: 2, remaining: 0 });
    assert.deepEqual(AutoMovieMotionHumanPhases.fit(2, 1.2, 1.5), { opening: 1.2, remaining: 1.5 });
    assert.deepEqual(AutoMovieMotionHumanPhases.fit(2, 0.5, 0), { opening: 0.5, remaining: 1.5 });
  });

  test("scales prepared seconds by the occurrence tempo and returns the callback refusal", () => {
    const entered: IAutoMovieMotionHumanActionContext = { ...context, tempo: 1.5 };
    let seenSubject: string = "";
    let seenTempo: number | undefined;
    const prepared = AutoMovieMotionHumanPhases.preparePaced(entered, (given, scale) => {
      seenSubject = given.subject;
      seenTempo = given.tempo;
      return { success: true, value: scale(0.4) };
    });
    assert.equal(prepared.success, true);
    assert.equal(seenSubject, context.subject);
    assert.equal(seenTempo, 1.5);
    assert.ok(Math.abs(prepared.value - 0.6) < 1e-12);
    const refusal: IAutoMovieMotionError = {
      domain: "motion",
      kind: "parameter",
      severity: "error",
      path: "probe",
      value: 1,
      expected: "none",
      reason: "probe refuses",
      fix: "change the probe",
      performer: context.subject,
      act: "",
      instance: 0,
      axis: "probe",
      feasible: null,
      location: {},
    };
    const failed = AutoMovieMotionHumanPhases.preparePaced(context, () => ({
      success: false,
      value: null,
      errors: [refusal],
    }));
    assert.ok(!failed.success);
    assert.equal(failed.value, null);
    assert.deepEqual(failed.errors, [refusal]);
  });

  test("reads scalar progress clamped at the ends with linear and minimum-jerk profiles", () => {
    const linear = requireMotionValue(AutoMovieMotionHumanPhases.prepareProgress({
      from: 2,
      to: 6,
      shape: "linear",
    }));
    assert.equal(linear(2), 0);
    assert.equal(linear(4), 0.5);
    assert.equal(linear(6), 1);
    assert.equal(linear(-10), 0);
    assert.equal(linear(10), 1);
    const jerk = requireMotionValue(AutoMovieMotionHumanPhases.prepareProgress({ from: 6, to: 2 }));
    assert.equal(jerk(6), 0);
    assert.equal(jerk(2), 1);
    assert.ok(Math.abs(jerk(4) - 0.5) < 1e-12);
    assert.ok(Math.abs(jerk(3) + jerk(5) - 1) < 1e-12);
    assert.ok(jerk(5.5) < jerk(5));
    const reversed = requireMotionValue(AutoMovieMotionHumanPhases.prepareProgress({ from: 0, to: -2 }));
    assert.equal(reversed(0), 0);
    assert.equal(reversed(-2), 1);
    assert.ok(reversed(-1) > 0 && reversed(-1) < 1);
    const same = AutoMovieMotionHumanPhases.prepareProgress({ from: 3, to: 3 });
    assert.ok(!same.success);
    assert.equal(readMotionFinding(same).path, "to");
    assert.equal(same.value, null);
  });

  test("reads the elapsed span between named instants and the named pauses", () => {
    const phases: IAutoMovieMotionHumanPhases<"start" | "raise" | "hold" | "end"> = requireMotionValue(
      AutoMovieMotionHumanPhases.sequenceResult(context, {
        phases: [
          { name: "raise", length: 0.5, fixed: true },
          { name: "hold", length: 0.75, still: true },
        ],
      }),
    );
    assert.ok(Math.abs(AutoMovieMotionHumanPhases.span(phases, "start", "end") - 1.25) < 1e-12);
    assert.ok(Math.abs(AutoMovieMotionHumanPhases.span(phases, "raise", "hold") - 0.5) < 1e-12);
    assert.ok(Math.abs(AutoMovieMotionHumanPhases.span(phases, "end", "raise") + 1.25) < 1e-12);
    assert.equal(AutoMovieMotionHumanPhases.pause("none"), 0);
    const pauses = ["none", "brief", "beat", "long"] as const;
    const seconds = pauses.map((name) => AutoMovieMotionHumanPhases.pause(name));
    assert.ok(seconds.every((value) => Number.isFinite(value) && value >= 0));
    for (let i = 1; i < seconds.length; ++i) assert.ok(seconds[i]! > seconds[i - 1]!);
    assert.equal(AutoMovieMotionHumanPhases.pause("brief"), AutoMovieMotionHumanPhases.pause("brief"));
  });

  test("declares and prepares numbered repeated legs, keeping only advancing keys and refusing impossible counts", () => {
    const spec: IAutoMovieMotionHumanPhases.IRepeatedSpec<number> = {
      enter: { name: "ready", length: 0.5, fixed: true, event: false },
      steps: [{ leave: "lift", arrive: "land", seconds: 0.25, key: 1, hold: 0.1, fixed: true }],
      count: 2,
      release: { name: "return", length: 0.2, fixed: true },
      end: "finish",
      first: 0,
      last: 2,
    };
    const declared = AutoMovieMotionHumanPhases.repeat(spec);
    assert.deepEqual(declared.keys, [
      { time: "lift1", value: 0 },
      { time: "land1", value: 1 },
      { time: "lift2", value: 1 },
      { time: "land2", value: 1 },
      { time: "return", value: 1 },
      { time: "finish", value: 2 },
    ]);
    const prepared = requireMotionValue(prepareTiming(declared.timing));
    assert.ok(Math.abs(eventTime(prepared, "lift1") - 0.5) < 1e-12);
    assert.ok(Math.abs(eventTime(prepared, "land1") - 0.75) < 1e-12);
    assert.ok(Math.abs(eventTime(prepared, "lift2") - 0.85) < 1e-12);
    assert.ok(Math.abs(prepared.end - 1.4) < 1e-12);
    const now = requireMotionValue(AutoMovieMotionHumanPhases.repeat(context, spec));
    assert.ok(Math.abs(now.phases.time("lift2") - 0.85) < 1e-12);
    assert.deepEqual(now.keys, declared.keys);
    const badCount = AutoMovieMotionHumanPhases.repeat(context, { ...spec, count: 1.5 });
    assert.ok(!badCount.success);
    assert.equal(readMotionFinding(badCount).path, "count");
    const badHold = AutoMovieMotionHumanPhases.repeat(context, { ...spec, hold: -0.1 });
    assert.ok(!badHold.success);
    assert.equal(readMotionFinding(badHold).path, "hold");
    const stationary: IAutoMovieMotionHumanPhases.IRepeatedSpec<number> = {
      enter: spec.enter,
      steps: [{ leave: "lift", arrive: "land", seconds: 0, key: 1 }],
      count: 2,
      hold: 0.25,
      end: "finish",
    };
    const timed = requireMotionValue(AutoMovieMotionHumanPhases.repeat(context, stationary));
    const times = timed.keys.map((key) => timed.phases.time(key.time));
    assert.ok(times.every((time, i) => i === 0 || time > times[i - 1]!));
  });

  test("reads tempo beats, bars, accents and spans, and refuses invalid clocks", () => {
    const clock = requireMotionValue(AutoMovieMotionHumanPhases.beats(context, {
      source: { type: "tempo", bpm: 120 },
      count: 5,
      meter: 4,
      accents: [1, 3],
    }));
    assert.deepEqual(clock.beats, [0, 0.5, 1, 1.5, 2]);
    assert.deepEqual(clock.bars, [0, 2]);
    assert.deepEqual(clock.accents, [0, 1, 2]);
    assert.deepEqual(clock.spans, [0.5, 0.5, 0.5, 0.5]);
    assert.deepEqual(
      AutoMovieMotionHumanPhases.beats(context, {
        source: { type: "tempo", bpm: 120 },
        count: 5,
        meter: 4,
        accents: [1, 3],
      }),
      { success: true, value: clock },
    );
    for (const [props, path] of [
      [{ source: { type: "tempo", bpm: 0 }, count: 2 }, "source.bpm"],
      [{ source: { type: "tempo", bpm: 120 }, count: 0 }, "count"],
      [{ source: { type: "tempo", bpm: 120 }, count: 2, meter: 0 }, "meter"],
      [{ source: { type: "tempo", bpm: 120 }, count: 2, meter: 2, accents: [3] }, "accents[0]"],
    ] as const) {
      const refused = AutoMovieMotionHumanPhases.beats(context, props as IAutoMovieMotionHumanPhases.IBeats);
      assert.ok(!refused.success);
      assert.equal(failurePath(readMotionFinding(refused)), path);
      assert.equal(refused.value, null);
    }
  });

  test("reads beat clocks from a cue track exactly or regularized and refuses missing or short tracks", () => {
    const cues: IAutoMovieMotionHumanActionContext = {
      ...context,
      offset: 10,
      cue: (track: string) => ({
        success: true,
        value: track === "drums"
          ? [
              { name: "noise", time: 10.125 },
              { name: "pulse", time: 10.2 },
              { name: "pulse", time: 10.7 },
              { name: "pulse", time: 11.5 },
            ]
          : [],
      }),
    };
    const source = { type: "cues", entity: "drums", event: "pulse" } as const;
    const exact = requireMotionValue(AutoMovieMotionHumanPhases.beats(cues, { source, count: 3 }));
    assert.ok(exact.beats.every((time, i) => Math.abs(time - [0.2, 0.7, 1.5][i]!) < 1e-12));
    const regular = requireMotionValue(AutoMovieMotionHumanPhases.beats(cues, {
      source: { ...source, mode: "regularized" },
      count: 3,
    }));
    assert.ok(regular.beats.every((time, i) => Math.abs(time - [0.2, 0.85, 1.5][i]!) < 1e-12));
    const missing = AutoMovieMotionHumanPhases.beats(cues, {
      source: { type: "cues", entity: "drums", event: "absent" },
      count: 2,
    });
    assert.ok(!missing.success);
    assert.equal(missing.value, null);
    assert.equal(readMotionFinding(missing).kind, "participant");
    const short = AutoMovieMotionHumanPhases.beats(cues, { source, count: 5 });
    assert.ok(!short.success);
    assert.equal(readMotionFinding(short).path, "count");
    assert.equal(short.value?.beats.length, 3);
  });

  test("declares and prepares beat sequences with fixed beat and hold times", () => {
    const spec: IAutoMovieMotionHumanPhases.IBeatSequenceSpec = {
      bpm: 120,
      count: 3,
      lead: 0.5,
      finish: "settled",
    };
    const declared = AutoMovieMotionHumanPhases.beatSequence(spec);
    assert.deepEqual(declared.windows, [
      { leave: "lift1", time: "beat1" },
      { leave: "lift2", time: "beat2" },
      { leave: "lift3", time: "beat3" },
    ]);
    const prepared = requireMotionValue(prepareTiming(declared.timing));
    for (const [name, time] of [["beat1", 0.5], ["beat2", 1], ["beat3", 1.5], ["settled", 1.5]] as const)
      assert.ok(Math.abs(eventTime(prepared, name) - time) < 1e-12, `${name} at ${eventTime(prepared, name)}`);
    assert.ok(Math.abs(prepared.end - 2) < 1e-12);
    const tempo = requireMotionValue(AutoMovieMotionHumanPhases.beatSequence(context, spec));
    for (const [name, time] of [["lift1", 0.25], ["beat1", 0.5], ["lift2", 0.75], ["beat2", 1], ["lift3", 1.25], ["beat3", 1.5], ["settled", 1.5]] as const)
      assert.ok(Math.abs(tempo.phases.time(name) - time) < 1e-12, `${name} at ${tempo.phases.time(name)}`);
    assert.ok(Math.abs(tempo.phases.end - 2) < 1e-12);
    const cues: IAutoMovieMotionHumanActionContext = {
      ...context,
      cue: (track: string) => ({
        success: true,
        value: track === "drums"
          ? [
              { name: "pulse", time: 0.5 },
              { name: "pulse", time: 1 },
              { name: "pulse", time: 1.75 },
              { name: "pulse", time: 2.5 },
            ]
          : [],
      }),
    };
    const now = requireMotionValue(AutoMovieMotionHumanPhases.beatSequence(cues, {
      source: { type: "cues", entity: "drums", event: "pulse" },
      bpm: 120,
      count: 3,
      lead: 0.5,
    }));
    assert.deepEqual(now.windows.map(({ time }) => time), ["beat1", "beat2", "beat3"]);
    assert.deepEqual(
      now.windows.flatMap(({ leave, time }) => [now.phases.time(leave), now.phases.time(time)]),
      [0.25, 0.5, 0.75, 1, 1.375, 1.75],
    );
    assert.ok(Math.abs(now.phases.end - 2.5) < 1e-12);
    const invalid = AutoMovieMotionHumanPhases.beatSequence(context, { ...spec, lead: 1.5 });
    assert.ok(!invalid.success);
    assert.equal(readMotionFinding(invalid).path, "lead");
    assert.equal(invalid.value, null);
  });
});
