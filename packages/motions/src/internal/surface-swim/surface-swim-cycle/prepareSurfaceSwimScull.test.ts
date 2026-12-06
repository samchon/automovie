import type { IAutoMovieMotionHumanArmPhrase, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareSurfaceSwimScull } from "./prepareSurfaceSwimScull";

describe("prepareSurfaceSwimScull", () => {
  const period: number = 1.2;

  test("sweeps the upper arm about one axis alone, centred on the cycle's start, at a fixed elbow", async () => {
    const posture: IAutoMovieMotionHumanPosture = motionActionContext(await humanFixtureBody("m-average"), {}).entry
      .posture;
    const scull = prepareSurfaceSwimScull(period);
    const start: IAutoMovieMotionHumanArmPhrase.ISwing = scull(posture, 0);
    const samples: IAutoMovieMotionHumanArmPhrase.ISwing[] = Array.from({ length: 48 }, (_, i: number) =>
      scull(posture, (i / 48) * period),
    );
    for (const swing of samples) {
      assert.equal(swing.elbow, start.elbow);
      assert.equal(swing.upper![0], start.upper![0]);
      assert.equal(swing.upper![2], start.upper![2]);
    }
    // A sine sweep: the cycle's mean is its start, its extremes a quarter cycle either side of it.
    const sweep: number[] = samples.map((swing) => swing.upper![1]!);
    const mean: number = sweep.reduce((a: number, b: number) => a + b, 0) / sweep.length;
    assert.ok(nclose(mean, start.upper![1]!, 1e-9));
    const high: number = scull(posture, period / 4).upper![1]!;
    const low: number = scull(posture, (3 * period) / 4).upper![1]!;
    assert.ok(nclose(high, Math.max(...sweep), 1e-9) && nclose(low, Math.min(...sweep), 1e-9));
    assert.ok(nclose(high - start.upper![1]!, start.upper![1]! - low, 1e-9));
    assert.ok(high > low);
  });

  test("repeats every cycle", async () => {
    const posture: IAutoMovieMotionHumanPosture = motionActionContext(await humanFixtureBody("m-average"), {}).entry
      .posture;
    const scull = prepareSurfaceSwimScull(period);
    for (const t of [0.1, 0.45, 0.9]) assert.ok(nclose(scull(posture, t + period).upper![1]!, scull(posture, t).upper![1]!, 1e-9));
  });
});
