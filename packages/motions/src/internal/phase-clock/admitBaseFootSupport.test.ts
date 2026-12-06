import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/features/internal/motionActionContext";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { ORIGIN } from "../reference-frames/ORIGIN";
import { admitBaseFootSupport } from "./admitBaseFootSupport";

/** A crate that stays put, and a board that slides. */
const CRATE: IAutoMovieMotionHumanProp = { subject: "crate", frame: ORIGIN, points: {} };
const BOARD: IAutoMovieMotionHumanProp = {
  subject: "board",
  frame: ORIGIN,
  points: {},
  motion: (t: number): IAutoMovieRigidTransform => ({
    position: { x: t, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  }),
};

const context: IAutoMovieMotionHumanActionContext = motionActionContext(
  await humanFixtureBody("m-average"),
  {},
  { props: [CRATE, BOARD] },
);

test("admits the ground and a prop that stays put", () => {
  assert.doesNotThrow((): void => admitBaseFootSupport(context, 1, { kind: "ground" }));
  assert.doesNotThrow((): void => admitBaseFootSupport(context, 1, { kind: "prop", subject: "crate" }));
});

test("refuses a prop that moves as an affordance under the support", () => {
  assert.throws(
    (): void => admitBaseFootSupport(context, 1, { kind: "prop", subject: "board" }),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "affordance" &&
      error.axis === "support" &&
      error.value === "board",
  );
});
