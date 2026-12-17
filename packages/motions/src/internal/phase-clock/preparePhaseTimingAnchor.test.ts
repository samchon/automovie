import { AutoMovieCoreMotionCycle } from "@automovie/core";
import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { ORIGIN } from "../reference-frames/ORIGIN";
import { DEFENCE_READING } from "../striking-timing/DEFENCE_READING";
import type { IPhaseTimingAnchor } from "./IPhaseTimingAnchor";
import type { IPhaseTimingAxis } from "./IPhaseTimingAxis";
import { preparePhaseBeatTimes } from "./preparePhaseBeatTimes";
import { preparePhaseTimingAnchor } from "./preparePhaseTimingAnchor";
import { requireMotionValue } from "../test/motions/requireMotionValue";

/** The anchor of one phase on a clock of its own. */
function prepareAnchor(axis: IPhaseTimingAxis): IPhaseTimingAnchor | undefined {
  return requireMotionValue(
    preparePhaseTimingAnchor(context, axis, preparePhaseBeatTimes(context), () => 1),
  );
}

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

/** The action starts 0.25 s into the film, beside the wheel. */
let context: IAutoMovieMotionHumanActionContext;
beforeAll(async (): Promise<void> => {
  context = {
    ...motionActionContext(await humanFixtureBody("m-average"), {}, { offset: 0.25 }),
    entity: (): IAutoMovieMotionEntityReader => WHEEL,
  };
});

test("gives a length of its own no anchor", () => {
  assert.equal(prepareAnchor({ opening: "a", axis: "a", length: 0.5 }), undefined);
  assert.equal(
    prepareAnchor({
      opening: "a",
      axis: "a",
      length: { type: "action-tempo", seconds: 1 },
    }),
    undefined,
  );
});

test("measures a pinned phase until its pin and refuses one that opens after it", () => {
  const anchor: IPhaseTimingAnchor | undefined = prepareAnchor({
    opening: "b",
    axis: "phases[1].length",
    length: { type: "at", time: 1.5 },
  });
  assert.ok(anchor?.check !== undefined);
  assert.deepEqual(anchor.pin, { type: "at", time: 1.5 });
  assert.equal(requireMotionValue(anchor.measure(1)), 0.5);
  assert.equal(requireMotionValue(anchor.measure(2)), 0);
  assert.equal(anchor.check(1.5), undefined);
  const error: IAutoMovieMotionError | undefined = anchor.check(2);
  assert.equal(error?.axis, "phases[1].length");
  assert.ok(error?.feasible?.kind === "range" && error.feasible.minimum === 2);
});

test("ends a phase and the movement after it at the film second", () => {
  const anchor: IPhaseTimingAnchor | undefined = prepareAnchor({
    opening: "b",
    axis: "b",
    length: { type: "film", time: 2, before: 0.5 },
  });
  assert.ok(anchor !== undefined);
  // The action starts at film second 0.25: opening 0.75 + length + 0.5 = 1.75.
  assert.equal(requireMotionValue(anchor.measure(0.75)), 0.5);
  // A second already passed leaves no wait, and refuses nothing.
  assert.equal(requireMotionValue(anchor.measure(3)), 0);
  assert.equal(anchor.check?.(3), undefined);
  for (const length of [
    { type: "film", time: -1 },
    { type: "film", time: 2, before: { type: "at", time: 1 } },
  ] satisfies IAutoMovieMotionHumanPhases.Length[])
    assert.equal(
      preparePhaseTimingAnchor(
        context,
        { opening: "b", axis: "b", length },
        preparePhaseBeatTimes(context),
        () => 1,
      ).success,
      false,
    );
});

test("waits until the performer answers a strike, and meets the stated outcome", () => {
  const strike = (time: number, telegraph: number): IAutoMovieMotionHumanPlacedAction => ({
    name: "punch",
    offset: 0.25,
    params: {},
    motion: {
      decisive: "impact",
      events: [{ name: "impact", time }],
      weapons: [{ bone: "leftHand", telegraph }],
    },
  }) as unknown as IAutoMovieMotionHumanPlacedAction;
  const answer = (
    time: number,
    telegraph: number,
    outcome?: "inTime" | "late" | "fail",
  ): ReturnType<typeof preparePhaseTimingAnchor> => {
    const answering: IAutoMovieMotionHumanActionContext = {
      ...context,
      action: () => ({ success: true, value: strike(time, telegraph) }),
    };
    return preparePhaseTimingAnchor(
      answering,
      {
        opening: "waits",
        axis: "waits",
        length: {
          type: "reaction",
          against: "strike",
          reading: DEFENCE_READING,
          movement: 0.2,
          ...(outcome === undefined ? {} : { outcome }),
        },
      },
      preparePhaseBeatTimes(answering),
      () => 1,
    );
  };
  const wait = (...props: Parameters<typeof answer>): number => {
    const anchor: IPhaseTimingAnchor | undefined = requireMotionValue(answer(...props));
    assert.ok(anchor !== undefined);
    // However late the wait opens, the answer comes at the same instant.
    const whole: number = requireMotionValue(anchor.measure(0));
    assert.ok(Math.abs(requireMotionValue(anchor.measure(0.1)) + 0.1 - whole) < 1e-12);
    return whole;
  };
  // What the preparation shows brings the answer forward.
  assert.ok(wait(1, 1) < wait(1, 0));
  assert.ok(wait(0.5, 0.5, "inTime") + 0.2 <= 0.5);
  const late: number = wait(0.5, 0.5, "late") + 0.2 - 0.5;
  assert.ok(late > 0 && late < 0.1);
  assert.ok(wait(0.5, 0.5, "fail") + 0.2 - 0.5 >= 0.1);
  const fast: IAutoMovieMotionError = readMotionFinding(answer(0.1, 0.5, "inTime"));
  assert.ok(fast.axis === "outcome" && fast.feasible?.kind === "alternatives");
  assert.deepEqual(fast.feasible.values, ["fail"]);
});

test("measures a cycle span from the film second its phase opens at", () => {
  const anchor: IPhaseTimingAnchor | undefined = prepareAnchor({
    opening: "b",
    axis: "b",
    length: { type: "cycle", entity: "wheel", cycle: "turn", start: 0, end: 0.5 },
  });
  assert.ok(anchor !== undefined);
  assert.equal(anchor.pin, undefined);
  // Opening at action second 0 is film second 0.25: share 0 again at 1 s,
  // share 0.5 at 1.5 s.
  assert.equal(requireMotionValue(anchor.measure(0)), 1.25);
  assert.equal(anchor.check?.(10), undefined);
});
