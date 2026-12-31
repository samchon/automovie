import type {
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickPoint,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi, type MockInstance } from "vitest";

import { describeInspectorPicks } from "./describeInspectorPicks";

describe("describeInspectorPicks", (): void => {
  test("lists every point and leaves out the report of stale coordinates", (): void => {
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

    assert.deepEqual(describeInspectorPicks(points, reports, [[], [], []]), [
      { label: "1", point: "u 0.25, v 0.5", hits: null, skipped: [], failures: [] },
      { label: "2", point: "u 0.75, v 0.25", hits: null, skipped: [], failures: [] },
      { label: "3", point: "u 0.5, v 0.75", hits: [], skipped: ["particles"], failures: [] },
      { label: "4", point: "u 0.1, v 0.1", hits: null, skipped: [], failures: [] },
    ]);
  });

  test("rounds a place to what one pixel of the picture spans there", (): void => {
    const point: IAutoMovieInspectionPickPoint = { u: 0.5, v: 0.5 };
    const watch: IAutoMovieInspectionPick = {
      point,
      hits: [
        {
          path: "watch/wheel",
          opaque: true,
          depth: 0.030412345,
          point: { x: 0.00124, y: 0, z: -0.0020112 },
          surface: { path: "watch/wheel", topology: "sha256:wheel", corner: 0, barycentric: [1, 0, 0] },
          attributes: [],
        },
        {
          path: "hill",
          opaque: true,
          depth: 512.3456,
          point: { x: 0.04, y: 31.27, z: -512.3456 },
          surface: { path: "hill", topology: "sha256:hill", corner: 0, barycentric: [1, 0, 0] },
          attributes: [],
        },
      ],
      skipped: [],
    };
    const rows = (pixels: readonly (readonly number[])[]) =>
      describeInspectorPicks([point], [watch], pixels)[0]!.hits!.map((hit) =>
        hit.rows.slice(1),
      );

    // A pixel of 1080 through 40 degrees spans 0.02 mm at 3 cm and 0.35 m at 512 m.
    assert.deepEqual(rows([[2e-5, 0.35]]), [
      ["depth 30.41 mm", "at (1.24 mm, 0 mm, -2.01 mm)"],
      ["depth 512.3 m", "at (0 m, 31.3 m, -512.3 m)"],
    ]);
    // A caller that knows no pixel gets six significant digits.
    assert.equal(rows([])[0]![0], "depth 0.0304123 m");
  });

  test("shares the numeric precision of a pick across hits and attributes", (): void => {
    const point = { u: 0.25, v: 0.5 };
    const opened: MockInstance = vi.spyOn(Intl, "NumberFormat");
    try {
      const counts: number[] = [];
      for (const size of [0, 8, 16]) {
        opened.mockClear();
        const pick: IAutoMovieInspectionPick = {
          point, skipped: [],
          hits: Array.from({ length: size }, (): IAutoMovieInspectionPick["hits"][number] => ({
            path: "cart", opaque: true, depth: 2.5,
            point: { x: 0, y: 1, z: -2.5 },
            surface: { path: "cart", topology: "sha256:cart", corner: 0, barycentric: [1, 0, 0] },
            attributes: [{ id: "weight", label: "weight", value: 0.5 }],
          })),
        };
        const hits = describeInspectorPicks([point], [pick], [])[0]!.hits!;
        assert.equal(hits.length, size);
        for (const hit of hits) assert.deepEqual(hit.rows,
          ["weight 0.5", "opaque", "depth 2.5 m", "at (0 m, 1 m, -2.5 m)"]);
        counts.push(opened.mock.calls.length);
      }
      assert.deepEqual(counts, [0, 1, 1]);
    } finally {
      opened.mockRestore();
    }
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

    const [entry] = describeInspectorPicks([point], [pick], [[0.0012, 0.0025]]);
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
