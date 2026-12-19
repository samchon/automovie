import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanWeapon } from "./AutoMovieMotionHumanWeapon";

type Params<Fn extends (...args: never[]) => unknown> = Parameters<Fn>[0];
const phases = { names: {}, sequence: [] } as unknown as IAutoMovieMotionHumanPhases<string>;
const call = <T extends { type: string; props: unknown }>(value: unknown): T => value as T;

/** strike declares the striking point, target, speed and outcome. */
test("weapon strike keeps the striking point, target and outcome", (): void => {
  const props = {
    phases,
    point: { type: "surface", effector: { type: "hand", side: "right", surface: "fist" } },
    target: { type: "world", transform: { position: { x: 0, y: 1, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    outcome: "land",
    start: "start",
    time: "impact",
    end: "end",
  } as unknown as Params<typeof AutoMovieMotionHumanWeapon.strike>;
  const operation = call<{ type: string; props: typeof props }>(
    AutoMovieMotionHumanWeapon.strike(props),
  );
  assert.equal(operation.type, "strike");
  assert.equal(operation.props.outcome, "land");
  assert.deepEqual(operation.props.target, props.target);
});

/** offer declares the offered limb and its contact interval. */
test("weapon offer keeps the offered limb and interval", (): void => {
  const props = {
    phases,
    limb: "leftForearm",
    start: "start",
    end: "end",
  } as unknown as Params<typeof AutoMovieMotionHumanWeapon.offer>;
  const operation = call<{ type: string; props: typeof props }>(
    AutoMovieMotionHumanWeapon.offer(props),
  );
  assert.equal(operation.type, "offerLimb");
  assert.equal(operation.props.limb, "leftForearm");
  assert.equal(operation.props.start, "start");
});

/** feint returns delivery and shown phases whose shown share scales the clock. */
test("weapon feint declares delivery then shown phases with the authored share", (): void => {
  const delivery = { type: "range", range: { novice: 0.5, elite: 0.3, unit: "s", key: "strike", source: { type: "provisional", missing: "a study" } } };
  const full = AutoMovieMotionHumanWeapon.feint({
    delivery: delivery as never,
    share: 0.5,
  });
  assert.deepEqual(full.phases.map(({ name }) => name), ["delivery", "shown"]);
  assert.equal((full.phases[0]!.length as { type?: string }).type, "range");
  assert.equal(full.phases[0]!.fixed, true);
  const short = AutoMovieMotionHumanWeapon.feint({
    delivery: delivery as never,
    share: 0.25,
  });
  assert.notDeepEqual(short.phases[0]!.length, full.phases[0]!.length);
});

/** defend declares waits, read, set, contact and release in order. */
test("weapon defend declares the five defence phases in order", (): void => {
  const against = {
    type: "strike",
    props: { phases: null, start: "start", time: "impact", end: "end" },
  } as never;
  const phasesResult = AutoMovieMotionHumanWeapon.defend({
    against,
    movement: { type: "range", range: { novice: 0.3, elite: 0.2, unit: "s", key: "guard", source: { type: "provisional", missing: "a study" } } } as never,
    recovery: { type: "range", range: { novice: 0.4, elite: 0.25, unit: "s", key: "recover", source: { type: "provisional", missing: "a study" } } } as never,
  });
  assert.deepEqual(
    phasesResult.phases.map(({ name }) => name),
    ["waits", "read", "set", "contact", "release"],
  );
  assert.equal(phasesResult.phases[0]!.event, false);
  assert.equal(phasesResult.phases[4]!.name, "release");
});
