import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";
import type {
  IAutoMovieMotionHumanAthletics,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareSprintStart } from "./prepareSprintStart";

test("prepares the sprint set with four load-bearing contacts through the gun", async () => {
  const body = await humanFixtureBody("m-average");
  const prepared: IAutoMovieMotionHumanPrepared = prepareSprintStart(
    motionActionContext<IAutoMovieMotionHumanAthletics.IParams>(body, {
      hold: 0.7,
    }),
  );
  assert.equal(prepared.family, "athletics");
  const set = prepared.events.find((event) => event.name === "set");
  const gun = prepared.events.find((event) => event.name === "gun");
  // The crouch reads its provisional 1.3 to 1.8 s within two 12 % spreads.
  assert.ok(set !== undefined && set.time > 1.3 * 0.76 && set.time < 1.8 * 1.24);
  assert.ok(Math.abs(gun!.time - set.time - 0.7) < 1e-12);
  assert.ok(Math.abs(prepared.end - gun!.time - 0.001) < 1e-12);
  assert.deepEqual(
    prepared.contacts.map((contact) => contact.part),
    ["leftFoot", "rightFoot", "leftHand", "rightHand"],
  );
  for (const contact of prepared.contacts) {
    assert.equal(contact.kind, "plant");
    assert.equal(contact.support.kind, "ground");
    assert.ok(Math.abs(contact.start * prepared.end - set!.time) < 1e-12);
    assert.equal(contact.end, 1);
  }
});

test("refuses invalid set and drive durations before trying to read blocks", async () => {
  const body = await humanFixtureBody("m-average");
  for (const [params, axis] of [
    [{ hold: -0.01, drive: 0, on: "unplaced" }, "hold"],
    [{ hold: 0, drive: 0, on: "unplaced" }, "drive"],
  ] as const)
    assert.throws(
      () =>
        prepareSprintStart(
          motionActionContext<IAutoMovieMotionHumanAthletics.IParams>(
            body,
            params,
          ),
        ),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === axis,
    );
});

test("crouches in the runner's own seconds, slower and less regular as a novice", async () => {
  const body = await humanFixtureBody("m-average");
  function set(seed: string, skill: number): number {
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAthletics.IParams> =
      {
        ...motionActionContext<IAutoMovieMotionHumanAthletics.IParams>(
          body,
          { hold: 0.7 },
          { seed },
        ),
        skill: motionActionContext.skill(skill, seed),
      };
    return prepareSprintStart(context).events.find(
      (event) => event.name === "set",
    )!.time;
  }
  assert.equal(set("s1", 0.5), set("s1", 0.5));
  assert.notEqual(set("s1", 0.5), set("s2", 0.5));
  const seeds: readonly string[] = ["s1", "s2", "s3", "s4", "s5", "s6"];
  const novice: number[] = seeds.map((seed) => set(seed, 0));
  const elite: number[] = seeds.map((seed) => set(seed, 1));
  const mean = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0) / v.length;
  const cv = (v: readonly number[]): number =>
    Math.sqrt(v.reduce((a, b) => a + (b - mean(v)) ** 2, 0) / v.length) / mean(v);
  assert.ok(mean(novice) > mean(elite), `novice ${mean(novice)} s, elite ${mean(elite)} s`);
  assert.ok(cv(novice) > cv(elite), `novice ${cv(novice)}, elite ${cv(elite)}`);
});
