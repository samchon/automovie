import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanAuditStaticBearing } from "./prepareHumanAuditStaticBearing";

describe("prepareHumanAuditStaticBearing", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const motion: IAutoMovieMotionHumanAuditMotion = {
    end: 2,
    bones: () => () => [],
    segments: () => [],
  };
  const windows: IAutoMovieMotionHumanAuditMotion.IWindow[] = [
    window("stand", { part: "leftFoot", kind: "plant", support: { kind: "ground" } }, 0, 2),
    window("sit", { part: "seat", kind: "seat", support: { kind: "prop", subject: "chair" } }, 0.5, 1),
    window("hold", { part: "rightHand", kind: "grip", support: { kind: "prop", subject: "rail" } }, 0, 2),
    window("hang", { part: "leftHand", kind: "grip", load: 0.3, support: { kind: "prop", subject: "bar" } }, 0, 2),
    window("step", { part: "rightFoot", kind: "plant", support: { kind: "ground" } }, 1.5, 2),
  ];

  test("bears each bearing or loaded window while it holds, releasing at its end", () => {
    const bearing = prepareHumanAuditStaticBearing(body, motion, windows);
    // The seat hands off at 1 s while the loaded grip continues; the
    // unloaded grip and the future plant bear at neither instant.
    assert.deepEqual(
      [0.75, 1].map((t) => bearing(t).map(({ window }) => window.action)),
      [
        ["stand", "sit", "hang"],
        ["stand", "hang"],
      ],
    );
  });

  test("bears nothing without a window", () => {
    assert.deepEqual(prepareHumanAuditStaticBearing(body, motion, [])(1), []);
  });

  test("prepares each window's patch once and only filters per instant", () => {
    const bearing = prepareHumanAuditStaticBearing(body, motion, windows);
    const first = bearing(0.75);
    for (const t of [1.75, 0.25, 0.75]) bearing(t);
    // The prepared bearings are shared, never rebuilt by a reading.
    assert.deepEqual(
      bearing(0.75).map((b, i) => b === first[i]),
      [true, true, true],
    );
  });
});

/** A window of an action over film seconds. */
function window(
  action: string,
  contact: Omit<IAutoMovieMotionHumanContactWindow, "start" | "end">,
  from: number,
  to: number,
): IAutoMovieMotionHumanAuditMotion.IWindow {
  return {
    action,
    contact: { ...contact, start: 0, end: 1 } as IAutoMovieMotionHumanContactWindow,
    start: from,
    end: to,
  };
}
