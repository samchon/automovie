import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSequenceTiming,
  IAutoMovieMotionPhases,
  IAutoMovieResult,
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

/** Compile a declared clock alone through the public human compiler. */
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

function eventTime(motion: IAutoMovieMotionHumanPrepared, name: string): number {
  const event = motion.events.find((candidate) => candidate.name === name);
  assert.ok(event !== undefined, `missing event ${name} among ${motion.events.map(({ name }) => name).join(", ")}`);
  return event.time;
}

/** The first finding of a refused compile. */
function refusal(result: IAutoMovieResult<unknown, IAutoMovieMotionError, unknown>): IAutoMovieMotionError {
  assert.ok(!result.success);
  const finding: IAutoMovieMotionError | undefined = result.errors[0];
  assert.ok(finding !== undefined);
  return finding;
}

describe("AutoMovieMotionHumanPhases", () => {
  test("of declares one reach whose compiled clock places delay, approach, hold and release in order, the same on every compile", () => {
    const spec: IAutoMovieMotionHumanPhases.ISpec<"offered"> = {
      delay: 0.2,
      approach: 0.4,
      hold: 0.3,
      release: 0.25,
      names: { contact: "offered" },
    };
    const declared = AutoMovieMotionHumanPhases.of(spec);
    const prepared = requireMotionValue(prepareTiming(declared));
    // contact = delay + approach, release = contact + hold, end = release + release length.
    for (const [name, time] of [["approach", 0.2], ["contact", 0.6], ["offered", 0.6], ["release", 0.9]] as const)
      assert.ok(Math.abs(eventTime(prepared, name) - time) < 1e-12, `${name} at ${eventTime(prepared, name)}`);
    assert.ok(Math.abs(prepared.end - 1.15) < 1e-12);
    const again = requireMotionValue(prepareTiming(AutoMovieMotionHumanPhases.of(spec)));
    assert.deepEqual(again.events, prepared.events);
    assert.equal(again.end, prepared.end);
    // An absent release takes the approach's length.
    const mirrored = requireMotionValue(prepareTiming(AutoMovieMotionHumanPhases.of({ approach: 0.4 })));
    assert.ok(Math.abs(mirrored.end - 0.8) < 1e-12);
  });

  test("of refuses through the compiler a negative approach, a clock of no length and a name that repeats an instant", () => {
    const negative = refusal(prepareTiming(AutoMovieMotionHumanPhases.of({ approach: -0.1 })));
    assert.equal(negative.kind, "parameter");
    assert.match(negative.path, /length$/u);
    const empty = refusal(prepareTiming(AutoMovieMotionHumanPhases.of({ approach: 0 })));
    assert.equal(empty.axis, "phases");
    const repeated = refusal(prepareTiming(AutoMovieMotionHumanPhases.of({
      approach: 0.4,
      names: { contact: "approach" },
    })));
    assert.equal(repeated.kind, "parameter");
  });

  test("sequenceResult declares named phases whose compiled clock keeps fixed phases and scales moving and still phases by the manner", () => {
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
    assert.deepEqual(declared, { type: "sequence", props: sequence });
    const prepared = requireMotionValue(prepareTiming(declared));
    const beat: number = AutoMovieMotionHumanPhases.pause("beat");
    // The fixed raise keeps 0.5 s; pace 2 halves the still hold and the moving lower.
    assert.ok(Math.abs(eventTime(prepared, "raise")) < 1e-12);
    assert.ok(Math.abs(eventTime(prepared, "hold") - 0.5) < 1e-12);
    assert.ok(Math.abs(eventTime(prepared, "peak") - 0.5) < 1e-12);
    assert.ok(Math.abs(eventTime(prepared, "lower") - (0.5 + beat / 2)) < 1e-12);
    assert.ok(Math.abs(prepared.end - (0.5 + beat / 2 + 0.125)) < 1e-12);
    // An occurrence time scale of 1.5 stretches the moving phase 1.5 times and leaves the fixed one.
    const pair = AutoMovieMotionHumanPhases.sequenceResult({ phases: [
      { name: "raise", length: 0.5, fixed: true },
      { name: "lower", length: 0.5 },
    ] });
    const slow = requireMotionValue(prepareTiming(pair, { ...context, tempo: 1.5 }));
    const plain = requireMotionValue(prepareTiming(pair));
    assert.ok(Math.abs(eventTime(slow, "lower") - 0.5) < 1e-12);
    assert.ok(Math.abs((slow.end - 0.5) - 1.5 * (plain.end - 0.5)) < 1e-9);
  });

  test("sequenceResult refuses through the compiler a reserved name, a repeated name and phases of no length", () => {
    const reserved = refusal(prepareTiming(AutoMovieMotionHumanPhases.sequenceResult({
      phases: [{ name: "start", length: 0.5 }],
    })));
    // The compiler addresses the declared clock under the composition's `timing.props`.
    assert.equal(reserved.path, "timing.props.phases[0].name");
    const repeated = refusal(prepareTiming(AutoMovieMotionHumanPhases.sequenceResult({
      phases: [{ name: "once", length: 0.5 }, { name: "once", length: 0.5 }],
    })));
    assert.equal(repeated.path, "timing.props.phases[1].name");
    const negative = refusal(prepareTiming(AutoMovieMotionHumanPhases.sequenceResult({
      phases: [{ name: "once", length: -0.5 }],
    })));
    assert.equal(negative.path, "timing.props.phases[0].length");
    const empty = refusal(prepareTiming(AutoMovieMotionHumanPhases.sequenceResult({
      phases: [{ name: "hold", length: 0 }],
    })));
    assert.equal(empty.axis, "phases");
  });

  test("partition splits a measured duration by independent shares without mutating them", () => {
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

  test("fit clips an opening to the total and keeps at least the minimum tail", () => {
    assert.deepEqual(AutoMovieMotionHumanPhases.fit(2, 0.5), { opening: 0.5, remaining: 1.5 });
    assert.deepEqual(AutoMovieMotionHumanPhases.fit(2, 3), { opening: 2, remaining: 0 });
    assert.deepEqual(AutoMovieMotionHumanPhases.fit(2, 1.2, 1.5), { opening: 1.2, remaining: 1.5 });
    assert.deepEqual(AutoMovieMotionHumanPhases.fit(2, 0.5, 0), { opening: 0.5, remaining: 1.5 });
  });

  test("preparePaced scales nominal seconds by the occurrence tempo and returns the callback's refusal unchanged", () => {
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
    const finding: IAutoMovieMotionError = {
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
      errors: [finding],
    }));
    assert.ok(!failed.success);
    assert.equal(failed.value, null);
    assert.deepEqual(failed.errors, [finding]);
  });

  test("prepareProgress reads progress held at both ends, linear or minimum-jerk either way, and refuses coincident ends", () => {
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
    // Minimum jerk 10s^3 - 15s^4 + 6s^5 at s = 0.25.
    assert.ok(Math.abs(jerk(5) - (10 * 0.25 ** 3 - 15 * 0.25 ** 4 + 6 * 0.25 ** 5)) < 1e-12);
    assert.ok(Math.abs(jerk(3) + jerk(5) - 1) < 1e-12);
    const reversed = requireMotionValue(AutoMovieMotionHumanPhases.prepareProgress({ from: 0, to: -2 }));
    assert.equal(reversed(0), 0);
    assert.equal(reversed(-2), 1);
    assert.ok(reversed(-1) > 0 && reversed(-1) < 1);
    const same = AutoMovieMotionHumanPhases.prepareProgress({ from: 3, to: 3 });
    assert.ok(!same.success);
    assert.equal(readMotionFinding(same).path, "to");
    assert.equal(same.value, null);
  });

  test("span reads the signed seconds between two instants of a clock, and pause names increasing seconds", () => {
    const at: Record<"start" | "raise" | "hold" | "end", number> = { start: 0, raise: 0, hold: 0.5, end: 1.25 };
    const phases = {
      end: 1.25,
      time: (instant: keyof typeof at): number => at[instant],
    } as unknown as IAutoMovieMotionPhases<"start" | "raise" | "hold" | "end">;
    assert.ok(Math.abs(AutoMovieMotionHumanPhases.span(phases, "start", "end") - 1.25) < 1e-12);
    assert.ok(Math.abs(AutoMovieMotionHumanPhases.span(phases, "raise", "hold") - 0.5) < 1e-12);
    assert.ok(Math.abs(AutoMovieMotionHumanPhases.span(phases, "end", "raise") + 1.25) < 1e-12);
    assert.equal(AutoMovieMotionHumanPhases.pause("none"), 0);
    const seconds = (["none", "brief", "beat", "long"] as const).map((name) => AutoMovieMotionHumanPhases.pause(name));
    for (let i = 1; i < seconds.length; ++i) assert.ok(seconds[i]! > seconds[i - 1]!);
    assert.equal(AutoMovieMotionHumanPhases.pause("brief"), AutoMovieMotionHumanPhases.pause("brief"));
  });

  test("repeat declares numbered legs with their keys, and the compiled clock places each leg and hold", () => {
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
    // ready 0.5, then each leg 0.25 and its hold 0.1, then the return 0.2.
    assert.ok(Math.abs(eventTime(prepared, "lift1") - 0.5) < 1e-12);
    assert.ok(Math.abs(eventTime(prepared, "land1") - 0.75) < 1e-12);
    assert.ok(Math.abs(eventTime(prepared, "lift2") - 0.85) < 1e-12);
    assert.ok(Math.abs(eventTime(prepared, "land2") - 1.1) < 1e-12);
    assert.ok(Math.abs(prepared.end - 1.4) < 1e-12);
  });

  test("repeat gives a held arrival of a stationary leg the spec's hold on the compiled clock", () => {
    const declared = AutoMovieMotionHumanPhases.repeat<number>({
      enter: { name: "ready", length: 0.5, fixed: true, event: false },
      steps: [{ leave: "lift", arrive: "land", seconds: 0, key: 1 }],
      count: 2,
      hold: 0.25,
      end: "finish",
    });
    const prepared = requireMotionValue(prepareTiming(declared.timing));
    // Each zero-second leg holds its arrival 0.25 s before the next departure.
    assert.ok(Math.abs(eventTime(prepared, "lift2") - eventTime(prepared, "lift1") - 0.25) < 1e-9);
  });

  test("beats reads tempo beats, bars, accents and spans the same on every call, and refuses an accent outside the bar", () => {
    const props: IAutoMovieMotionHumanPhases.IBeats = {
      source: { type: "tempo", bpm: 120 },
      count: 5,
      meter: 4,
      accents: [1, 3],
    };
    const clock = requireMotionValue(AutoMovieMotionHumanPhases.beats(context, props));
    // 120 bpm is one beat each 0.5 s; bars of four open at beats 1 and 5.
    assert.deepEqual(clock.beats, [0, 0.5, 1, 1.5, 2]);
    assert.deepEqual(clock.bars, [0, 2]);
    assert.deepEqual(clock.accents, [0, 1, 2]);
    assert.deepEqual(clock.spans, [0.5, 0.5, 0.5, 0.5]);
    assert.deepEqual(AutoMovieMotionHumanPhases.beats(context, props), { success: true, value: clock });
    // A bar of two has no third beat to accent.
    const outside = AutoMovieMotionHumanPhases.beats(context, {
      source: { type: "tempo", bpm: 120 },
      count: 2,
      meter: 2,
      accents: [3],
    });
    assert.ok(!outside.success);
    assert.equal(readMotionFinding(outside).path, "accents[0]");
    assert.equal(outside.value, null);
  });

  test("beats reads a cue track exactly or regularized from the action offset and refuses missing or short tracks", () => {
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

  test("beatSequence declares lead-in windows whose compiled clock lands each beat on its tempo or cue second and holds after the last", () => {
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
    // A slower manner leaves beats on their seconds.
    const slowed = requireMotionValue(prepareTiming(declared.timing, { ...context, tempo: 0.5 }));
    assert.ok(Math.abs(eventTime(slowed, "beat3") - 1.5) < 1e-12);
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
    const cued = requireMotionValue(prepareTiming(AutoMovieMotionHumanPhases.beatSequence({
      source: { type: "cues", entity: "drums", event: "pulse" },
      bpm: 120,
      count: 3,
      lead: 0.5,
    }).timing, cues));
    for (const [name, time] of [["beat2", 1], ["beat3", 1.75]] as const)
      assert.ok(Math.abs(eventTime(cued, name) - time) < 1e-12, `${name} at ${eventTime(cued, name)}`);
    // The closing hold is the last interval, 0.75 s.
    assert.ok(Math.abs(cued.end - 2.5) < 1e-12);
  });

  test("beatSequence is refused through the compiler when its cue track gives fewer beats than the count", () => {
    const cues: IAutoMovieMotionHumanActionContext = {
      ...context,
      cue: (track: string) => ({
        success: true,
        value: track === "drums" ? [{ name: "pulse", time: 0.5 }, { name: "pulse", time: 1 }] : [],
      }),
    };
    const short = refusal(prepareTiming(AutoMovieMotionHumanPhases.beatSequence({
      source: { type: "cues", entity: "drums", event: "pulse" },
      bpm: 120,
      count: 3,
      lead: 0.5,
    }).timing, cues));
    assert.equal(short.axis, "count");
  });
});
