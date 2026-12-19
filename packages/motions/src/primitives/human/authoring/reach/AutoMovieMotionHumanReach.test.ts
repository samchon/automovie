import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanReach } from "./AutoMovieMotionHumanReach";

type Params<Fn extends (...args: never[]) => unknown> = Parameters<Fn>[0];
const phases = { names: {}, sequence: [] } as unknown as IAutoMovieMotionHumanPhases<string>;
const call = <T extends { type: string; props: unknown }>(value: unknown): T => value as T;
const target = { type: "world", transform: { position: { x: 0, y: 1, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };

/** both wraps the left and right arm goals in one reachBoth operation. */
test("reach both keeps both arms and their shared stages", (): void => {
  const props = { phases, left: { stages: [] }, right: { stages: [] } };
  const operation = call<{ type: string; props: typeof props }>(
    AutoMovieMotionHumanReach.both(props as unknown as Params<typeof AutoMovieMotionHumanReach.both>),
  );
  assert.equal(operation.type, "reachBoth");
  assert.equal(operation.props.left.stages.length, 0);
  assert.equal(operation.props.right.stages.length, 0);
});

/** overHead declares the shell, target and instants of a head covering. */
test("reach overHead keeps the prop, destination and instants", (): void => {
  const props = {
    phases,
    side: "right",
    prop: "helmet",
    target,
    start: "start",
    time: "seat",
    end: "end",
  };
  const operation = call<{ type: string; props: typeof props }>(
    AutoMovieMotionHumanReach.overHead(props as unknown as Params<typeof AutoMovieMotionHumanReach.overHead>),
  );
  assert.equal(operation.type, "reachOverHead");
  assert.equal(operation.props.prop, "helmet");
  assert.deepEqual(operation.props.target, target);
});

/** point declares the pointing hand and the target it aims at. */
test("reach point keeps the hand and the aimed target", (): void => {
  const props = { phases, side: "left", target, start: "start", time: "point", end: "end" };
  const operation = call<{ type: string; props: typeof props }>(
    AutoMovieMotionHumanReach.point(props as unknown as Params<typeof AutoMovieMotionHumanReach.point>),
  );
  assert.equal(operation.type, "reachPoint");
  assert.equal(operation.props.side, "left");
  assert.deepEqual(operation.props.target, target);
});

/** strike declares the striking point, its target and speed. */
test("reach strike keeps the striking point, target and speed", (): void => {
  const props = {
    phases,
    point: { type: "surface", effector: { type: "hand", side: "right", surface: "palm" } },
    target,
    speed: 3,
    start: "start",
    time: "impact",
    end: "end",
  };
  const operation = call<{ type: string; props: typeof props }>(
    AutoMovieMotionHumanReach.strike(props as unknown as Params<typeof AutoMovieMotionHumanReach.strike>),
  );
  assert.equal(operation.type, "strike");
  assert.equal(operation.props.speed, 3);
});

/** thread declares the garment aperture, crossing direction and limb. */
test("reach thread keeps the limb, opening and crossing direction", (): void => {
  const props = {
    phases,
    limb: "rightArm",
    garment: "jacket",
    opening: "rightSleeve",
    direction: "in",
    times: { opening: "start", clear: "end" },
  };
  const operation = call<{ type: string; props: typeof props }>(
    AutoMovieMotionHumanReach.thread(props as unknown as Params<typeof AutoMovieMotionHumanReach.thread>),
  );
  assert.equal(operation.type, "reachThread");
  assert.equal(operation.props.limb, "rightArm");
  assert.equal(operation.props.direction, "in");
});
