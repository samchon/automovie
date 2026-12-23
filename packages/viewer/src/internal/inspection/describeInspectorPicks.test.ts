import type {
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickPoint,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { describeInspectorPicks } from "./describeInspectorPicks";

describe("describeInspectorPicks", (): void => {
  test("keeps markers visible while suppressing reports for stale coordinates", (): void => {
    const points: IAutoMovieInspectionPickPoint[] = [
      { u: 0.25, v: 0.5 },
      { u: 0.75, v: 0.25 },
      { u: 0.5, v: 0.75 },
      { u: 0.1, v: 0.1 },
    ];
    const reports: IAutoMovieInspectionPick[] = [
      { point: { u: 0.25, v: 0.25 }, hits: [], skipped: ["stale-row"] },
      { point: { u: 0.5, v: 0.25 }, hits: [], skipped: ["stale-column"] },
      { point: { u: 0.5, v: 0.75 }, hits: [], skipped: ["particles"] },
    ];

    assert.deepEqual(describeInspectorPicks(points, reports), [
      { label: "1", left: "25%", top: "50%", point: "u 0.25, v 0.5", hits: null, skipped: [], failures: [] },
      { label: "2", left: "75%", top: "25%", point: "u 0.75, v 0.25", hits: null, skipped: [], failures: [] },
      { label: "3", left: "50%", top: "75%", point: "u 0.5, v 0.75", hits: [], skipped: ["particles"], failures: [] },
      { label: "4", left: "10%", top: "10%", point: "u 0.1, v 0.1", hits: null, skipped: [], failures: [] },
    ]);
  });

  test("prints one line for each attribute of each hit in order, whatever it is", (): void => {
    const point: IAutoMovieInspectionPickPoint = { u: 0.5, v: 0.5 };
    const pick: IAutoMovieInspectionPick = {
      point,
      hits: [
        {
          path: "horse/leg",
          opaque: false,
          depth: 2.3456,
          point: { x: -0.0000001, y: 1.2344, z: -2 },
          surface: { path: "horse/leg", topology: "sha256:leg", corner: 3, barycentric: [0.25, 0.25, 0.5] },
          attributes: [
            { id: "bone", label: "bone", value: "cannon" },
            { id: "bone.weight", label: "bone weight", value: 0.6788 },
            { id: "wheel", label: "wheel", value: "front left" },
            { id: "seam", label: "to the seam", value: 0.01234, unit: "m", resolution: 0.0001 },
            { id: "instance", label: "instance", value: 41 },
          ],
        },
        {
          path: "",
          opaque: true,
          depth: 5,
          point: { x: 0, y: 1, z: -5 },
          surface: { path: "", topology: "sha256:wall", corner: 0, barycentric: [1, 0, 0] },
          attributes: [],
        },
      ],
      skipped: [],
      failures: [{ describer: "tack", path: "horse/leg", message: "no map" }],
    };

    const [entry] = describeInspectorPicks([point], [pick]);
    assert.deepEqual(entry?.hits, [
      {
        path: "horse/leg",
        rows: [
          "bone cannon",
          "bone weight 0.6788",
          "wheel front left",
          "to the seam 12.3 mm",
          "instance 41",
          "see-through",
          "depth 2.346 m",
          "at (0 m, 1.234 m, -2 m)",
        ],
      },
      { path: "(root)", rows: ["opaque", "depth 5 m", "at (0 m, 1 m, -5 m)"] },
    ]);
    assert.deepEqual(entry?.failures, ["tack could not tell of horse/leg: no map"]);
  });
});
