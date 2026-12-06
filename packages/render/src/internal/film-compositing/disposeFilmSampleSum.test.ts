import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createFilmSampleSum } from "./createFilmSampleSum";
import { disposeFilmSampleSum } from "./disposeFilmSampleSum";
import type { IFilmSampleSum } from "./IFilmSampleSum";
import { prepareFilmSampleSumTargets } from "./prepareFilmSampleSumTargets";

describe("disposeFilmSampleSum", (): void => {
  test("disposes both float targets, the program and the quad geometry", (): void => {
    const sum: IFilmSampleSum = createFilmSampleSum();
    const log: string[] = [];
    for (const [i, target] of prepareFilmSampleSumTargets(sum, 2, 2).entries())
      target.addEventListener("dispose", (): void => void log.push(`sum${i}`));
    sum.material.addEventListener("dispose", (): void => void log.push("material"));
    sum.quad.geometry.addEventListener("dispose", (): void => void log.push("geometry"));
    disposeFilmSampleSum(sum);
    assert.deepEqual(log, ["sum0", "sum1", "material", "geometry"]);
    assert.equal(sum.sums, null);
  });
});
