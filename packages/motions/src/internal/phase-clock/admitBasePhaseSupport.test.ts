import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";
import assert from "node:assert/strict";
import { before, test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitBasePhaseSupport } from "./admitBasePhaseSupport";

let standing: IAutoMovieMotionHumanActionContext;
before(async (): Promise<void> => {
  standing = motionActionContext(await humanFixtureBody("m-average"), {});
});

test("admits a stance on the ground under both feet", () => {
  const { left, right } = admitBasePhaseSupport(standing, 1);
  assert.deepEqual([left.kind, right.kind], ["ground", "ground"]);
});

test("refuses a transition that does not start on two planted feet", () => {
  const lifted: IAutoMovieMotionHumanActionContext = {
    ...standing,
    entry: {
      ...standing.entry,
      feet: {
        ...standing.entry.feet,
        right: { ...standing.entry.feet.right, planted: false },
      },
    },
  };
  assert.throws(
    (): unknown => admitBasePhaseSupport(lifted, 1),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal && error.kind === "base" && error.axis === "base",
  );
});
