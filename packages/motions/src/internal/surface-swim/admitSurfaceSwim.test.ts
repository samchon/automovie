import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitSurfaceSwim } from "./admitSurfaceSwim";
import { prepareBaseSwimPath } from "./prepareBaseSwimPath";

test("defaults to three surface cycles, or one falter", () => {
  assert.deepEqual(admitSurfaceSwim({ stroke: "frontCrawl", water: 0 }), {
    cycles: 3,
    water: 0,
  });
  assert.deepEqual(admitSurfaceSwim({ stroke: "falter", water: 1.25 }), {
    cycles: 1,
    water: 1.25,
  });
});

test("requires declared water before validating the stroke count", () => {
  const cases: readonly {
    props: IAutoMovieMotionHumanBase.IMeasureSwim;
    axis: "water" | "cycles";
    kind: "base" | "parameter";
  }[] = [
    { props: { stroke: "falter", cycles: 2 }, axis: "water", kind: "base" },
    {
      props: { stroke: "falter", water: 1, cycles: 2 },
      axis: "cycles",
      kind: "parameter",
    },
    {
      props: { stroke: "frontCrawl", water: 1, cycles: 1.5 },
      axis: "cycles",
      kind: "parameter",
    },
  ];
  for (const { props, axis, kind } of cases)
    assert.throws(
      () => admitSurfaceSwim(props),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.axis === axis &&
        error.kind === kind,
    );
});

test("refuses the same missing water plane before stationary count or path checks", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});
  const request: IAutoMovieMotionHumanBase.IMeasureSwim = {
    stroke: "falter",
    cycles: 2,
  };

  for (const prepare of [
    (): unknown => admitSurfaceSwim(request),
    (): unknown => prepareBaseSwimPath(context, { ...request, path: [] }, []),
  ])
    assert.throws(
      prepare,
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "base" &&
        error.axis === "water" &&
        error.value === undefined &&
        error.reason === "the swim has no declared water surface" &&
        error.fix === "give the water's height in world metres",
    );
});
