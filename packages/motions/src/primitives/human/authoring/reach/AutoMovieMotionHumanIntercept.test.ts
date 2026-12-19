import type { IAutoMovieMotionHumanPartIntercept } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanIntercept } from "./AutoMovieMotionHumanIntercept";

type Props = Omit<IAutoMovieMotionHumanPartIntercept<string>["props"], "receiver">;
const base = {
  prop: "ball",
  launch: { type: "world", transform: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
  start: "approach",
  end: "hold",
} as unknown as Props;

/** take turns the receiver into a grip on the authored hand. */
test("intercept take keeps the prop and a hand grip receiver", (): void => {
  const operation = AutoMovieMotionHumanIntercept.take({
    ...base,
    side: "right",
  } as never);
  assert.equal(operation.type, "intercept");
  assert.deepEqual(operation.props.receiver, { type: "grip", side: "right" });
  assert.equal(operation.props.prop, "ball");
});

/** takeGloved turns the receiver into the glove pocket on its hand. */
test("intercept takeGloved keeps the prop and a worn pocket receiver", (): void => {
  const operation = AutoMovieMotionHumanIntercept.takeGloved({
    ...base,
    target: "pocket",
    side: "left",
  } as never);
  assert.deepEqual(operation.props.receiver, { type: "pocket", target: "pocket", side: "left" });
  assert.equal(operation.props.prop, "ball");
});

/** takePaired turns the receiver into both palms. */
test("intercept takePaired keeps the prop and a paired palms receiver", (): void => {
  const operation = AutoMovieMotionHumanIntercept.takePaired(base as never);
  assert.deepEqual(operation.props.receiver, { type: "palms" });
  assert.equal(operation.props.end, "hold");
});

/** give turns the receiver into open surfaces on both sides. */
test("intercept give keeps the prop and an open surface receiver", (): void => {
  const operation = AutoMovieMotionHumanIntercept.give({
    ...base,
    sides: ["left", "right"],
  } as never);
  assert.deepEqual(operation.props.receiver, { type: "surface", sides: ["left", "right"] });
});

/** solve returns an operation length ending as the hands meet the prop. */
test("intercept solve declares a caught operation length", (): void => {
  const operation = AutoMovieMotionHumanIntercept.takePaired(base as never);
  const length = AutoMovieMotionHumanIntercept.solve(operation);
  assert.equal(length.type, "operation");
  assert.equal(length.operation, operation);
  assert.equal(length.end, "caught");
});
