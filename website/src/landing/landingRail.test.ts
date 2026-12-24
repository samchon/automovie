import assert from "node:assert/strict";
import { test } from "vitest";

import { BakeJobs } from "../baked/BakeJobs";
import type { IBakeJob } from "../baked/IBakeJob";
import { LANDING_RAIL } from "./LANDING_RAIL";
import { landingRail } from "./landingRail";

test("the rail leaves out a motion without a take and names it", (): void => {
  const names: readonly string[] = ["hop", "spin", "bend"];
  const baked: Readonly<Record<string, unknown>> = { bend: {}, hop: {} };
  assert.deepEqual(landingRail(names, baked), { shown: ["hop", "bend"], missing: ["spin"] });
  assert.deepEqual(landingRail(names, { ...baked, spin: {} }), { shown: names, missing: [] });
});

test("a rail names a motion once", (): void => {
  assert.throws(
    (): landingRail.IRail => landingRail(["hop", "spin", "hop"], { hop: {}, spin: {} }),
    /names hop twice/u,
  );
});

test("the bake takes every motion the landing rail names", (): void => {
  const jobs: Readonly<Record<string, unknown>> = Object.fromEntries(
    BakeJobs.list()
      .filter((job: IBakeJob): boolean => job.kind === "motion")
      .map((job: IBakeJob): [string, IBakeJob] => [job.id, job]),
  );
  assert.deepEqual(landingRail(LANDING_RAIL, jobs), { shown: [...LANDING_RAIL], missing: [] });
});
