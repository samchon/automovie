import { AutoMovieArchetypeKerb } from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSequenceTiming,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { actingEvent } from "../../../../executable/cases/feature/actingCase";
import { supportedPlay } from "../../../../internal/play/supportedPlay";
import { here } from "../../../../internal/test/here";
import { movementModel } from "../../../../internal/test/motions/entity/playMovement";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { lasts } from "../../../../internal/test/motions/lasts";
import { movementRig } from "../../../../internal/test/motions/movementRig";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanStep } from "../foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanPhases } from "./AutoMovieMotionHumanPhases";

const pauses = { none: 0, brief: 0.1, beat: 0.4, long: 1 };
const location = here();

/** This clock reads no anatomy. A rigid frame carries the entered base. */
function prepareTiming(
  timing: IAutoMovieMotionHumanSequenceTiming<string, string>,
  cues?: IAutoMovieMotionPerformance["cues"],
) {
  const compiler = motionSession();
  const rig = movementModel(movementRig.on("clock", {}));
  const submitted = compiler.replace([rig.declaration]);
  if (!submitted.success) assert.fail(JSON.stringify(submitted.errors));
  const track = AutoMovieMotionHumanChain.subject("carrier").play({
    id: "reach", location, name: "sequence",
    law: { type: "human", timing, base: { type: "entered", props: {} }, parts: [], policy: {} },
  });
  return compiler.motion.author.prepare({
    id: "score", type: "performance", location,
    ...(cues === undefined ? {} : { cues }),
    performers: [{
      id: track.subject, location, actions: track.actions,
      source: { type: "spawn", subject: rig.reference, frame: movementRig.ORIGIN },
    }],
  });
}

function placed(result: ReturnType<typeof prepareTiming>): IAutoMoviePerformanceReader {
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

function eventTime(reader: IAutoMoviePerformanceReader, name: string): number {
  const event = reader.events.find((candidate) => candidate.name === name);
  assert.ok(event, "missing event " + name);
  return event.filmSecond;
}

function refusal(result: ReturnType<typeof prepareTiming>): IAutoMovieCompilerFinding {
  assert.ok(!result.success);
  const finding = result.errors[0];
  assert.ok(finding && "producer" in finding);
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
    const prepared = placed(prepareTiming(declared));
    // contact = delay + approach, release = contact + hold, end = release + release length.
    for (const [name, time] of [["approach", 0.2], ["contact", 0.6], ["offered", 0.6], ["release", 0.9]] as const)
      assert.ok(Math.abs(eventTime(prepared, name) - time) < 1e-12, `${name} at ${eventTime(prepared, name)}`);
    assert.ok(Math.abs(prepared.interval.end - 1.15) < 1e-12);
    const again = placed(prepareTiming(AutoMovieMotionHumanPhases.of(spec)));
    assert.deepEqual(again.events, prepared.events);
    assert.equal(again.interval.end, prepared.interval.end);
    // An absent release takes the approach's length.
    const mirrored = placed(prepareTiming(AutoMovieMotionHumanPhases.of({ approach: 0.4 })));
    assert.ok(Math.abs(mirrored.interval.end - 0.8) < 1e-12);
  });

  test("of refuses through the compiler a negative approach, a clock of no length and a name that repeats an instant", () => {
    const negative = refusal(prepareTiming(AutoMovieMotionHumanPhases.of({ approach: -0.1 })));
    assert.equal(negative.kind, "parameter");
    assert.match(negative.path, /length$/u);
    const empty = refusal(prepareTiming(AutoMovieMotionHumanPhases.of({ approach: 0 })));
    assert.ok(empty.segments.includes("phases"));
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
        { name: "hold", length: AutoMovieMotionHumanPhases.pause("beat", pauses), still: true },
        { name: "lower", length: 0.25 },
      ],
      names: { hold: "peak" },
      manner: { pace: 2 },
    };
    const declared = AutoMovieMotionHumanPhases.sequenceResult(sequence);
    assert.deepEqual(declared, { type: "sequence", props: sequence });
    const prepared = placed(prepareTiming(declared));
    const beat: number = AutoMovieMotionHumanPhases.pause("beat", pauses);
    // The fixed raise keeps 0.5 s; pace 2 halves the still hold and the moving lower.
    assert.ok(Math.abs(eventTime(prepared, "raise")) < 1e-12);
    assert.ok(Math.abs(eventTime(prepared, "hold") - 0.5) < 1e-12);
    assert.ok(Math.abs(eventTime(prepared, "peak") - 0.5) < 1e-12);
    assert.ok(Math.abs(eventTime(prepared, "lower") - (0.5 + beat / 2)) < 1e-12);
    assert.ok(Math.abs(prepared.interval.end - (0.5 + beat / 2 + 0.125)) < 1e-12);
    // An occurrence time scale of 1.5 stretches the moving phase 1.5 times and leaves the fixed one.
    const pair = AutoMovieMotionHumanPhases.sequenceResult({ phases: [
      { name: "raise", length: 0.5, fixed: true },
      { name: "lower", length: 0.5 },
    ] });
    const slow = placed(prepareTiming({ ...pair, props: { ...pair.props, manner: { pace: 1 / 1.5 } } }));
    const plain = placed(prepareTiming(pair));
    assert.ok(Math.abs(eventTime(slow, "lower") - 0.5) < 1e-12);
    assert.ok(Math.abs((slow.interval.end - 0.5) - 1.5 * (plain.interval.end - 0.5)) < 1e-9);
  });

  test("sequenceResult refuses through the compiler a reserved name, a repeated name and phases of no length", () => {
    const reserved = refusal(prepareTiming(AutoMovieMotionHumanPhases.sequenceResult({
      phases: [{ name: "start", length: 0.5 }],
    })));
    // The compiler addresses the declared clock under the composition's `timing.props`.
    assert.deepEqual(reserved.segments.slice(-5), ["timing", "props", "phases", 0, "name"]);
    const repeated = refusal(prepareTiming(AutoMovieMotionHumanPhases.sequenceResult({
      phases: [{ name: "once", length: 0.5 }, { name: "once", length: 0.5 }],
    })));
    assert.deepEqual(repeated.segments.slice(-5), ["timing", "props", "phases", 1, "name"]);
    const negative = refusal(prepareTiming(AutoMovieMotionHumanPhases.sequenceResult({
      phases: [{ name: "once", length: -0.5 }],
    })));
    assert.deepEqual(negative.segments.slice(-5), ["timing", "props", "phases", 0, "length"]);
    const empty = refusal(prepareTiming(AutoMovieMotionHumanPhases.sequenceResult({
      phases: [{ name: "hold", length: 0 }],
    })));
    assert.ok(empty.segments.includes("phases"));
  });

  test("lengthOf gives a phase the seconds an operation takes between two of its events, on any body", () => {
    const kerb = () => AutoMovieMotionHumanObject.prop({
      id: "kerb", location, fixed: true,
      subject: AutoMovieArchetypeKerb.create({ location, kind: "kerb", height: 0.1 }),
      frame: { position: { x: 0, y: 0, z: 0.405 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180) },
    });
    const crossed = (body: string, leadSwing: number, trailSwing: number, end: string = "leadContact"): string[] => {
      const over = AutoMovieMotionHumanStep.over<string>({
        obstacle: "kerb", lead: "left", advance: 0.7,
        timing: { prepare: 0.1, leadSwing, transfer: 0.2, trailSwing, settle: 0.2 },
        times: { leadToeOff: "leadToeOff", leadContact: "leadContact", trailToeOff: "trailToeOff", trailContact: "trailContact" },
      });
      return playHumanOperand.feature({
        name: `length-${body}-${leadSwing}-${end}`, location, props: [kerb()],
        performers: [{ subject: "a", body }],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          ...supportedPlay({
            name: "cross", base: over, work: [], decisive: "end",
            phases: [
              { name: "leadToeOff", length: AutoMovieMotionHumanPhases.lengthOf(over, { start: "leadToeOff", end }), fixed: true, event: false },
              { name: "leadContact", length: 0.2, fixed: true },
              { name: "trailToeOff", length: AutoMovieMotionHumanPhases.lengthOf(over, { start: "trailToeOff", end: "trailContact" }), fixed: true },
              { name: "trailContact", length: 0.2, fixed: true },
            ],
          }), id: "act", location,
        }),
        promises: [
          lasts(actingEvent("start"), actingEvent("leadContact"), leadSwing),
          lasts(actingEvent("trailToeOff"), actingEvent("trailContact"), trailSwing),
        ],
      });
    };
    for (const body of ["m-average", "f-small"])
      for (const [lead, trail] of [[0.4, 0.4], [0.5, 0.45]] as const)
        assert.deepEqual(crossed(body, lead, trail), [], `${body} ${lead}`);
    assert.notDeepEqual(crossed("m-average", 0.4, 0.4, "nowhere"), [], "an event the operation does not have");
  });

  test("pause reads any word of the production's own table", () => {
    assert.equal(AutoMovieMotionHumanPhases.pause("stare", { blink: 0.2, stare: 2.5 }), 2.5);
  });

  test("pause names increasing seconds", () => {
    assert.equal(AutoMovieMotionHumanPhases.pause("none", pauses), 0);
    const seconds = (["none", "brief", "beat", "long"] as const).map((name) => AutoMovieMotionHumanPhases.pause(name, pauses));
    for (let i = 1; i < seconds.length; ++i) assert.ok(seconds[i]! > seconds[i - 1]!);
    assert.equal(AutoMovieMotionHumanPhases.pause("brief", pauses), AutoMovieMotionHumanPhases.pause("brief", pauses));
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
    const prepared = placed(prepareTiming(declared.timing));
    // ready 0.5, then each leg 0.25 and its hold 0.1, then the return 0.2.
    assert.ok(Math.abs(eventTime(prepared, "lift1") - 0.5) < 1e-12);
    assert.ok(Math.abs(eventTime(prepared, "land1") - 0.75) < 1e-12);
    assert.ok(Math.abs(eventTime(prepared, "lift2") - 0.85) < 1e-12);
    assert.ok(Math.abs(eventTime(prepared, "land2") - 1.1) < 1e-12);
    assert.ok(Math.abs(prepared.interval.end - 1.4) < 1e-12);
  });

  test("repeat gives a held arrival of a stationary leg the spec's hold on the compiled clock", () => {
    const declared = AutoMovieMotionHumanPhases.repeat<number>({
      enter: { name: "ready", length: 0.5, fixed: true, event: false },
      steps: [{ leave: "lift", arrive: "land", seconds: 0, key: 1 }],
      count: 2,
      hold: 0.25,
      end: "finish",
    });
    const prepared = placed(prepareTiming(declared.timing));
    // Each zero-second leg holds its arrival 0.25 s before the next departure.
    assert.ok(Math.abs(eventTime(prepared, "lift2") - eventTime(prepared, "lift1") - 0.25) < 1e-9);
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
    const prepared = placed(prepareTiming(declared.timing));
    for (const [name, time] of [["beat1", 0.5], ["beat2", 1], ["beat3", 1.5], ["settled", 1.5]] as const)
      assert.ok(Math.abs(eventTime(prepared, name) - time) < 1e-12, `${name} at ${eventTime(prepared, name)}`);
    assert.ok(Math.abs(prepared.interval.end - 2) < 1e-12);
    // A faster manner leaves beats on their seconds.
    const slowed = placed(prepareTiming({ ...declared.timing, props: { ...declared.timing.props, manner: { pace: 2 } } }));
    assert.ok(Math.abs(eventTime(slowed, "beat3") - 1.5) < 1e-12);
    const cues = { drums: [0.5, 1, 1.75, 2.5].map((time) => ({ name: "pulse", time })) };
    const cued = placed(prepareTiming(AutoMovieMotionHumanPhases.beatSequence({
      source: { type: "cues", entity: "drums", event: "pulse" },
      bpm: 120,
      count: 3,
      lead: 0.5,
    }).timing, cues));
    for (const [name, time] of [["beat2", 1], ["beat3", 1.75]] as const)
      assert.ok(Math.abs(eventTime(cued, name) - time) < 1e-12, `${name} at ${eventTime(cued, name)}`);
    // The closing hold is the last interval, 0.75 s.
    assert.ok(Math.abs(cued.interval.end - 2.5) < 1e-12);
  });

  test("beatSequence is refused through the compiler when its cue track gives fewer beats than the count", () => {
    const cues = { drums: [0.5, 1].map((time) => ({ name: "pulse", time })) };
    const short = refusal(prepareTiming(AutoMovieMotionHumanPhases.beatSequence({
      source: { type: "cues", entity: "drums", event: "pulse" },
      bpm: 120,
      count: 3,
      lead: 0.5,
    }).timing, cues));
    assert.ok(short.segments.includes("count"));
  });
});
