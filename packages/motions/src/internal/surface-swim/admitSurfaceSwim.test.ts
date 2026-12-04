import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitSurfaceSwim } from "./admitSurfaceSwim";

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
