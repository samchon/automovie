import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareFacing } from "./prepareFacing";

test("faces along the path unless backpedalling, which holds the walk's yaw", () => {
  assert.equal(prepareFacing({ mode: "walk" }, 30), undefined);
  assert.equal(prepareFacing({ mode: "run", facing: "path" }, 30), undefined);
  assert.deepEqual(prepareFacing({ mode: "backpedal" }, 30), { type: "yaw", yaw: 30 });
  assert.deepEqual(prepareFacing({ mode: "backpedal", facing: "path" }, 30), { type: "yaw", yaw: 30 });
});

test("keeps a fixed yaw as given", () => {
  assert.deepEqual(prepareFacing({ mode: "walk", facing: { type: "yaw", yaw: -45 } }, 30), {
    type: "yaw",
    yaw: -45,
  });
});

test("faces toward a world target's position", () => {
  assert.deepEqual(
    prepareFacing(
      {
        mode: "walk",
        facing: {
          type: "world",
          transform: { position: { x: 1, y: 0, z: 4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
      },
      0,
    ),
    { type: "toward", toward: { x: 1, y: 0, z: 4 } },
  );
});

test("refuses any other target", () => {
  assert.throws(
    () => prepareFacing({ mode: "walk", facing: { type: "root", entity: "guard" } }, 0),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === "facing" &&
      error.value === "root" &&
      error.fix === "use a fixed yaw or world point",
  );
});
