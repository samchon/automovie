import type {
  IAutoMovieComposition,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanStand,
  IAutoMovieScheduleSite,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanChain, AutoMovieMotionHumanEveryday, AutoMovieMotionHumanHandling } from "../../index";
import { readMotionHumanHeld } from "../compose/readMotionHumanHeld";
import { readHumanPerformanceInstant } from "../performance-layers/readHumanPerformanceInstant";
import { readHeldFrameTarget } from "../reference-frames/readHeldFrameTarget";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import type { IMotionRefused } from "../motion-compiler/trace/IMotionRefused";
import type { IMotionScheduleTrace } from "../motion-compiler/trace/IMotionScheduleTrace";
import type { IMotionSettlementBinding } from "../motion-compiler/trace/IMotionSettlementBinding";
import type { IMotionSettlementReport } from "../motion-compiler/trace/IMotionSettlementReport";
import type { IMotionTraceEvent } from "../motion-compiler/trace/IMotionTraceEvent";
import { prepareScheduleTrace } from "../motion-compiler/trace/prepareScheduleTrace";
import { prepareSettlementTrace } from "../motion-compiler/trace/prepareSettlementTrace";
import { prepareHumanPlaybackState } from "../performance-playback/prepareHumanPlaybackState";
import { HumanPerformanceState } from "../performance-state/HumanPerformanceState";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { motionHumanBody } from "../test/human/motionHumanBody";
import { preparedMotion } from "../test/motions/preparedMotion";

test("an unplaced grip blocks its own hand and a later cue across unrelated refusals", (): void => {
  function requireGrip(name: string, prop: string, side: "left" | "right"): IAutoMovieMotionHumanPlaying {
    return {
      name, anchor: name, params: {},
      template(context) {
        const held = readMotionHumanHeld(context, side, prop);
        if (!held.success) return held;
        throw new Error("The rejected pickup cannot publish a grip");
      },
    };
  }
  const stand: IAutoMovieMotionHumanPlaying = {
    name: "stand", template: AutoMovieMotionHumanEveryday.stand, params: { hold: 0.5, sway: 0 },
  };
  const events: IMotionTraceEvent[] = [];
  const state = new HumanPerformanceState({
    seed: "unplaced-grip",
    performers: [{
      subject: "a", body: motionHumanBody("m-average"), at: { x: 0, y: 0, z: 0 }, yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        name: "acquire", template: AutoMovieMotionHumanHandling.pickUp,
        params: { hand: "right", prop: "cup", handle: "rim", lift: -1 },
      })
      .play(requireGrip("otherHand", "cup", "left"))
      .play(requireGrip("otherProp", "box", "right"))
      .play(stand)
      .play(requireGrip("place", "cup", "right"))
      .play({ ...stand, anchor: "after" }).sync({ of: "place", event: "release" })
      .play({
        name: "observe", params: {},
        template(context) {
          const target = readHeldFrameTarget(context, "cup");
          if (!target.success) return target;
          throw new Error("The rejected pickup cannot publish a target");
        },
      }).node,
  }, [], [], { explanation: { trace: (event) => events.push(event), root: 2, generation: 1 } });
  const refused = state.diagnostics.filter((finding) => finding.severity === "error");
  const root = { performer: "a", act: "acquire", instance: 1 };
  assert.deepEqual(refused.map((finding) => finding.causedBy), [
    undefined, undefined, undefined, root, root, root,
  ]);
  const causes = events.filter((event) => event.type === "refused").map((event) => event.cause);
  assert.deepEqual(causes, [undefined, undefined, undefined, 0, 0, 0]);
  const late = readHumanPerformanceInstant(state, { of: "after", event: "end" });
  assert.ok(!late.success);
  for (const error of [refused[4]!, late.errors[0]!]) {
    assert.deepEqual(error.causedBy, root);
    assert.match(error.fix, /a\.acquire#1/);
    assert.doesNotMatch(error.fix, /compose it earlier/);
  }
});

test("only explicit missing anchors link independent schedule refusals", (): void => {
  function refused(name: string): IAutoMovieMotionHumanPlaying {
    return {
      name, anchor: name, params: {},
      template: () => ({
        success: false, value: null,
        errors: [toHumanMotionError({
          kind: "affordance", axis: "handle", value: name,
          reason: "missing handle", fix: "provide the handle",
        })],
      }),
    };
  }
  const stand: IAutoMovieMotionHumanPlaying = {
    name: "stand", template: AutoMovieMotionHumanEveryday.stand, params: { hold: 0.5, sway: 0 },
  };
  const input: IAutoMovieMotionHumanPerformance.IInput = {
    seed: "trace-dependent",
    performers: [{
      subject: "a", body: motionHumanBody("m-average"), at: { x: 0, y: 0, z: 0 }, yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play(refused("open"))
      .play(refused("lift"))
      .play({ ...stand, anchor: "wait" }).sync({ of: "open", event: "contact" })
      .play({ ...stand, anchor: "leave" }).sync({ of: "wait", event: "end" })
      .play(stand).node,
  };
  const direct: HumanPerformanceState = new HumanPerformanceState(input);
  const events: IMotionTraceEvent[] = [];
  const traced: HumanPerformanceState = new HumanPerformanceState(input, [], [], {
    explanation: { trace: (event) => events.push(event), root: 5, generation: 9 },
  });
  assert.deepEqual(traced.diagnostics, direct.diagnostics);
  assert.deepEqual(traced.schedule.entries.map((entry) => entry.start), direct.schedule.entries.map((entry) => entry.start));
  const failures: IAutoMovieMotionError[] = traced.diagnostics.filter((finding) => finding.severity === "error");
  assert.deepEqual(failures.map((failure) => failure.causedBy?.anchor), [undefined, undefined, "open", "open"]);
  const denied: IMotionRefused[] = events.filter((event) => event.type === "refused");
  assert.deepEqual(denied.map((event) => [event.slot, event.ordinal, event.cause]), [
    [0, 0, undefined], [1, 1, undefined], [2, 2, 0], [3, 3, 0],
  ]);
  assert.ok(denied.every((event) => event.execution.root === 5 && event.generation === 9));
  assert.deepEqual(events.filter((event) => event.execution?.stage === "settlement")
    .map((event) => [event.type, event.slot, event.execution?.path]), [["eliminated", 4, [4]]]);
  const passes: IMotionTraceEvent[] = [];
  const playback: IHumanPerformanceState = prepareHumanPlaybackState(input, {
    trace: (event) => passes.push(event), root: 5, generation: 9,
  });
  assert.deepEqual(playback.diagnostics, direct.diagnostics);
  assert.deepEqual(passes, events);
  assert.deepEqual(prepareHumanPlaybackState(input, {
    trace: () => { throw new Error("broken diagnostic sink"); }, root: 5, generation: 9,
  }).diagnostics, direct.diagnostics);
});

test.each([false, true])("one shared schedule attributes settled failures to the right occurrences, both=%s", (both: boolean): void => {
  const stand: IAutoMovieMotionHumanPlaying<IAutoMovieMotionHumanStand.IParams> = {
    name: "stand", params: { hold: 0.5, sway: 0 },
    template(context) {
      if (context.settled && (both || context.offset === 0))
        return {
          success: false, value: null,
          errors: [toHumanMotionError({
            kind: "affordance", axis: "handle", value: "missing", reason: "missing handle", fix: "repair prop",
          })],
        };
      return AutoMovieMotionHumanEveryday.stand(context);
    },
  };
  const input: IAutoMovieMotionHumanPerformance.IInput = {
    seed: "trace-shared",
    performers: [{
      subject: "a", body: motionHumanBody("m-average"), at: { x: 0, y: 0, z: 0 }, yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    composition: AutoMovieMotionHumanChain.subject("a").play(stand).play(stand).node,
  };
  const reference: IHumanPerformanceState = prepareHumanPlaybackState(input);
  const events: IMotionTraceEvent[] = [];
  const state: IHumanPerformanceState = prepareHumanPlaybackState(input, { root: 3, generation: 2, trace: (event) => events.push(event) });
  assert.deepEqual(state.diagnostics, reference.diagnostics);
  assert.equal(state.schedule.entries.length, 2);
  assert.deepEqual(events.filter((event) => event.type === "retained")
    .filter((event) => event.execution.stage === "settlement")
    .map((event) => event.settlementCause), ["settledRead", "settledRead"]);
  assert.deepEqual(events.filter((event) => event.type === "published")
    .map((event) => [event.execution.path, event.interval, event.severity, event.cause]),
  both ? [[[0], [0, 0.5], "error", undefined], [[1], [0.5, 1], "error", undefined]]
    : [[[0], [0, 0.5], "error", undefined]]);
});

test("settlement reports the first dependency without sampling its readers again", (): void => {
  const body = motionHumanBody("m-average");
  for (const cause of ["propAim", "forces", "liveInput", "propBaseline"] as const) {
    const events: IMotionTraceEvent[] = [];
    let calls: number = 0;
    let points: number = 0;
    const input: IAutoMovieMotionHumanPerformance.IInput = {
      seed: "first-settlement-dependency",
      performers: [{
        subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0,
        proficiency: { type: "level", level: "trained" },
      }],
      props: [{
        subject: "table",
        frame: { position: { x: 0, y: 1, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        points: { edge: { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } } },
        point: () => {
          ++points;
          return () => undefined;
        },
        motion: () => ({ position: { x: 0, y: 1, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }),
      }],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "look", params: {},
        template(context) {
          ++calls;
          if (cause === "forces") context.forces!(0, 1);
          if (cause === "propAim" || cause === "forces")
            context.prepareAim({ kind: "prop", subject: "table", point: "edge" })(0);
          if (cause === "propAim") context.forces!(0, 1);
          if (cause === "propBaseline") context.prop("table").frame(0);
          return { success: true, value: {
            ...preparedMotion.of([]), end: 1,
            inputs: cause === "liveInput" ? [{ name: "guide", target: { type: "root", entity: "table" } }] : [],
          } };
        },
      }).node,
    };
    const direct = new HumanPerformanceState(input);
    const before: number = points;
    const traced = new HumanPerformanceState(input, [], [], {
      explanation: { root: 0, generation: 1, trace: (event) => events.push(event) },
    });
    assert.deepEqual(traced.diagnostics, direct.diagnostics);
    assert.equal(calls, 4);
    assert.equal(points, 2 * before);
    assert.deepEqual(events.filter((event) => event.type === "retained")
      .filter((event) => event.execution.stage === "settlement")
      .map((event) => [event.reason, event.settlementCause]), [["demand", cause]]);
  }
});

test("an ignored demand failure and a later settlement preserve the producer ordinal", (): void => {
  const events: IMotionTraceEvent[] = [];
  const trace: IMotionScheduleTrace = prepareScheduleTrace({ trace: (event) => events.push(event), root: 4, generation: 1 });
  const placement: IAutoMovieComposition = AutoMovieMotionHumanChain.subject("a")
    .play({ name: "stand", template: AutoMovieMotionHumanEveryday.stand, params: {} }).node;
  const first: IAutoMovieScheduleSite = { slot: 0, start: 0, placement };
  const nested: IAutoMovieScheduleSite = { slot: 1, start: 0, placement };
  const later: IAutoMovieScheduleSite = { slot: 2, start: 1, placement };
  const dropped: IAutoMovieMotionError.IDroppedAction = { performer: "a", act: "open", instance: 1, anchor: "door" };
  trace.callback("timing", first, "enter");
  trace.callback("timing", nested, "enter");
  trace.refused(undefined, dropped);
  trace.refused(undefined, dropped);
  trace.callback("timing", nested, "return");
  trace.callback("timing", first, "failure");
  trace.callback("timing", nested, "enter");
  trace.refused(undefined, dropped);
  trace.callback("timing", nested, "return");
  trace.callback("timing", later, "enter");
  const owner: IMotionSettlementBinding = trace.current();
  trace.callback("timing", later, "return");
  const report: IMotionSettlementReport = prepareSettlementTrace(owner, 1, 2)(false);
  const finding: IAutoMovieMotionError = toHumanMotionError({
    kind: "affordance", axis: "handle", value: "missing", reason: "missing handle", fix: "repair prop",
  });
  report.errors([{ ...finding, causedBy: dropped }, { ...finding, causedBy: { ...dropped } }]);
  assert.deepEqual(events.slice(0, 4).map((event) => [event.slot, event.type]),
    [[1, "refused"], [0, "refused"], [1, "refused"], [2, "retained"]]);
  assert.deepEqual(events.filter((event) => event.type === "published").map((event) => event.cause),
    [0, undefined]);
});

test("nested demands restore their caller before the next placement", (): void => {
  const events: IMotionTraceEvent[] = [];
  const trace: IMotionScheduleTrace = prepareScheduleTrace({ trace: (event) => events.push(event), root: 0, generation: 1 });
  const placement: IAutoMovieComposition = AutoMovieMotionHumanChain.subject("a")
    .play({ name: "stand", template: AutoMovieMotionHumanEveryday.stand, params: {} }).node;
  const first: IAutoMovieScheduleSite = { slot: 2, start: 1, placement };
  const nested: IAutoMovieScheduleSite = { slot: 7, start: 2, placement };
  const sibling: IAutoMovieScheduleSite = { slot: 9, start: 1, placement };
  trace.callback("timing", first, "enter");
  const initial: IMotionSettlementBinding = trace.current();
  trace.callback("timing", nested, "enter");
  trace.callback("timing", nested, "return");
  trace.callback("timing", sibling, "enter");
  trace.callback("timing", sibling, "throw");
  trace.callback("timing", first, "return");
  trace.callback("timing", first, "enter");
  const retry: IMotionSettlementBinding = trace.current();
  trace.callback("align", nested, "enter");
  assert.equal(trace.current().address.attempt, 0);
  trace.refused();
  trace.callback("align", nested, "return");
  trace.callback("timing", first, "return");
  assert.deepEqual(events.map((event) => [event.slot, event.execution?.consumer, event.execution?.callerAttempt]), [
    [7, 2, 0], [9, 2, 0], [2, 2, undefined], [7, 2, 1], [2, 2, undefined],
  ]);
  assert.deepEqual(events.filter((event) => event.type === "refused").map((event) => event.axis), ["timing", "align"]);
  const settle: ReturnType<typeof prepareSettlementTrace> = prepareSettlementTrace(initial, 1, 2);
  settle(false);
  settle(true);
  prepareSettlementTrace(initial, 1, 2)(false);
  prepareSettlementTrace(retry, 1, 2)(false);
  assert.deepEqual(events.slice(-4).map((event) =>
    [event.execution?.placementAttempt, event.execution?.attempt]), [[0, 0], [0, 1], [0, 2], [1, 0]]);
});
