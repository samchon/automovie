import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { GalleryArchetype } from "./GalleryArchetype";
import { prepareGalleryMarks } from "./prepareGalleryMarks";

test("hidden marks read no affordances or bounds and visible marks share one box", () => {
  const result = GalleryArchetype.build({
    subject: "createBook", variant: "", seed: null, state: {}, affordances: false,
  });
  assert.equal(result.success, true);
  const place = result.value.archetype.affordances[0]!;
  assert.ok(place);
  for (const size of [8, 16]) {
    let reads = 0;
    const entries = Array.from({ length: size }, (_, i) => ({ ...place, id: String(i) }));
    const model = {
      get affordances() {
        ++reads;
        return entries;
      },
    };
    const object = new THREE.Object3D();
    const hidden = prepareGalleryMarks(model, object, false);
    assert.equal(reads, 0);
    assert.equal(hidden.bounds, undefined);
    assert.deepEqual(hidden.anchors, []);
    assert.deepEqual(hidden.marks, []);
    const shown = prepareGalleryMarks(model, object, true);
    assert.equal(reads, 1);
    assert.ok(shown.bounds instanceof THREE.Box3);
    assert.deepEqual(shown.anchors.map(({ id }) => id), entries.map(({ id }) => id));
    assert.ok(shown.marks.length >= size);
  }
});
