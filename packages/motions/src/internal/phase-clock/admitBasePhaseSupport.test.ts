import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { admitBasePhaseSupport } from "./admitBasePhaseSupport";
import { isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

let standing: IAutoMovieMotionHumanActionContext;
beforeAll(async (): Promise<void> => {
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
      isHumanMotionAbort(error) && error.kind === "base" && error.axis === "base",
  );
});
