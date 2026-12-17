import { AutoMovieCoreMotionCycle } from "@automovie/core";
import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieRigidTransform,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { ORIGIN } from "../reference-frames/ORIGIN";
import type { IPhaseTimingAxis } from "./IPhaseTimingAxis";
import type { IPhaseTimingLayout } from "./IPhaseTimingLayout";
import { motionClock } from "./motionClock";
import { preparePhaseTiming } from "./preparePhaseTiming";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";

/** A still entity `wheel` whose cycle `turn` takes one second from film second 0. */
const WHEEL: IAutoMovieMotionEntityReader = {
  entity: "wheel",
  root: (): IAutoMovieRigidTransform => ORIGIN,
  link: () => (): IAutoMovieRigidTransform => ORIGIN,
  site: () => (): IAutoMovieRigidTransform => ORIGIN,
  segment: () => (): IAutoMovieRigidTransform => ORIGIN,
  rate: () => () => null,
  cycle: (): IAutoMovieMotionCycle => {
    const cycle: ReturnType<typeof AutoMovieCoreMotionCycle.prepareFromTime> =
      AutoMovieCoreMotionCycle.prepareFromTime({ name: "turn", start: 0, frequency: 1 });
    assert.ok(cycle.success);
    return cycle.value;
  },
  instant: (): undefined => undefined,
  claims: () => [],
  restsThrough: (): boolean => false,
};

let context: IAutoMovieMotionHumanActionContext;
beforeAll(async (): Promise<void> => {
  context = {
    ...motionActionContext(await humanFixtureBody("m-average"), {}),
    entity: (): IAutoMovieMotionEntityReader => WHEEL,
  };
});

/** The phases open at the clock's start, then at `b`. */
const OPENINGS: readonly string[] = ["start", "b"];

/** A clock of two phases opening at `start` and `b`, recording every build. */
function builder(builds: number[][]): Parameters<typeof preparePhaseTiming>[2] {
  return (durations: readonly number[]): IAutoMovieResult<IAutoMovieMotionClock, IAutoMovieMotionError, null> => {
    builds.push([...durations]);
    return { success: true, value: motionClock(durations[0]! + durations[1]!, [{ name: "b", time: durations[0]! }]) };
  };
}

function axes(...lengths: IPhaseTimingAxis["length"][]): IPhaseTimingAxis[] {
  return lengths.map((length, i: number): IPhaseTimingAxis => ({
    opening: OPENINGS[i]!,
    axis: `phases[${i}].length`,
    length,
  }));
}

/** The two phases laid out as they stand, at the occurrence's own speed. */
const LAYOUT = (): IPhaseTimingLayout => ({
  spans: [
    { opening: "start", index: 0 },
    { opening: "b", index: 1 },
  ],
  modifiers: { tempo: 1, hold: 1 },
  manner: {},
});

test("builds one clock from phases of their own length", () => {
  const builds: number[][] = [];
  const { clock, uses } = requireMotionValue(preparePhaseTiming(context, axes(0.5, 1), builder(builds), LAYOUT));
  assert.deepEqual(builds, [[0.5, 1]]);
  assert.equal(clock.time("b"), 0.5);
  assert.deepEqual(uses, []);
});

test("fixed spans retain their own refusal without consulting an anchor layout", (): void => {
  const builds: number[][] = [];
  const result: ReturnType<typeof preparePhaseTiming> = preparePhaseTiming(
    context,
    axes({ type: "action-tempo", seconds: 0.5 }, -1),
    builder(builds),
    (): never => assert.fail("No phase reads an opening"),
  );
  assert.equal(readMotionFinding(result).axis, "phases[1].length");
  assert.equal(builds.length, 0);
});

test("places pins against the layout once, when every anchor is a pin", () => {
  const builds: number[][] = [];
  requireMotionValue(preparePhaseTiming(context, axes(1, { type: "at", time: 1.5 }), builder(builds), LAYOUT));
  // Phase b opens at 1 s and is pinned to end at 1.5 s.
  assert.deepEqual(builds, [[1, 0.5]]);
});

test("refuses a pin its phase opens after", () => {
  assert.equal(
    readMotionFinding(preparePhaseTiming(context, axes(2, { type: "at", time: 1.5 }), builder([]), LAYOUT)).axis,
    "phases[1].length",
  );
});

test("remeasures a cycle span at the opening the earlier phases give it", () => {
  const builds: number[][] = [];
  requireMotionValue(preparePhaseTiming(
    context,
    axes(0.25, { type: "cycle", entity: "wheel", cycle: "turn", start: 0, end: 0.5 }),
    builder(builds),
    LAYOUT,
  ));
  // Provisionally opened at 0 s, the span reads share 0 to 0.5: 0.5 s. Opened
  // at 0.25 s, it waits for share 0 at 1 s and closes at 1.5 s: 1.25 s.
  assert.deepEqual(builds, [
    [0.25, 0.5],
    [0.25, 1.25],
  ]);
});

test("lays twelve chained cycle spans out with two clock builds", () => {
  // Twelve phases each close the wheel's next quarter turn after its next
  // whole turn: one opening on a whole turn lasts 0.25 s, one opening at
  // share s waits 1 - s for the turn and lasts 1.25 - s. Each opening depends
  // on every earlier phase, so the provisional openings 0, 0.25, 0.5, ...
  // settle one prefix at a time: the first lasts 0.25 s and opens the second
  // at 0.25 s, which waits 0.75 s and lasts 1 s, and so on, 1 s each. Each
  // remeasuring pass changes the durations until it settles, so a clock
  // rebuilt per pass builds at least three; laid out without building, the
  // durations build two: the provisional clock and the final one.
  const names: readonly string[] = Array.from(
    { length: 12 },
    (_: unknown, i: number): string => (i === 0 ? "start" : `p${i}`),
  );
  const builds: number[][] = [];
  const { clock } = requireMotionValue(preparePhaseTiming(
    context,
    names.map(
      (opening: string, i: number): IPhaseTimingAxis => ({
        opening,
        axis: `phases[${i}].length`,
        length: { type: "cycle", entity: "wheel", cycle: "turn", start: 0, end: 0.25 },
      }),
    ),
    (durations: readonly number[]): IAutoMovieResult<IAutoMovieMotionClock, IAutoMovieMotionError, null> => {
      builds.push([...durations]);
      let time: number = 0;
      const instants: { name: string; time: number }[] = [];
      durations.forEach((duration: number, i: number): void => {
        if (i !== 0) instants.push({ name: names[i]!, time });
        time += duration;
      });
      return { success: true, value: motionClock(time, instants) };
    },
    (): IPhaseTimingLayout => ({
      spans: names.map((opening: string, index: number) => ({ opening, index })),
      modifiers: { tempo: 1, hold: 1 },
      manner: {},
    }),
  ));
  assert.deepEqual(builds, [
    Array.from({ length: 12 }, (): number => 0.25),
    Array.from({ length: 12 }, (_: unknown, i: number): number => (i === 0 ? 0.25 : 1)),
  ]);
  assert.equal(clock.time("p11"), 10.25);
  assert.equal(clock.end, 11.25);
});

test("stops remeasuring once the anchors no longer change", () => {
  const builds: number[][] = [];
  requireMotionValue(preparePhaseTiming(
    context,
    axes({ type: "cycle", entity: "wheel", cycle: "turn", start: 0, end: 0.5 }, 1),
    builder(builds),
    LAYOUT,
  ));
  // The span opens at 0 s either way.
  assert.deepEqual(builds, [[0.5, 1]]);
});

test("ends phases on a tempo's beats and ahead of them, whatever comes before", () => {
  const beat = {
    type: "beat",
    source: { type: "tempo", bpm: 120, offset: 1 },
    count: 2,
  } as const;
  // Beats at 1 s and 1.5 s: half an interval ahead of the second is 1.25 s.
  for (const opening of [0.25, 0.75]) {
    const { clock } = requireMotionValue(preparePhaseTiming(
      context,
      axes(opening, { ...beat, index: 1, lead: 0.5 }),
      builder([]),
      LAYOUT,
    ));
    assert.equal(clock.end, 1.25);
  }
  // The closing interval repeats the one before it; a lone beat states its own.
  const closed = (length: IPhaseTimingAxis["length"]): number =>
    requireMotionValue(preparePhaseTiming(context, axes(0.25, length), builder([]), LAYOUT)).clock.end;
  assert.equal(closed({ ...beat, index: 2 }), 2);
  assert.equal(closed({ ...beat, count: 1, index: 1, closing: 60 }), 2);
  for (const [length, axis] of [
    [{ ...beat, index: 3 }, "index"],
    [{ ...beat, count: 1, index: 1 }, "closing"],
  ] as const)
    assert.equal(
      readMotionFinding(preparePhaseTiming(context, axes(0.25, length), builder([]), LAYOUT)).axis,
      `phases[1].length.${axis}`,
    );
});

/** The action starts one film second in; the blow it waits for lands at 3 s. */
function awaiting(): IAutoMovieMotionHumanActionContext {
  const motion: Pick<IAutoMovieMotionHumanPrepared, "events" | "decisive"> = {
    events: [{ name: "launch", time: 0.5 }, { name: "hit", time: 1 }],
    decisive: "hit",
  };
  const blow: Omit<IAutoMovieMotionHumanPlacedAction, "motion"> = {
    subject: "other", name: "punch", family: "punch", params: {}, offset: 2, entryTime: 2, end: 4,
  };
  return {
    ...context,
    offset: 1,
    action: () => ({
      success: true,
      value: { ...blow, motion: motion as IAutoMovieMotionHumanPrepared },
    }),
  };
}

test("waits for another action's event and no longer than it needs", () => {
  const second = (
    opening: number,
    length: IPhaseTimingAxis["length"],
    layout: () => IPhaseTimingLayout = LAYOUT,
  ): number =>
    requireMotionValue(preparePhaseTiming(awaiting(), axes(opening, length), builder([]), layout)).clock.end;
  const until = { type: "until", against: "blow" } as const;
  assert.equal(second(0.5, until), 2, "the decisive event is at action second 2");
  assert.equal(second(0.5, { ...until, event: "launch" }), 1.5);
  assert.equal(second(3, until), 3, "an event already passed takes no time");
  assert.equal(second(0.5, { ...until, after: 0.25 }), 2.25);
  assert.equal(second(3, { ...until, after: 0.25 }), 3.25);
  assert.equal(
    readMotionFinding(preparePhaseTiming(awaiting(), axes(0.5, { ...until, event: "miss" }), builder([]), LAYOUT)).axis,
    "phases[1].length.event",
  );
});

test("ends the time reserved before an event at the event, at the manner's tempo", () => {
  const read = (tempo: number): number => {
    const spans: IPhaseTimingLayout = {
      ...LAYOUT(),
      modifiers: { tempo, hold: 1 },
      manner: { fixed: ["start"] },
    };
    const wait: number = requireMotionValue(preparePhaseTiming(
      awaiting(),
      axes({ type: "until", against: "blow", before: 0.5 }, 0.5),
      (durations) => ({
        success: true,
        value: motionClock(durations[0]! + tempo * durations[1]!, [{ name: "b", time: durations[0]! }]),
      }),
      () => spans,
    )).clock.end;
    return wait;
  };
  for (const tempo of [1, 1.5]) assert.equal(read(tempo), 2);
});

test("refuses omitted or null phase lengths without throwing TypeError", (): void => {
  for (const missing of [undefined, null] as unknown as IPhaseTimingAxis["length"][]) {
    const plainFinding: IAutoMovieMotionError = readMotionFinding(
      preparePhaseTiming(context, axes(missing, 1), builder([]), LAYOUT),
    );
    assert.equal(plainFinding.kind, "parameter");
    assert.equal(plainFinding.axis, "phases[0].length");
    const pinnedFinding: IAutoMovieMotionError = readMotionFinding(
      preparePhaseTiming(context, axes(missing, { type: "at", time: 1.5 }), builder([]), LAYOUT),
    );
    assert.equal(pinnedFinding.kind, "parameter");
    assert.equal(pinnedFinding.axis, "phases[0].length");
  }
});
