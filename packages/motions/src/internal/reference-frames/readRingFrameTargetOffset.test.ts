import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { ORIGIN } from "./ORIGIN";
import { readRingFrameTargetOffset } from "./readRingFrameTargetOffset";

const CENTRE: IAutoMovieMotionFrameTarget = { type: "world", transform: ORIGIN };

/** A context whose props are never read: the ring states its own radius. */
const UNREAD: Pick<IAutoMovieMotionHumanActionContext, "prop"> = {
  prop: (): never => {
    throw new Error("A ring with its own radius reads no prop");
  },
};

test("places the point at its share of a turn around the centre, on the radius", () => {
  for (const [share, x, z] of [
    [0, 2, 0],
    [0.25, 0, 2],
    [0.5, -2, 0],
  ] as const) {
    const offset: IAutoMovieMotionFrameTargetOffset = readRingFrameTargetOffset(UNREAD, {
      type: "ring",
      of: CENTRE,
      share,
      radius: 2,
    });
    assert.equal(offset.type, "offset");
    assert.equal(offset.of, CENTRE);
    const { position } = offset.transform;
    assert.ok(Math.abs(position.x - x) < 1e-12 && position.y === 0 && Math.abs(position.z - z) < 1e-12, `${share}`);
  }
});

test("refuses a share outside one turn or a ring with no radius", () => {
  for (const share of [-0.1, 1.5])
    assert.throws(
      () => readRingFrameTargetOffset(UNREAD, { type: "ring", of: CENTRE, share, radius: 1 }),
      (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === "target.share",
    );
  // A world centre names no aperture, so the radius falls to zero.
  assert.throws(
    () => readRingFrameTargetOffset(UNREAD, { type: "ring", of: CENTRE, share: 0.5 }),
    (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === "target.radius",
  );
});
