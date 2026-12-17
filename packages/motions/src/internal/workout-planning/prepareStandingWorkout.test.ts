import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import type { AutoMovieMotionHumanWorkout } from "../../templates/activity/exercise/AutoMovieMotionHumanWorkout";
import { heldToolContext } from "../test/motions/heldToolContext";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareStandingWorkout } from "./prepareStandingWorkout";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { STANDING_WORKOUT_CUTS } from "./standing-workout/STANDING_WORKOUT_CUTS";

const SEEDS: readonly string[] = ["s1", "s2", "s3", "s4", "s5", "s6"];

let body: IAutoMovieMotionHumanBody;
let held: heldToolContext.IFixture;
beforeAll(async (): Promise<void> => {
  body = await humanFixtureBody("m-average");
  held = await heldToolContext();
});

/** The cue names of a prepared plan. */
function cues(plan: IAutoMovieMotionHumanPrepared): string[] {
  return plan.events.map(({ name }: IAutoMovieMotionEvent): string => name);
}

/** Each repetition's lowering seconds of five back squats at a seed and skill. */
function lowerings(seed: string, skill: number): number[] {
  const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IStanding> =
    {
      ...motionActionContext<AutoMovieMotionHumanWorkout.IStanding>(
        body,
        { kind: "backSquat", count: 5 },
        { seed },
      ),
      skill: motionActionContext.skill(skill, seed),
    };
  const events: readonly IAutoMovieMotionEvent[] =
    requireMotionValue(prepareStandingWorkout(context)).events;
  const at = (name: string): number =>
    events.find((event: IAutoMovieMotionEvent): boolean => event.name === name)!
      .time;
  return [1, 2, 3, 4, 5].map((n: number): number => at(`bottom${n}`) - at(`lower${n}`));
}

/** The spread of the values over their mean. */
function cv(values: readonly number[]): number {
  const mean: number = values.reduce((a, b) => a + b, 0) / values.length;
  return (
    Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length) /
    mean
  );
}

describe("prepareStandingWorkout", () => {
  test("times each repetition as its own trial of the row's pace", () => {
    const reps: number[] = lowerings("s1", 0);
    assert.ok(
      new Set(reps.map((rep: number): string => rep.toFixed(6))).size > 1,
      `a novice's repetitions differ: ${reps.join(", ")}`,
    );
  });

  test("replays a seed and moves the repetitions with another", () => {
    assert.deepEqual(lowerings("s1", 0.5), lowerings("s1", 0.5));
    assert.notDeepEqual(lowerings("s1", 0.5), lowerings("s2", 0.5));
  });

  test("keeps a novice's repetitions less regular than an elite's around the row's 1.8 s", () => {
    const novice: number[] = SEEDS.flatMap((seed: string) => lowerings(seed, 0));
    const elite: number[] = SEEDS.flatMap((seed: string) => lowerings(seed, 1));
    const mean = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0) / v.length;
    // The back squat's provisional 1.8 s lowering, within one 10 % spread.
    assert.ok(Math.abs(mean(elite) - 1.8) < 0.18, `elite ${mean(elite)} s`);
    assert.ok(cv(novice) > cv(elite), `novice ${cv(novice)}, elite ${cv(elite)}`);
  });

  test("carries the named load over the planted support without moving its cues", () => {
    const bare: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareStandingWorkout(
      held.context<AutoMovieMotionHumanWorkout.IStanding>({ kind: "bentOverRow", count: 1 }),
    ));
    const loaded: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareStandingWorkout(
      held.context<AutoMovieMotionHumanWorkout.ILoaded>({ kind: "bentOverRow", count: 1, load: { prop: "tool" } }),
    ));
    assert.ok(held.grips(loaded, "tool", "right"), "the load defaults to the right hand over the whole act");
    assert.ok(!held.grips(loaded, "resting", "left"), "only the named load is carried");
    assert.ok(!held.grips(bare, "tool", "right"), "no load, no custody");
    for (const plan of [bare, loaded]) {
      assert.deepStrictEqual(
        plan.contacts
          .filter(({ kind, start, end }) => kind === "plant" && start === 0 && end === 1)
          .map(({ part }) => part)
          .sort(),
        ["leftFoot", "rightFoot"],
        "both entry feet bear the whole row",
      );
      assert.equal(plan.interrupts, STANDING_WORKOUT_CUTS, "the shared table itself is published");
    }
    assert.deepStrictEqual(cues(loaded), cues(bare), "the load leaves the repetition clock alone");
    // Each planted foot publishes its support window as action-local events.
    assert.deepStrictEqual(cues(bare), [
      "enter", "row1", "top1", "lower1", "hang1", "release", "relax",
      "support1.start", "support1.end", "support2.start", "support2.end",
    ]);
  });

  test("carries the load in its named hand over the entered stance of an upper-body row", () => {
    const bare: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareStandingWorkout(
      held.context<AutoMovieMotionHumanWorkout.IStanding>({ kind: "curl", count: 2 }),
    ));
    const loaded: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareStandingWorkout(
      held.context<AutoMovieMotionHumanWorkout.ILoaded>({ kind: "curl", count: 2, load: { prop: "resting", hand: "left" } }),
    ));
    assert.ok(held.grips(loaded, "resting", "left"), "the named hand keeps its load");
    assert.ok(!held.grips(loaded, "tool", "right"), "the default hand carries nothing it was not named");
    assert.ok(!held.grips(bare, "resting", "left"), "no load, no custody");
    assert.deepStrictEqual(cues(loaded), cues(bare), "the load leaves the repetition clock alone");
    assert.equal(loaded.interrupts, STANDING_WORKOUT_CUTS, "the shared table itself is published");
  });

  test("refuses an unplanted entry foot before any load is carried", () => {
    const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.ILoaded> =
      held.context<AutoMovieMotionHumanWorkout.ILoaded>({ kind: "bentOverRow", count: 1, load: { prop: "tool" } });
    // Any read of the load before admission would carry it ahead of the refusal.
    let loadRead: boolean = false;
    const params: AutoMovieMotionHumanWorkout.ILoaded = {
      ...context.params,
      get load(): AutoMovieMotionHumanWorkout.ILoaded["load"] {
        loadRead = true;
        return context.params.load;
      },
    };
    const result: ReturnType<typeof prepareStandingWorkout> = prepareStandingWorkout({
      ...context,
      params,
      entry: {
        ...context.entry,
        feet: { ...context.entry.feet, right: { ...context.entry.feet.right, planted: false } },
      },
    });
    assert.ok(!result.success, "a lifted foot cannot bear the row");
    assert.deepStrictEqual(
      result.errors.map(({ kind, axis, value }) => [kind, axis, value]),
      [["base", "base", ["right"]]],
      "only the lifted foot is refused",
    );
    assert.ok(!loadRead, "the refusal reads no load");
  });

  test("repeats every arm-circle step over the entered stance", () => {
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareStandingWorkout(
      motionActionContext<AutoMovieMotionHumanWorkout.IStanding>(body, { kind: "armCircles", count: 2 }),
    ));
    const circle = (n: number): string[] =>
      ["lift", "front", "raise", "up", "open", "side", "lower", "down"].map((cue: string): string => `${cue}${n}`);
    assert.deepStrictEqual(cues(plan), ["enter", ...circle(1), ...circle(2), "release", "relax"]);
    assert.equal(plan.interrupts, STANDING_WORKOUT_CUTS, "the shared table itself is published");
  });
});
