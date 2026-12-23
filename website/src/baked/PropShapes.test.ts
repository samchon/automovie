import { AutoMovieCompiler } from "@automovie/compiler";
import { SceneArchetype, SceneTrack, type IPlaygroundComposition, type ITake } from "@automovie/gallery";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { PropShapes } from "./PropShapes";

/**
 * Verify `PropShapes.of` produces identical mesh silhouettes whether it opens
 * its own scoped compiler session or reuses a caller-owned compiler session.
 */
describe("PropShapes", () => {
  test("produces exact-parity prop silhouettes with and without a shared compiler", () => {
    const objects: readonly IPlaygroundComposition.IObject[] = [
      {
        subject: "tableA",
        producer: "createTable",
        kind: "dining",
        x: 0,
        z: 0,
        yaw: 0,
        params: { mass: 34 },
      },
      {
        subject: "chairB",
        producer: "createSeat",
        kind: "dining",
        x: 1,
        z: 0,
        yaw: 0,
        params: { mass: 5 },
      },
    ];
    assert.ok(SceneArchetype.drawn(objects[0]!, [], objects).parts.length > 0);
    const identity = { x: 0, y: 0, z: 0, w: 1 };
    const encoded = SceneTrack.encode(
      [
        [
          [{ bone: "frame", position: { x: 0, y: 0, z: 0 }, rotation: identity }],
          [{ bone: "frame", position: { x: 1, y: 0, z: 0 }, rotation: identity }],
        ],
      ],
      [["frame"], ["frame"]],
    );
    assert.equal(encoded.success, true);

    const take: ITake = {
      duration: 1 / 24,
      track: {
        fps: 24,
        frames: 1,
        orders: [["frame"], ["frame"]],
        values: encoded.value.values,
      },
      reflection: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
      figures: [],
      props: ["tableA", "chairB"],
      timeline: { duration: 1 / 24, tracks: [] },
    };

    const standalone = PropShapes.of(objects, take);
    const compiler = new AutoMovieCompiler();
    let shared: PropShapes.IShape[];
    try {
      shared = PropShapes.of(objects, take, compiler);
    } finally {
      compiler.close();
    }

    assert.equal(standalone.length, 2);
    assert.ok(standalone[0]!.parts.length > 0);
    assert.deepEqual(shared, standalone);

    assert.deepEqual(PropShapes.of([], { ...take, props: [] }), []);
  });
});
