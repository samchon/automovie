import type { IAutoMovieVector3 } from "@automovie/interface";

import { preparePredict } from "./preparePredict";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

const STEP: number = 0.1;

test("extrapolates a uniformly moving aim to its place at impact", () => {
  const aim = (t: number): IAutoMovieVector3 => ({ x: 2 * t, y: 1, z: -t });
  const predicted = preparePredict(aim, 1, STEP);
  for (const t of [0.2, 0.5, 0.9]) {
    const at: IAutoMovieVector3 = predicted(t);
    assert.ok(Math.abs(at.x - 2) < 1e-9 && at.y === 1 && Math.abs(at.z + 1) < 1e-9, `t ${t}`);
  }
});

test("reads the aim itself at and after impact", () => {
  const aim = (t: number): IAutoMovieVector3 => ({ x: t * t, y: 0, z: 0 });
  const predicted = preparePredict(aim, 1, STEP);
  assert.deepEqual(predicted(1), aim(1));
  assert.deepEqual(predicted(1.5), aim(1.5));
});
