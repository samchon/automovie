import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPhotoDetectorSpec } from "../../photo/runtime/structures/IPhotoDetectorSpec";
import type { IPhotoModelGraph } from "../photo-runtime/photo-model/IPhotoModelGraph";
import { detectorModelSources } from "./detectorModelSources";

const GRAPH: IPhotoModelGraph = {
  folder: "horse/1",
  source: "https://models.test/horse/{name}?download",
  files: [{ name: "pose.bin", bytes: 3, sha256: "a".repeat(64) }],
};

function spec(id: string, graph: IPhotoModelGraph): IPhotoDetectorSpec {
  return { id, engine: "fake", reads: "photo", graphs: { pose: graph } };
}

test("each downloaded file of a set appears once under its address", () => {
  const placed: IPhotoModelGraph = { folder: "own", files: GRAPH.files };
  assert.deepEqual(
    detectorModelSources({ detectors: [spec("a", GRAPH), spec("b", GRAPH), spec("c", placed)] }),
    [{ folder: "horse/1", file: GRAPH.files[0], url: "https://models.test/horse/pose.bin?download" }],
  );
});

test("two pins of one path are refused", () => {
  const other: IPhotoModelGraph = { ...GRAPH, files: [{ ...GRAPH.files[0]!, sha256: "b".repeat(64) }] };
  assert.throws(() => detectorModelSources({ detectors: [spec("a", GRAPH), spec("b", other)] }), /horse\/1\/pose\.bin/);
});
