import { nclose } from "@automovie/config";
import type {
  IAutoMovieErrorFeasible,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanLocomotion } from "../../templates/locomotion/walking/AutoMovieMotionHumanLocomotion";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { TRAVEL_STAND_AT_END } from "./TRAVEL_STAND_AT_END";

describe("travel-actions compiled stances", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("a stepped turn refuses a window that ends before its steps arrive", (): void => {
    const refused: ReturnType<typeof AutoMovieMotionHumanLocomotion.turnInPlace> = AutoMovieMotionHumanLocomotion.turnInPlace(
      motionActionContext(body, { seconds: 1.5, facing: { type: "yaw", yaw: 90 } }),
    );
    const finding: IAutoMovieMotionError = readMotionFinding(refused);
    assert.deepEqual([finding.kind, finding.axis], ["parameter", "end"]);
    const feasible: IAutoMovieErrorFeasible | null = finding.feasible;
    assert.ok(feasible !== null && feasible.kind === "range" && feasible.minimum !== null && feasible.minimum > 1.5);
    const retained: IAutoMovieMotionHumanPrepared | null = refused.value;
    assert.ok(retained !== null, "the refusal retains the entered stance");
    assert.deepEqual(retained.events, []);
    assert.deepEqual(retained.interrupts, {});
    assert.equal(retained.end, 1.5);
    const arrived: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanLocomotion.turnInPlace(
      motionActionContext(body, { seconds: 5, facing: { type: "yaw", yaw: 90 } }),
    ));
    const arrival: { readonly time: number } | undefined = arrived.events.find(
      ({ name }: { readonly name: string }): boolean => name === "arrive",
    );
    assert.ok(arrival !== undefined);
    assert.ok(nclose(arrival.time, feasible.minimum, 0));
  });

  test("a stepped turn keeps the settled stance for a following stand", (): void => {
    const turned: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanLocomotion.turnInPlace(
      motionActionContext(body, { seconds: 5, facing: { type: "yaw", yaw: 90 } }),
    ));
    assert.ok(turned.events.some(({ name }: { readonly name: string }): boolean => name === "arrive"));
    assert.equal(turned.interrupts.stand?.length, 1);
    assert.equal(turned.interrupts.walk, undefined);
    assert.equal(turned.interrupts, TRAVEL_STAND_AT_END);
  });

  test("a side shuffle decides at its first step and refuses a kneeling entry before the stance", (): void => {
    const shuffled: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanLocomotion.sideShuffle(
      motionActionContext(body, { travel: { x: 0.3, y: 0, z: 0 }, leadSeconds: 0.4, followSeconds: 0.4 }),
    ));
    assert.equal(shuffled.decisive, "step1");
    assert.equal(shuffled.interrupts.stand?.length, 1);
    assert.equal(shuffled.interrupts, TRAVEL_STAND_AT_END);
    const kneeling: ReturnType<typeof AutoMovieMotionHumanLocomotion.sideShuffle> = AutoMovieMotionHumanLocomotion.sideShuffle(motionActionContext(
      body,
      { travel: { x: 0.3, y: 0, z: 0 }, leadSeconds: 0.4, followSeconds: 0.4 },
      { base: { kind: "kneeling" } },
    ));
    assert.equal(readMotionFinding(kneeling).kind, "base");
    assert.equal(kneeling.value, null);
  });
});
