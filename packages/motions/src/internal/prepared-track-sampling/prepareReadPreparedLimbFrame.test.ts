import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparedCurve } from "../test/motions/preparedCurve";
import { prepareReadPreparedLimbFrame } from "./prepareReadPreparedLimbFrame";

test("one search locates both frame channels only when their cuts agree", (): void => {
  let reads: number = 0;
  function clock(cut: number): number[] {
    const times: number[] = [0, cut, 2, 3];
    Object.defineProperty(times, 1, { get(): number { ++reads; return cut; } });
    return times;
  }
  function prepare(cut: number): ReturnType<typeof prepareReadPreparedLimbFrame> {
    const limb: IAutoMovieMotionHumanPreparedLimb = {
      type: "limb", limb: "rightLeg", start: 0, end: 3,
      position: {
        times: clock(1), degree: 0, width: 3,
        coefficients: [0, 0, 0, 1, 0, 0, 2, 0, 0],
      },
      rotation: {
        times: clock(cut), degree: 0, width: 4,
        coefficients: Array<number>(9).fill(0),
        origins: [0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 0],
      },
      swivel: preparedCurve.held(0), twist: preparedCurve.held(0),
    };
    return prepareReadPreparedLimbFrame(limb);
  }
  const aligned: ReturnType<typeof prepare> = prepare(1);
  const delayed: ReturnType<typeof prepare> = prepare(1.25);
  reads = 0;
  aligned(1);
  aligned(1);
  assert.equal(reads, 1);
  delayed(1);
  assert.equal(reads, 3);
  // These exact step values and half-turns need no arithmetic tolerance.
  for (const t of [-1, 0, 1 - Number.EPSILON / 2, 1, 1 + Number.EPSILON,
    1.25, 2, 3, 4, 1.25, 1, 0, 2, 1.125, 1.125, 0]) {
    for (const [reader, cut] of [[aligned, 1], [delayed, 1.25]] as const) {
      const frame: IAutoMovieRigidTransform = reader(t);
      assert.ok(nclose(frame.position.x, t < 1 ? 0 : t < 2 ? 1 : 2, 0));
      assert.ok(nclose(frame.rotation.w, t < cut ? 1 : 0, 0));
      assert.ok(nclose(frame.rotation.y, t >= cut && t < 2 ? 1 : 0, 0));
      assert.ok(nclose(frame.rotation.x, t >= 2 ? 1 : 0, 0));
    }
  }
});
