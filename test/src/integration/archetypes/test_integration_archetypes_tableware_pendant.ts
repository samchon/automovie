import type { IAutoMovieRenderDrawScene } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";

import { subjects } from "../../../../packages/archetypes/src/executable/subjects";

/**
 * Hang the tableware pendant above the actual capture floor: the room's 2.4 m
 * ceiling and the stock lamp's 59-inch cord and 11-inch shade leave 0.622 m
 * between the floor and the shade's lower edge, read from the displayed objects.
 */
export async function test_integration_archetypes_tableware_pendant(): Promise<void> {
  const draw: IAutoMovieRenderDrawScene = await subjects().tableware!.create();
  try {
    await draw.seek(0);
    const pendant: THREE.Object3D | undefined = draw.scene.getObjectByName("light-pendant");
    const ground: THREE.Object3D | undefined = draw.scene.getObjectByName("ground");
    assert.ok(pendant !== undefined && ground !== undefined);
    assert.equal(pendant.getWorldPosition(new THREE.Vector3()).y, 2.4);
    const bounds: THREE.Box3 = new THREE.Box3().setFromObject(pendant);
    const floor: number = new THREE.Box3().setFromObject(ground).max.y;
    assert.equal(floor, 0);
    assert.ok(Math.abs(bounds.min.y - floor - 0.622) < 1e-6);
  } finally {
    draw.dispose?.();
  }
}
