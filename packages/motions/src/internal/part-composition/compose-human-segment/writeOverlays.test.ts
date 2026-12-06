import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IOverlayPath } from "./IOverlayPath";
import { writeOverlays } from "./writeOverlays";

test("writeOverlays", async (t) => {
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  function path(
    name: string,
    order: string[],
    previous: IOverlayPath | undefined,
  ): IOverlayPath {
    return {
      previous,
      start: 0,
      end: 1,
      write: (t, shown) => {
        order.push(`${name}@${t}`);
        return { ...shown, yaw: shown.yaw * 10 + order.length };
      },
    };
  }

  await t.test("writes the earliest selected overlay first", () => {
    const order: string[] = [];
    const shown = writeOverlays(
      path("late", order, path("early", order, undefined)),
      0.5,
      posture,
    );
    assert.deepEqual(order, ["early@0.5", "late@0.5"]);
    assert.equal(shown.yaw, 12);
  });

  await t.test("returns the posture itself with no overlay selected", () => {
    assert.equal(writeOverlays(undefined, 0.5, posture), posture);
  });
});
