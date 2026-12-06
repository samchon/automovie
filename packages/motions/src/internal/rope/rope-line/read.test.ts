import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IRead } from "./IRead";
import { read } from "./read";

import { captureRefusal } from "../../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
// A quarter turn about +Z stands a bar's +X axis upright; the opposite turn points it down.
const QUARTER_Z: IAutoMovieQuaternion = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
const MINUS_QUARTER_Z: IAutoMovieQuaternion = { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 };

function bar(rotation: IAutoMovieQuaternion, length: number | undefined, kind: IAutoMovieAffordance["kind"] = "bar"): IAutoMovieAffordance {
  return {
    id: "line",
    kind,
    frame: { translation: { x: 0, y: 2, z: 0 }, rotation, scale: { x: 1, y: 1, z: 1 } },
    extent: null,
    ...(length === undefined ? {} : { length }),
  };
}
function context(affordances: IAutoMovieAffordance[], extra: Partial<IAutoMovieMotionHumanProp> = {}): IRead {
  const world: IAutoMovieRigidTransform = { position: { x: 3, y: 0.5, z: 0 }, rotation: IDENTITY };
  const prop: IAutoMovieMotionHumanProp = { subject: "rope", frame: world, points: {}, affordances, ...extra };
  const reader: IAutoMovieMotionHumanPropReader = { prop, frame: (): IAutoMovieRigidTransform => world };
  return { offset: 1, prop: (): IAutoMovieMotionHumanPropReader => reader };
}
function close(a: number, b: number): boolean {
  return Math.abs(a - b) < 1e-12;
}

test("reads a vertical line from its bar's centre and length, low to high", () => {
  const line = read(context([bar(QUARTER_Z, 4)]), "rope", "line");
  assert.ok(close(line.low.y, 0.5) && close(line.high.y, 4.5) && close(line.low.x, 3));
  assert.ok(close(line.axis.y, 1));
  assert.equal(line.length, 4);
  assert.equal(line.floor, 0.5);
});

test("turns a downward bar axis so the line runs upward", () => {
  const line = read(context([bar(MINUS_QUARTER_Z, 4)]), "rope", "line");
  assert.ok(close(line.axis.y, 1) && close(line.high.y, 4.5));
});

test("keeps a level line's +X end high", () => {
  const line = read(context([bar(IDENTITY, 2)]), "rope", "line");
  assert.ok(close(line.low.x, 2) && close(line.high.x, 4) && close(line.low.y, 2.5));
});

test("refuses a moving prop, a missing or lengthless bar", () => {
  const motion: IAutoMovieMotionHumanProp.IMotion = (): IAutoMovieRigidTransform => ({ position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY });
  for (const ctx of [
    context([bar(QUARTER_Z, 4)], { motion }),
    context([bar(QUARTER_Z, undefined)]),
    context([bar(QUARTER_Z, 0)]),
    context([bar(QUARTER_Z, 4, "handle")]),
  ])
    assert.equal(captureRefusal(AutoMovieMotionHumanRefusal, () => read(ctx, "rope", "line"))?.axis, "line");
});

test("admits a crawl only on a fixed rigid rope of unit scale", () => {
  assert.equal(read(context([bar(IDENTITY, 2)], { fixed: true }), "rope", "line", "fixedRigid").length, 2);
  assert.equal(captureRefusal(AutoMovieMotionHumanRefusal, () => read(context([bar(IDENTITY, 2)]), "rope", "line", "fixedRigid"))?.axis, "line");
});
