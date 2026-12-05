import type { IAutoMovieMesh } from "@automovie/interface";
import type { BufferGeometry } from "three";

import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, test } from "../../../../../test/src/support/unit";
import { buildGeometry } from "./buildGeometry";

test("A triangle with two authored morphs preserves their relative deltas", (): void => {
  /** Zero rounding error for entirely dyadic Float32 morph data. */
  const DELTA_TOLERANCE: number = 0;

  /** Compare the packed components of one morph attribute with its expected row. */
  function deltasMatch(
    attribute: NonNullable<BufferGeometry["morphAttributes"]["position"]>[number],
    expected: readonly number[],
  ): boolean {
    return (
      attribute.array.length === expected.length &&
      expected.every((value: number, index: number): boolean =>
        nclose(attribute.array[index]!, value, DELTA_TOLERANCE),
      )
    );
  }

  const mesh: IAutoMovieMesh = {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
    indices: [0, 1, 2],
    skin: null,
    uvs: null,
    targets: [
      {
        name: "bend",
        positions: [0, 0, 0, 0, 0, 0.5, 0, 0, 0],
        normals: [0, 0, 0, 0.25, 0, -0.125, 0, 0, 0],
      },
      {
        name: "shift",
        positions: [0.25, 0, 0, 0.25, 0, 0, 0.25, 0, 0],
        normals: null,
      },
    ],
  };
  const geometry: BufferGeometry = buildGeometry({ type: "mesh", mesh });
  const positions: NonNullable<BufferGeometry["morphAttributes"]["position"]> =
    geometry.morphAttributes.position!;
  const normals: NonNullable<BufferGeometry["morphAttributes"]["normal"]> =
    geometry.morphAttributes.normal!;
  assert.equal(
    (() =>
      geometry.morphTargetsRelative &&
      positions.length === 2 &&
      positions[0]!.name === "bend" &&
      positions[1]!.name === "shift" &&
      deltasMatch(positions[0]!, [0, 0, 0, 0, 0, 0.5, 0, 0, 0]) &&
      deltasMatch(positions[1]!, [0.25, 0, 0, 0.25, 0, 0, 0.25, 0, 0]))(),
    true,
    "position rows are relative displacements",
  );
  assert.equal(
    (() =>
      normals.length === 2 &&
      normals[0]!.name === "bend" &&
      normals[1]!.name === "shift" &&
      deltasMatch(normals[0]!, [0, 0, 0, 0.25, 0, -0.125, 0, 0, 0]) &&
      deltasMatch(normals[1]!, [0, 0, 0, 0, 0, 0, 0, 0, 0]))(),
    true,
    "normal slots retain target order",
  );

  const positionOnly: BufferGeometry = buildGeometry({
    type: "mesh",
    mesh: { ...mesh, targets: [mesh.targets![1]!] },
  });
  assert.deepEqual(
    positionOnly.morphAttributes.normal,
    undefined,
    "no normal target creates no shader channel",
  );
});
