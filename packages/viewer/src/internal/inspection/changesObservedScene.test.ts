import type {
  IAutoMovieInspectionGrid,
  IAutoMovieInspectionRequest,
} from "@automovie/interface";
import { AutoMovieRenderInspectionRequest } from "@automovie/render";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit.ts";
import { changesObservedScene } from "./changesObservedScene";

describe("changesObservedScene", (): void => {
  const empty: IAutoMovieInspectionRequest =
    AutoMovieRenderInspectionRequest.parseRequest(() => undefined);
  const min: IAutoMovieInspectionGrid.IFloorPoint = { x: 0, z: 0 };
  const max: IAutoMovieInspectionGrid.IFloorPoint = { x: 1, z: 1 };

  test("leaves default, screen-space and diagnostic-only requests placed", (): void => {
    const unchanged: Partial<IAutoMovieInspectionRequest>[] = [
      {},
      { stroke: 5 },
      { reach: 2 },
      { pick: [{ u: 0.5, v: 0.5 }] },
      { grid: { min, max, y: 0, step: 1 } },
    ];
    for (const patch of unchanged)
      assert.equal(changesObservedScene({ ...empty, ...patch }), false);
  });

  test("detects edits to visibility, appearance, geometry or overlays", (): void => {
    const changed: Partial<IAutoMovieInspectionRequest>[] = [
      { parts: ["hero"] },
      { hide: ["hero"] },
      { marks: ["defect"] },
      { trail: ["hero"] },
      { color: [{ pattern: "hero", color: 0xff0000 }] },
      {
        section: {
          point: { x: 0.2, y: 0, z: 0 },
          normal: { x: 1, y: 0, z: 0 },
        },
      },
      { underlay: { kind: "corners", name: "plan", min, max, y: 0, opacity: 1 } },
      { shade: "depth" },
      { surface: false },
    ];
    for (const patch of changed)
      assert.equal(changesObservedScene({ ...empty, ...patch }), true);
  });
});
