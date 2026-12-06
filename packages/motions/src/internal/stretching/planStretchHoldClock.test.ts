import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanStretch,
} from "@automovie/interface";

import { motionClock } from "../phase-clock/motionClock";
import { planStretchHoldClock } from "./planStretchHoldClock";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

type Context =
  IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStretch.IParams>;

/** The arm trajectory grid the hold collapses on, seconds. */
const STEP: number = 1 / 30;

interface IBuilt {
  calls: { end: number; prepared: boolean }[];
  build: (clock: IAutoMovieMotionClock, prepared: boolean) => IAutoMovieMotionHumanActionPlan;
}

/** A builder whose yaw reads its own clock's second, offset 100 when compact. */
function builder(context: Context): IBuilt {
  const calls: IBuilt["calls"] = [];
  return {
    calls,
    build: (clock, prepared) => {
      calls.push({ end: clock.end, prepared });
      return {
        end: clock.end,
        events: clock.events(),
        contacts: [],
        posture: (t) => ({ ...context.entry.posture, yaw: t + (prepared ? 100 : 0) }),
      };
    },
  };
}

function clock(reachEnd: number, release: number): IAutoMovieMotionClock {
  return motionClock(4, [
    { name: "reachEnd", time: reachEnd },
    { name: "release", time: release },
  ]);
}

async function context(kind: IAutoMovieMotionHumanStretch.Kind): Promise<Context> {
  return motionActionContext(await humanFixtureBody("m-average"), { kind });
}

test("publishes the collapsed hold as a plain still window", async () => {
  const stretch: Context = await context("crossBody");
  const { calls, build } = builder(stretch);
  const plan = planStretchHoldClock(stretch, clock(1.01, 2.99), build);
  // ceil(1.01 * 30) = 31 and floor(2.99 * 30) = 89 grid seconds.
  const start: number = 31 * STEP;
  const end: number = 89 * STEP;
  assert.deepEqual(plan.still, { start, end });
  assert.ok(Object.keys(plan).includes("still"), "a spread copy keeps the window");
  assert.deepEqual({ ...plan }.still, { start, end });
  // The original is built once on the whole clock, the compact once on the
  // collapsed one.
  assert.deepEqual(calls, [
    { end: 4, prepared: false },
    { end: 4 - (end - start), prepared: true },
  ]);
});

test("reads the compact plan at the collapsed second and the original under a projection", async () => {
  const stretch: Context = await context("overheadSide");
  const plan = planStretchHoldClock(stretch, clock(1.01, 2.99), builder(stretch).build);
  const start: number = 31 * STEP;
  const removed: number = 89 * STEP - start;
  for (const [t, collapsed] of [
    [0.5, 0.5],
    [start, start],
    [2, start],
    [3.5, 3.5 - removed],
  ] as const) {
    assert.equal(plan.posture(t).yaw, collapsed + 100, `${t} raw`);
    assert.equal(plan.posture(t, stretch.body.projection).yaw, t, `${t} projected`);
  }
});

test("returns the original plan untouched when the hold cannot collapse", async () => {
  const crossBody: Context = await context("crossBody");
  const neck: Context = await context("neckSide");
  const held: Context = {
    ...crossBody,
    entry: { ...crossBody.entry, holds: { left: "cup" } },
  };
  for (const [name, stretch, timed] of [
    ["no whole grid interval", crossBody, clock(1.01, 1.02)],
    ["a neck stretch", neck, clock(1.01, 2.99)],
    ["a held prop", held, clock(1.01, 2.99)],
  ] as const) {
    const { calls, build } = builder(stretch);
    const plan = planStretchHoldClock(stretch, timed, build);
    assert.equal(plan.still, undefined, name);
    assert.deepEqual(calls, [{ end: 4, prepared: false }], name);
    assert.equal(plan.posture(2).yaw, 2, name);
  }
});
