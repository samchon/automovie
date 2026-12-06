import type { IAutoMovieMotionHumanJoints } from "@automovie/interface";

import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { SURFACE_SWIM_CYCLE_PULL } from "../SURFACE_SWIM_CYCLE_PULL";
import { SURFACE_SWIM_CYCLE_TURN } from "../SURFACE_SWIM_CYCLE_TURN";
import { prepareSurfaceSwimBreath } from "./prepareSurfaceSwimBreath";

/** The neck and head turn summed per axis. */
function total(angles: IAutoMovieMotionHumanJoints.Angles): number[] {
  return [0, 1, 2].map((i: number): number => angles.neck![i]! + angles.head![i]!);
}

describe("prepareSurfaceSwimBreath", () => {
  const period: number = 1.4;
  const mid: number = (1 + SURFACE_SWIM_CYCLE_PULL) / 2;

  test("keeps the face down through the pull", () => {
    const breath = prepareSurfaceSwimBreath(period);
    for (let u = 0; u < SURFACE_SWIM_CYCLE_PULL; u += 0.05)
      for (const angle of total(breath(u * period))) assert.ok(nclose(angle, 0, 1e-12), `${u}`);
  });

  test("turns the head by the whole breath turn at mid recovery, about the long axis alone", () => {
    const [x, y, z] = total(prepareSurfaceSwimBreath(period)(mid * period));
    assert.ok(nclose(x!, 0, 1e-12) && nclose(y!, 0, 1e-12));
    assert.ok(nclose(z!, -SURFACE_SWIM_CYCLE_TURN, 1e-9));
  });

  test("rises and returns symmetrically, face down again as the next pull begins", () => {
    const breath = prepareSurfaceSwimBreath(period);
    for (const d of [0.05, 0.1, 0.15]) {
      const before: number[] = total(breath((mid - d) * period));
      const after: number[] = total(breath((mid + d) * period));
      for (let i = 0; i < 3; i++) assert.ok(nclose(before[i]!, after[i]!, 1e-9), `${d}:${i}`);
    }
    assert.ok(nclose(total(breath(period * (1 - 1e-9)))[2]!, 0, 1e-6));
  });
});
