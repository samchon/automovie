import type { IAutoMovieSurface } from "@automovie/interface";
import assert from "node:assert/strict";
import type * as THREE from "three";
import { test } from "vitest";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { buildSceneSpace } from "./buildSceneSpace";

test("draws the other surfaces beside one without an area, and names it", (): void => {
  const floor: IAutoMovieSurface = {
    id: "floor",
    kind: "floor",
    polygon: [
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 2 },
      { x: 2, y: 0, z: 2 },
      { x: 2, y: 0, z: 0 },
    ],
    height: { kind: "constant", value: 0 },
  };
  const line: IAutoMovieSurface = { ...floor, id: "line", polygon: [0, 1, 2].map((x) => ({ x, y: 0, z: 0 })) };
  const group: THREE.Group = buildSceneSpace({ id: "yard", surfaces: [line, floor], walkable: ["floor"] });
  assert.deepEqual(group.children.map(({ name }): string => name), ["floor"]);
  assert.deepEqual(readDrawFaults(group).map(({ code, about }) => [code, about]), [["ground-differs", "line"]]);
});
