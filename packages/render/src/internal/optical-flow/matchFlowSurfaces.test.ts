import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IFlowSurface } from "./IFlowSurface";
import { matchFlowSurfaces } from "./matchFlowSurfaces";

describe("matchFlowSurfaces", (): void => {
  const mesh: THREE.Mesh = new THREE.Mesh();

  function surface(change: Partial<IFlowSurface>): IFlowSurface {
    return {
      mesh,
      topology: "sheet",
      vertices: 4,
      copies: 1,
      members: undefined,
      body: 1,
      offset: 0,
      ...change,
    };
  }

  function match(now: IFlowSurface, next: IFlowSurface): ReturnType<typeof matchFlowSurfaces> {
    return matchFlowSurfaces({ surfaces: [now] }, { surfaces: [next] });
  }

  test("finds a mesh by itself, wherever its texels and its number went", (): void => {
    assert.deepEqual(match(surface({}), surface({ body: 7, offset: 40 })), {
      firsts: [0],
      rows: [40, 7, 0, 0],
    });
  });

  test("follows a copy by its member when the crowd is sorted anew", (): void => {
    assert.deepEqual(
      match(
        surface({ copies: 3, members: [5, 9, 6] }),
        surface({ copies: 2, members: [9, 5], body: 3, offset: 100 }),
      ),
      { firsts: [0], rows: [104, 4, 0, 0, 100, 3, 0, 0, -1, 0, 0, 0] },
    );
  });

  test("follows an unnamed copy by its number, and ends one that is gone", (): void => {
    assert.deepEqual(match(surface({ copies: 2 }), surface({ copies: 1 })).rows, [
      0, 1, 0, 0, -1, 0, 0, 0,
    ]);
  });

  test("ends a mesh that is cut anew, not drawn, or found no room", (): void => {
    for (const next of [
      surface({ topology: "other" }),
      surface({ vertices: 5 }),
      surface({ mesh: new THREE.Mesh() }),
      surface({ offset: -1 }),
      surface({ members: [0] }),
    ])
      assert.deepEqual(match(surface({}), next), { firsts: [-1], rows: [] });
  });

  test("counts the rows of a later mesh from those before it", (): void => {
    const other: THREE.Mesh = new THREE.Mesh();
    const both: IFlowSurface[] = [surface({ copies: 2 }), surface({ mesh: other, offset: 8, body: 3 })];
    assert.deepEqual(matchFlowSurfaces({ surfaces: both }, { surfaces: both }).firsts, [0, 2]);
  });
});
