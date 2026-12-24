import assert from "node:assert/strict";
import { test } from "vitest";

import { BakeJobs } from "../baked/BakeJobs";
import type { IBakeJob } from "../baked/IBakeJob";
import { LANDING_RAIL } from "./LANDING_RAIL";
import { landingRail } from "./landingRail";

test("an exported rail refuses a motion without a take, and the dev server leaves it out", (): void => {
  const names: readonly string[] = ["hop", "spin", "bend"];
  const baked: Readonly<Record<string, unknown>> = { bend: {}, hop: {} };
  assert.deepEqual(landingRail(names, baked, false), ["hop", "bend"]);
  assert.throws((): string[] => landingRail(names, baked, true), /without a baked take: spin$/u);
  assert.deepEqual(landingRail(names, { ...baked, spin: {} }, true), names);
});

test("a rail names a motion once", (): void => {
  assert.throws(
    (): string[] => landingRail(["hop", "spin", "hop"], { hop: {}, spin: {} }, false),
    /names hop twice/u,
  );
});

test("the bake takes every motion the landing rail names", (): void => {
  const jobs: Readonly<Record<string, unknown>> = Object.fromEntries(
    BakeJobs.list()
      .filter((job: IBakeJob): boolean => job.kind === "motion")
      .map((job: IBakeJob): [string, IBakeJob] => [job.id, job]),
  );
  assert.deepEqual(landingRail(LANDING_RAIL, jobs, true), LANDING_RAIL);
});
