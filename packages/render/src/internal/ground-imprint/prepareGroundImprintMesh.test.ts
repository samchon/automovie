import { AutoMovieGeometryGroundImprint } from "@automovie/geometry";
import assert from "node:assert/strict";

import type { IAutoMovieMotionGround, IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderGroundImprintObject } from "../../scene/mesh/IAutoMovieRenderGroundImprintObject";
import { AutoMovieRenderGroundImprint } from "../../index";

describe("AutoMovieRenderGroundImprint", (): void => {
  /** Level ground one metre up, as the core's own imprint test stands it. */
  const GROUND: IAutoMovieMotionGround = { height: (): number => 1 };

  /** A metre grid over 0..6 in both plan directions: 7 by 7 vertices. */
  const BOUNDS = { minX: 0, maxX: 6, minZ: 0, maxZ: 6 };

  /**
   * The core test's presses: an L outline loaded at 320 N from 1 s, sinking
   * 0.2 m, then a 2 m square at 40 N from 2 s, sinking 0.1 m.
   */
  function prepared(compliance: number): AutoMovieGeometryGroundImprint.IPrepared {
    const result = AutoMovieGeometryGroundImprint.prepare({
      ground: GROUND,
      material: { compliance, compression: 1, depth: 0.5, repose: 45, spacing: 1 },
      contacts: [
        {
          start: 1, end: 2, load: 320,
          outline: (): readonly IAutoMovieVector3[] => [
            { x: 0, y: 1, z: 0 }, { x: 5, y: 1, z: 0 }, { x: 5, y: 1, z: 2 },
            { x: 2, y: 1, z: 2 }, { x: 2, y: 1, z: 5 }, { x: 0, y: 1, z: 5 },
          ],
        },
        {
          start: 2, end: 3, load: 40,
          outline: (): readonly IAutoMovieVector3[] => [
            { x: 3, y: 1, z: 3 }, { x: 3, y: 1, z: 5 }, { x: 5, y: 1, z: 5 }, { x: 5, y: 1, z: 3 },
          ],
        },
      ],
    });
    if (!result.success || result.value === null) throw new Error("imprint refused");
    return result.value;
  }

  function draw(imprint: AutoMovieGeometryGroundImprint.IPrepared): IAutoMovieRenderGroundImprintObject {
    return AutoMovieRenderGroundImprint.prepare({
      imprint, spacing: 1, bounds: BOUNDS, material: new THREE.MeshStandardMaterial(),
    });
  }

  /** The drawn height at grid point (x, z). */
  function height(ground: IAutoMovieRenderGroundImprintObject, x: number, z: number): number {
    return (ground.mesh.geometry.attributes.position as THREE.BufferAttribute).getY(z * 7 + x);
  }

  test("draws each print from the second it starts, at the depth the feet stand in", (): void => {
    const ground: IAutoMovieRenderGroundImprintObject = draw(prepared(0.01));
    const position = ground.mesh.geometry.attributes.position as THREE.BufferAttribute;
    assert.equal(position.count, 49);
    assert.equal(ground.mesh.geometry.index?.count, 36 * 6);

    // Before the first press the ground is level.
    assert.equal(ground.apply(0.5), 0);
    for (let at: number = 0; at < 49; ++at) assert.equal(position.getY(at), 1);

    // At 1 s the L is pressed 0.2 m inside, its outline left at rest.
    assert.equal(ground.apply(1), 1);
    for (const [x, z] of [[1, 1], [2, 1], [4, 1], [1, 4]] as const)
      assert.equal(height(ground, x, z), Math.fround(0.8));
    for (const [x, z] of [[2, 2], [0, 0], [5, 2], [4, 4]] as const)
      assert.equal(height(ground, x, z), 1);

    // No new print: nothing is written or uploaded.
    const version: number = position.version;
    assert.equal(ground.apply(1.5), 1);
    assert.equal(position.version, version);

    // At 2 s the square is pressed too, and the L stays.
    assert.equal(ground.apply(2), 2);
    assert.equal(height(ground, 4, 4), Math.fround(0.9));
    assert.equal(height(ground, 2, 1), Math.fround(0.8));

    // A level cell away from the prints faces straight up.
    const normal = ground.mesh.geometry.attributes.normal as THREE.BufferAttribute;
    assert.deepEqual([normal.getX(6 * 7 + 6), normal.getY(6 * 7 + 6), normal.getZ(6 * 7 + 6)], [0, 1, 0]);
  });

  test("draws the same ground for a seek as for playback, and none on rigid ground", (): void => {
    const played: IAutoMovieRenderGroundImprintObject = draw(prepared(0.01));
    for (const seconds of [0, 1, 2, 3, 0.5]) played.apply(seconds);
    const sought: IAutoMovieRenderGroundImprintObject = draw(prepared(0.01));
    sought.apply(0.5);
    const array = (ground: IAutoMovieRenderGroundImprintObject): number[] => [
      ...(ground.mesh.geometry.attributes.position as THREE.BufferAttribute).array,
    ];
    assert.deepEqual(array(played), array(sought));
    played.apply(3);
    sought.apply(3);
    assert.deepEqual(array(played), array(sought));

    const rigid: IAutoMovieRenderGroundImprintObject = draw(prepared(0));
    rigid.apply(3);
    for (let at: number = 0; at < 49; ++at)
      assert.equal((rigid.mesh.geometry.attributes.position as THREE.BufferAttribute).getY(at), 1);
  });

  test("refuses a rectangle off the grid or without a cell, and detaches on dispose", (): void => {
    const imprint: AutoMovieGeometryGroundImprint.IPrepared = prepared(0.01);
    const material: THREE.Material = new THREE.MeshStandardMaterial();
    assert.throws(
      () => AutoMovieRenderGroundImprint.prepare({ imprint, spacing: 1, bounds: { ...BOUNDS, minX: 0.5 }, material }),
      /minX 0.5 is not a whole number/u,
    );
    assert.throws(
      () => AutoMovieRenderGroundImprint.prepare({ imprint, spacing: 1, bounds: { ...BOUNDS, maxZ: 0 }, material }),
      /span no cell/u,
    );
    assert.throws(
      () => AutoMovieRenderGroundImprint.prepare({ imprint, spacing: 0, bounds: BOUNDS, material }),
      /not a positive length/u,
    );

    const ground: IAutoMovieRenderGroundImprintObject = draw(imprint);
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(ground.mesh);
    ground.dispose();
    ground.dispose();
    assert.equal(ground.mesh.parent, null);
    assert.throws(() => ground.apply(1), /disposed/u);
  });
});
