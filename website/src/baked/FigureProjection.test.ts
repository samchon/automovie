import { SceneTrack, type ITake } from "@automovie/gallery";
import { AutoMovieRenderFrameGrid } from "@automovie/render";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { FigureProjection } from "./FigureProjection";

/**
 * Verify `FigureProjection.prepare` and `FigureProjection.capsules` produce
 * exact orthographic joint projections, crown placement, water/spray/textile
 * extraction and depth-sorted capsule nearness.
 */
describe("FigureProjection", () => {
  test("projects reflected joints, hips, crown, water, spray and textiles at exact parity", () => {
    const bones: readonly string[] = [
      "hips",
      "spine",
      "chest",
      "neck",
      "atlas",
      "leftUpperLeg",
      "rightUpperLeg",
    ];
    const identity = { x: 0, y: 0, z: 0, w: 1 };
    const frame0: SceneTrack.IPlacement[][] = [
      [
        { bone: "hips", position: { x: 0.1, y: 0.9, z: 0.2 }, rotation: identity },
        { bone: "spine", position: { x: 0.1, y: 1.1, z: 0.2 }, rotation: identity },
        { bone: "chest", position: { x: 0.1, y: 1.35, z: 0.2 }, rotation: identity },
        { bone: "neck", position: { x: 0.1, y: 1.5, z: 0.2 }, rotation: identity },
        { bone: "atlas", position: { x: 0.12, y: 1.6, z: 0.2 }, rotation: identity },
        { bone: "leftUpperLeg", position: { x: 0.2, y: 0.85, z: 0.25 }, rotation: identity },
        { bone: "rightUpperLeg", position: { x: 0.0, y: 0.85, z: 0.15 }, rotation: identity },
      ],
      [{ bone: "frame", position: { x: 1, y: 0, z: 0 }, rotation: identity }],
    ];
    const encoded = SceneTrack.encode([frame0, frame0], [bones, ["frame"]]);
    assert.equal(encoded.success, true);

    // Swap X and Z like Human's canonical reflection matrix.
    const reflection: number[] = [
      0, 0, 1, 0,
      0, 1, 0, 0,
      1, 0, 0, 0,
      0.5, -0.1, 0.25, 1,
    ];
    const take: ITake = {
      duration: 1 / 24,
      track: {
        fps: 24,
        frames: 2,
        orders: [[...bones], ["frame"]],
        values: encoded.value.values,
      },
      reflection,
      figures: [{ subject: "a", body: "m1", reflected: true, bones: [] }],
      props: ["box"],
      water: [
        {
          subject: "pool",
          topology: { indices: [0, 0, 0], uvs: [0, 0] },
          surfaces: [
            {
              domain: "pool",
              step: 0,
              mesh: { positions: [1, 2, 3], normals: [0, 1, 0] },
              bounds: { min: { x: 1, y: 2, z: 3 }, max: { x: 1, y: 2, z: 3 } },
              flow: [],
            },
          ],
          spray: [
            {
              step: 0,
              time: 0,
              particles: [
                {
                  spray: "jet",
                  index: 0,
                  position: { x: 0, y: 1, z: 0 },
                  size: 0.02,
                  ageRatio: 0.25,
                },
              ],
            },
            null,
          ],
        },
      ],
      textiles: [
        {
          subject: "rope",
          replaces: [{ subject: "rope", part: "line" }],
          topology: { indices: [], uvs: [] },
          status: "solved",
          frames: [
            {
              domain: "rope",
              step: 0,
              mesh: { positions: [4, 5, 6], normals: [0, 1, 0] },
              bounds: { min: { x: 4, y: 5, z: 6 }, max: { x: 4, y: 5, z: 6 } },
            },
            {
              domain: "rope",
              step: 1,
              mesh: { positions: [7, 8, 9], normals: [0, 1, 0] },
              bounds: { min: { x: 7, y: 8, z: 9 }, max: { x: 7, y: 8, z: 9 } },
            },
          ],
        },
      ],
      timeline: { duration: 1 / 24, tracks: [] },
    };

    const view = FigureProjection.camera("three-quarter");
    const sample = FigureProjection.prepare(take, view, AutoMovieRenderFrameGrid)(0);
    assert.equal(sample.hips.length, 1);
    assert.deepEqual(sample.hips[0], [0.2 + 0.5, 0.9 - 0.1, 0.1 + 0.25]);
    assert.deepEqual(
      sample.figures[0]!["hips"],
      FigureProjection.project(sample.hips[0]!, view),
    );
    assert.ok(sample.figures[0]!["crown"] !== undefined);
    assert.deepEqual(sample.water, [[1, 2, 3]]);
    assert.equal(sample.spray.length, 1);
    assert.deepEqual(sample.textiles, [[4, 5, 6]]);
    assert.equal(sample.props.length, 1);

    const capsules = FigureProjection.capsules(sample.figures[0]!);
    assert.equal(capsules.length, 7);
    assert.equal(capsules[0]!.nearness, 0);
    assert.equal(capsules[capsules.length - 1]!.nearness, 1);
    for (let i: number = 1; i < capsules.length; ++i)
      assert.ok(capsules[i]!.nearness >= capsules[i - 1]!.nearness);
  });
});
