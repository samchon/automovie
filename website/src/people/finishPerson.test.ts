import type { IAutoMovieErrorBase, IAutoMovieModel } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { finishPerson } from "./finishPerson";

function boxes(...names: string[]): IAutoMovieModel {
  return {
    origin: "generated", id: "sample", name: null, body: null, asset: null, materials: [],
    parts: names.map((id) => ({
      id, name: id, material: null, attachedBone: null, transform: null,
      geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } },
    })),
  };
}

const layers = [{ id: "inner" }, { id: "outer" }];
const fitted = boxes("wearer", "layer.outer", "layer.inner");

test("visits each fitted part once even when the layers are reversed", () => {
  for (const size of [8, 16]) {
    const ids = Array.from({ length: size }, (_, i) => String(i));
    const names = ids.map((id) => `layer.${id}`);
    let reads = 0;
    const source = boxes(...names.toReversed(), names[0]!);
    const parts = source.parts.map((part) => ({
      ...part,
      get id() {
        ++reads;
        return part.id;
      },
    }));
    const result = finishPerson("a", ids.map((id) => ({ id })),
      { success: true, value: { ...source, parts } },
      () => ({ success: true, value: { model: boxes() } }));
    assert.deepEqual(result.value?.parts, parts.slice(0, size).reverse());
    assert.equal(reads, size);
  }
});
const issue: IAutoMovieErrorBase = {
  domain: "model", kind: "coverage", severity: "error", path: "coverage",
  value: 1, expected: "full coverage", reason: "one gap", fix: "fit the layer",
};

test("a rejected fit with a partial model never reaches painting or publication", () => {
  const warning: IAutoMovieErrorBase = { ...issue, severity: "warning", reason: "tight" };
  const result = finishPerson("a", layers, {
    success: false, value: fitted, warnings: [warning], errors: [issue],
  }, () => assert.fail("painted a rejected fit"));
  assert.deepEqual(result, { value: null, stage: "scene", errors: [warning, issue] });
});

test("a rejected appearance cannot publish the fitted wearer or the partial appearance", () => {
  const result = finishPerson("a", layers, { success: true, value: fitted }, () => ({
    success: false, value: { model: boxes("partial") }, errors: [issue],
  }));
  assert.deepEqual(result, { value: null, stage: "appearance", errors: [issue] });
});

test("the painted model takes the fitted layers once in declaration order", () => {
  const model = boxes("painted");
  const result = finishPerson("a", layers, { success: true, value: fitted },
    () => ({ success: true, value: { model } }));
  assert.deepEqual(result.value?.parts.map(({ id }) => id), ["painted", "layer.inner", "layer.outer"]);
  assert.equal(model.parts.length, 1);
  assert.throws(() => finishPerson("a", layers, { success: true, value: boxes("layer.outer") },
    () => assert.fail("painted an incomplete fit")), /missing the fitted inner/u);
});
