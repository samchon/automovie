import type { IAutoMovieMark } from "@automovie/interface";
import assert from "node:assert/strict";
import { PerspectiveCamera, Scene } from "three";
import { describe, test } from "vitest";

import { prepareMarkFilmProduction } from "./prepareMarkFilmProduction";

function mark(kind: string, x: number): IAutoMovieMark {
  return { path: `${kind}/${x}`, kind, label: "", color: 0xffffff, shape: { type: "points", points: [x, 0, 0] }, flagged: false, anchor: null };
}

describe("prepareMarkFilmProduction", (): void => {
  test("draws the film's own marks of any kind as a fresh list per second", (): void => {
    const stage = { scene: new Scene(), camera: new PerspectiveCamera() };
    const read = prepareMarkFilmProduction({ ...stage, marks: (t: number): readonly IAutoMovieMark[] => [mark("custom", t)] })(() => false);
    assert.deepEqual(read(2), [mark("custom", 2)]);
    assert.notEqual(read(2), read(2));
    assert.deepEqual(prepareMarkFilmProduction(stage)(() => false)(1), []);
  });

  test("binds the asked kinds of the staged bodies once and reads them in the scene and camera of the film", (): void => {
    const stage = { scene: new Scene(), camera: new PerspectiveCamera() };
    const asked: boolean[] = [];
    const read = prepareMarkFilmProduction({ ...stage, marks: (t) => [mark("custom", t)] }, {
      marks: (asks) => {
        asked.push(asks("joint"));
        return (scene, camera) => {
          assert.deepEqual([scene === stage.scene, camera === stage.camera], [true, true]);
          return [mark("joint", 7)];
        };
      },
    })((kind) => kind === "joint");
    assert.deepEqual([read(1), read(2)], [[mark("custom", 1), mark("joint", 7)], [mark("custom", 2), mark("joint", 7)]]);
    assert.deepEqual(asked, [true]);
  });
});
