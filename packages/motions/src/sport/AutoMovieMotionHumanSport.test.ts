import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanAthletics,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRacket,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal, AutoMovieMotionHumanSport } from "../index";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";

describe("AutoMovieMotionHumanSport", () => {
  let body: Promise<IAutoMovieMotionHumanBody> | undefined;
  function fixture(): Promise<IAutoMovieMotionHumanBody> {
    return (body ??= humanFixtureBody("m-average"));
  }

  test("refuses a racket position that has no law, naming the kind", async () => {
    const performer: IAutoMovieMotionHumanBody = await fixture();
    for (const kind of ["readyPosition", "splitStep", "golfAddress"] as const)
      assert.throws(
        () =>
          AutoMovieMotionHumanSport.racket(
            motionActionContext<IAutoMovieMotionHumanRacket.IParams>(
              performer,
              { kind },
            ),
          ),
        (error: unknown) =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "kind",
      );
  });

  test("swings a stroke in the racket hand and cuts from relax", async () => {
    const prepared = AutoMovieMotionHumanSport.racket(
      motionActionContext<IAutoMovieMotionHumanRacket.IParams>(await fixture(), {
        kind: "tennisForehand",
      }),
    );
    assert.ok(prepared.end > 0);
    for (const name of ["stand", "walk", "racket"])
      assert.deepEqual(
        prepared.interrupts[name]?.map((row) => row.window.start),
        ["relax"],
      );
  });

  test("refuses a sprint start's negative hold beside an admitted zero", async () => {
    const play = async (hold: number) =>
      AutoMovieMotionHumanSport.athletics(
        motionActionContext<IAutoMovieMotionHumanAthletics.IParams>(
          await fixture(),
          { hold },
        ),
      );
    assert.ok((await play(0)).end > 0);
    await assert.rejects(
      play(-0.1),
      (error: unknown) =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "hold",
    );
  });
});

/**
 * Each runner's sprint start is their own, varied by the take and spread by
 * skill (#4875).
 *
 * Scenarios:
 *
 * 1. The same seed and skill replay the same crouch and reaction.
 * 2. Another take seed draws another crouch and another reaction to the gun:
 *    the hands leave the track at another delay after `gun`.
 * 3. Over the same six seeds a novice's crouch varies more, relative to its
 *    mean, than an elite's. The reaction to the gun is the generic heard band,
 *    the same at every skill (Kida, Oda and Matsumura 2005).
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the drawn crouch and reaction, the replay, and the seed and skill dependence.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares the public athletics template on seeded contexts and reads the plan's events and reported variations.
 * @evidence contracts/development/testing.md#independent-expectations Replay and seed dependence compare plans with each other; the skill comparison reads each sample's own coefficient of variation, independent of the nominal values.
 */
describe("athletics variation", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const params: IAutoMovieMotionHumanAthletics.IParams = { hold: 0.5, drive: 0.4 };

  function start(seed: string, p: number): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanSport.athletics({
      ...motionActionContext(body, params, { seed }),
      skill: motionActionContext.skill(p, seed),
    });
  }

  function at(motion: IAutoMovieMotionHumanPrepared, name: string): number {
    const event = motion.events.find((e): boolean => e.name === name);
    assert.ok(event !== undefined, `${name} is an event`);
    return event.time;
  }

  /** The drawn crouch, seconds, and the hands' delay after the gun. */
  function drawn(motion: IAutoMovieMotionHumanPrepared): [number, number] {
    return [at(motion, "set"), at(motion, "release") - at(motion, "gun")];
  }

  test("replays the same start for the same seed and skill", () => {
    assert.deepStrictEqual(drawn(start("take", 2 / 3)), drawn(start("take", 2 / 3)));
  });

  test("draws another crouch and reaction under another take seed", () => {
    const a: [number, number] = drawn(start("take-a", 2 / 3));
    const b: [number, number] = drawn(start("take-b", 2 / 3));
    assert.ok(a[0] !== b[0] && a[1] !== b[1], `${a} vs ${b}`);
    assert.ok(a[1] > 0 && b[1] > 0, "the hands leave after the gun");
  });

  test("scatters a novice's crouch more than an elite's", () => {
    const spread = (p: number): number => {
      const values: number[] = Array.from({ length: 6 }, (_, i: number): number => drawn(start(`spread-${i}`, p))[0]);
      const mean: number = values.reduce((sum: number, v: number): number => sum + v, 0) / values.length;
      const variance: number = values.reduce((sum: number, v: number): number => sum + (v - mean) ** 2, 0) / values.length;
      return Math.sqrt(variance) / mean;
    };
    const novice: number = spread(0);
    const elite: number = spread(1);
    assert.ok(novice > elite, `novice ${novice} elite ${elite}`);
  });
});
