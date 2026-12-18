import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickPoint,
} from "@automovie/interface";


import { describeInspectorPicks } from "./describeInspectorPicks";

describe("describeInspectorPicks", (): void => {
  test("keeps markers visible while suppressing reports for stale coordinates", (): void => {
    const points: IAutoMovieInspectionPickPoint[] = [
      { u: 0.25, v: 0.5 },
      { u: 0.75, v: 0.25 },
      { u: 0.5, v: 0.75 },
    ];
    const reports: IAutoMovieInspectionPick[] = [
      { point: { u: 0.25, v: 0.25 }, hits: [], skipped: ["stale-row"] },
      { point: { u: 0.5, v: 0.25 }, hits: [], skipped: ["stale-column"] },
      { point: { u: 0.5, v: 0.75 }, hits: [], skipped: ["particles"] },
    ];

    assert.deepEqual(describeInspectorPicks(points, reports), [
      {
        label: "1",
        left: "25%",
        top: "50%",
        point: "u 0.25, v 0.5",
        hits: null,
        skipped: [],
      },
      {
        label: "2",
        left: "75%",
        top: "25%",
        point: "u 0.75, v 0.25",
        hits: null,
        skipped: [],
      },
      {
        label: "3",
        left: "50%",
        top: "75%",
        point: "u 0.5, v 0.75",
        hits: [],
        skipped: ["particles"],
      },
    ]);
  });

  test("retains a near transparent skinned hit and a farther opaque hit in order", (): void => {
    const point: IAutoMovieInspectionPickPoint = { u: 0.5, v: 0.5 };
    const pick: IAutoMovieInspectionPick = {
      point,
      hits: [
        {
          path: "actor/sleeve",
          node: "actor",
          bone: { name: "forearm", weight: 0.6788 },
          material: "Cloth",
          materialType: "MeshStandardMaterial",
          opaque: false,
          depth: 2.3456,
          point: { x: -0.0000001, y: 1.2344, z: -2 },
          surface: { path: "actor/sleeve", topology: "sha256:sleeve", corner: 3, barycentric: [0.25, 0.25, 0.5] },
        },
        {
          path: "",
          node: "",
          bone: null,
          material: null,
          materialType: "MeshBasicMaterial",
          opaque: true,
          depth: 5,
          point: { x: 0, y: 1, z: -5 },
          surface: { path: "", topology: "sha256:wall", corner: 0, barycentric: [1, 0, 0] },
        },
      ],
      skipped: [],
    };

    assert.deepEqual(describeInspectorPicks([point], [pick])[0]?.hits, [
      "actor/sleeve · node actor · bone forearm 0.679 · material Cloth MeshStandardMaterial · see-through · depth 2.346 m · at 0, 1.234, -2",
      "(root) · node (root) · material (unnamed) MeshBasicMaterial · opaque · depth 5 m · at 0, 1, -5",
    ]);
  });
});
